import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { api, getApiError } from '../services/api';

export function VerifyEmailPage() {
  const params = new URLSearchParams(window.location.search);
  const email = params.get('email') ?? '';
  const token = params.get('token') ?? '';
  const validLink = Boolean(email && token);

  const verification = useQuery({
    queryKey: ['verify-email', email, token],
    enabled: validLink,
    retry: false,
    queryFn: async () => {
      await api.post('/auth/register/verify-link', { email, token });
      return true;
    },
  });

  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="card w-full max-w-md space-y-4 text-center">
        {!validLink && (
          <>
            <h1 className="text-2xl font-bold">Invalid verification link</h1>
            <p className="text-red-700">This link is incomplete. Request a new verification email.</p>
            <Link className="btn btn-primary block" href="/signup">Return to registration</Link>
          </>
        )}
        {validLink && verification.isPending && (
          <>
            <h1 className="text-2xl font-bold">Verifying your email…</h1>
            <p className="text-slate-600">Please wait while we create your account.</p>
          </>
        )}
        {verification.isError && (
          <>
            <h1 className="text-2xl font-bold">Verification failed</h1>
            <p role="alert" className="text-red-700">{getApiError(verification.error)}</p>
            <Link className="btn btn-primary block" href="/signup">Request another link</Link>
          </>
        )}
        {verification.isSuccess && (
          <>
            <h1 className="text-2xl font-bold">Email verified</h1>
            <p className="text-green-700">Your account has been created successfully.</p>
            <Link className="btn btn-primary block" href="/login">Log in</Link>
          </>
        )}
      </section>
    </main>
  );
}
