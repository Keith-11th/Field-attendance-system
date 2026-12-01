# Field Attendance and Internship Management System

A full-stack web platform that digitizes university internship and field attachment supervision, replacing paper attendance sheets and handwritten logbooks with GPS-verified attendance tracking, digital weekly logbooks, report submissions, and role-based supervision.

---

## Problem It Solves

Universities traditionally manage internship and field attachment supervision with paper attendance sheets and handwritten logbooks, making it difficult to:
- Verify that students are physically present at their assigned workplace
- Track weekly logbook submissions and supervisor feedback in real time
- Assign and balance supervisor workloads across departments
- Collect reports and monitor program-wide progress centrally

This system brings students, lecturers (supervisors), and coordinators into a single web platform with role-based access control.

---

## Who Uses It

- **Students** — register and log in, clock in/out with GPS geofence verification, view attendance history, submit weekly logbooks, read announcements, and upload reports.
- **Lecturers / Supervisors** — view only their assigned students, inspect attendance & uploaded reports, review weekly logbooks (Approve or Request Revision with feedback), and post announcements.
- **Coordinators / Administrators** — view program-wide statistics, create departments, assign lecturers to students, oversee all students, and post announcements.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, React Router, Axios
- **Backend:** Django 6, Django REST Framework, `django-cors-headers`, `python-dotenv`
- **Authentication:** JWT (`djangorestframework-simplejwt`) with automatic access-token refresh and role-based access control
- **Database:** SQLite (local development; MySQL-ready via `mysqlclient`)
- **Location Verification:** Browser Geolocation API + server-side Haversine geofencing against each student's `Placement`

---

## Current Progress (MVP Complete)

- [x] Project structure (`frontend/` + `backend/`)
- [x] Frontend scaffolded with Vite + React + TypeScript + Tailwind CSS
- [x] Backend API with Django REST Framework & JWT authentication
- [x] Role-based access control (`student`, `lecturer`, `coordinator`) and protected routes
- [x] GPS-verified Clock-In / Clock-Out with server-side Haversine geofencing (`Placement` model)
- [x] Student Portal (Dashboard, GPS Attendance, Weekly Logbook, Announcements, Report Uploads)
- [x] Lecturer Portal (Assigned Students list, Student Detail view, Logbook Review & Comments, Announcements)
- [x] Coordinator Portal (Live overview stats, Department management, Supervisor assignment)
- [x] Automated backend API test suite (`accounts/tests.py`)
- [ ] UI/UX design polish & responsive refinements
- [ ] Interactive geofence map (Leaflet + OpenStreetMap)
- [ ] Printable PDF attendance & logbook export

---

## Getting Started (Local Development)

### 1. Clone the Repository
```bash
git clone https://github.com/Keith-11th/Field-attendance-system.git
cd Field-attendance-system
```

### 2. Backend Setup (Django)
```bash
cd backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS / Linux
# source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file inside `backend/` with your secret key:
```env
DJANGO_SECRET_KEY=replace-with-a-long-random-secret-key
```

Run migrations, create an admin/coordinator account, and start the server:
```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

- Backend API: `http://127.0.0.1:8000`
- Django Admin: `http://127.0.0.1:8000/admin/`

To run the automated API tests:
```bash
python manage.py test accounts
```

### 3. Frontend Setup (React + Vite)
Open a **second** terminal:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Key API Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/token/` | `POST` | Obtain JWT access & refresh tokens |
| `/api/token/refresh/` | `POST` | Refresh an expired access token |
| `/api/accounts/register/` | `POST` | Register a new student account |
| `/api/accounts/me/` | `GET` | Get current user's profile, role, and placement |
| `/api/accounts/attendance/` | `GET` | List role-scoped attendance records |
| `/api/accounts/attendance/status/` | `GET` | Check whether the student is currently clocked in |
| `/api/accounts/attendance/clock-in/` | `POST` | Clock in with GPS coordinates (geofence validated) |
| `/api/accounts/attendance/clock-out/` | `POST` | Clock out and compute hours worked |
| `/api/accounts/logbooks/` | `GET`, `POST` | List or submit weekly logbook entries |
| `/api/accounts/logbooks/<id>/review/` | `PATCH` | Lecturer/Coordinator approves or requests revision |
| `/api/accounts/lecturer/students/` | `GET` | List students assigned to the logged-in lecturer |
| `/api/accounts/lecturer/students/<id>/` | `GET` | Detailed view of an assigned student |
| `/api/accounts/coordinator/overview/` | `GET` | Program-wide stats, departments, students & lecturers |
| `/api/accounts/coordinator/assign-supervisor/` | `POST` | Assign a lecturer to a student |
| `/api/accounts/coordinator/departments/` | `POST` | Create a new department |
| `/api/accounts/announcements/` | `GET`, `POST` | View or publish announcements |
| `/api/accounts/reports/` | `GET`, `POST` | List or upload student report files |

---

## Project Structure

```text
Field-attendance-system/
├── backend/
│   ├── accounts/          # Models, serializers, role-scoped views, URLs, tests
│   ├── config/            # Django settings, root URLs, CORS & JWT config
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api.ts         # Axios client with JWT attach & auto-refresh
│   │   ├── App.tsx        # Routes wrapped in ProtectedRoute
│   │   └── components/    # Student, Lecturer & Coordinator portals
│   └── package.json
└── README.md
```

---

## Planned Future Enhancements

- Interactive geofence map with Leaflet + OpenStreetMap
- Workplace / host-supervisor sign-off workflow
- Printable PDF attendance sheets and weekly logbook exports
- Automated low-attendance & missed-logbook alerts
- Bulk CSV import & automatic supervisor workload balancing
- Offline-friendly PWA clock-in queue with auto-sync

---

## License

Personal / academic final year project — not currently licensed for external use.
