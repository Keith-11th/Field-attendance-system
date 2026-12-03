import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthStorage } from '../api';

interface PortalLayoutProps {
  children: ReactNode;
  pageTitle?: string;
}

interface MenuGroup {
  id: string;
  label: string;
  items: { to: string; label: string }[];
}

const ENCOURAGEMENT_NOTES: Record<string, string[]> = {
  student: [
    'Every day on-site builds the professional you are becoming. Stay curious, ask questions, and log your wins!',
    'Small daily progress adds up to big career milestones. Keep showing up and documenting your journey!',
    'Your field attachment is your launchpad — turn every challenge into a skill you can showcase in your defense.',
  ],
  lecturer: [
    'Your mentorship bridges the classroom and the real world. Thank you for guiding the next generation of leaders!',
    'A few minutes of constructive feedback today can inspire a student’s entire career path.',
    'Great supervisors don’t just grade work — they unlock potential. Keep making an impact!',
  ],
  coordinator: [
    'Great programs run on great leadership. Every connection you organize helps students thrive in the field!',
    'Clear oversight and timely communication keep the entire faculty moving forward together.',
    'Behind every successful attachment cohort is a coordinator keeping the vision alive. Keep going!',
  ],
};

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getMenuGroupsForRole(role: string): MenuGroup[] {
  if (role === 'coordinator') {
    return [
      {
        id: 'profile',
        label: 'My Profile',
        items: [
          { to: '/coordinator/dashboard?section=profile', label: 'My Biodata' },
        ],
      },
      {
        id: 'admin',
        label: 'Administration',
        items: [
          { to: '/coordinator/dashboard', label: 'Overview & Summary' },
          { to: '/coordinator/dashboard?section=departments', label: 'Departments' },
          { to: '/coordinator/dashboard?section=students', label: 'Students & Supervisors' },
          { to: '/lecturer/dashboard?section=students', label: 'Inspect Student Records' },
        ],
      },
      {
        id: 'comms',
        label: 'Communication',
        items: [{ to: '/student/announcements', label: 'News & Announcements' }],
      },
    ];
  }

  if (role === 'lecturer') {
    return [
      {
        id: 'profile',
        label: 'My Profile',
        items: [
          { to: '/lecturer/dashboard?section=profile', label: 'My Biodata & Dept' },
        ],
      },
      {
        id: 'supervision',
        label: 'Supervision',
        items: [
          { to: '/lecturer/dashboard', label: 'Overview & Summary' },
          { to: '/lecturer/dashboard?section=students', label: 'Assigned Students' },
          { to: '/lecturer/dashboard?section=broadcast', label: 'Send Announcement' },
        ],
      },
      {
        id: 'comms',
        label: 'Communication',
        items: [{ to: '/student/announcements', label: 'All Announcements' }],
      },
    ];
  }

  return [
    {
      id: 'attachment',
      label: 'My Attachment',
      items: [
        { to: '/student/dashboard', label: 'Dashboard & GPS Clock-In' },
        { to: '/student/logbook', label: 'Weekly Logbook' },
        { to: '/student/reports', label: 'Submit Reports' },
      ],
    },
    {
      id: 'updates',
      label: 'Updates',
      items: [{ to: '/student/announcements', label: 'News & Announcements' }],
    },
  ];
}

function PortalLayout({ children, pageTitle }: PortalLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const role = localStorage.getItem('user_role') || 'student';
  const username = localStorage.getItem('username') || 'User';
  const menuGroups = getMenuGroupsForRole(role);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    menuGroups.forEach((g) => {
      initial[g.id] = true;
    });
    return initial;
  });

  const notes = ENCOURAGEMENT_NOTES[role] ?? ENCOURAGEMENT_NOTES.student;
  const [noteIndex, setNoteIndex] = useState(() => new Date().getDate() % notes.length);

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleLogout() {
    clearAuthStorage();
    navigate('/');
  }

  const roleBadge =
    role === 'coordinator'
      ? 'Coordinator'
      : role === 'lecturer'
      ? 'Supervisor'
      : 'Student';

  const homePath =
    role === 'coordinator'
      ? '/coordinator/dashboard'
      : role === 'lecturer'
      ? '/lecturer/dashboard'
      : '/student/dashboard';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-abyss text-white">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-ocean px-5 py-5">
          <Link
            to={homePath}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta text-white shadow-md shadow-terracotta/25">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-white">
                FieldTrack
              </p>
              <span className="inline-block rounded bg-cyan-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mist">
                {roleBadge} Portal
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-mist hover:bg-ocean lg:hidden"
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        {/* Left Dropdown Navigation Menu */}
        <div className="space-y-2 px-3 py-5">
          <p className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-mist/80">
            Quick Access
          </p>

          {menuGroups.map((group) => {
            const isOpen = openGroups[group.id] ?? true;
            return (
              <div key={group.id} className="rounded-xl bg-ocean/60">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-mist transition hover:bg-ocean"
                >
                  <span>{group.label}</span>
                  <svg
                    className={`h-4 w-4 text-mist transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isOpen && (
                  <div className="space-y-1 px-2 pb-2.5">
                    {group.items.map((item) => {
                      const currentFull = `${location.pathname}${location.search}`;
                      const isActive = currentFull === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                            isActive
                              ? 'bg-terracotta font-bold text-white shadow-sm'
                              : 'text-mist hover:bg-ocean hover:text-white'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive ? 'bg-abyss' : 'bg-terracotta/70'
                            }`}
                          />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Encouragement Card + User Footer */}
      <div className="space-y-4 p-4">
        <div className="rounded-xl border border-cyan-accent/40 bg-ocean/90 p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-mist">
              Daily Encouragement
            </span>
            <button
              type="button"
              onClick={() => setNoteIndex((prev) => (prev + 1) % notes.length)}
              className="text-[10px] font-semibold text-mist hover:text-mist"
            >
              Next →
            </button>
          </div>
          <p className="text-xs leading-relaxed text-mist">
            “{notes[noteIndex]}”
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-ocean pt-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">{username}</p>
            <p className="text-[11px] text-mist/80">{roleBadge}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-cyan-accent/60 px-3 py-1.5 text-xs font-semibold text-mist transition hover:bg-terracotta hover:text-white"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-mist-light">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto shadow-lg">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0 shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-abyss/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Welcoming Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-mist bg-white/95 px-6 py-3.5 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-mist bg-mist-light p-2 text-abyss hover:bg-mist/60 lg:hidden"
              aria-label="Open navigation menu"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <p className="text-xs font-semibold text-terracotta">
                {getTimeGreeting()}, <span className="text-abyss">{username}</span> — welcome back!
              </p>
              {pageTitle && (
                <h1 className="text-sm font-bold text-abyss">{pageTitle}</h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-mist/50 px-3 py-1 text-xs font-bold text-ocean sm:inline-block">
              {roleBadge}
            </span>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7">
          {children}
        </main>
      </div>
    </div>
  );
}

export default PortalLayout;
