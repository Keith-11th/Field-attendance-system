import { useState, useEffect } from 'react';
import PortalLayout from './PortalLayout';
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
    <PortalLayout pageTitle="Submit Reports">
      <div className="space-y-6">
        <section className="rounded-2xl bg-gradient-to-r from-abyss via-ocean to-abyss p-6 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-accent/50 bg-cyan-accent/20 px-3 py-0.5 text-xs font-semibold text-mist">
            Deliverables
          </span>
          <h2 className="mt-2 text-2xl font-extrabold">Submit Reports</h2>
          <p className="mt-1 text-sm text-mist">
            Upload your progress reports, signed attendance sheets, or final attachment documentation.
          </p>
        </section>

        {message && (
          <div className="rounded-xl border border-mist bg-mist-light p-3 text-sm font-medium text-abyss">
            {message}
          </div>
        )}

        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-mist bg-white p-6 shadow-sm"
        >
          <h3 className="mb-4 text-base font-bold text-abyss">Upload Document</h3>
          <input
            type="text"
            placeholder="Report title (e.g., Week 4 Progress Report)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mb-4 w-full rounded-xl border border-mist bg-mist-light px-3.5 py-2.5 text-sm text-abyss focus:border-cyan-accent focus:bg-white focus:outline-none"
          />

          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
            onChange={handleFileChange}
            required
            className="mb-5 block w-full rounded-xl border border-dashed border-mist bg-mist-light p-3 text-sm text-abyss file:mr-4 file:rounded-lg file:border-0 file:bg-ocean file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-abyss"
          />

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="rounded-xl bg-ocean px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-abyss disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload Report'}
          </button>
        </form>

        <section className="rounded-2xl border border-mist bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-abyss">Uploaded Reports</h3>

          {uploadedFiles.length === 0 ? (
            <p className="text-sm text-ocean/65">No reports uploaded yet.</p>
          ) : (
            <ul>
              {uploadedFiles.map((report) => (
                <li
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-mist/50 py-3 text-sm last:border-0"
                >
                  <a
                    href={report.file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-terracotta hover:text-cyan-accent hover:underline"
                  >
                    {report.title || report.file_name}
                  </a>
                  <span className="text-xs text-mist/80">
                    {new Date(report.uploaded_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalLayout>
  );
}

export default Reports;
