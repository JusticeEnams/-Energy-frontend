import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { ApiResponse, api, getApiError } from '../services/api';

const signupSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters').max(80),
  lastName: z.string().trim().min(2, 'Last name must be at least 2 characters').max(80),
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(40)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(12, 'Password must be at least 12 characters').max(128)
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain a symbol'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type SignupFields = z.infer<typeof signupSchema>;
type VerificationRequested = {
  email: string;
  expiresInSeconds: number;
};

const emptyFields: SignupFields = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
};

export function SignupPage() {
  const [fields, setFields] = useState<SignupFields>(emptyFields);
  const [verification, setVerification] = useState<VerificationRequested | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  function updateField(name: keyof SignupFields, value: string) {
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function requestVerification(event: FormEvent) {
    event.preventDefault();
    setError('');
    const parsed = signupSchema.safeParse(fields);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your registration details');
      return;
    }
    setSubmitting(true);
    try {
      const { confirmPassword: _confirmPassword, ...registration } = parsed.data;
      const response = await api.post<ApiResponse<VerificationRequested>>(
        '/auth/register/request-verification',
        registration,
      );
      setVerification(response.data.data);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (verification) {
    return (
      <main className="min-h-screen grid place-items-center p-5">
        <section className="card w-full max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="text-slate-600">
            We sent a verification link to <strong>{verification.email}</strong>. Open it within
            30 minutes to create your account.
          </p>
          <p className="text-sm text-slate-500">You can close this page after opening the email.</p>
          <button type="button" className="btn w-full" onClick={() => { setVerification(null); setError(''); }}>
            Change registration details
          </button>
          <Link className="block text-sm font-semibold text-blue-700" to="/login">Back to login</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen grid place-items-center p-5">
      <form className="card w-full max-w-md space-y-4" noValidate onSubmit={requestVerification}>
        <h1 className="text-2xl font-bold">Create your account</h1>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <>
            <div className="grid grid-cols-2 gap-3">
              <input className="input" aria-label="First name" autoComplete="given-name" placeholder="Your legal or preferred first name" value={fields.firstName} onChange={(event) => updateField('firstName', event.target.value)} />
              <input className="input" aria-label="Last name" autoComplete="family-name" placeholder="Your family or last name" value={fields.lastName} onChange={(event) => updateField('lastName', event.target.value)} />
            </div>
            <input className="input" aria-label="Username" autoComplete="username" placeholder="Choose a unique username, e.g. alex_smith" value={fields.username} onChange={(event) => updateField('username', event.target.value)} />
            <input className="input" type="email" aria-label="Email address" autoComplete="email" placeholder="Email for verification and login, e.g. you@example.com" value={fields.email} onChange={(event) => updateField('email', event.target.value)} />
            <input className="input" type={showPasswords ? 'text' : 'password'} aria-label="Password" autoComplete="new-password" placeholder="Create a 12+ character password with a number and symbol" value={fields.password} onChange={(event) => updateField('password', event.target.value)} />
            <input className="input" type={showPasswords ? 'text' : 'password'} aria-label="Confirm password" autoComplete="new-password" placeholder="Re-enter the same password to confirm it" value={fields.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showPasswords} onChange={() => setShowPasswords((value) => !value)} /> Show passwords</label>
            <p className="text-xs text-slate-500">Use at least 12 characters with uppercase, lowercase, a number, and a symbol.</p>
        </>
        <button className="btn btn-primary w-full disabled:opacity-60" disabled={submitting}>
          {submitting ? 'Sending verification email…' : 'Email me a verification link'}
        </button>
        <p className="text-center text-sm text-slate-600">
          Already a member? <Link className="font-semibold text-blue-700" to="/login">Log in</Link>
        </p>
      </form>
    </main>
  );
}
