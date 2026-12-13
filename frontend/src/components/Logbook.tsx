import { useState, useEffect } from 'react';
import PortalLayout from './PortalLayout';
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
      return 'border border-[#05df72]/35 bg-[#05df72]/15 text-[#05df72]';
    }
    if (status === 'Needs Revision' || status === 'Missing entries') {
      return 'border border-yellow-400/35 bg-yellow-400/10 text-yellow-400';
    }
    return 'border border-[#3b82f6]/35 bg-[#155dfc]/15 text-[#8ec5ff]';
  }

  return (
    <PortalLayout pageTitle="Weekly Logbook">
      <div className="space-y-6">
        <section className="rounded-2xl bg-gradient-to-r from-[#0a1020]/95 via-[#101828]/95 to-[#0b1b3a]/95 border border-white/10 p-6 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#155dfc]/20 px-3 py-0.5 text-xs font-semibold text-[#d1d5dc]">
            Field Journal
          </span>
          <h2 className="mt-2 text-2xl font-extrabold">Weekly Logbook</h2>
          <p className="mt-1 text-sm text-[#d1d5dc]">
            Document your weekly tasks and lessons learned — every entry helps your supervisor track your growth.
          </p>
        </section>

        {error && (
          <div className="rounded-xl border border-[#3b82f6]/40 bg-[#060b1a]/80 p-3 text-sm text-[#51a2ff]">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSaveEntry}
          className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm"
        >
          <h3 className="mb-4 text-base font-bold text-white">
            New Weekly Submission
          </h3>

          <div className="mb-4">
            <label className="mb-1.5 block text-xs font-semibold text-white">
              Week Number
            </label>
            <input
              type="number"
              min={1}
              value={weekNumber}
              onChange={(e) => setWeekNumber(Number(e.target.value))}
              required
              className="w-32 rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-xs font-semibold text-white">
              Tasks Performed
            </label>
            <textarea
              value={tasksPerformed}
              onChange={(e) => setTasksPerformed(e.target.value)}
              placeholder="Describe the work, tools, and skills you practiced this week..."
              rows={4}
              required
              className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
            />
          </div>

          <div className="mb-5">
            <label className="mb-1.5 block text-xs font-semibold text-white">
              Challenges Faced (optional)
            </label>
            <textarea
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              placeholder="Any blockers or lessons learned..."
              rows={2}
              className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !tasksPerformed.trim()}
            className="rounded-xl bg-[#155dfc] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)] disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Weekly Entry'}
          </button>
        </form>

        <div className="space-y-4">
          {entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#101828]/85 backdrop-blur-md p-8 text-center text-sm text-[#99a1af]">
              No logbook entries yet. Submit Week 1 above to get started!
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm"
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">
                    Week {entry.week_number}
                  </h3>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${statusBadgeClass(
                      entry.status
                    )}`}
                  >
                    {entry.status}
                  </span>
                </div>

                <p className="mb-2 whitespace-pre-line text-sm text-white">
                  {entry.tasks_performed}
                </p>

                {entry.challenges && (
                  <p className="mb-2 text-xs text-[#d1d5dc]">
                    <span className="font-semibold">Challenges:</span> {entry.challenges}
                  </p>
                )}

                {entry.supervisor_comment && (
                  <div className="mt-3 rounded-xl border border-white/10 bg-[#060b1a]/80 p-3 text-xs text-white">
                    <span className="font-bold">Supervisor Feedback:</span>{' '}
                    {entry.supervisor_comment}
                  </div>
                )}

                <p className="mt-3 text-xs text-ink-muted">
                  Submitted {new Date(entry.created_at).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </PortalLayout>
  );
}

export default Logbook;
