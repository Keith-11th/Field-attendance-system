import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PortalLayout from './PortalLayout';
import API from '../api';

interface CoordinatorProfile {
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

interface AnnouncementItem {
  id: number;
  title: string;
  message: string;
  created_by_name: string;
  created_at: string;
}

interface OverviewResponse {
  stats: {
    total_students: number;
    total_supervisors: number;
    active_placements: number;
    pending_logbooks: number;
  };
  departments: { id: number; name: string; students: number; supervisors: number }[];
  students: {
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
    supervisor_id: number | null;
    supervisor_name: string | null;
  }[];
  lecturers: {
    id: number;
    username: string;
    full_name: string;
    email: string;
    department: string | null;
  }[];
  recent_announcements: AnnouncementItem[];
}

type AssignmentFilter = 'all' | 'unassigned' | 'assigned';

function CoordinatorDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = searchParams.get('section') || 'overview';

  const [profile, setProfile] = useState<CoordinatorProfile | null>(null);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Department form
  const [newDeptName, setNewDeptName] = useState('');

  // Search & Filter for students
  const [searchQuery, setSearchQuery] = useState('');
  const [assignFilter, setAssignFilter] = useState<AssignmentFilter>('all');

  // Coordinator Biodata edit
  const [editingBio, setEditingBio] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [bioForm, setBioForm] = useState({
    full_name: '',
    staff_id: '',
    academic_title: '',
    office_location: '',
    phone_number: '',
  });

  // News / Announcement Notification Banner & Composer
  const [showAllNews, setShowAllNews] = useState(false);
  const [dismissedNewsId, setDismissedNewsId] = useState<number | null>(null);
  const [showNewsComposer, setShowNewsComposer] = useState(false);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsMessage, setNewsMessage] = useState('');
  const [postingNews, setPostingNews] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [profileRes, overviewRes] = await Promise.all([
        API.get<CoordinatorProfile>('me/'),
        API.get<OverviewResponse>('coordinator/overview/'),
      ]);
      setProfile(profileRes.data);
      setBioForm({
        full_name: profileRes.data.full_name || '',
        staff_id: profileRes.data.staff_id || '',
        academic_title: profileRes.data.academic_title || '',
        office_location: profileRes.data.office_location || '',
        phone_number: profileRes.data.phone_number || '',
      });
      setData(overviewRes.data);
    } catch (err) {
      console.error('Error fetching coordinator overview:', err);
      setFeedback('Could not load coordinator overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleSaveBiodata(e: React.FormEvent) {
    e.preventDefault();
    setSavingBio(true);
    setFeedback('');
    try {
      const response = await API.patch<CoordinatorProfile>('me/', {
        full_name: bioForm.full_name.trim(),
        staff_id: bioForm.staff_id.trim(),
        academic_title: bioForm.academic_title.trim(),
        office_location: bioForm.office_location.trim(),
        phone_number: bioForm.phone_number.trim(),
      });
      setProfile(response.data);
      setEditingBio(false);
      setFeedback('Coordinator biodata updated.');
    } catch (err) {
      console.error('Error updating coordinator biodata:', err);
      setFeedback('Failed to update coordinator biodata.');
    } finally {
      setSavingBio(false);
    }
  }

  async function handleAssignSupervisor(studentId: number, supervisorId: string) {
    setFeedback('');
    try {
      await API.post('coordinator/assign-supervisor/', {
        student_id: studentId,
        supervisor_id: supervisorId ? Number(supervisorId) : null,
      });
      setFeedback('Supervisor assignment updated.');
      fetchAll();
    } catch (err) {
      console.error('Error assigning supervisor:', err);
      setFeedback('Failed to update supervisor.');
    }
  }

  async function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setFeedback('');
    try {
      await API.post('coordinator/departments/', { name: newDeptName.trim() });
      setNewDeptName('');
      setFeedback('Department created.');
      fetchAll();
    } catch (err) {
      console.error('Error creating department:', err);
      setFeedback('Could not create department (it may already exist).');
    }
  }

  async function handlePublishNews(e: React.FormEvent) {
    e.preventDefault();
    if (!newsTitle.trim() || !newsMessage.trim()) return;
    setPostingNews(true);
    setFeedback('');
    try {
      await API.post('announcements/', {
        title: newsTitle.trim(),
        message: newsMessage.trim(),
      });
      setNewsTitle('');
      setNewsMessage('');
      setShowNewsComposer(false);
      setDismissedNewsId(null);
      setFeedback('News / announcement published! Notification updated.');
      fetchAll();
    } catch (err) {
      console.error('Error publishing announcement:', err);
      setFeedback('Failed to publish announcement.');
    } finally {
      setPostingNews(false);
    }
  }

  const filteredStudents = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.students.filter((s) => {
      const matchesQuery =
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        (s.student_id_number || '').toLowerCase().includes(q) ||
        (s.major || '').toLowerCase().includes(q) ||
        (s.placement_company || '').toLowerCase().includes(q);

      if (!matchesQuery) return false;
      if (assignFilter === 'unassigned') return !s.supervisor_id;
      if (assignFilter === 'assigned') return Boolean(s.supervisor_id);
      return true;
    });
  }, [data, searchQuery, assignFilter]);

  function handleExportCSV() {
    const headers = [
      'Student Name',
      'Reg No',
      'Course / Major',
      'Year',
      'Semester',
      'Department',
      'Place of Internship',
      'Assigned Supervisor',
    ];

    const rows = filteredStudents.map((s) => [
      s.full_name,
      s.student_id_number || '',
      s.major || '',
      s.year_of_study ? `Year ${s.year_of_study}` : '',
      s.semester || '',
      s.department || '',
      s.placement_company || 'Unassigned',
      s.supervisor_name || 'Unassigned',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `coordinator-students-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const latestNews = data?.recent_announcements?.[0] ?? null;
  const showNotificationBanner = latestNews && dismissedNewsId !== latestNews.id;

  const displayName =
    profile?.full_name || profile?.username || localStorage.getItem('username') || 'Coordinator';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const pageTitles: Record<string, string> = {
    overview: 'Coordinator Overview',
    profile: 'My Biodata',
    departments: 'Departments',
    students: 'Students & Supervisor Assignment',
  };

  return (
    <PortalLayout pageTitle={pageTitles[activeSection] || 'Coordinator Overview'}>
      <div className="space-y-6">
        {/* Live News / Announcement Notification Banner (always visible when news exists on overview) */}
        {activeSection === 'overview' && showNotificationBanner && (
          <section className="overflow-hidden rounded-2xl border border-[#3b82f6]/40 bg-[#101828]/85 backdrop-blur-md shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 bg-[#1e2939]/60 px-5 py-4">
              <div className="flex items-start gap-3">
                <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#155dfc] text-white shadow-sm">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#155dfc] ring-2 ring-white" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-abyss px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d1d5dc]">
                      Latest Announcement
                    </span>
                    <span className="text-xs text-[#99a1af]">
                      {new Date(latestNews.created_at).toLocaleDateString()} • by{' '}
                      {latestNews.created_by_name}
                    </span>
                  </div>
                  <h2 className="mt-1 text-sm font-bold text-white">
                    {latestNews.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8ec5ff]">
                    {latestNews.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {data && data.recent_announcements.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllNews(!showAllNews)}
                    className="rounded-lg border border-white/10 bg-[#101828]/85 backdrop-blur-md px-3 py-1.5 text-xs font-semibold text-[#8ec5ff] hover:bg-[#060b1a]/80"
                  >
                    {showAllNews
                      ? 'Hide Earlier'
                      : `All News (${data.recent_announcements.length})`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNewsComposer(!showNewsComposer)}
                  className="rounded-lg bg-[#155dfc] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
                >
                  + Post News
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedNewsId(latestNews.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg px-2 py-1.5 text-xs font-bold text-ink-muted hover:bg-[#1e2939] hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>

            {showAllNews && data && data.recent_announcements.length > 1 && (
              <div className="divide-y divide-white/10 border-t border-white/10 bg-[#101828]/85 backdrop-blur-md px-5 py-3">
                {data.recent_announcements.slice(1).map((item) => (
                  <div key={item.id} className="py-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{item.title}</span>
                      <span className="text-ink-muted">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#d1d5dc]">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {showNewsComposer && (
          <form
            onSubmit={handlePublishNews}
            className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">
                Broadcast News / Announcement
              </h2>
              <button
                type="button"
                onClick={() => setShowNewsComposer(false)}
                className="text-xs font-semibold text-[#51a2ff] hover:underline"
              >
                Close
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Headline (e.g., Final Assessment Schedule Released)"
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
              />
              <textarea
                placeholder="Write the announcement details..."
                value={newsMessage}
                onChange={(e) => setNewsMessage(e.target.value)}
                rows={2}
                required
                className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingNews}
                  className="rounded-xl bg-[#155dfc] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)] disabled:opacity-50"
                >
                  {postingNews ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </div>
          </form>
        )}

        {feedback && (
          <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 px-4 py-3 text-sm font-medium text-white">
            {feedback}
          </div>
        )}

        {loading || !data ? (
          <p className="text-sm text-[#99a1af]">Loading coordinator dashboard...</p>
        ) : (
          <>
            {/* SECTION 1: CLEAN OVERVIEW & QUICK ACCESS */}
            {activeSection === 'overview' && (
              <>
                <section className="rounded-2xl bg-gradient-to-r from-[#0a1020]/95 via-[#101828]/95 to-[#0b1b3a]/95 border border-white/10 p-6 text-white shadow-md">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#155dfc]/20 px-3 py-0.5 text-xs font-semibold text-[#d1d5dc]">
                    {profile?.department_name || 'Faculty Administration'}
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold">{displayName}</h2>
                  <p className="mt-1 text-sm text-[#d1d5dc]">
                    {profile?.academic_title || 'Faculty Internship Coordinator'} — use the simple cards below or the left dropdown menu to jump straight to any task.
                  </p>
                </section>

                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                      Total Students
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-white">
                      {data.stats.total_students}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                      Total Supervisors
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-[#51a2ff]">
                      {data.stats.total_supervisors}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                      Active Placements
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-[#05df72]">
                      {data.stats.active_placements}
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl border p-5 shadow-sm ${
                      data.stats.pending_logbooks > 0
                        ? 'border-[#3b82f6]/40 bg-[#155dfc]/10'
                        : 'border-white/10 bg-white'
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#51a2ff]">
                      Pending Logbooks
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-white">
                      {data.stats.pending_logbooks}
                    </p>
                  </div>
                </div>

                {/* Big, Simple Quick-Access Cards */}
                <section className="grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSearchParams({ section: 'profile' })}
                    className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
                  >
                    <span className="inline-block rounded-lg bg-[#060b1a]/80 px-2.5 py-1 text-xs font-bold text-[#51a2ff]">
                      My Profile
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                      My Biodata & Details
                    </h3>
                    <p className="mt-1 text-sm text-[#d1d5dc]">
                      View or edit your personal information, Staff ID, office, and contact details.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSearchParams({ section: 'departments' })}
                    className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
                  >
                    <span className="inline-block rounded-lg bg-[#060b1a]/80 px-2.5 py-1 text-xs font-bold text-[#51a2ff]">
                      {data.departments.length} Departments
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                      Manage Departments
                    </h3>
                    <p className="mt-1 text-sm text-[#d1d5dc]">
                      See student & supervisor counts per department and add new departments.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSearchParams({ section: 'students' })}
                    className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
                  >
                    <span className="inline-block rounded-lg bg-[#1e2939] px-2.5 py-1 text-xs font-bold text-[#8ec5ff]">
                      {data.students.filter((s) => !s.supervisor_id).length} Unassigned
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                      Students & Supervisor Assignment
                    </h3>
                    <p className="mt-1 text-sm text-[#d1d5dc]">
                      Search students by course or name, assign lecturers, and export CSV lists.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowNewsComposer(true)}
                    className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 text-left shadow-sm transition hover:border-[#3b82f6]/60 hover:shadow-md"
                  >
                    <span className="inline-block rounded-lg bg-[#1e2939] px-2.5 py-1 text-xs font-bold text-[#8ec5ff]">
                      Announcements
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                      Post News or Notice
                    </h3>
                    <p className="mt-1 text-sm text-[#d1d5dc]">
                      Publish an update that immediately notifies users on the dashboard.
                    </p>
                  </button>
                </section>
              </>
            )}

            {/* SECTION 2: DEDICATED COORDINATOR BIODATA */}
            {activeSection === 'profile' && (
              <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md shadow-sm">
                <div className="bg-gradient-to-r from-[#0a1020] to-[#11224d] border-b border-white/10 px-6 py-6 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#155dfc] text-lg font-extrabold text-white shadow">
                        {initials || 'CO'}
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold text-white">{displayName}</h2>
                        <p className="text-sm text-[#d1d5dc]">
                          {profile?.academic_title || 'Faculty Internship Coordinator'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingBio(!editingBio)}
                      className="rounded-xl bg-[#155dfc] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
                    >
                      {editingBio ? 'Cancel Editing' : 'Edit My Biodata'}
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {editingBio ? (
                    <form onSubmit={handleSaveBiodata} className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-white">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={bioForm.full_name}
                          onChange={(e) =>
                            setBioForm({ ...bioForm, full_name: e.target.value })
                          }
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
                          onChange={(e) =>
                            setBioForm({ ...bioForm, staff_id: e.target.value })
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-white">
                          Title / Position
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
                        <p className="mt-1 text-base font-bold text-white">
                          {displayName}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                        <p className="text-xs font-medium text-[#99a1af]">Department</p>
                        <p className="mt-1 text-base font-bold text-white">
                          {profile?.department_name || 'Faculty-Wide'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                        <p className="text-xs font-medium text-[#99a1af]">Staff ID</p>
                        <p className="mt-1 text-base font-bold text-white">
                          {profile?.staff_id || 'Not set'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                        <p className="text-xs font-medium text-[#99a1af]">
                          Office Location
                        </p>
                        <p className="mt-1 text-base font-bold text-white">
                          {profile?.office_location || 'Not specified'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                        <p className="text-xs font-medium text-[#99a1af]">Email</p>
                        <p className="mt-1 text-base font-bold text-white">
                          {profile?.email || 'Not set'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#060b1a]/80 p-4">
                        <p className="text-xs font-medium text-[#99a1af]">Phone</p>
                        <p className="mt-1 text-base font-bold text-white">
                          {profile?.phone_number || 'Not set'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* SECTION 3: DEDICATED DEPARTMENTS PAGE */}
            {activeSection === 'departments' && (
              <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white">Departments</h2>
                    <p className="text-sm text-[#99a1af]">
                      View student and supervisor distribution or add a new department.
                    </p>
                  </div>
                  <form onSubmit={handleCreateDepartment} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="New department name..."
                      value={newDeptName}
                      onChange={(e) => setNewDeptName(e.target.value)}
                      className="rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#155dfc] px-4 py-2 text-sm font-semibold text-white hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)]"
                    >
                      + Add Department
                    </button>
                  </form>
                </div>

                {data.departments.length === 0 ? (
                  <p className="text-sm text-[#99a1af]">No departments yet.</p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#99a1af]">
                        <th className="pb-3">Department Name</th>
                        <th className="pb-3">Students</th>
                        <th className="pb-3">Supervisors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.departments.map((dept) => (
                        <tr
                          key={dept.id}
                          className="border-b border-white/10 last:border-0"
                        >
                          <td className="py-3.5 font-bold text-white">{dept.name}</td>
                          <td className="py-3.5 text-[#8ec5ff]">{dept.students}</td>
                          <td className="py-3.5 text-[#8ec5ff]">{dept.supervisors}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            )}

            {/* SECTION 4: DEDICATED STUDENTS & SUPERVISOR ASSIGNMENT */}
            {activeSection === 'students' && (
              <section className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Students & Supervisor Assignment
                    </h2>
                    <p className="text-sm text-[#99a1af]">
                      Search students, assign lecturers using the dropdown, or export the directory.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCSV}
                    disabled={filteredStudents.length === 0}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#1e2939]/60 px-4 py-2 text-xs font-semibold text-[#8ec5ff] transition hover:bg-[#1e2939] disabled:opacity-50"
                  >
                    Export Directory CSV
                  </button>
                </div>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    placeholder="Search by student name, course, Reg No., or workplace..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full max-w-sm rounded-xl border border-white/10 bg-[#060b1a]/80 px-4 py-2.5 text-sm text-white placeholder-[#6a7282] focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
                  />

                  <div className="flex gap-2">
                    {(
                      [
                        { id: 'all', label: `All (${data.students.length})` },
                        {
                          id: 'unassigned',
                          label: `Unassigned (${data.students.filter((s) => !s.supervisor_id).length})`,
                        },
                        {
                          id: 'assigned',
                          label: `Assigned (${data.students.filter((s) => s.supervisor_id).length})`,
                        },
                      ] as { id: AssignmentFilter; label: string }[]
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAssignFilter(tab.id)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                          assignFilter === tab.id
                            ? 'bg-[#155dfc] text-white'
                            : 'border border-white/10 bg-[#101828]/85 backdrop-blur-md text-[#d1d5dc] hover:bg-[#060b1a]/80'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredStudents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 bg-[#060b1a]/80 p-8 text-center text-sm text-[#99a1af]">
                    No students match your search filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#99a1af]">
                          <th className="pb-3">Student</th>
                          <th className="pb-3">Course / Program</th>
                          <th className="pb-3">Place of Internship</th>
                          <th className="pb-3">Assigned Supervisor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map((student) => (
                          <tr
                            key={student.id}
                            className="border-b border-white/10 transition hover:bg-[#060b1a]/80 last:border-0"
                          >
                            <td className="py-3.5 pr-4">
                              <Link
                                to={`/lecturer/student/${student.id}`}
                                className="font-bold text-white hover:text-[#51a2ff] hover:underline"
                              >
                                {student.full_name}
                              </Link>
                              <p className="text-xs text-[#99a1af]">
                                {student.student_id_number || `@${student.username}`}
                              </p>
                            </td>

                            <td className="py-3.5 pr-4">
                              <p className="font-medium text-white">
                                {student.major || 'Not specified'}
                              </p>
                              <p className="text-xs text-[#99a1af]">
                                {student.department || 'No dept'}
                                {student.year_of_study ? ` • Year ${student.year_of_study}` : ''}
                                {student.semester ? ` (${student.semester})` : ''}
                              </p>
                            </td>

                            <td className="py-3.5 pr-4 text-[#8ec5ff]">
                              {student.placement_company || (
                                <span className="text-xs font-medium text-[#51a2ff]">
                                  Not assigned
                                </span>
                              )}
                            </td>

                            <td className="py-3.5">
                              <select
                                value={student.supervisor_id ?? ''}
                                onChange={(e) =>
                                  handleAssignSupervisor(student.id, e.target.value)
                                }
                                className={`rounded-xl border px-3 py-2 text-xs font-semibold focus:border-[#3b82f6] focus:outline-none ${
                                  student.supervisor_id
                                    ? 'border-white/10 bg-[#060b1a]/80 text-white'
                                    : 'border-[#3b82f6]/40 bg-[#060b1a]/80 text-[#51a2ff]'
                                }`}
                              >
                                <option value="">-- Unassigned --</option>
                                {data.lecturers.map((lec) => (
                                  <option key={lec.id} value={lec.id}>
                                    {lec.full_name}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </PortalLayout>
  );
}

export default CoordinatorDashboard;
