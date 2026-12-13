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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#51a2ff] hover:text-cyan-accent hover:underline"
        >
          ← Back to Supervision Dashboard
        </Link>

        {loading ? (
          <p className="text-sm text-[#99a1af]">Loading student record...</p>
        ) : error || !student ? (
          <div className="rounded-xl border border-[#3b82f6]/40 bg-[#060b1a]/80 p-4 text-sm text-[#51a2ff]">
            {error || 'Student not found.'}
          </div>
        ) : (
          <>
            {/* Student Header Banner */}
            <section className="rounded-2xl bg-gradient-to-r from-[#0a1020]/95 via-[#101828]/95 to-[#0b1b3a]/95 border border-white/10 p-6 text-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#155dfc]/20 px-3 py-0.5 text-xs font-semibold text-[#d1d5dc]">
                    {student.department || 'Unassigned Department'}
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold">{student.full_name}</h1>
                  <p className="mt-1 text-sm text-[#d1d5dc]">
                    {student.major || 'Program not set'}
                    {student.year_of_study ? ` • Year ${student.year_of_study}` : ''}
                    {student.semester ? ` (${student.semester})` : ''}
                  </p>
                </div>

                <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-right backdrop-blur-sm">
                  <p className="text-[11px] uppercase tracking-wider text-[#d1d5dc]">
                    Reg No.
                  </p>
                  <p className="text-sm font-bold text-[#d1d5dc]">
                    {student.student_id_number || `@${student.username}`}
                  </p>
                </div>
              </div>
            </section>

            {/* Placement & Attendance Summary */}
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                  Place of Internship
                </p>
                <p className="mt-1.5 text-sm font-bold text-white">
                  {student.placement ? student.placement.company_name : 'Not assigned'}
                </p>
                {student.placement && (
                  <p className="mt-0.5 text-xs text-[#99a1af]">
                    Geofence radius: {student.placement.radius_m}m
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                  Attendance Logged
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-[#51a2ff]">
                  {student.attendance_count} days
                </p>
                <p className="text-xs text-[#99a1af]">
                  {student.verified_count} GPS verified
                </p>
              </div>

              <div className="rounded-2xl border border-[#3b82f6]/35 bg-[#1e2939]/60 p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#51a2ff]">
                  Internship Progress
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-white">
                  {student.placement?.duration_days
                    ? `Day ${student.placement.days_elapsed} of ${student.placement.duration_days}`
                    : 'Dates not set'}
                </p>
                {student.placement?.duration_days && (
                  <p className="text-xs text-[#d1d5dc]">
                    {student.placement.progress_percent}% completed
                  </p>
                )}
              </div>
            </section>

            {/* Weekly Logbook Review */}
            <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-white">
                Weekly Logbook Review
              </h2>

              {student.logbooks.length === 0 ? (
                <p className="text-sm text-[#99a1af]">
                  No logbook entries submitted yet.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {student.logbooks.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-white/10 bg-[#0a1020]/70 p-4"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-bold text-white">
                          Week {entry.week_number}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            entry.status === 'Approved'
                              ? 'bg-[#155dfc] text-white'
                              : entry.status === 'Needs Revision'
                              ? 'bg-[#155dfc] text-white'
                              : 'bg-[#1e2939] text-[#8ec5ff]'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </div>

                      <p className="mb-2 whitespace-pre-line text-sm text-white">
                        {entry.tasks_performed}
                      </p>

                      {entry.challenges && (
                        <p className="mb-3 text-xs text-[#d1d5dc]">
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
                          className="flex-1 rounded-xl border border-white/10 bg-[#101828]/85 backdrop-blur-md px-3 py-2 text-xs text-white focus:border-[#3b82f6] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleReview(entry.id, 'Approved')}
                          className="rounded-xl bg-[#155dfc] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(entry.id, 'Needs Revision')}
                          className="rounded-xl bg-[#155dfc] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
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
              <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-white">
                  Recent Attendance
                </h2>
                {student.attendances.length === 0 ? (
                  <p className="text-sm text-[#99a1af]">No attendance records yet.</p>
                ) : (
                  <ul>
                    {student.attendances.map((record) => (
                      <li
                        key={record.id}
                        className="flex items-center justify-between border-b border-white/10 py-2.5 text-sm last:border-0"
                      >
                        <span className="text-white">
                          <strong>{record.date}</strong> — {record.status}
                          {record.hours_worked !== null ? ` (${record.hours_worked}h)` : ''}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            record.is_verified
                              ? 'bg-[#1e2939] text-[#8ec5ff]'
                              : 'bg-[#1e2939] text-[#8ec5ff]'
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

              <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-white">
                  Submitted Reports
                </h2>
                {student.reports.length === 0 ? (
                  <p className="text-sm text-[#99a1af]">No reports uploaded yet.</p>
                ) : (
                  <ul>
                    {student.reports.map((rep) => (
                      <li
                        key={rep.id}
                        className="flex items-center justify-between border-b border-white/10 py-2.5 text-sm last:border-0"
                      >
                        <a
                          href={rep.file}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[#51a2ff] hover:text-cyan-accent hover:underline"
                        >
                          {rep.title || rep.file_name}
                        </a>
                        <span className="text-xs text-ink-muted">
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
