import { Link, useNavigate } from 'react-router-dom';
import { clearAuthStorage } from '../api';

function Navbar() {
  const navigate = useNavigate();

  function handleLogout() {
    clearAuthStorage();
    navigate('/');
  }

  return (
    <nav className="flex items-center justify-between bg-white px-6 py-4 shadow-md">
      <div className="flex gap-6">
        <Link to="/student/dashboard" className="font-semibold text-gray-700 hover:text-blue-600">
          Dashboard
        </Link>
        <Link to="/student/logbook" className="font-semibold text-gray-700 hover:text-blue-600">
          Logbook
        </Link>
        <Link to="/student/announcements" className="font-semibold text-gray-700 hover:text-blue-600">
          Announcements
        </Link>
        <Link to="/student/reports" className="font-semibold text-gray-700 hover:text-blue-600">
          Reports
        </Link>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="rounded-md border border-gray-300 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100"
      >
        Logout
      </button>
    </nav>
  );
}

export default Navbar;
