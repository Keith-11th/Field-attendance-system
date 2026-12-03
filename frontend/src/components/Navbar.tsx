import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthStorage } from '../api';

const NAV_LINKS = [
  { to: '/student/dashboard', label: 'Dashboard' },
  { to: '/student/logbook', label: 'Logbook' },
  { to: '/student/announcements', label: 'Announcements' },
  { to: '/student/reports', label: 'Reports' },
];

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem('username') || 'Student';

  function handleLogout() {
    clearAuthStorage();
    navigate('/');
  }

  return (
    <nav className="border-b border-ocean bg-abyss text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-8">
          <Link to="/student/dashboard" className="flex items-center gap-2.5">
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
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              FieldTrack
            </span>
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

export default Navbar;
