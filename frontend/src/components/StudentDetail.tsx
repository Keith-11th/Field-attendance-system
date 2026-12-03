import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import PortalLayout from './PortalLayout';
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
  full_name: string;
  student_id_number: string;
  major: string;
  year_of_study: number | null;
  semester: string;
  email: string;
  department: string | null;
  placement: {
    company_name: string;
    address: string;
    radius_m: number;
    start_date: string | null;
    end_date: string | null;
    duration_days: number | null;
    days_elapsed: number | null;
    progress_percent: number;
  } | null;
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
    <PortalLayout pageTitle="Student Record">
      <div className="space-y-6">
        <Link
          to="/lecturer/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-cyan-accent hover:underline"
        >
          ← Back to Supervision Dashboard
        </Link>

        {loading ? (
          <p className="text-sm text-ocean/65">Loading student record...</p>
        ) : error || !student ? (
          <div className="rounded-xl border border-terracotta/50 bg-mist-light p-4 text-sm text-terracotta">
            {error || 'Student not found.'}
          </div>
        ) : (
          <>
            {/* Student Header Banner */}
            <section className="rounded-2xl bg-gradient-to-r from-abyss via-ocean to-abyss p-6 text-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-accent/50 bg-cyan-accent/20 px-3 py-0.5 text-xs font-semibold text-mist">
                    {student.department || 'Unassigned Department'}
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold">{student.full_name}</h1>
                  <p className="mt-1 text-sm text-mist">
                    {student.major || 'Program not set'}
                    {student.year_of_study ? ` • Year ${student.year_of_study}` : ''}
                    {student.semester ? ` (${student.semester})` : ''}
                  </p>
                </div>

                <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-right backdrop-blur-sm">
                  <p className="text-[11px] uppercase tracking-wider text-mist">
                    Reg No.
                  </p>
                  <p className="text-sm font-bold text-mist">
                    {student.student_id_number || `@${student.username}`}
                  </p>
                </div>
              </div>
            </section>

            {/* Placement & Attendance Summary */}
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-mist bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-ocean/65">
                  Place of Internship
                </p>
                <p className="mt-1.5 text-sm font-bold text-abyss">
                  {student.placement ? student.placement.company_name : 'Not assigned'}
                </p>
                {student.placement && (
                  <p className="mt-0.5 text-xs text-ocean/65">
                    Geofence radius: {student.placement.radius_m}m
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-mist bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-ocean/65">
                  Attendance Logged
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-terracotta">
                  {student.attendance_count} days
                </p>
                <p className="text-xs text-ocean/65">
                  {student.verified_count} GPS verified
                </p>
              </div>

              <div className="rounded-2xl border border-cyan-accent/40 bg-mist/30 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                  Internship Progress
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-abyss">
                  {student.placement?.duration_days
                    ? `Day ${student.placement.days_elapsed} of ${student.placement.duration_days}`
                    : 'Dates not set'}
                </p>
                {student.placement?.duration_days && (
                  <p className="text-xs text-ocean/80">
                    {student.placement.progress_percent}% completed
                  </p>
                )}
              </div>
            </section>

            {/* Weekly Logbook Review */}
            <section className="rounded-2xl border border-mist bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-abyss">
                Weekly Logbook Review
              </h2>

              {student.logbooks.length === 0 ? (
                <p className="text-sm text-ocean/65">
                  No logbook entries submitted yet.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {student.logbooks.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-mist bg-mist-light/70 p-4"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-bold text-abyss">
                          Week {entry.week_number}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            entry.status === 'Approved'
                              ? 'bg-ocean text-white'
                              : entry.status === 'Needs Revision'
                              ? 'bg-terracotta text-white'
                              : 'bg-mist/50 text-ocean'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </div>

                      <p className="mb-2 whitespace-pre-line text-sm text-abyss">
                        {entry.tasks_performed}
                      </p>

                      {entry.challenges && (
                        <p className="mb-3 text-xs text-ocean/80">
                          <span className="font-semibold">Challenges:</span>{' '}
                          {entry.challenges}
                        </p>
                      )}

                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          placeholder="Add supervisor comment (optional)..."
                          value={comments[entry.id] ?? entry.supervisor_comment ?? ''}
                          onChange={(e) =>
                            setComments({ ...comments, [entry.id]: e.target.value })
                          }
                          className="flex-1 rounded-xl border border-mist bg-white px-3 py-2 text-xs text-abyss focus:border-cyan-accent focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleReview(entry.id, 'Approved')}
                          className="rounded-xl bg-ocean px-4 py-2 text-xs font-semibold text-white transition hover:bg-abyss"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(entry.id, 'Needs Revision')}
                          className="rounded-xl bg-terracotta px-4 py-2 text-xs font-bold text-white transition hover:bg-terracotta/90"
                        >
                          Request Revision
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Attendance History & Reports */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-mist bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-abyss">
                  Recent Attendance
                </h2>
                {student.attendances.length === 0 ? (
                  <p className="text-sm text-ocean/65">No attendance records yet.</p>
                ) : (
                  <ul>
                    {student.attendances.map((record) => (
                      <li
                        key={record.id}
                        className="flex items-center justify-between border-b border-mist/50 py-2.5 text-sm last:border-0"
                      >
                        <span className="text-abyss">
                          <strong>{record.date}</strong> — {record.status}
                          {record.hours_worked !== null ? ` (${record.hours_worked}h)` : ''}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            record.is_verified
                              ? 'bg-mist/60 text-ocean'
                              : 'bg-mist/50 text-ocean'
                          }`}
                        >
                          {record.is_verified
                            ? `Verified (${record.distance_m}m)`
                            : 'Unverified'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-mist bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-abyss">
                  Submitted Reports
                </h2>
                {student.reports.length === 0 ? (
                  <p className="text-sm text-ocean/65">No reports uploaded yet.</p>
                ) : (
                  <ul>
                    {student.reports.map((rep) => (
                      <li
                        key={rep.id}
                        className="flex items-center justify-between border-b border-mist/50 py-2.5 text-sm last:border-0"
                      >
                        <a
                          href={rep.file}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-terracotta hover:text-cyan-accent hover:underline"
                        >
                          {rep.title || rep.file_name}
                        </a>
                        <span className="text-xs text-mist/80">
                          {new Date(rep.uploaded_at).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </PortalLayout>
  );
}

export default StudentDetail;
