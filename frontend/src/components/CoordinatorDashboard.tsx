import { useState, useEffect, useCallback } from 'react';
import CoordinatorNavbar from './CoordinatorNavbar';
import API from '../api';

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
    email: string;
    department: string | null;
    supervisor_id: number | null;
    supervisor_name: string | null;
  }[];
  lecturers: { id: number; username: string; email: string; department: string | null }[];
}

function CoordinatorDashboard() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [newDeptName, setNewDeptName] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchOverview = useCallback(async () => {
    try {
      const response = await API.get<OverviewResponse>('coordinator/overview/');
      setData(response.data);
    } catch (err) {
      console.error('Error fetching coordinator overview:', err);
      setMessage('Could not load coordinator overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  async function handleAssignSupervisor(studentId: number, supervisorId: string) {
    setMessage('');
    try {
      await API.post('coordinator/assign-supervisor/', {
        student_id: studentId,
        supervisor_id: supervisorId ? Number(supervisorId) : null,
      });
      setMessage('Supervisor assignment updated.');
      fetchOverview();
    } catch (err) {
      console.error('Error assigning supervisor:', err);
      setMessage('Failed to update supervisor.');
    }
  }

  async function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setMessage('');
    try {
      await API.post('coordinator/departments/', { name: newDeptName.trim() });
      setNewDeptName('');
      setMessage('Department created.');
      fetchOverview();
    } catch (err) {
      console.error('Error creating department:', err);
      setMessage('Could not create department (it may already exist).');
    }
  }

  const statCards = data
    ? [
        { label: 'Total Students', value: data.stats.total_students },
        { label: 'Total Supervisors', value: data.stats.total_supervisors },
        { label: 'Active Placements', value: data.stats.active_placements },
        { label: 'Pending Logbooks', value: data.stats.pending_logbooks },
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-100">
      <CoordinatorNavbar />

      <div className="p-6">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">
          Coordinator Overview
        </h1>

        {message && (
          <div className="mb-4 rounded bg-blue-50 p-3 text-sm text-blue-700">
            {message}
          </div>
        )}

        {loading || !data ? (
          <p className="text-gray-500">Loading coordinator dashboard...</p>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {statCards.map((stat) => (
                <div key={stat.label} className="rounded-lg bg-white p-6 shadow-md">
                  <p className="text-3xl font-bold text-blue-600">{stat.value}</p>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="mb-6 rounded-lg bg-white p-6 shadow-md">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-gray-800">Departments</h2>
                <form onSubmit={handleCreateDepartment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="New department name..."
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Add
                  </button>
                </form>
              </div>

              {data.departments.length === 0 ? (
                <p className="text-gray-500">No departments yet. Add one above.</p>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b text-gray-500">
                      <th className="pb-2">Department</th>
                      <th className="pb-2">Students</th>
                      <th className="pb-2">Supervisors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.departments.map((dept) => (
                      <tr key={dept.id} className="border-b last:border-0">
                        <td className="py-2">{dept.name}</td>
                        <td className="py-2">{dept.students}</td>
                        <td className="py-2">{dept.supervisors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="rounded-lg bg-white p-6 shadow-md">
              <h2 className="mb-4 text-lg font-semibold text-gray-800">
                Assign Supervisors to Students
              </h2>

              {data.students.length === 0 ? (
                <p className="text-gray-500">No students registered yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b text-gray-500">
                        <th className="pb-2">Student</th>
                        <th className="pb-2">Department</th>
                        <th className="pb-2">Assigned Supervisor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.students.map((student) => (
                        <tr key={student.id} className="border-b last:border-0">
                          <td className="py-3 font-medium text-gray-800">
                            {student.username}
                          </td>
                          <td className="py-3 text-gray-600">
                            {student.department || 'Unassigned'}
                          </td>
                          <td className="py-3">
                            <select
                              value={student.supervisor_id ?? ''}
                              onChange={(e) =>
                                handleAssignSupervisor(student.id, e.target.value)
                              }
                              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="">-- Unassigned --</option>
                              {data.lecturers.map((lec) => (
                                <option key={lec.id} value={lec.id}>
                                  {lec.username}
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
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default CoordinatorDashboard;
