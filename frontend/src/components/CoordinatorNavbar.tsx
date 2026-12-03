import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthStorage } from '../api';

const NAV_LINKS = [
  { to: '/coordinator/dashboard', label: 'Coordinator Overview' },
  { to: '/lecturer/dashboard', label: 'All Students' },
  { to: '/student/announcements', label: 'Announcements' },
];

function CoordinatorNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem('username') || 'Coordinator';

  function handleLogout() {
    clearAuthStorage();
    navigate('/');
  }

  return (
    <nav className="border-b border-ocean bg-abyss text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-8">
          <Link to="/coordinator/dashboard" className="flex items-center gap-2.5">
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
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">
                FieldTrack
              </span>
              <span className="ml-2 rounded bg-cyan-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mist">
                Coordinator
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

export default CoordinatorNavbar;
