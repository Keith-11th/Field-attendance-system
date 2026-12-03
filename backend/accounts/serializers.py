from rest_framework import serializers
from django.contrib.auth.models import User
from .models import (
    Announcement,
    Attendance,
    Department,
    LogbookEntry,
    Placement,
    ReportSubmission,
    UserProfile,
)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(
        choices=UserProfile.ROLE_CHOICES,
        default='student',
        write_only=True,
        required=False,
    )

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'role']

    def create(self, validated_data):
        role = validated_data.pop('role', 'student')
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
        )
        UserProfile.objects.create(user=user, role=role)
        return user


class PlacementSerializer(serializers.ModelSerializer):
    duration_days = serializers.IntegerField(read_only=True)
    duration_weeks = serializers.FloatField(read_only=True)
    days_elapsed = serializers.IntegerField(read_only=True)
    days_remaining = serializers.IntegerField(read_only=True)
    progress_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = Placement
        fields = [
            'id',
            'company_name',
            'address',
            'latitude',
            'longitude',
            'radius_m',
            'start_date',
            'end_date',
            'duration_days',
            'duration_weeks',
            'days_elapsed',
            'days_remaining',
            'progress_percent',
        ]


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['id', 'name']


class UserProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True, default=None)
    supervisor_name = serializers.CharField(source='supervisor.username', read_only=True, default=None)
    placement = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = [
            'id',
            'user_id',
            'username',
            'email',
            'role',
            'full_name',
            'student_id_number',
            'major',
            'year_of_study',
            'semester',
            'staff_id',
            'academic_title',
            'office_location',
            'phone_number',
            'department',
            'department_name',
            'supervisor',
            'supervisor_name',
            'placement',
        ]
        read_only_fields = ['role', 'department', 'supervisor']

    def get_placement(self, obj):
        placement = getattr(obj.user, 'placement', None)
        return PlacementSerializer(placement).data if placement else None


class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.username', read_only=True)
    hours_worked = serializers.FloatField(read_only=True)

    class Meta:
        model = Attendance
        fields = [
            'id',
            'student',
            'student_name',
            'date',
            'status',
            'clock_in_time',
            'clock_out_time',
            'clock_in_lat',
            'clock_in_lng',
            'clock_in_accuracy',
            'clock_out_lat',
            'clock_out_lng',
            'distance_m',
            'is_verified',
            'hours_worked',
            'remarks',
        ]
        read_only_fields = [
            'student',
            'date',
            'clock_in_time',
            'clock_out_time',
            'distance_m',
            'is_verified',
            'hours_worked',
        ]


class LogbookEntrySerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.username', read_only=True)

    class Meta:
        model = LogbookEntry
        fields = [
            'id',
            'student',
            'student_name',
            'week_number',
            'tasks_performed',
            'challenges',
            'status',
            'supervisor_comment',
            'created_at',
        ]
        read_only_fields = ['student', 'status', 'supervisor_comment', 'created_at']


class AnnouncementSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(
        source='created_by.username', read_only=True, default='System'
    )

    class Meta:
        model = Announcement
        fields = ['id', 'title', 'message', 'created_by', 'created_by_name', 'created_at']
        read_only_fields = ['created_by', 'created_at']


class ReportSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.username', read_only=True)
    file_name = serializers.SerializerMethodField()

    class Meta:
        model = ReportSubmission
        fields = ['id', 'student', 'student_name', 'title', 'file', 'file_name', 'uploaded_at']
        read_only_fields = ['student', 'uploaded_at']

    def get_file_name(self, obj):
        return obj.file.name.split('/')[-1] if obj.file else ''
