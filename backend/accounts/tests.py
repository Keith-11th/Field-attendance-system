from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from .models import Announcement, Attendance, Department, LogbookEntry, Placement, UserProfile


@override_settings(
    STAFF_INVITE_CODE='TEST-STAFF-CODE',
    REST_FRAMEWORK={
        'DEFAULT_AUTHENTICATION_CLASSES': (
            'rest_framework_simplejwt.authentication.JWTAuthentication',
        ),
        'DEFAULT_PERMISSION_CLASSES': (
            'rest_framework.permissions.IsAuthenticated',
        ),
        'DEFAULT_THROTTLE_RATES': {
            'anon': '1000/minute',
            'user': '1000/minute',
            'auth': '1000/minute',
        },
    },
)
class FieldAttendanceSecurityAndMVPTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.dept = Department.objects.create(name='Computer Science')

        self.coordinator = User.objects.create_user(username='coord1', password='StrongPass!2026')
        UserProfile.objects.create(user=self.coordinator, role='coordinator', department=self.dept)

        self.lecturer = User.objects.create_user(username='lec1', password='StrongPass!2026')
        UserProfile.objects.create(user=self.lecturer, role='lecturer', department=self.dept)

        self.student = User.objects.create_user(username='stu1', password='StrongPass!2026')
        UserProfile.objects.create(
            user=self.student,
            role='student',
            department=self.dept,
            supervisor=self.lecturer,
        )

        self.placement = Placement.objects.create(
            student=self.student,
            company_name='Tech Hub Ltd',
            latitude=-1.2921,
            longitude=36.8219,
            radius_m=150,
        )

    def authenticate(self, username, password='StrongPass!2026'):
        res = self.client.post('/api/token/', {'username': username, 'password': password})
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_staff_registration_requires_invite_code(self):
        # Without invite code -> rejected
        blocked = self.client.post(
            '/api/accounts/register/',
            {'username': 'fakelec', 'email': 'fake@uni.edu', 'password': 'StrongPass!2026', 'role': 'lecturer'},
        )
        self.assertEqual(blocked.status_code, 400)

        # With valid invite code & full name with spaces -> allowed
        allowed = self.client.post(
            '/api/accounts/register/',
            {
                'username': 'Karl Chris Frank',
                'email': 'karl@uni.edu',
                'password': 'StrongPass!2026',
                'role': 'lecturer',
                'invite_code': 'TEST-STAFF-CODE',
            },
        )
        self.assertEqual(allowed.status_code, 201)
        created_user = User.objects.get(username='Karl Chris Frank')
        self.assertEqual(created_user.profile.role, 'lecturer')
        self.assertEqual(created_user.profile.full_name, 'Karl Chris Frank')

        # Case-insensitive full-name login with extra spaces -> succeeds
        login_res = self.client.post(
            '/api/token/',
            {'username': '  karl   chris frank ', 'password': 'StrongPass!2026'},
        )
        self.assertEqual(login_res.status_code, 200)

        # Special characters in full name -> rejected
        bad_chars = self.client.post(
            '/api/accounts/register/',
            {'username': 'Karl_123!', 'email': 'badchar@uni.edu', 'password': 'StrongPass!2026', 'role': 'student'},
        )
        self.assertEqual(bad_chars.status_code, 400)

        # Invalid role -> rejected
        bad_role = self.client.post(
            '/api/accounts/register/',
            {'username': 'Bad Role User', 'email': 'bad@uni.edu', 'password': 'StrongPass!2026', 'role': 'hacker'},
        )
        self.assertEqual(bad_role.status_code, 400)

    def test_geofence_clock_in_out_and_tamper_protection(self):
        self.authenticate('stu1')

        # Outside geofence (~5km away) -> rejected
        far_res = self.client.post(
            '/api/accounts/attendance/clock-in/',
            {'latitude': -1.3400, 'longitude': 36.8219, 'accuracy': 10},
        )
        self.assertEqual(far_res.status_code, 400)

        # Inside geofence -> accepted & verified
        near_res = self.client.post(
            '/api/accounts/attendance/clock-in/',
            {'latitude': -1.2922, 'longitude': 36.8219, 'accuracy': 8},
        )
        self.assertEqual(near_res.status_code, 201)
        att_id = near_res.data['id']
        self.assertTrue(near_res.data['is_verified'])

        # Student cannot delete or tamper with attendance record
        del_res = self.client.delete(f'/api/accounts/attendance/{att_id}/')
        self.assertEqual(del_res.status_code, 403)
        self.assertTrue(Attendance.objects.filter(id=att_id).exists())

        # Clock out succeeds
        out_res = self.client.post(
            '/api/accounts/attendance/clock-out/',
            {'latitude': -1.2922, 'longitude': 36.8219},
        )
        self.assertEqual(out_res.status_code, 200)
        self.assertIsNotNone(out_res.data['clock_out_time'])

    def test_xss_sanitization_and_logbook_approval_lock(self):
        self.authenticate('stu1')
        create_res = self.client.post(
            '/api/accounts/logbooks/',
            {
                'week_number': 1,
                'tasks_performed': '<script>alert("xss")</script>Built secure API',
                'challenges': '<b>None</b>',
            },
        )
        self.assertEqual(create_res.status_code, 201)
        self.assertNotIn('<script>', create_res.data['tasks_performed'])
        self.assertNotIn('<b>', create_res.data['challenges'])
        entry_id = create_res.data['id']

        # Lecturer approves entry
        self.authenticate('lec1')
        review_res = self.client.patch(
            f'/api/accounts/logbooks/{entry_id}/review/',
            {'status': 'Approved', 'supervisor_comment': '<i>Great work!</i>'},
        )
        self.assertEqual(review_res.status_code, 200)
        self.assertEqual(LogbookEntry.objects.get(id=entry_id).supervisor_comment, 'Great work!')

        # Student cannot delete an already-approved logbook
        self.authenticate('stu1')
        del_res = self.client.delete(f'/api/accounts/logbooks/{entry_id}/')
        self.assertEqual(del_res.status_code, 403)

    def test_announcement_rbac_and_report_file_validation(self):
        self.authenticate('lec1')
        created = self.client.post(
            '/api/accounts/announcements/',
            {'title': 'Site Visit', 'message': 'Monday 10am'},
        )
        self.assertEqual(created.status_code, 201)
        ann_id = created.data['id']

        # Student cannot create or delete announcements
        self.authenticate('stu1')
        self.assertEqual(
            self.client.post('/api/accounts/announcements/', {'title': 'Hack', 'message': 'x'}).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(f'/api/accounts/announcements/{ann_id}/').status_code,
            403,
        )
        self.assertTrue(Announcement.objects.filter(id=ann_id).exists())

        # Unsafe .html file upload is blocked
        bad_file = SimpleUploadedFile('evil.html', b'<script>alert(1)</script>', content_type='text/html')
        bad_upload = self.client.post(
            '/api/accounts/reports/',
            {'title': 'Evil Report', 'file': bad_file},
            format='multipart',
        )
        self.assertEqual(bad_upload.status_code, 400)
