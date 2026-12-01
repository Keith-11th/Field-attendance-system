import { useState, useEffect } from 'react';
import Navbar from './Navbar';
import API from '../api';

interface LogbookEntry {
  id: number;
  week_number: number;
  tasks_performed: string;
  challenges: string | null;
  status: string;
  supervisor_comment: string | null;
  created_at: string;
}

function Logbook() {
  const [weekNumber, setWeekNumber] = useState(1);
  const [tasksPerformed, setTasksPerformed] = useState('');
  const [challenges, setChallenges] = useState('');
  const [entries, setEntries] = useState<LogbookEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLogbooks();
  }, []);

  const fetchLogbooks = async () => {
    try {
      const response = await API.get<LogbookEntry[]>('logbooks/');
      setEntries(response.data);
      if (response.data.length > 0) {
        const maxWeek = Math.max(...response.data.map((e) => e.week_number));
        setWeekNumber(maxWeek + 1);
      }
    } catch (err) {
      console.error('Error fetching logbooks:', err);
      setError('Could not load logbook entries.');
    }
  };

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!tasksPerformed.trim()) return;

    setLoading(true);
    setError('');
    try {
      const response = await API.post<LogbookEntry>('logbooks/', {
        week_number: weekNumber,
        tasks_performed: tasksPerformed.trim(),
        challenges: challenges.trim(),
      });

      setEntries([response.data, ...entries]);
      setTasksPerformed('');
      setChallenges('');
      setWeekNumber(weekNumber + 1);
    } catch (err) {
      console.error('Error saving logbook entry:', err);
      setError('Failed to save logbook entry. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  }

  function statusBadgeClass(status: string) {
    if (status === 'Approved' || status === 'Up to date') {
      return 'bg-green-100 text-green-700';
    }
    if (status === 'Needs Revision' || status === 'Missing entries') {
      return 'bg-red-100 text-red-700';
    }
    return 'bg-yellow-100 text-yellow-700';
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="mx-auto max-w-4xl p-6">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">Weekly Logbook</h1>

        {error && (
          <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSaveEntry} className="mb-6 rounded-lg bg-white p-6 shadow-md">
          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Week Number
            </label>
            <input
              type="number"
              min={1}
              value={weekNumber}
              onChange={(e) => setWeekNumber(Number(e.target.value))}
              required
              className="w-32 rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Tasks Performed
            </label>
            <textarea
              value={tasksPerformed}
              onChange={(e) => setTasksPerformed(e.target.value)}
              placeholder="Describe the work and skills practiced this week..."
              rows={4}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Challenges Faced (optional)
            </label>
            <textarea
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              placeholder="Any blockers or lessons learned..."
              rows={2}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !tasksPerformed.trim()}
            className="rounded-md bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Submit Weekly Entry'}
          </button>
        </form>

        <div className="flex flex-col gap-4">
          {entries.length === 0 ? (
            <div className="rounded-lg bg-white p-6 text-gray-500 shadow-md">
              No logbook entries yet.
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="rounded-lg bg-white p-6 shadow-md">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-800">
                    Week {entry.week_number}
                  </h2>
                  <span
                    className={`rounded px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                      entry.status
                    )}`}
                  >
                    {entry.status}
                  </span>
                </div>

                <p className="mb-2 whitespace-pre-line text-gray-700">
                  {entry.tasks_performed}
                </p>

                {entry.challenges && (
                  <p className="mb-2 text-sm text-gray-600">
                    <span className="font-semibold">Challenges:</span> {entry.challenges}
                  </p>
                )}

                {entry.supervisor_comment && (
                  <div className="mt-3 rounded bg-blue-50 p-3 text-sm text-blue-800">
                    <span className="font-semibold">Supervisor Feedback:</span>{' '}
                    {entry.supervisor_comment}
                  </div>
                )}

                <p className="mt-2 text-xs text-gray-400">
                  Submitted {new Date(entry.created_at).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Logbook;
