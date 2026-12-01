import { useState, useEffect, useCallback } from 'react';
import Navbar from './Navbar';
import ClockInOut from './ClockInOut';
import API from '../api';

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

function StudentDashboard() {
  const [studentName, setStudentName] = useState('Student');
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get<{ username: string }>('me/');
        setStudentName(response.data.username);
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };

    fetchProfile();
    fetchAttendance();
  }, [fetchAttendance]);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="p-6">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">
          Welcome, {studentName}
        </h1>

        <ClockInOut onStatusChange={fetchAttendance} />

        <div className="rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            Recent Attendance
          </h2>

          {loading ? (
            <p className="text-gray-500">Loading attendance...</p>
          ) : recentAttendance.length === 0 ? (
            <p className="text-gray-500">No attendance records yet.</p>
          ) : (
            <ul>
              {recentAttendance.map((record) => (
                <li
                  key={record.id}
                  className="flex flex-wrap items-center justify-between border-b py-3 text-gray-700 last:border-0"
                >
                  <div>
                    <span className="font-medium">{record.date}</span> — {record.status}
                    {record.hours_worked !== null && (
                      <span className="ml-2 text-sm text-gray-500">
                        ({record.hours_worked}h)
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      record.is_verified
                        ? 'bg-green-100 text-green-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}
                  >
                    {record.is_verified
                      ? `GPS Verified (${record.distance_m}m)`
                      : 'Unverified'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
