import { useState, useEffect } from 'react';
import Navbar from './Navbar';
import LecturerNavbar from './LecturerNavbar';
import CoordinatorNavbar from './CoordinatorNavbar';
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
    <div className="min-h-screen bg-gray-100">
      {role === 'coordinator' ? (
        <CoordinatorNavbar />
      ) : role === 'lecturer' ? (
        <LecturerNavbar />
      ) : (
        <Navbar />
      )}

      <div className="mx-auto max-w-4xl p-6">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">Announcements</h1>

        {canPost && (
          <form onSubmit={handlePost} className="mb-6 rounded-lg bg-white p-6 shadow-md">
            <h2 className="mb-3 text-lg font-semibold text-gray-800">
              Post New Announcement
            </h2>
            <input
              type="text"
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <textarea
              placeholder="Write announcement message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              required
              className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={posting}
              className="rounded-md bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {posting ? 'Posting...' : 'Publish Announcement'}
            </button>
          </form>
        )}

        {loading ? (
          <p className="text-gray-500">Loading announcements...</p>
        ) : announcements.length === 0 ? (
          <div className="rounded-lg bg-white p-6 text-gray-500 shadow-md">
            No announcements yet.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {announcements.map((item) => (
              <div key={item.id} className="rounded-lg bg-white p-6 shadow-md">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-800">{item.title}</h2>
                  <span className="text-sm text-gray-400">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="mb-2 whitespace-pre-line text-gray-600">{item.message}</p>
                <p className="text-xs text-gray-400">Posted by {item.created_by_name}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Announcements;
