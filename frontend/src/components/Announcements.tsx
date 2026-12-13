import { useState, useEffect } from 'react';
import PortalLayout from './PortalLayout';
import API from '../api';

interface AnnouncementItem {
  id: number;
  title: string;
  message: string;
  created_by_name: string;
  created_at: string;
}

function Announcements() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const role = localStorage.getItem('user_role');
  const canPost = role === 'lecturer' || role === 'coordinator';

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const response = await API.get<AnnouncementItem[]>('announcements/');
        setAnnouncements(response.data);
      } catch (err) {
        console.error('Error fetching announcements:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, []);

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setPosting(true);
    try {
      const response = await API.post<AnnouncementItem>('announcements/', {
        title: title.trim(),
        message: message.trim(),
      });
      setAnnouncements([response.data, ...announcements]);
      setTitle('');
      setMessage('');
    } catch (err) {
      console.error('Error posting announcement:', err);
      alert('Failed to post announcement.');
    } finally {
      setPosting(false);
    }
  }

  return (
    <PortalLayout pageTitle="News & Announcements">
      <div className="space-y-6">
        <section className="rounded-2xl bg-gradient-to-r from-[#0a1020]/95 via-[#101828]/95 to-[#0b1b3a]/95 border border-white/10 p-6 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3b82f6]/40 bg-[#155dfc]/20 px-3 py-0.5 text-xs font-semibold text-[#d1d5dc]">
            Notice Board
          </span>
          <h2 className="mt-2 text-2xl font-extrabold">News & Announcements</h2>
          <p className="mt-1 text-sm text-[#d1d5dc]">
            Stay up to date with site visit schedules, deadlines, and faculty updates.
          </p>
        </section>

        {canPost && (
          <form
            onSubmit={handlePost}
            className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm"
          >
            <h3 className="mb-4 text-base font-bold text-white">
              Publish New Announcement
            </h3>
            <input
              type="text"
              placeholder="Announcement title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mb-3 w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
            />
            <textarea
              placeholder="Write announcement message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              required
              className="mb-4 w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none"
            />
            <button
              type="submit"
              disabled={posting}
              className="rounded-xl bg-[#155dfc] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#05df72] hover:text-[#060b1a] hover:shadow-[0_0_16px_rgba(5,223,114,0.35)] disabled:opacity-50"
            >
              {posting ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-[#99a1af]">Loading announcements...</p>
        ) : announcements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#101828]/85 backdrop-blur-md p-8 text-center text-sm text-[#99a1af]">
            No announcements yet.
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md p-6 shadow-sm"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <span className="rounded-full bg-[#060b1a]/80 px-2.5 py-0.5 text-xs font-semibold text-[#51a2ff]">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="mb-3 whitespace-pre-line text-sm text-[#8ec5ff]">
                  {item.message}
                </p>
                <p className="text-xs text-ink-muted">
                  Posted by <strong className="text-white">{item.created_by_name}</strong>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}

export default Announcements;
