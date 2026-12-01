from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AnnouncementViewSet,
    AssignSupervisorView,
    AttendanceViewSet,
    CoordinatorOverviewView,
    CurrentUserProfileView,
    DepartmentCreateView,
    LecturerStudentDetailView,
    LecturerStudentListView,
    LogbookEntryViewSet,
    RegisterView,
    ReportSubmissionViewSet,
)

router = DefaultRouter()
router.register(r'attendance', AttendanceViewSet, basename='attendance')
router.register(r'logbooks', LogbookEntryViewSet, basename='logbook')
router.register(r'announcements', AnnouncementViewSet, basename='announcement')
router.register(r'reports', ReportSubmissionViewSet, basename='report')

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('me/', CurrentUserProfileView.as_view(), name='current_user'),
    path('lecturer/students/', LecturerStudentListView.as_view(), name='lecturer_students'),
    path(
        'lecturer/students/<int:student_id>/',
        LecturerStudentDetailView.as_view(),
        name='lecturer_student_detail',
    ),
    path('coordinator/overview/', CoordinatorOverviewView.as_view(), name='coordinator_overview'),
    path(
        'coordinator/assign-supervisor/',
        AssignSupervisorView.as_view(),
        name='assign_supervisor',
    ),
    path('coordinator/departments/', DepartmentCreateView.as_view(), name='create_department'),
    path('', include(router.urls)),
]
