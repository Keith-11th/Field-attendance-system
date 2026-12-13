import { useState, useEffect, useCallback } from 'react';
import PortalLayout from './PortalLayout';
import ClockInOut from './ClockInOut';
import API from '../api';

interface PlacementInfo {
  id: number;
  company_name: string;
  address: string;
  radius_m: number;
  start_date: string | null;
  end_date: string | null;
  duration_days: number | null;
  duration_weeks: number | null;
  days_elapsed: number | null;
  days_remaining: number | null;
  progress_percent: number;
}

interface StudentProfile {
  username: string;
  email: string;
  role: string;
  full_name: string;
  student_id_number: string;
  major: string;
  year_of_study: number | null;
  semester: string;
  department_name: string | null;
  supervisor_name: string | null;
  placement: PlacementInfo | null;
}

interface AttendanceRecord {
  id: number;
  date: string;
  status: string;
  clock_in_time: string | null;
  clock_out_time: string | null;
  hours_worked: number | null;
  distance_m: number | null;
  is_verified: boolean;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Not set';
  const parsed = new Date(`${dateStr}T00:00:00`);
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function StudentDashboard() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Biodata edit state
  const [editingBio, setEditingBio] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [bioForm, setBioForm] = useState({
    full_name: '',
    student_id_number: '',
    major: '',
    year_of_study: '',
    semester: '',
  });

  const fetchAttendance = useCallback(async () => {
    try {
      const response = await API.get<AttendanceRecord[]>('attendance/');
      setRecentAttendance(response.data);
    } catch (error) {
      console.error('Error fetching attendance records:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await API.get<StudentProfile>('me/');
      setProfile(response.data);
      setBioForm({
        full_name: response.data.full_name || '',
        student_id_number: response.data.student_id_number || '',
        major: response.data.major || '',
        year_of_study: response.data.year_of_study
          ? String(response.data.year_of_study)
          : '',
        semester: response.data.semester || '',
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
    fetchAttendance();
  }, [fetchProfile, fetchAttendance]);

  async function handleSaveBiodata(e: React.FormEvent) {
    e.preventDefault();
    setSavingBio(true);
    try {
      const response = await API.patch<StudentProfile>('me/', {
        full_name: bioForm.full_name.trim(),
        student_id_number: bioForm.student_id_number.trim(),
        major: bioForm.major.trim(),
        year_of_study: bioForm.year_of_study ? Number(bioForm.year_of_study) : null,
        semester: bioForm.semester.trim(),
      });
      setProfile(response.data);
      setEditingBio(false);
    } catch (error) {
      console.error('Error saving biodata:', error);
      alert('Failed to update biodata.');
    } finally {
      setSavingBio(false);
    }
  }

  const displayName = profile?.full_name || profile?.username || 'Student';
  const placement = profile?.placement;

  return (
    <PortalLayout pageTitle="Student Dashboard">
      <div className="space-y-6">
        {/* Welcome Header Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0a1020]/95 via-[#101828]/95 to-[#0b1b3a]/95 border border-white/10 p-6 text-white shadow-md">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#155dfc]/20 blur-2xl" />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#155dfc]/20 px-3 py-0.5 text-xs font-semibold text-[#d1d5dc]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#155dfc]" />
                Student Attachment Portal
              </span>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Welcome, {displayName}
              </h1>
              <p className="mt-1 text-sm text-[#d1d5dc]">
                {placement
                  ? `${placement.company_name}${placement.address ? ` • ${placement.address}` : ''}`
                  : 'No internship placement assigned yet'}
              </p>
            </div>

            {profile?.student_id_number && (
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-right backdrop-blur-sm">
                <p className="text-[11px] uppercase tracking-wider text-[#d1d5dc]">
                  Student Reg No.
                </p>
                <p className="text-sm font-bold text-[#d1d5dc]">
                  {profile.student_id_number}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Student Biodata Card */}
        <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#060b1a]/80 text-[#51a2ff]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-base font-bold text-white">Student Biodata</h2>
            </div>

            <button
              type="button"
              onClick={() => setEditingBio(!editingBio)}
              className="rounded-lg border border-white/10 bg-[#1e2939]/50 px-3 py-1.5 text-xs font-semibold text-[#51a2ff] transition hover:bg-[#1e2939]"
            >
              {editingBio ? 'Cancel' : 'Edit Biodata'}
            </button>
          </div>

          {editingBio ? (
            <form onSubmit={handleSaveBiodata} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-white">
                  Full Name
                </label>
                <input
                  type="text"
                  value={bioForm.full_name}
                  onChange={(e) => setBioForm({ ...bioForm, full_name: e.target.value })}
                  placeholder="e.g., Keith Kamau"
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white">
                  Student Reg No.
                </label>
                <input
                  type="text"
                  value={bioForm.student_id_number}
                  onChange={(e) =>
                    setBioForm({ ...bioForm, student_id_number: e.target.value })
                  }
                  placeholder="e.g., CS/2023/0418"
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white">
                  Major / Program
                </label>
                <input
                  type="text"
                  value={bioForm.major}
                  onChange={(e) => setBioForm({ ...bioForm, major: e.target.value })}
                  placeholder="e.g., BSc. Computer Science"
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white">
                  Year of Study
                </label>
                <select
                  value={bioForm.year_of_study}
                  onChange={(e) => setBioForm({ ...bioForm, year_of_study: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                >
                  <option value="">Select year</option>
                  <option value="1">Year 1</option>
                  <option value="2">Year 2</option>
                  <option value="3">Year 3</option>
                  <option value="4">Year 4</option>
                  <option value="5">Year 5</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white">
                  Semester
                </label>
                <select
                  value={bioForm.semester}
                  onChange={(e) => setBioForm({ ...bioForm, semester: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                >
                  <option value="">Select semester</option>
                  <option value="Semester 1">Semester 1</option>
                  <option value="Semester 2">Semester 2</option>
                  <option value="Semester 3">Semester 3</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingBio}
                  className="w-full rounded-xl bg-[#155dfc] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)] disabled:opacity-50"
                >
                  {savingBio ? 'Saving...' : 'Save Biodata'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-3.5">
                <p className="text-xs font-medium text-[#99a1af]">Student Name</p>
                <p className="mt-1 text-sm font-bold text-white">{displayName}</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-3.5">
                <p className="text-xs font-medium text-[#99a1af]">Major</p>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile?.major || 'Not specified'}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-3.5">
                <p className="text-xs font-medium text-[#99a1af]">Year of Study & Semester</p>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile?.year_of_study ? `Year ${profile.year_of_study}` : 'Year not set'}
                  {profile?.semester ? ` • ${profile.semester}` : ''}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-3.5">
                <p className="text-xs font-medium text-[#99a1af]">Place of Internship</p>
                <p className="mt-1 text-sm font-bold text-white">
                  {placement?.company_name || 'Not assigned yet'}
                </p>
                {placement?.address && (
                  <p className="mt-0.5 text-xs text-[#99a1af]">{placement.address}</p>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-3.5">
                <p className="text-xs font-medium text-[#99a1af]">Department</p>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile?.department_name || 'Not assigned'}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-3.5">
                <p className="text-xs font-medium text-[#99a1af]">University Supervisor</p>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile?.supervisor_name || 'Not assigned'}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Internship Timeline & Duration Summary */}
        <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white">
              Internship Schedule & Progress
            </h2>
            {placement?.duration_days && (
              <span className="rounded-full bg-[#1e2939] px-3 py-1 text-xs font-bold text-[#8ec5ff]">
                {placement.progress_percent}% Completed
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                Start Date
              </p>
              <p className="mt-1.5 text-lg font-bold text-white">
                {formatDate(placement?.start_date)}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                End Date
              </p>
              <p className="mt-1.5 text-lg font-bold text-white">
                {formatDate(placement?.end_date)}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                Duration
              </p>
              <p className="mt-1.5 text-lg font-bold text-[#51a2ff]">
                {placement?.duration_days
                  ? `${placement.duration_weeks} weeks`
                  : 'Not set'}
              </p>
              {placement?.duration_days && (
                <p className="text-xs text-[#99a1af]">
                  {placement.duration_days} total days
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#3b82f6]/35 bg-[#1e2939]/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#51a2ff]">
                Days of Internship
              </p>
              <p className="mt-1.5 text-lg font-bold text-white">
                {placement?.days_elapsed !== null && placement?.days_elapsed !== undefined
                  ? `Day ${placement.days_elapsed} of ${placement.duration_days}`
                  : `${recentAttendance.length} logged`}
              </p>
              <p className="text-xs text-[#d1d5dc]">
                {placement?.days_remaining !== null && placement?.days_remaining !== undefined
                  ? `${placement.days_remaining} days left • ${recentAttendance.length} attended`
                  : `${recentAttendance.length} attendance days recorded`}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          {placement?.duration_days && (
            <div className="mt-5">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1e2939]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#155dfc] via-[#3b82f6] to-[#05df72] transition-all duration-500"
                  style={{ width: `${placement.progress_percent}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-[#99a1af]">
                <span>Started {formatDate(placement.start_date)}</span>
                <span>Ends {formatDate(placement.end_date)}</span>
              </div>
            </div>
          )}
        </section>

        {/* Bottom 2-Column Workspace: GPS Clock In/Out + Recent Attendance */}
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <ClockInOut onStatusChange={fetchAttendance} />
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm lg:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Recent Attendance</h2>
              <span className="rounded-full bg-[#060b1a]/80 px-2.5 py-0.5 text-xs font-semibold text-[#51a2ff]">
                {recentAttendance.length} records
              </span>
            </div>

            {loading ? (
              <p className="text-sm text-[#99a1af]">Loading attendance...</p>
            ) : recentAttendance.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#060b1a]/80 p-6 text-center text-sm text-[#99a1af]">
                No attendance records yet. Use <strong>Clock In</strong> on the left to log your first day.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#99a1af]">
                      <th className="pb-2.5">Date</th>
                      <th className="pb-2.5">Status</th>
                      <th className="pb-2.5">Hours</th>
                      <th className="pb-2.5 text-right">GPS Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAttendance.map((record) => (
                      <tr
                        key={record.id}
                        className="border-b border-white/10 last:border-0"
                      >
                        <td className="py-3 font-medium text-white">
                          {formatDate(record.date)}
                        </td>
                        <td className="py-3 text-[#8ec5ff]">{record.status}</td>
                        <td className="py-3 text-[#8ec5ff]">
                          {record.hours_worked !== null ? `${record.hours_worked}h` : 'In progress'}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              record.is_verified
                                ? 'border border-[#05df72]/35 bg-[#05df72]/15 text-[#05df72]'
                                : 'border border-white/10 bg-[#1e2939] text-[#99a1af]'
                            }`}
                          >
                            {record.is_verified
                              ? `Verified (${record.distance_m}m)`
                              : 'Unverified'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}

export default StudentDashboard;
