import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      showToast(data.message);
      navigate('/login');
    } catch (err) {
      setError(err.friendlyMessage || 'Invalid or expired reset token.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-neutral-50/50">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-card">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-1">
            Security
          </p>
          <h1 className="font-display text-2xl font-bold text-neutral-950">Choose New Password</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              New Password (min 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Updating...' : 'Reset Password'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-500">
          <Link to="/login" className="font-semibold text-neutral-950 hover:underline">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
