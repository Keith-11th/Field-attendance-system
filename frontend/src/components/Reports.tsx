import { useState, useEffect } from 'react';
import Navbar from './Navbar';
import API from '../api';

interface ReportItem {
  id: number;
  title: string;
  file: string;
  file_name: string;
  uploaded_at: string;
}

function Reports() {
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<ReportItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await API.get<ReportItem[]>('reports/');
        setUploadedFiles(response.data);
      } catch (err) {
        console.error('Error fetching reports:', err);
      }
    };
    fetchReports();
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setMessage('');

    const formData = new FormData();
    formData.append('file', selectedFile);
    if (title.trim()) {
      formData.append('title', title.trim());
    }

    try {
      const response = await API.post<ReportItem>('reports/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadedFiles([response.data, ...uploadedFiles]);
      setTitle('');
      setSelectedFile(null);
      setMessage('Report uploaded successfully!');
    } catch (err) {
      console.error('Error uploading report:', err);
      setMessage('Failed to upload report.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="mx-auto max-w-4xl p-6">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">Submit Reports</h1>

        {message && (
          <div className="mb-4 rounded bg-blue-50 p-3 text-sm text-blue-700">
            {message}
          </div>
        )}

        <form onSubmit={handleUpload} className="mb-6 rounded-lg bg-white p-6 shadow-md">
          <input
            type="text"
            placeholder="Report title (e.g., Week 4 Progress Report)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mb-4 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <input
            type="file"
            onChange={handleFileChange}
            required
            className="mb-4 block w-full text-sm text-gray-600"
          />

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="rounded-md bg-blue-600 px-6 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload Report'}
          </button>
        </form>

        <div className="rounded-lg bg-white p-6 shadow-md">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            Uploaded Reports
          </h2>

          {uploadedFiles.length === 0 ? (
            <p className="text-gray-500">No reports uploaded yet.</p>
          ) : (
            <ul>
              {uploadedFiles.map((report) => (
                <li
                  key={report.id}
                  className="flex items-center justify-between border-b py-3 text-gray-700 last:border-0"
                >
                  <a
                    href={report.file}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {report.title || report.file_name}
                  </a>
                  <span className="text-xs text-gray-400">
                    {new Date(report.uploaded_at).toLocaleString()}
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

export default Reports;
