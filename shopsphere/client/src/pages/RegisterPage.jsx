import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ThreeAmbientWave from '../components/three/ThreeAmbientWave';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      showToast('Welcome to ShopSphere! Your account is ready.');
      navigate('/');
    } catch (err) {
      setError(err.friendlyMessage || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-neutral-50">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-card">
        <div className="relative overflow-hidden bg-neutral-950 text-white px-8 py-6 border-b border-champagne-400/25">
          <ThreeAmbientWave density="compact" className="absolute inset-0 z-0 opacity-75" />
          <div className="relative z-10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-champagne-300 mb-1">
              Join ShopSphere
            </p>
            <h1 className="font-display text-2xl font-bold text-white">Create Account</h1>
            <p className="text-xs text-neutral-300 mt-1">
              Save addresses, persist your shopping bag, and track deliveries.
            </p>
          </div>
        </div>
        <div className="p-8">

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Alex Morgan"
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="alex@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Phone Number (Optional)
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 (555) 000-0000"
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Password (min 6 characters) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Confirm Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-neutral-950 hover:text-champagne-600 underline">
            Sign in
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
