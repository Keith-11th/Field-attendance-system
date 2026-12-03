import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthStorage } from '../api';

const NAV_LINKS = [
  { to: '/lecturer/dashboard', label: 'Supervision Dashboard' },
  { to: '/student/announcements', label: 'Announcements' },
];

function LecturerNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem('username') || 'Lecturer';

  function handleLogout() {
    clearAuthStorage();
    navigate('/');
  }

  return (
    <nav className="border-b border-ocean bg-abyss text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-8">
          <Link to="/lecturer/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-terracotta text-white shadow">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                />
              </svg>
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">
                FieldTrack
              </span>
              <span className="ml-2 rounded bg-cyan-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mist">
                Supervisor
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-abyss text-mist'
                      : 'text-mist hover:bg-ocean hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-ocean bg-ocean px-3 py-1 text-xs font-medium text-mist sm:inline-block">
            {username}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-cyan-accent/60 px-3 py-1.5 text-xs font-semibold text-mist transition hover:bg-terracotta hover:text-white"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

export default LecturerNavbar;
