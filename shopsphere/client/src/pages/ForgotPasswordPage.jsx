import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setResult(data);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-neutral-50/50">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-card">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-1">
            Account Recovery
          </p>
          <h1 className="font-display text-2xl font-bold text-neutral-950">Reset Password</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Enter your account email to generate a secure password reset token.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {result ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{result.message}</p>
                {result.resetToken && (
                  <p className="text-xs mt-2">
                    Development Preview Token:{' '}
                    <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                      {result.resetToken}
                    </code>
                  </p>
                )}
              </div>
            </div>

            {result.resetToken && (
              <Link
                to={`/reset-password/${result.resetToken}`}
                className="w-full h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800"
              >
                <span>Continue to Reset Password</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50"
            >
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-neutral-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-neutral-950 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
