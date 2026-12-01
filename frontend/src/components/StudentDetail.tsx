import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import LecturerNavbar from './LecturerNavbar';
import CoordinatorNavbar from './CoordinatorNavbar';
import API from '../api';

interface AttendanceItem {
  id: number;
  date: string;
  status: string;
  hours_worked: number | null;
  distance_m: number | null;
  is_verified: boolean;
}

interface LogbookItem {
  id: number;
  week_number: number;
  tasks_performed: string;
  challenges: string | null;
  status: string;
  supervisor_comment: string | null;
  created_at: string;
}

interface ReportItem {
  id: number;
  title: string;
  file: string;
  file_name: string;
  uploaded_at: string;
}

interface StudentDetailData {
  id: number;
  username: string;
  email: string;
  department: string | null;
  placement: { company_name: string; address: string; radius_m: number } | null;
  attendance_count: number;
  verified_count: number;
  attendances: AttendanceItem[];
  logbooks: LogbookItem[];
  reports: ReportItem[];
}

function StudentDetail() {
  const { studentId } = useParams();
  const [student, setStudent] = useState<StudentDetailData | null>(null);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const role = localStorage.getItem('user_role');

  const fetchStudentDetail = useCallback(async () => {
    try {
      const response = await API.get<StudentDetailData>(
        `lecturer/students/${studentId}/`
      );
      setStudent(response.data);
    } catch (err) {
      console.error('Error loading student detail:', err);
      setError('Could not load student details (or student is not assigned to you).');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchStudentDetail();
  }, [fetchStudentDetail]);

  async function handleReview(entryId: number, newStatus: 'Approved' | 'Needs Revision') {
    try {
      const response = await API.patch<LogbookItem>(`logbooks/${entryId}/review/`, {
        status: newStatus,
        supervisor_comment: comments[entryId] ?? '',
      });

      setStudent((prev) =>
        prev
          ? {
              ...prev,
              logbooks: prev.logbooks.map((entry) =>
                entry.id === entryId ? response.data : entry
              ),
            }
          : prev
      );
    } catch (err) {
      console.error('Error reviewing logbook:', err);
      alert('Failed to update logbook status.');
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {role === 'coordinator' ? <CoordinatorNavbar /> : <LecturerNavbar />}

      <div className="mx-auto max-w-4xl p-6">
        <Link
          to="/lecturer/dashboard"
          className="mb-4 inline-block text-sm text-blue-600 hover:underline"
        >
          ← Back to Students
        </Link>

        {loading ? (
          <p className="text-gray-500">Loading student details...</p>
        ) : error || !student ? (
          <div className="rounded bg-red-50 p-4 text-red-700">
            {error || 'Student not found.'}
          </div>
        ) : (
          <>
            <h1 className="mb-4 text-2xl font-bold text-gray-800">
              {student.username}
            </h1>

            <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
              <p className="mb-1 text-gray-600">Email: {student.email || '—'}</p>
              <p className="mb-1 text-gray-600">
                Department: {student.department || 'Not assigned'}
              </p>
              <p className="mb-1 text-gray-600">
                Placement:{' '}
                {student.placement
                  ? `${student.placement.company_name} (${student.placement.radius_m}m geofence)`
                  : 'Not assigned'}
              </p>
              <p className="text-gray-600">
                Attendance: {student.attendance_count} days ({student.verified_count} GPS verified)
              </p>
            </div>

            <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
              <h2 className="mb-4 text-lg font-semibold text-gray-800">
                Logbook Entries
              </h2>

              {student.logbooks.length === 0 ? (
                <p className="text-gray-500">No logbook entries submitted yet.</p>
              ) : (
                <div className="flex flex-col gap-5">
                  {student.logbooks.map((entry) => (
                    <div key={entry.id} className="border-b pb-5 last:border-0">
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-semibold text-gray-800">
                          Week {entry.week_number}
                        </h3>
                        <span
                          className={`rounded px-2.5 py-0.5 text-xs font-semibold ${
                            entry.status === 'Approved'
                              ? 'bg-green-100 text-green-700'
                              : entry.status === 'Needs Revision'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </div>

                      <p className="mb-2 whitespace-pre-line text-gray-700">
                        {entry.tasks_performed}
                      </p>

                      {entry.challenges && (
                        <p className="mb-2 text-sm text-gray-600">
                          <span className="font-semibold">Challenges:</span> {entry.challenges}
                        </p>
                      )}

                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          placeholder="Add feedback comment (optional)..."
                          value={comments[entry.id] ?? entry.supervisor_comment ?? ''}
                          onChange={(e) =>
                            setComments({ ...comments, [entry.id]: e.target.value })
                          }
                          className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleReview(entry.id, 'Approved')}
                          className="rounded-md bg-green-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-green-700"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(entry.id, 'Needs Revision')}
                          className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700"
                        >
                          Request Revision
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
              <h2 className="mb-4 text-lg font-semibold text-gray-800">
                Recent Attendance
              </h2>
              {student.attendances.length === 0 ? (
                <p className="text-gray-500">No attendance records yet.</p>
              ) : (
                <ul>
                  {student.attendances.map((record) => (
                    <li
                      key={record.id}
                      className="flex justify-between border-b py-2 text-sm text-gray-700 last:border-0"
                    >
                      <span>
                        {record.date} — {record.status}
                        {record.hours_worked !== null ? ` (${record.hours_worked}h)` : ''}
                      </span>
                      <span
                        className={
                          record.is_verified ? 'text-green-700' : 'text-yellow-700'
                        }
                      >
                        {record.is_verified
                          ? `Verified (${record.distance_m}m)`
                          : 'Unverified'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {student.reports.length > 0 && (
              <div className="rounded-lg bg-white p-6 shadow-md">
                <h2 className="mb-4 text-lg font-semibold text-gray-800">
                  Submitted Reports
                </h2>
                <ul>
                  {student.reports.map((rep) => (
                    <li
                      key={rep.id}
                      className="flex items-center justify-between border-b py-2 text-sm last:border-0"
                    >
                      <a
                        href={rep.file}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {rep.title || rep.file_name}
                      </a>
                      <span className="text-gray-400">
                        {new Date(rep.uploaded_at).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default StudentDetail;
