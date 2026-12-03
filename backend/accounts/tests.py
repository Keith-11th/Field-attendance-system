from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Department, LogbookEntry, Placement, UserProfile


class FieldAttendanceMVPTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.dept = Department.objects.create(name='Computer Science')

        self.coordinator = User.objects.create_user(username='coord1', password='password123')
        UserProfile.objects.create(user=self.coordinator, role='coordinator', department=self.dept)

        self.lecturer = User.objects.create_user(username='lec1', password='password123')
        UserProfile.objects.create(user=self.lecturer, role='lecturer', department=self.dept)

        self.student = User.objects.create_user(username='stu1', password='password123')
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

    def authenticate(self, username, password='password123'):
        res = self.client.post('/api/token/', {'username': username, 'password': password})
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_registration_validates_role_choice(self):
        res = self.client.post(
            '/api/accounts/register/',
            {'username': 'newlec', 'email': 'lec@uni.edu', 'password': 'password123', 'role': 'lecturer'},
        )
        self.assertEqual(res.status_code, 201)
        user = User.objects.get(username='newlec')
        self.assertEqual(user.profile.role, 'lecturer')

        bad_res = self.client.post(
            '/api/accounts/register/',
            {'username': 'badrole', 'email': 'bad@uni.edu', 'password': 'password123', 'role': 'hacker'},
        )
        self.assertEqual(bad_res.status_code, 400)

    def test_geofence_clock_in_and_out(self):
        self.authenticate('stu1')

        # Outside geofence (~5km away) -> should be rejected
        far_res = self.client.post(
            '/api/accounts/attendance/clock-in/',
            {'latitude': -1.3400, 'longitude': 36.8219, 'accuracy': 10},
        )
        self.assertEqual(far_res.status_code, 400)
        self.assertIn('Outside workplace geofence', far_res.data['error'])

        # Inside geofence -> should succeed and be verified
        near_res = self.client.post(
            '/api/accounts/attendance/clock-in/',
            {'latitude': -1.2922, 'longitude': 36.8219, 'accuracy': 8},
        )
        self.assertEqual(near_res.status_code, 201)
        self.assertTrue(near_res.data['is_verified'])

        # Status shows clocked in
        status_res = self.client.get('/api/accounts/attendance/status/')
        self.assertTrue(status_res.data['is_clocked_in'])

        # Clock out succeeds
        out_res = self.client.post(
            '/api/accounts/attendance/clock-out/',
            {'latitude': -1.2922, 'longitude': 36.8219},
        )
        self.assertEqual(out_res.status_code, 200)
        self.assertIsNotNone(out_res.data['clock_out_time'])

    def test_logbook_submission_and_lecturer_review(self):
        self.authenticate('stu1')
        create_res = self.client.post(
            '/api/accounts/logbooks/',
            {'week_number': 1, 'tasks_performed': 'Built REST endpoints', 'challenges': 'CORS setup'},
        )
        self.assertEqual(create_res.status_code, 201)
        entry_id = create_res.data['id']

        # Lecturer reviews and approves
        self.authenticate('lec1')
        review_res = self.client.patch(
            f'/api/accounts/logbooks/{entry_id}/review/',
            {'status': 'Approved', 'supervisor_comment': 'Great progress!'},
        )
        self.assertEqual(review_res.status_code, 200)
        self.assertEqual(review_res.data['status'], 'Approved')
        self.assertEqual(LogbookEntry.objects.get(id=entry_id).supervisor_comment, 'Great progress!')

    def test_coordinator_overview_and_assignment(self):
        self.authenticate('coord1')
        res = self.client.get('/api/accounts/coordinator/overview/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['stats']['total_students'], 1)
        self.assertEqual(res.data['stats']['total_supervisors'], 1)

        assign_res = self.client.post(
            '/api/accounts/coordinator/assign-supervisor/',
            {'student_id': self.student.id, 'supervisor_id': self.lecturer.id},
        )
        self.assertEqual(assign_res.status_code, 200)

    def test_announcements_permissions(self):
        self.authenticate('stu1')
        denied = self.client.post('/api/accounts/announcements/', {'title': 'Hi', 'message': 'Test'})
        self.assertEqual(denied.status_code, 403)

        self.authenticate('lec1')
        allowed = self.client.post('/api/accounts/announcements/', {'title': 'Site Visit', 'message': 'Monday 10am'})
        self.assertEqual(allowed.status_code, 201)
