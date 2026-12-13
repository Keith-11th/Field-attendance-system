import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API, { BACKEND_BASE_URL, clearAuthStorage } from '../api';

type UserRole = 'student' | 'lecturer' | 'coordinator';

interface RoleOption {
  value: UserRole;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    value: 'student',
    label: 'Student',
    shortLabel: 'Student',
    tagline: 'Clock in on-site, log your week, stay on track.',
    description:
      'Verify daily attendance with GPS geofencing, submit weekly logbooks, and upload attachment reports from one place.',
  },
  {
    value: 'lecturer',
    label: 'Lecturer / Supervisor',
    shortLabel: 'Lecturer',
    tagline: 'Supervise your students in real time.',
    description:
      'Monitor GPS-verified attendance, review weekly logbook entries with feedback, and publish timely announcements.',
  },
  {
    value: 'coordinator',
    label: 'Coordinator',
    shortLabel: 'Coordinator',
    tagline: 'Manage the entire attachment program effortlessly.',
    description:
      'Track faculty-wide metrics, organize departments, balance supervisor workloads, and oversee all active placements.',
  },
];

function Login() {
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const activeRole =
    ROLE_OPTIONS.find((r) => r.value === selectedRole) ?? ROLE_OPTIONS[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const normalizedName = username.trim().replace(/\s+/g, ' ');

      if (isRegisterMode) {
        await API.post('register/', {
          username: normalizedName,
          email: email.trim(),
          password,
          role: selectedRole,
          invite_code: selectedRole !== 'student' ? inviteCode.trim() : '',
        });
        setSuccess(
          `${activeRole.label} account created for "${normalizedName}"! You can now sign in.`
        );
        setIsRegisterMode(false);
        setPassword('');
        setInviteCode('');
      } else {
        const tokenResponse = await axios.post<{ access: string; refresh: string }>(
          `${BACKEND_BASE_URL}/api/token/`,
          { username: normalizedName, password }
        );

        localStorage.setItem('access_token', tokenResponse.data.access);
        localStorage.setItem('refresh_token', tokenResponse.data.refresh);

        const profileResponse = await API.get<{ username: string; role: UserRole }>('me/');
        const actualRole = profileResponse.data.role;

        if (actualRole !== selectedRole) {
          clearAuthStorage();
          const actualLabel =
            ROLE_OPTIONS.find((r) => r.value === actualRole)?.label ?? actualRole;
          setError(
            `This account is registered as "${actualLabel}". Select "${actualLabel}" above to sign in.`
          );
          return;
        }

        localStorage.setItem('user_role', actualRole);
        localStorage.setItem('username', profileResponse.data.username);

        if (actualRole === 'lecturer') {
          navigate('/lecturer/dashboard');
        } else if (actualRole === 'coordinator') {
          navigate('/coordinator/dashboard');
        } else {
          navigate('/student/dashboard');
        }
      }
    } catch (err: unknown) {
      clearAuthStorage();
      if (axios.isAxiosError(err) && err.response?.data) {
        const data = err.response.data;
        if (typeof data.detail === 'string') {
          setError(data.detail);
        } else if (typeof data.error === 'string') {
          setError(data.error);
        } else {
          const firstField = Object.values(data)[0];
          setError(Array.isArray(firstField) ? String(firstField[0]) : 'Request failed.');
        }
      } else {
        setError('Could not connect to server. Make sure Django is running on port 8000.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#101828]/85 backdrop-blur-md">
      {/* Left Brand Panel — Royal Blue + White + Amber Gold Accent */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#060b1a] via-[#0b1633] to-[#060b1a] p-12 text-white lg:flex">
        {/* Subtle decorative glow accents */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#155dfc]/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-12 h-72 w-72 rounded-full bg-[#05df72]/15 blur-3xl" />

        {/* Brand header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#155dfc] text-white shadow-lg shadow-terracotta/30">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-white">FieldTrack</p>
            <p className="text-xs text-[#d1d5dc]">
              University Internship & Attachment Portal
            </p>
          </div>
        </div>

        {/* Dynamic Role Highlight */}
        <div className="relative z-10 my-auto max-w-lg">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#05df72]/40 bg-[#05df72]/10 px-3.5 py-1 text-xs font-semibold text-[#05df72]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#05df72] shadow-[0_0_8px_#05df72]" />
            {activeRole.label} Portal
          </span>
          <h2 className="mb-4 text-4xl font-extrabold leading-tight tracking-tight text-white">
            {activeRole.tagline}
          </h2>
          <p className="mb-8 text-base leading-relaxed text-[#d1d5dc]">
            {activeRole.description}
          </p>

          {/* Feature Highlights */}
          <div className="grid gap-3">
            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#05df72]/15 text-[#05df72]">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">GPS Geofence Verification</p>
                <p className="text-xs text-[#d1d5dc]">
                  Server-side Haversine validation confirms on-site presence within workplace radius.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#155dfc]/20 text-[#d1d5dc]">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Digital Weekly Logbooks</p>
                <p className="text-xs text-[#d1d5dc]">
                  Submit tasks, track supervisor approvals, and keep every report organized.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#155dfc]/20 text-[#d1d5dc]">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Role-Based Supervision</p>
                <p className="text-xs text-[#d1d5dc]">
                  Dedicated workspaces for Students, Lecturers, and Faculty Coordinators.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center gap-2 text-xs text-[#d1d5dc]">
          <span className="h-1.5 w-6 rounded-full bg-[#155dfc]" />
          <span>Field Attendance & Internship Management System</span>
        </div>
      </div>

      {/* Right Interactive Auth Panel — Crisp White + Blue + Amber Gold */}
      <div className="flex w-full items-center justify-center bg-[#060b1a]/80 px-6 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-abyss text-amber-400 shadow">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white">FieldTrack</span>
          </div>

          <form
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-2xl border border-white/10 bg-[#101828]/85 backdrop-blur-md shadow-xl shadow-abyss/5"
          >
            {/* Top electric-blue to neon-green accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#155dfc] via-[#3b82f6] to-[#05df72]" />

            <div className="p-8">
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  {isRegisterMode ? 'Create your account' : 'Welcome back'}
                </h1>
                <p className="mt-1 text-sm text-[#99a1af]">
                  {isRegisterMode
                    ? 'Choose your role below and fill in your details'
                    : 'Choose your role and enter your credentials to continue'}
                </p>
              </div>

              {/* Visual Role Selector Cards */}
              <div className="mb-6">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#99a1af]">
                  I am a
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {ROLE_OPTIONS.map((option) => {
                    const isActive = selectedRole === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setSelectedRole(option.value);
                          setError('');
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-all ${
                          isActive
                            ? 'border-[#05df72] bg-[#05df72] text-[#060b1a] shadow-[0_0_18px_rgba(5,223,114,0.3)]'
                            : 'border-[#05df72]/40 bg-[#05df72]/10 text-[#05df72] hover:bg-[#05df72] hover:text-[#060b1a]'
                        }`}
                      >
                        <span className="transition-colors">
                          {option.value === 'student' && (
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                            </svg>
                          )}
                          {option.value === 'lecturer' && (
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                            </svg>
                          )}
                          {option.value === 'coordinator' && (
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                          )}
                        </span>
                        <span className="text-xs font-semibold">{option.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#3b82f6]/40 bg-[#060b1a]/80 p-3 text-sm text-[#51a2ff]">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-cyan-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-white/10 bg-[#060b1a]/80 p-3 text-sm text-white">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#51a2ff]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{success}</span>
                </div>
              )}

              {/* Full Name */}
              <div className="mb-4">
                <label className="mb-1.5 block text-xs font-semibold text-white">
                  {isRegisterMode ? 'Full Name' : 'Full Name or Username'}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-cyan-accent">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    placeholder={
                      isRegisterMode
                        ? 'e.g., Karl Chris Frank'
                        : 'Enter your full name (e.g., Karl Chris Frank)'
                    }
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#6a7282] transition focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/30"
                  />
                </div>
                {isRegisterMode && (
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Use letters and spaces only — no numbers or special characters.
                  </p>
                )}
              </div>

              {/* Email (Register mode only) */}
              {isRegisterMode && (
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold text-white">
                    University Email
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-cyan-accent">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <input
                      type="email"
                      placeholder="you@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#6a7282] transition focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/30"
                    />
                  </div>
                </div>
              )}

              {/* Staff Invite Code (Register mode for Lecturer/Coordinator) */}
              {isRegisterMode && selectedRole !== 'student' && (
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold text-white">
                    Staff Invite Code
                  </label>
                  <input
                    type="password"
                    placeholder="Enter faculty staff invite code"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 px-4 py-2.5 text-sm text-white placeholder-[#6a7282] transition focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/30"
                  />
                </div>
              )}

              {/* Password with Show/Hide Toggle */}
              <div className="mb-6">
                <label className="mb-1.5 block text-xs font-semibold text-white">
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-cyan-accent">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={isRegisterMode ? 'At least 8 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#060b1a]/80 py-2.5 pr-11 pl-10 text-sm text-white placeholder-[#6a7282] transition focus:border-[#3b82f6] focus:bg-[#101828]/85 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-[#3b82f6]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-cyan-accent hover:text-[#51a2ff]"
                  >
                    {showPassword ? (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button — Neon Green */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#05df72] py-2.5 text-sm font-bold text-[#060b1a] shadow-[0_0_20px_rgba(5,223,114,0.3)] transition hover:bg-[#22f089] hover:shadow-[0_0_28px_rgba(5,223,114,0.5)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                )}
                {loading
                  ? 'Please wait...'
                  : isRegisterMode
                  ? `Register as ${activeRole.label}`
                  : `Sign In as ${activeRole.label}`}
              </button>

              {/* Switch Mode */}
              <div className="mt-6 border-t border-white/10 pt-5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(!isRegisterMode);
                    setError('');
                    setSuccess('');
                  }}
                  className="text-sm font-semibold text-[#51a2ff] hover:text-cyan-accent hover:underline"
                >
                  {isRegisterMode
                    ? 'Already have an account? Sign in'
                    : 'New user? Create an account'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
