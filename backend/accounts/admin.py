from django.contrib import admin
from .models import (
    Announcement,
    Attendance,
    Department,
    LogbookEntry,
    Placement,
    ReportSubmission,
    UserProfile,
)


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('name',)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'full_name', 'role', 'major', 'year_of_study', 'semester', 'supervisor')
    list_filter = ('role', 'department', 'year_of_study')


@admin.register(Placement)
class PlacementAdmin(admin.ModelAdmin):
    list_display = ('student', 'company_name', 'start_date', 'end_date', 'radius_m')


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = (
        'student',
        'date',
        'status',
        'clock_in_time',
        'clock_out_time',
        'distance_m',
        'is_verified',
    )
    list_filter = ('status', 'is_verified', 'date')


@admin.register(LogbookEntry)
class LogbookEntryAdmin(admin.ModelAdmin):
    list_display = ('student', 'week_number', 'status', 'created_at')
    list_filter = ('status',)


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ('title', 'created_by', 'created_at')


@admin.register(ReportSubmission)
class ReportSubmissionAdmin(admin.ModelAdmin):
    list_display = ('student', 'title', 'file', 'uploaded_at')
