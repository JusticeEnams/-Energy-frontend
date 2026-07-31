import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiResponse, api, getApiError } from '../services/api';
import { User, useAuthStore } from '../store/authStore';

type LoginResponse = {
  token: string;
  user: User;
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', { email, password });
      setSession(response.data.data.user, response.data.data.token);
      navigate('/feed', { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-5">
      <form className="card w-full max-w-md space-y-4" onSubmit={submit}>
        <h1 className="text-2xl font-bold">Welcome aboard</h1>
        {location.state?.message && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{location.state.message}</p>
        )}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <input className="input" type="email" aria-label="Email address" autoComplete="email" placeholder="Enter the email used to create your account" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <div className="relative"><input className="input pr-16" type={showPassword ? 'text' : 'password'} aria-label="Password" autoComplete="current-password" placeholder="Enter your account password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className="absolute right-3 top-3 text-sm font-semibold text-blue-700" onClick={() => setShowPassword((value) => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div>
        <button className="btn btn-primary w-full disabled:opacity-60" disabled={submitting}>
          {submitting ? 'Connecting…' : 'Log in'}
        </button>
        <p className="text-center text-sm text-slate-600">
          New here? <Link className="font-semibold text-blue-700" to="/signup">Verify your email first</Link>
        </p>
      </form>
    </main>
  );
}
