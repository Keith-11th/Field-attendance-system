import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API, { BACKEND_BASE_URL } from '../api';

function Login() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isRegisterMode) {
        await API.post('register/', { username, email, password });
        setSuccess('Account created! You can now log in.');
        setIsRegisterMode(false);
        setPassword('');
      } else {
        const tokenResponse = await axios.post<{ access: string; refresh: string }>(
          `${BACKEND_BASE_URL}/api/token/`,
          { username, password }
        );

        localStorage.setItem('access_token', tokenResponse.data.access);
        localStorage.setItem('refresh_token', tokenResponse.data.refresh);

        const profileResponse = await API.get<{ username: string; role: string }>('me/');
        const role = profileResponse.data.role;
        localStorage.setItem('user_role', role);
        localStorage.setItem('username', profileResponse.data.username);

        if (role === 'lecturer') {
          navigate('/lecturer/dashboard');
        } else if (role === 'coordinator') {
          navigate('/coordinator/dashboard');
        } else {
          navigate('/student/dashboard');
        }
      }
    } catch (err: unknown) {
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
        setError('Could not connect to server. Is Django running on port 8000?');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg bg-white p-8 shadow-md"
      >
        <h1 className="mb-2 text-center text-2xl font-bold text-gray-800">
          {isRegisterMode ? 'Student Registration' : 'Field Attendance Login'}
        </h1>
        <p className="mb-6 text-center text-sm text-gray-500">
          {isRegisterMode
            ? 'Create a student account to get started'
            : 'Sign in with your university account'}
        </p>

        {error && (
          <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          className="mb-4 w-full rounded-md border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        {isRegisterMode && (
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mb-4 w-full rounded-md border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        )}

        <input
          type="password"
          placeholder={isRegisterMode ? 'Password (min 8 characters)' : 'Password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mb-6 w-full rounded-md border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-blue-600 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading
            ? 'Please wait...'
            : isRegisterMode
            ? 'Create Account'
            : 'Log In'}
        </button>

        <button
          type="button"
          onClick={() => {
            setIsRegisterMode(!isRegisterMode);
            setError('');
            setSuccess('');
          }}
          className="mt-4 w-full text-center text-sm text-blue-600 hover:underline"
        >
          {isRegisterMode
            ? 'Already have an account? Log In'
            : 'New student? Register here'}
        </button>
      </form>
    </div>
  );
}

export default Login;
