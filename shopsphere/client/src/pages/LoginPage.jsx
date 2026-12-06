import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ThreeAmbientWave from '../components/three/ThreeAmbientWave';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const rawRedirect = location.state?.from?.pathname || '/';
  const redirectTo =
    typeof rawRedirect === 'string' &&
    rawRedirect.startsWith('/') &&
    !rawRedirect.startsWith('//') &&
    !rawRedirect.includes('\\')
      ? rawRedirect
      : '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await login(email.trim(), password);
      showToast(`Welcome back, ${data.user.name.split(' ')[0]}.`);
      if (data.user.role === 'admin' && redirectTo === '/') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.friendlyMessage || 'Invalid credentials.');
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
              ShopSphere Account
            </p>
            <h1 className="font-display text-2xl font-bold text-white">Sign In</h1>
            <p className="text-xs text-neutral-300 mt-1">
              Access your saved bag, wishlist, and order tracking.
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
            <label htmlFor="login-email" className="block text-xs font-medium text-neutral-700 mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="text-xs font-medium text-neutral-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-neutral-600 hover:text-neutral-950 underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-neutral-300 text-sm outline-none focus:border-neutral-950"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-neutral-200 text-center space-y-1.5">
          <p className="text-xs text-neutral-500">
            Sign in using the email and password registered in your account.
          </p>
          <p className="text-sm text-neutral-600">
            New to ShopSphere?{' '}
            <Link to="/register" className="font-semibold text-neutral-950 hover:text-champagne-600 underline">
              Create an account
            </Link>
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
