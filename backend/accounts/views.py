import math
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from .models import (
    Announcement,
    Attendance,
    Department,
    LogbookEntry,
    Placement,
    ReportSubmission,
    UserProfile,
)
from .serializers import (
    AnnouncementSerializer,
    AttendanceSerializer,
    DepartmentSerializer,
    LogbookEntrySerializer,
    PlacementSerializer,
    RegisterSerializer,
    ReportSubmissionSerializer,
    UserProfileSerializer,
    sanitize_text,
)


def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance in meters between two GPS points."""
    earth_radius_m = 6_371_000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return earth_radius_m * c


def get_user_role(user):
    if user.is_superuser:
        return 'coordinator'
    profile = getattr(user, 'profile', None)
    return profile.role if profile else None


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"message": "User registered successfully!"},
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CurrentUserProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            profile = request.user.profile
            serializer = UserProfileSerializer(profile)
            return Response(serializer.data)
        except UserProfile.DoesNotExist:
            if request.user.is_superuser:
                return Response(
                    {
                        "id": request.user.id,
                        "user_id": request.user.id,
                        "username": request.user.username,
                        "email": request.user.email,
                        "role": "coordinator",
                        "full_name": request.user.get_full_name() or request.user.username,
                        "student_id_number": "",
                        "major": "",
                        "year_of_study": None,
                        "semester": "",
                        "department": None,
                        "department_name": None,
                        "supervisor": None,
                        "supervisor_name": None,
                        "placement": None,
                    }
                )
            return Response(
                {"error": "Profile not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

    def patch(self, request):
        try:
            profile = request.user.profile
        except UserProfile.DoesNotExist:
            return Response(
                {"error": "Profile not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base_qs = Attendance.objects.select_related('student').order_by('-date', '-clock_in_time')
        role = get_user_role(user)

        if role == 'coordinator':
            return base_qs
        if role == 'lecturer':
            return base_qs.filter(student__profile__supervisor=user)
        if role == 'student':
            return base_qs.filter(student=user)
        return Attendance.objects.none()

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    def update(self, request, *args, **kwargs):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Attendance records cannot be modified directly."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Attendance records cannot be modified directly."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Only coordinators can delete attendance records."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['get'], url_path='status')
    def clock_status(self, request):
        open_session = (
            Attendance.objects.filter(
                student=request.user,
                clock_in_time__isnull=False,
                clock_out_time__isnull=True,
            )
            .order_by('-clock_in_time')
            .first()
        )
        return Response(
            {
                "is_clocked_in": open_session is not None,
                "last_clock_in": open_session.clock_in_time.isoformat()
                if open_session
                else None,
                "is_verified": open_session.is_verified if open_session else False,
                "distance_m": open_session.distance_m if open_session else None,
            }
        )

    @action(detail=False, methods=['post'], url_path='clock-in')
    def clock_in(self, request):
        already_open = Attendance.objects.filter(
            student=request.user,
            clock_in_time__isnull=False,
            clock_out_time__isnull=True,
        ).exists()
        if already_open:
            return Response(
                {"error": "You are already clocked in. Please clock out first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        lat = request.data.get('latitude')
        lng = request.data.get('longitude')
        accuracy = request.data.get('accuracy')

        distance_m = None
        is_verified = False
        remarks = ''

        placement = Placement.objects.filter(student=request.user).first()
        if placement:
            if lat is None or lng is None:
                return Response(
                    {"error": "GPS location is required to verify attendance at your placement."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            distance_m = round(
                haversine_meters(float(lat), float(lng), placement.latitude, placement.longitude),
                1,
            )
            if distance_m > placement.radius_m:
                return Response(
                    {
                        "error": (
                            f"Outside workplace geofence: you are {distance_m}m away from "
                            f"{placement.company_name} (allowed radius: {placement.radius_m}m)."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            is_verified = True
        else:
            remarks = 'No placement assigned for geofence verification'

        record = Attendance.objects.create(
            student=request.user,
            status='Present',
            clock_in_time=timezone.now(),
            clock_in_lat=lat,
            clock_in_lng=lng,
            clock_in_accuracy=accuracy,
            distance_m=distance_m,
            is_verified=is_verified,
            remarks=remarks,
        )
        return Response(AttendanceSerializer(record).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='clock-out')
    def clock_out(self, request):
        open_session = (
            Attendance.objects.filter(
                student=request.user,
                clock_in_time__isnull=False,
                clock_out_time__isnull=True,
            )
            .order_by('-clock_in_time')
            .first()
        )
        if not open_session:
            return Response(
                {"error": "You are not currently clocked in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        open_session.clock_out_time = timezone.now()
        open_session.clock_out_lat = request.data.get('latitude')
        open_session.clock_out_lng = request.data.get('longitude')
        open_session.save()

        return Response(AttendanceSerializer(open_session).data, status=status.HTTP_200_OK)


class LogbookEntryViewSet(viewsets.ModelViewSet):
    serializer_class = LogbookEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        base_qs = LogbookEntry.objects.select_related('student').order_by('-created_at')
        role = get_user_role(user)

        if role == 'coordinator':
            return base_qs
        if role == 'lecturer':
            return base_qs.filter(student__profile__supervisor=user)
        if role == 'student':
            return base_qs.filter(student=user)
        return LogbookEntry.objects.none()

    def perform_create(self, serializer):
        serializer.save(student=self.request.user, status='Pending Review')

    def update(self, request, *args, **kwargs):
        entry = self.get_object()
        if get_user_role(request.user) == 'student' and entry.status == 'Approved':
            return Response(
                {"error": "Approved logbook entries cannot be edited."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        entry = self.get_object()
        if get_user_role(request.user) == 'student' and entry.status == 'Approved':
            return Response(
                {"error": "Approved logbook entries cannot be edited."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        entry = self.get_object()
        if get_user_role(request.user) == 'student' and entry.status == 'Approved':
            return Response(
                {"error": "Approved logbook entries cannot be deleted."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['patch'], url_path='review')
    def review(self, request, pk=None):
        role = get_user_role(request.user)
        if role not in ('lecturer', 'coordinator'):
            return Response(
                {"error": "Only lecturers or coordinators can review logbooks."},
                status=status.HTTP_403_FORBIDDEN,
            )

        entry = self.get_object()
        new_status = request.data.get('status')
        allowed_statuses = {'Approved', 'Needs Revision', 'Pending Review'}
        if new_status not in allowed_statuses:
            return Response(
                {"error": f"Invalid status. Choose from: {', '.join(sorted(allowed_statuses))}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        entry.status = new_status
        if 'supervisor_comment' in request.data:
            entry.supervisor_comment = sanitize_text(request.data.get('supervisor_comment', ''))
        entry.save()
        return Response(LogbookEntrySerializer(entry).data, status=status.HTTP_200_OK)


class LecturerStudentListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        role = get_user_role(request.user)
        if role not in ('lecturer', 'coordinator'):
            return Response(
                {"error": "Only lecturers or coordinators can view assigned students."},
                status=status.HTTP_403_FORBIDDEN,
            )

        profiles = UserProfile.objects.filter(role='student').select_related(
            'user', 'department', 'supervisor'
        )
        if role == 'lecturer':
            profiles = profiles.filter(supervisor=request.user)

        data = []
        for profile in profiles:
            student = profile.user
            attendances = Attendance.objects.filter(student=student)
            total_att = attendances.count()
            verified_att = attendances.filter(is_verified=True).count()
            logbooks = LogbookEntry.objects.filter(student=student)
            pending_count = logbooks.filter(status='Pending Review').count()
            approved_count = logbooks.filter(status='Approved').count()
            placement = Placement.objects.filter(student=student).first()

            if logbooks.count() == 0:
                logbook_status = 'No entries yet'
            elif pending_count > 0:
                logbook_status = f'{pending_count} pending review'
            else:
                logbook_status = 'Up to date'

            data.append(
                {
                    "id": student.id,
                    "username": student.username,
                    "full_name": profile.full_name or student.username,
                    "student_id_number": profile.student_id_number,
                    "major": profile.major,
                    "year_of_study": profile.year_of_study,
                    "semester": profile.semester,
                    "email": student.email,
                    "department": profile.department.name if profile.department else None,
                    "placement_company": placement.company_name if placement else None,
                    "placement_progress": placement.progress_percent if placement else None,
                    "days_elapsed": placement.days_elapsed if placement else None,
                    "duration_days": placement.duration_days if placement else None,
                    "attendance_count": total_att,
                    "verified_count": verified_att,
                    "pending_logbooks": pending_count,
                    "approved_logbooks": approved_count,
                    "total_logbooks": logbooks.count(),
                    "logbook_status": logbook_status,
                }
            )

        return Response(data)


class LecturerStudentDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, student_id):
        role = get_user_role(request.user)
        if role not in ('lecturer', 'coordinator'):
            return Response(
                {"error": "Only lecturers or coordinators can view student details."},
                status=status.HTTP_403_FORBIDDEN,
            )

        student = get_object_or_404(User, id=student_id, profile__role='student')
        if role == 'lecturer' and student.profile.supervisor_id != request.user.id:
            return Response(
                {"error": "This student is not assigned to you."},
                status=status.HTTP_403_FORBIDDEN,
            )

        placement = Placement.objects.filter(student=student).first()
        attendances = Attendance.objects.filter(student=student).order_by('-date', '-clock_in_time')
        logbooks = LogbookEntry.objects.filter(student=student).order_by('-created_at')
        reports = ReportSubmission.objects.filter(student=student).order_by('-uploaded_at')

        return Response(
            {
                "id": student.id,
                "username": student.username,
                "full_name": student.profile.full_name or student.username,
                "student_id_number": student.profile.student_id_number,
                "major": student.profile.major,
                "year_of_study": student.profile.year_of_study,
                "semester": student.profile.semester,
                "email": student.email,
                "department": student.profile.department.name
                if student.profile.department
                else None,
                "placement": PlacementSerializer(placement).data if placement else None,
                "attendance_count": attendances.count(),
                "verified_count": attendances.filter(is_verified=True).count(),
                "attendances": AttendanceSerializer(attendances[:15], many=True).data,
                "logbooks": LogbookEntrySerializer(logbooks, many=True).data,
                "reports": ReportSubmissionSerializer(
                    reports, many=True, context={'request': request}
                ).data,
            }
        )


class CoordinatorOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Only coordinators can access this overview."},
                status=status.HTTP_403_FORBIDDEN,
            )

        student_profiles = UserProfile.objects.filter(role='student').select_related(
            'user', 'department', 'supervisor'
        )
        lecturer_profiles = UserProfile.objects.filter(role='lecturer').select_related(
            'user', 'department'
        )

        departments_data = []
        for dept in Department.objects.all().order_by('name'):
            departments_data.append(
                {
                    "id": dept.id,
                    "name": dept.name,
                    "students": student_profiles.filter(department=dept).count(),
                    "supervisors": lecturer_profiles.filter(department=dept).count(),
                }
            )

        students_data = []
        for sp in student_profiles:
            placement = Placement.objects.filter(student=sp.user).first()
            students_data.append(
                {
                    "id": sp.user.id,
                    "username": sp.user.username,
                    "full_name": sp.full_name or sp.user.username,
                    "student_id_number": sp.student_id_number,
                    "major": sp.major,
                    "year_of_study": sp.year_of_study,
                    "semester": sp.semester,
                    "email": sp.user.email,
                    "department": sp.department.name if sp.department else None,
                    "placement_company": placement.company_name if placement else None,
                    "supervisor_id": sp.supervisor_id,
                    "supervisor_name": (
                        sp.supervisor.profile.full_name or sp.supervisor.username
                        if sp.supervisor and hasattr(sp.supervisor, 'profile')
                        else (sp.supervisor.username if sp.supervisor else None)
                    ),
                }
            )

        lecturers_data = [
            {
                "id": lp.user.id,
                "username": lp.user.username,
                "full_name": lp.full_name or lp.user.username,
                "email": lp.user.email,
                "department": lp.department.name if lp.department else None,
            }
            for lp in lecturer_profiles
        ]

        recent_announcements = AnnouncementSerializer(
            Announcement.objects.select_related('created_by').order_by('-created_at')[:5],
            many=True,
        ).data

        return Response(
            {
                "stats": {
                    "total_students": student_profiles.count(),
                    "total_supervisors": lecturer_profiles.count(),
                    "active_placements": Placement.objects.count(),
                    "pending_logbooks": LogbookEntry.objects.filter(
                        status='Pending Review'
                    ).count(),
                },
                "departments": departments_data,
                "students": students_data,
                "lecturers": lecturers_data,
                "recent_announcements": recent_announcements,
            }
        )


class AssignSupervisorView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Only coordinators can assign supervisors."},
                status=status.HTTP_403_FORBIDDEN,
            )

        student_id = request.data.get('student_id')
        supervisor_id = request.data.get('supervisor_id')

        student_profile = get_object_or_404(
            UserProfile, user_id=student_id, role='student'
        )

        if supervisor_id in (None, ''):
            student_profile.supervisor = None
        else:
            supervisor_user = get_object_or_404(
                User, id=supervisor_id, profile__role='lecturer'
            )
            student_profile.supervisor = supervisor_user

        student_profile.save()
        return Response(
            {
                "message": "Supervisor updated successfully.",
                "student_id": student_profile.user_id,
                "supervisor_id": student_profile.supervisor_id,
            }
        )


class DepartmentCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Only coordinators can create departments."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = DepartmentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AnnouncementViewSet(viewsets.ModelViewSet):
    queryset = Announcement.objects.select_related('created_by').order_by('-created_at')
    serializer_class = AnnouncementSerializer
    permission_classes = [permissions.IsAuthenticated]

    def _require_staff(self, request):
        if get_user_role(request.user) not in ('lecturer', 'coordinator'):
            return Response(
                {"error": "Only lecturers or coordinators can manage announcements."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return None

    def create(self, request, *args, **kwargs):
        denied = self._require_staff(request)
        if denied:
            return denied
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        denied = self._require_staff(request)
        if denied:
            return denied
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        denied = self._require_staff(request)
        if denied:
            return denied
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        denied = self._require_staff(request)
        if denied:
            return denied
        return super().destroy(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ReportSubmissionViewSet(viewsets.ModelViewSet):
    serializer_class = ReportSubmissionSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        user = self.request.user
        base_qs = ReportSubmission.objects.select_related('student').order_by('-uploaded_at')
        role = get_user_role(user)

        if role == 'coordinator':
            return base_qs
        if role == 'lecturer':
            return base_qs.filter(student__profile__supervisor=user)
        if role == 'student':
            return base_qs.filter(student=user)
        return ReportSubmission.objects.none()

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    def update(self, request, *args, **kwargs):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Submitted reports cannot be modified directly."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        if get_user_role(request.user) != 'coordinator':
            return Response(
                {"error": "Submitted reports cannot be modified directly."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        report = self.get_object()
        if get_user_role(request.user) != 'coordinator' and report.student_id != request.user.id:
            return Response(
                {"error": "You can only delete your own reports."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)
