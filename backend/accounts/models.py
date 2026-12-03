from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Department(models.Model):
    name = models.CharField(max_length=120, unique=True)

    def __str__(self):
        return self.name


class UserProfile(models.Model):
    ROLE_CHOICES = (
        ('student', 'Student'),
        ('lecturer', 'Lecturer'),
        ('coordinator', 'Coordinator'),
    )
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='student')
    full_name = models.CharField(max_length=150, blank=True)
    student_id_number = models.CharField(max_length=50, blank=True)
    major = models.CharField(max_length=150, blank=True)
    year_of_study = models.PositiveSmallIntegerField(null=True, blank=True)
    semester = models.CharField(max_length=50, blank=True)
    staff_id = models.CharField(max_length=50, blank=True)
    academic_title = models.CharField(max_length=100, blank=True)
    office_location = models.CharField(max_length=120, blank=True)
    phone_number = models.CharField(max_length=30, blank=True)
    department = models.ForeignKey(
        Department,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='members',
    )
    supervisor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='supervised_students',
        limit_choices_to={'profile__role': 'lecturer'},
    )

    def __str__(self):
        return f"{self.user.username} - {self.role}"


class Attendance(models.Model):
    STATUS_CHOICES = (
        ('Present', 'Present'),
        ('Absent', 'Absent'),
        ('Late', 'Late'),
    )
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='attendances')
    date = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='Present')
    clock_in_time = models.DateTimeField(null=True, blank=True)
    clock_out_time = models.DateTimeField(null=True, blank=True)
    clock_in_lat = models.FloatField(null=True, blank=True)
    clock_in_lng = models.FloatField(null=True, blank=True)
    clock_in_accuracy = models.FloatField(null=True, blank=True)
    clock_out_lat = models.FloatField(null=True, blank=True)
    clock_out_lng = models.FloatField(null=True, blank=True)
    distance_m = models.FloatField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    remarks = models.TextField(blank=True, null=True)

    @property
    def hours_worked(self):
        if self.clock_in_time and self.clock_out_time:
            delta = self.clock_out_time - self.clock_in_time
            return round(delta.total_seconds() / 3600, 2)
        return None

    def __str__(self):
        return f"{self.student.username} - {self.date} [{self.status}]"


class LogbookEntry(models.Model):
    STATUS_CHOICES = (
        ('Pending Review', 'Pending Review'),
        ('Approved', 'Approved'),
        ('Needs Revision', 'Needs Revision'),
        ('Up to date', 'Up to date'),
        ('Missing entries', 'Missing entries'),
    )
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='logbooks')
    week_number = models.IntegerField()
    tasks_performed = models.TextField()
    challenges = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending Review')
    supervisor_comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Week {self.week_number} - {self.student.username} ({self.status})"


class Placement(models.Model):
    student = models.OneToOneField(User, on_delete=models.CASCADE, related_name='placement')
    company_name = models.CharField(max_length=150)
    address = models.CharField(max_length=255, blank=True)
    latitude = models.FloatField(validators=[MinValueValidator(-90), MaxValueValidator(90)])
    longitude = models.FloatField(validators=[MinValueValidator(-180), MaxValueValidator(180)])
    radius_m = models.PositiveIntegerField(default=150)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    @property
    def duration_days(self):
        if self.start_date and self.end_date and self.end_date >= self.start_date:
            return (self.end_date - self.start_date).days + 1
        return None

    @property
    def duration_weeks(self):
        days = self.duration_days
        return round(days / 7, 1) if days is not None else None

    @property
    def days_elapsed(self):
        from django.utils import timezone

        days = self.duration_days
        if days is None:
            return None
        today = timezone.localdate()
        if today < self.start_date:
            return 0
        if today > self.end_date:
            return days
        return (today - self.start_date).days + 1

    @property
    def days_remaining(self):
        days = self.duration_days
        elapsed = self.days_elapsed
        if days is None or elapsed is None:
            return None
        return max(days - elapsed, 0)

    @property
    def progress_percent(self):
        days = self.duration_days
        elapsed = self.days_elapsed
        if not days or elapsed is None:
            return 0
        return min(100, round((elapsed / days) * 100))

    def __str__(self):
        return f"{self.student.username} @ {self.company_name}"


class Announcement(models.Model):
    title = models.CharField(max_length=200)
    message = models.TextField()
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='announcements',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class ReportSubmission(models.Model):
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports')
    title = models.CharField(max_length=200, blank=True)
    file = models.FileField(upload_to='reports/%Y/%m/')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student.username} - {self.title or self.file.name}"
