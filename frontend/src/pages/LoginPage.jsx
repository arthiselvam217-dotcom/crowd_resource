import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight, Shield, User, AlertCircle } from 'lucide-react';

export function LoginPage() {
  const { login, quickLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail, demoRole) => {
    setError('');
    setLoading(true);
    try {
      const user = await quickLogin(demoEmail);
      navigate(user.role === 'admin' || demoRole === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-6">
        {/* Civic Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded bg-[#1B4332] text-[#FAF8F5] font-bold text-sm tracking-tight mb-3">
            CRA
          </div>
          <h1 className="text-2xl font-bold text-[#1E2421] tracking-tight">
            Crowd Resource Allocator
          </h1>
          <p className="mt-1 text-sm text-[#4A534E]">
            Sign in to submit requests, vote on community priorities, or manage allocations.
          </p>
        </div>

        {/* Sign In Form Card */}
        <div className="bg-white py-7 px-6 sm:px-8 border border-[#E2DDD4] rounded-md">
          <h2 className="text-base font-bold text-[#1E2421] mb-4">Account Sign In</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded border border-[#E5B4B4] bg-[#FDF2F2] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
                <input
                  id="login-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
                <input
                  id="login-password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded text-sm font-semibold text-[#FAF8F5] bg-[#1B4332] hover:bg-[#143326] transition-colors disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : (
                <>
                  Sign In <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-[#4A534E] border-t border-[#E2DDD4] pt-4">
            New to the platform?{' '}
            <Link to="/signup" className="text-[#1B4332] hover:underline font-semibold">
              Create an account
            </Link>
          </div>
        </div>

        {/* Quick Demo Accounts */}
        <div className="bg-white p-4 rounded-md border border-[#E2DDD4]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6D7671] mb-2.5">
            Demo Evaluation Profiles
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('admin@allocator.com', 'admin')}
              className="p-2.5 rounded border border-[#B9D3C4] bg-[#EBF3EE] hover:bg-[#DFECE4] text-left transition-colors text-xs flex items-center gap-2.5"
            >
              <Shield className="w-4 h-4 text-[#1B4332] shrink-0" />
              <div>
                <div className="font-bold text-[#1B4332]">Admin Officer</div>
                <div className="text-[11px] text-[#4A534E]">Manage pool & allocate</div>
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('alice@example.com', 'user')}
              className="p-2.5 rounded border border-[#E2DDD4] bg-[#FAF8F5] hover:bg-[#F3F0EA] text-left transition-colors text-xs flex items-center gap-2.5"
            >
              <User className="w-4 h-4 text-[#4A534E] shrink-0" />
              <div>
                <div className="font-bold text-[#1E2421]">Alice Green</div>
                <div className="text-[11px] text-[#6D7671]">Emergency responder</div>
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('bob@example.com', 'user')}
              className="p-2.5 rounded border border-[#E2DDD4] bg-[#FAF8F5] hover:bg-[#F3F0EA] text-left transition-colors text-xs flex items-center gap-2.5"
            >
              <User className="w-4 h-4 text-[#4A534E] shrink-0" />
              <div>
                <div className="font-bold text-[#1E2421]">Bob Vance</div>
                <div className="text-[11px] text-[#6D7671]">Field logistics ops</div>
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin('charlie@example.com', 'user')}
              className="p-2.5 rounded border border-[#E2DDD4] bg-[#FAF8F5] hover:bg-[#F3F0EA] text-left transition-colors text-xs flex items-center gap-2.5"
            >
              <User className="w-4 h-4 text-[#4A534E] shrink-0" />
              <div>
                <div className="font-bold text-[#1E2421]">Dr. Charlie Kelly</div>
                <div className="text-[11px] text-[#6D7671]">Health outreach</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
