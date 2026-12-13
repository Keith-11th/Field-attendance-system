import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PortalLayout from './PortalLayout';
import API from '../api';

interface LecturerProfile {
  username: string;
  email: string;
  role: string;
  full_name: string;
  staff_id: string;
  academic_title: string;
  office_location: string;
  phone_number: string;
  department_name: string | null;
}

interface SupervisedStudent {
  id: number;
  username: string;
  full_name: string;
  student_id_number: string;
  major: string;
  year_of_study: number | null;
  semester: string;
  email: string;
  department: string | null;
  placement_company: string | null;
  placement_progress: number | null;
  days_elapsed: number | null;
  duration_days: number | null;
  attendance_count: number;
  verified_count: number;
  pending_logbooks: number;
  approved_logbooks: number;
  total_logbooks: number;
  logbook_status: string;
}

type FilterMode = 'all' | 'pending' | 'at_risk' | 'up_to_date';

function LecturerDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = searchParams.get('section') || 'overview';

  const [profile, setProfile] = useState<LecturerProfile | null>(null);
  const [students, setStudents] = useState<SupervisedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  // Edit Lecturer Biodata
  const [editingBio, setEditingBio] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [bioMessage, setBioMessage] = useState('');
  const [bioForm, setBioForm] = useState({
    full_name: '',
    staff_id: '',
    academic_title: '',
    office_location: '',
    phone_number: '',
  });

  // Broadcast Announcement
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annFeedback, setAnnFeedback] = useState('');

  const role = localStorage.getItem('user_role');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [profileRes, studentsRes] = await Promise.all([
          API.get<LecturerProfile>('me/'),
          API.get<SupervisedStudent[]>('lecturer/students/'),
        ]);
        setProfile(profileRes.data);
        setBioForm({
          full_name: profileRes.data.full_name || '',
          staff_id: profileRes.data.staff_id || '',
          academic_title: profileRes.data.academic_title || '',
          office_location: profileRes.data.office_location || '',
          phone_number: profileRes.data.phone_number || '',
        });
        setStudents(studentsRes.data);
      } catch (err) {
        console.error('Error loading lecturer dashboard:', err);
        setError('Could not load supervision dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  async function handleSaveBiodata(e: React.FormEvent) {
    e.preventDefault();
    setSavingBio(true);
    setBioMessage('');
    try {
      const response = await API.patch<LecturerProfile>('me/', {
        full_name: bioForm.full_name.trim(),
        staff_id: bioForm.staff_id.trim(),
        academic_title: bioForm.academic_title.trim(),
        office_location: bioForm.office_location.trim(),
        phone_number: bioForm.phone_number.trim(),
      });
      setProfile(response.data);
      setEditingBio(false);
      setBioMessage('Your biodata has been saved.');
    } catch (err) {
      console.error('Error updating lecturer profile:', err);
      setBioMessage('Failed to update biodata.');
    } finally {
      setSavingBio(false);
    }
  }

  async function handleBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    setPostingAnn(true);
    setAnnFeedback('');
    try {
      await API.post('announcements/', {
        title: annTitle.trim(),
        message: annMessage.trim(),
      });
      setAnnTitle('');
      setAnnMessage('');
      setAnnFeedback('Announcement published to all students!');
    } catch (err) {
      console.error('Error posting announcement:', err);
      setAnnFeedback('Failed to publish announcement.');
    } finally {
      setPostingAnn(false);
    }
  }

  const metrics = useMemo(() => {
    const totalStudents = students.length;
    const totalPending = students.reduce((sum, s) => sum + s.pending_logbooks, 0);
    const totalAtt = students.reduce((sum, s) => sum + s.attendance_count, 0);
    const totalVerified = students.reduce((sum, s) => sum + s.verified_count, 0);
    const verificationRate =
      totalAtt > 0 ? Math.round((totalVerified / totalAtt) * 100) : 0;
    const atRiskCount = students.filter(
      (s) => s.attendance_count === 0 || !s.placement_company
    ).length;

    return { totalStudents, totalPending, verificationRate, atRiskCount };
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        (s.student_id_number || '').toLowerCase().includes(q) ||
        (s.placement_company || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filterMode === 'pending') return s.pending_logbooks > 0;
      if (filterMode === 'at_risk')
        return s.attendance_count === 0 || !s.placement_company;
      if (filterMode === 'up_to_date')
        return s.pending_logbooks === 0 && s.attendance_count > 0;
      return true;
    });
  }, [students, searchQuery, filterMode]);

  function handleExportCSV() {
    const headers = [
      'Student Name',
      'Reg No',
      'Major',
      'Department',
      'Placement Company',
      'Attendance Days',
      'GPS Verified Days',
      'Approved Logbooks',
      'Pending Logbooks',
      'Logbook Status',
    ];

    const rows = filteredStudents.map((s) => [
      s.full_name,
      s.student_id_number || '',
      s.major || '',
      s.department || '',
      s.placement_company || 'Unassigned',
      String(s.attendance_count),
      String(s.verified_count),
      String(s.approved_logbooks),
      String(s.pending_logbooks),
      s.logbook_status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `supervision-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const displayName =
    profile?.full_name || profile?.username || localStorage.getItem('username') || 'Supervisor';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const pageTitles: Record<string, string> = {
    overview: 'Supervision Overview',
    profile: 'My Biodata & Department',
    students: role === 'coordinator' ? 'All Student Records' : 'Assigned Students',
    broadcast: 'Send Announcement',
  };

  return (
    <PortalLayout pageTitle={pageTitles[activeSection] || 'Supervision Dashboard'}>
      <div className="space-y-6">
        {error && (
          <div className="rounded-xl border border-[#3b82f6]/40 bg-[#060b1a]/80 p-4 text-sm text-[#51a2ff]">
            {error}
          </div>
        )}

        {/* SECTION 1: CLEAN OVERVIEW & QUICK JUMP */}
        {activeSection === 'overview' && (
          <>
            <section className="rounded-2xl bg-gradient-to-r from-[#0a1020]/95 via-[#101828]/95 to-[#0b1b3a]/95 border border-white/10 p-6 text-white shadow-md">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#155dfc]/20 px-3 py-0.5 text-xs font-semibold text-[#d1d5dc]">
                {profile?.department_name || 'Faculty Supervision'}
              </span>
              <h2 className="mt-2 text-2xl font-extrabold">{displayName}</h2>
              <p className="mt-1 text-sm text-[#d1d5dc]">
                {profile?.academic_title || 'University Supervisor'} — choose any card below or use the left menu to access what you need.
              </p>
            </section>

            {/* 4 Clear KPI Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                  Assigned Students
                </p>
                <p className="mt-2 text-3xl font-extrabold text-white">
                  {metrics.totalStudents}
                </p>
              </div>

              <div
                className={`rounded-2xl border p-5 shadow-sm ${
                  metrics.totalPending > 0
                    ? 'border-[#3b82f6]/40 bg-[#155dfc]/10'
                    : 'border-white/10 bg-white'
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#51a2ff]">
                  Pending Reviews
                </p>
                <p className="mt-2 text-3xl font-extrabold text-white">
                  {metrics.totalPending}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                  GPS Verified Rate
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#05df72]">
                  {metrics.verificationRate}%
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                  Attention Needed
                </p>
                <p className="mt-2 text-3xl font-extrabold text-white">
                  {metrics.atRiskCount}
                </p>
              </div>
            </div>

            {/* Big, Simple Quick-Access Cards */}
            <section className="grid gap-4 md:grid-cols-3">
              <button
                type="button"
                onClick={() => setSearchParams({ section: 'profile' })}
                className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
              >
                <span className="inline-block rounded-lg bg-[#060b1a]/80 px-2.5 py-1 text-xs font-bold text-[#51a2ff]">
                  My Profile
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">
                  My Biodata & Department
                </h3>
                <p className="mt-1 text-sm text-[#d1d5dc]">
                  View or update your name, Staff ID, office location, and contact details.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSearchParams({ section: 'students' })}
                className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
              >
                <span className="inline-block rounded-lg bg-[#1e2939] px-2.5 py-1 text-xs font-bold text-[#8ec5ff]">
                  {metrics.totalStudents} Students
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">
                  Assigned Student Records
                </h3>
                <p className="mt-1 text-sm text-[#d1d5dc]">
                  Check attendance, approve weekly logbooks, and export CSV reports.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSearchParams({ section: 'broadcast' })}
                className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
              >
                <span className="inline-block rounded-lg bg-[#060b1a]/80 px-2.5 py-1 text-xs font-bold text-[#51a2ff]">
                  Communication
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">
                  Send Announcement
                </h3>
                <p className="mt-1 text-sm text-[#d1d5dc]">
                  Notify students about site visit dates or logbook submission reminders.
                </p>
              </button>
            </section>
          </>
        )}

        {/* SECTION 2: DEDICATED LECTURER BIODATA & DEPARTMENT */}
        {activeSection === 'profile' && (
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md shadow-sm">
            <div className="bg-gradient-to-r from-[#0a1020] to-[#11224d] border-b border-white/10 px-6 py-6 text-white">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#155dfc] text-lg font-extrabold text-white shadow">
                    {initials || 'DR'}
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-white">{displayName}</h2>
                    <p className="text-sm text-[#d1d5dc]">
                      {profile?.academic_title || 'University Supervisor'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingBio(!editingBio);
                    setBioMessage('');
                  }}
                  className="rounded-xl bg-[#155dfc] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
                >
                  {editingBio ? 'Cancel Editing' : 'Edit My Biodata'}
                </button>
              </div>
            </div>

            <div className="p-6">
              {bioMessage && (
                <div className="mb-4 rounded-xl border border-white/10 bg-[#060b1a]/80 p-3 text-sm font-medium text-white">
                  {bioMessage}
                </div>
              )}

              {editingBio ? (
                <form onSubmit={handleSaveBiodata} className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={bioForm.full_name}
                      onChange={(e) => setBioForm({ ...bioForm, full_name: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      Staff ID
                    </label>
                    <input
                      type="text"
                      value={bioForm.staff_id}
                      onChange={(e) => setBioForm({ ...bioForm, staff_id: e.target.value })}
                      className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      Academic Title / Specialization
                    </label>
                    <input
                      type="text"
                      value={bioForm.academic_title}
                      onChange={(e) =>
                        setBioForm({ ...bioForm, academic_title: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      Office Location
                    </label>
                    <input
                      type="text"
                      value={bioForm.office_location}
                      onChange={(e) =>
                        setBioForm({ ...bioForm, office_location: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-white">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={bioForm.phone_number}
                      onChange={(e) =>
                        setBioForm({ ...bioForm, phone_number: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={savingBio}
                      className="w-full rounded-xl bg-[#155dfc] py-2.5 text-sm font-semibold text-white hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)] disabled:opacity-50"
                    >
                      {savingBio ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                    <p className="text-xs font-medium text-[#99a1af]">Full Name</p>
                    <p className="mt-1 text-base font-bold text-white">{displayName}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                    <p className="text-xs font-medium text-[#99a1af]">Department</p>
                    <p className="mt-1 text-base font-bold text-white">
                      {profile?.department_name || 'Not assigned'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                    <p className="text-xs font-medium text-[#99a1af]">Staff ID</p>
                    <p className="mt-1 text-base font-bold text-white">
                      {profile?.staff_id || 'Not set'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                    <p className="text-xs font-medium text-[#99a1af]">Office Location</p>
                    <p className="mt-1 text-base font-bold text-white">
                      {profile?.office_location || 'Not specified'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                    <p className="text-xs font-medium text-[#99a1af]">Email Address</p>
                    <p className="mt-1 text-base font-bold text-white">
                      {profile?.email || 'Not set'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                    <p className="text-xs font-medium text-[#99a1af]">Phone Number</p>
                    <p className="mt-1 text-base font-bold text-white">
                      {profile?.phone_number || 'Not set'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 3: DEDICATED ASSIGNED STUDENTS TABLE */}
        {activeSection === 'students' && (
          <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {role === 'coordinator' ? 'All Student Records' : 'Assigned Student Records'}
                </h2>
                <p className="text-sm text-[#99a1af]">
                  Select any student to view their attendance, reports, and review weekly logbooks.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#1e2939]/60 px-4 py-2 text-xs font-semibold text-[#8ec5ff] transition hover:bg-[#1e2939] disabled:opacity-50"
              >
                Export CSV Report
              </button>
            </div>

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Search by student name, Reg No., or workplace..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full max-w-sm rounded-xl border border-white/10 bg-[#060b1a]/80 px-4 py-2.5 text-sm text-white placeholder-[#6a7282] focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
              />

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'pending', label: 'Pending Review' },
                    { id: 'at_risk', label: 'Attention Needed' },
                    { id: 'up_to_date', label: 'Up to Date' },
                  ] as { id: FilterMode; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterMode(tab.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      filterMode === tab.id
                        ? 'bg-[#155dfc] text-white'
                        : 'border border-white/10 bg-[#101828]/85 backdrop-blur-md text-[#d1d5dc] hover:bg-[#060b1a]/80'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p className="text-sm text-[#99a1af]">Loading student records...</p>
            ) : filteredStudents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#060b1a]/80 p-8 text-center text-sm text-[#99a1af]">
                No student records match your current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#99a1af]">
                      <th className="pb-3">Student</th>
                      <th className="pb-3">Place of Internship</th>
                      <th className="pb-3">Attendance</th>
                      <th className="pb-3">Logbook Status</th>
                      <th className="pb-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student) => (
                      <tr
                        key={student.id}
                        className="border-b border-white/10 transition hover:bg-[#060b1a]/80 last:border-0"
                      >
                        <td className="py-3.5 pr-4">
                          <p className="font-bold text-white">{student.full_name}</p>
                          <p className="text-xs text-[#99a1af]">
                            {student.student_id_number || `@${student.username}`}
                            {student.major ? ` • ${student.major}` : ''}
                          </p>
                        </td>

                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-white">
                            {student.placement_company || 'Not assigned'}
                          </p>
                          {student.duration_days ? (
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#1e2939]">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#155dfc] to-[#51a2ff]"
                                  style={{ width: `${student.placement_progress ?? 0}%` }}
                                />
                              </div>
                              <span className="text-[11px] text-[#99a1af]">
                                Day {student.days_elapsed}/{student.duration_days}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-[#51a2ff]">No dates set</span>
                          )}
                        </td>

                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-white">
                            {student.attendance_count} days
                          </p>
                          <p className="text-xs text-[#99a1af]">
                            {student.verified_count} GPS verified
                          </p>
                        </td>

                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              student.pending_logbooks > 0
                                ? 'bg-[#1e2939] text-[#8ec5ff]'
                                : student.total_logbooks > 0
                                ? 'bg-[#1e2939] text-[#8ec5ff]'
                                : 'border border-white/10 bg-[#101828]/85 backdrop-blur-md text-[#99a1af]'
                            }`}
                          >
                            {student.logbook_status}
                          </span>
                        </td>

                        <td className="py-3.5 text-right">
                          <Link
                            to={`/lecturer/student/${student.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#155dfc] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
                          >
                            Inspect →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* SECTION 4: DEDICATED SEND ANNOUNCEMENT */}
        {activeSection === 'broadcast' && (
          <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
            <h2 className="text-xl font-bold text-white">
              Send Announcement to Students
            </h2>
            <p className="mt-1 text-sm text-[#99a1af]">
              Post site visit schedules, reminders, or important notices.
            </p>

            {annFeedback && (
              <div className="mt-4 rounded-xl border border-white/10 bg-[#060b1a]/80 p-3 text-sm font-semibold text-white">
                {annFeedback}
              </div>
            )}

            <form onSubmit={handleBroadcast} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  Title
                </label>
                <input
                  type="text"
                  placeholder="e.g., Site Visit Next Monday"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-4 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-white">
                  Message
                </label>
                <textarea
                  placeholder="Write your announcement clearly for students..."
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  rows={4}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-4 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={postingAnn}
                className="rounded-xl bg-[#155dfc] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)] disabled:opacity-50"
              >
                {postingAnn ? 'Publishing...' : 'Publish Announcement'}
              </button>
            </form>
          </section>
        )}
      </div>
    </PortalLayout>
  );
}

export default LecturerDashboard;
