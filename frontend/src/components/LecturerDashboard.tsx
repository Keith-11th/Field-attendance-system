import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import LecturerNavbar from './LecturerNavbar';
import CoordinatorNavbar from './CoordinatorNavbar';
import API from '../api';

interface SupervisedStudent {
  id: number;
  username: string;
  email: string;
  department: string | null;
  placement_company: string | null;
  attendance_count: number;
  verified_count: number;
  approved_logbooks: number;
  total_logbooks: number;
  logbook_status: string;
}

function LecturerDashboard() {
  const [lecturerName, setLecturerName] = useState(
    localStorage.getItem('username') || 'Supervisor'
  );
  const [students, setStudents] = useState<SupervisedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const role = localStorage.getItem('user_role');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [profileRes, studentsRes] = await Promise.all([
          API.get<{ username: string }>('me/'),
          API.get<SupervisedStudent[]>('lecturer/students/'),
        ]);
        setLecturerName(profileRes.data.username);
        setStudents(studentsRes.data);
      } catch (err) {
        console.error('Error loading lecturer dashboard:', err);
        setError('Could not load assigned students.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      {role === 'coordinator' ? <CoordinatorNavbar /> : <LecturerNavbar />}

      <div className="p-6">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">
          Welcome, {lecturerName}
        </h1>

        {error && (
          <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <div className="rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            {role === 'coordinator' ? 'All Students' : 'Assigned Students'}
          </h2>

          {loading ? (
            <p className="text-gray-500">Loading students...</p>
          ) : students.length === 0 ? (
            <p className="text-gray-500">No students assigned yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="pb-2">Student</th>
                    <th className="pb-2">Placement</th>
                    <th className="pb-2">Attendance (Verified)</th>
                    <th className="pb-2">Logbook Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-b last:border-0">
                      <td className="py-3">
                        <Link
                          to={`/lecturer/student/${student.id}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {student.username}
                        </Link>
                      </td>
                      <td className="py-3 text-gray-600">
                        {student.placement_company || 'Not assigned'}
                      </td>
                      <td className="py-3 text-gray-700">
                        {student.attendance_count} days ({student.verified_count} GPS verified)
                      </td>
                      <td className="py-3 text-gray-700">{student.logbook_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LecturerDashboard;
