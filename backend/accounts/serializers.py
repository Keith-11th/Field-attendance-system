import os
import re
import secrets
from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.utils.html import strip_tags
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import (
    Announcement,
    Attendance,
    Department,
    LogbookEntry,
    Placement,
    ReportSubmission,
    UserProfile,
)

ALLOWED_REPORT_EXTENSIONS = {'.pdf', '.doc', '.docx', '.txt', '.png', '.jpg', '.jpeg'}
MAX_REPORT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
FULL_NAME_PATTERN = re.compile(r'^[A-Za-z]+(?: [A-Za-z]+)*$')


def sanitize_text(value: str | None) -> str:
    """Strip HTML tags and surrounding whitespace to prevent stored XSS."""
    if value is None:
        return ''
    return strip_tags(str(value)).strip()


class FullNameTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Allow case-insensitive login with full names containing spaces (e.g., 'Karl Chris Frank')."""

    def validate(self, attrs):
        raw_username = attrs.get(self.username_field, '')
        normalized = ' '.join(str(raw_username).split())
        matched_user = User.objects.filter(username__iexact=normalized).first()
        if matched_user:
            attrs[self.username_field] = matched_user.username
        else:
            attrs[self.username_field] = normalized
        return super().validate(attrs)


class RegisterSerializer(serializers.ModelSerializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(
        choices=UserProfile.ROLE_CHOICES,
        default='student',
        write_only=True,
        required=False,
    )
    invite_code = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'role', 'invite_code']

    def validate_username(self, value):
        cleaned = ' '.join(sanitize_text(value).split())
        if len(cleaned) < 2:
            raise serializers.ValidationError('Please enter your full name (at least 2 letters).')
        if not FULL_NAME_PATTERN.match(cleaned):
            raise serializers.ValidationError(
                'Full name may only contain letters and spaces (e.g., Karl Chris Frank).'
            )
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError('An account with this name already exists.')
        return cleaned

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate(self, attrs):
        role = attrs.get('role', 'student')
        invite_code = attrs.get('invite_code', '')
        required_code = getattr(settings, 'STAFF_INVITE_CODE', '')

        if role in ('lecturer', 'coordinator') and required_code:
            if not invite_code or not secrets.compare_digest(invite_code, required_code):
                raise serializers.ValidationError(
                    {'invite_code': 'A valid staff invite code is required for lecturer or coordinator registration.'}
                )
        return attrs

    def create(self, validated_data):
        role = validated_data.pop('role', 'student')
        validated_data.pop('invite_code', None)
        full_name = validated_data['username']
        user = User.objects.create_user(
            username=full_name,
            email=validated_data.get('email', '').strip(),
            password=validated_data['password'],
        )
        UserProfile.objects.create(user=user, role=role, full_name=full_name)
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

    def validate_company_name(self, value):
        return sanitize_text(value)

    def validate_address(self, value):
        return sanitize_text(value)


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['id', 'name']

    def validate_name(self, value):
        cleaned = sanitize_text(value)
        if not cleaned:
            raise serializers.ValidationError('Department name cannot be empty.')
        return cleaned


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

    def validate(self, attrs):
        for field in (
            'full_name',
            'student_id_number',
            'major',
            'semester',
            'staff_id',
            'academic_title',
            'office_location',
            'phone_number',
        ):
            if field in attrs:
                attrs[field] = sanitize_text(attrs[field])
        return attrs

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

    def validate_remarks(self, value):
        return sanitize_text(value)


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

    def validate_week_number(self, value):
        if value < 1 or value > 52:
            raise serializers.ValidationError('Week number must be between 1 and 52.')
        return value

    def validate_tasks_performed(self, value):
        cleaned = sanitize_text(value)
        if not cleaned:
            raise serializers.ValidationError('Tasks performed cannot be empty.')
        return cleaned

    def validate_challenges(self, value):
        return sanitize_text(value)


class AnnouncementSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(
        source='created_by.username', read_only=True, default='System'
    )

    class Meta:
        model = Announcement
        fields = ['id', 'title', 'message', 'created_by', 'created_by_name', 'created_at']
        read_only_fields = ['created_by', 'created_at']

    def validate_title(self, value):
        cleaned = sanitize_text(value)
        if not cleaned:
            raise serializers.ValidationError('Title cannot be empty.')
        return cleaned

    def validate_message(self, value):
        cleaned = sanitize_text(value)
        if not cleaned:
            raise serializers.ValidationError('Message cannot be empty.')
        return cleaned


class ReportSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.username', read_only=True)
    file_name = serializers.SerializerMethodField()

    class Meta:
        model = ReportSubmission
        fields = ['id', 'student', 'student_name', 'title', 'file', 'file_name', 'uploaded_at']
        read_only_fields = ['student', 'uploaded_at']

    def validate_title(self, value):
        return sanitize_text(value)

    def validate_file(self, value):
        ext = os.path.splitext(value.name)[1].lower()
        if ext not in ALLOWED_REPORT_EXTENSIONS:
            raise serializers.ValidationError(
                f'Unsupported file type "{ext}". Allowed types: {", ".join(sorted(ALLOWED_REPORT_EXTENSIONS))}.'
            )
        if value.size > MAX_REPORT_SIZE_BYTES:
            raise serializers.ValidationError('File size must be 5 MB or smaller.')
        return value

    def get_file_name(self, obj):
        return os.path.basename(obj.file.name) if obj.file else ''
