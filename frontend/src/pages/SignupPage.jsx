import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, Shield, ArrowRight, AlertCircle } from 'lucide-react';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Full name or organization is required.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const user = await signup({
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim()
      });
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded bg-[#1B4332] text-[#FAF8F5] font-bold text-sm tracking-tight mb-3">
            CRA
          </div>
          <h1 className="text-2xl font-bold text-[#1E2421] tracking-tight">
            Create an Account
          </h1>
          <p className="mt-1 text-sm text-[#4A534E]">
            Register to participate in fair, community-verified resource allocation.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white py-7 px-6 sm:px-8 border border-[#E2DDD4] rounded-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded border border-[#E5B4B4] bg-[#FDF2F2] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="signup-name" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Full Name / Organization
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
                <input
                  id="signup-name"
                  type="text"
                  required
                  placeholder="e.g., Alice Green"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
                <input
                  id="signup-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6D7671] absolute left-3 top-2.5" />
                <input
                  id="signup-password"
                  type="password"
                  required
                  placeholder="At least 6 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 rounded border border-[#DCD7CC] bg-white text-[#1E2421] placeholder-[#8B938E] text-sm focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]"
                />
              </div>
            </div>

            {/* Role Picker */}
            <div>
              <span className="block text-xs font-semibold text-[#1E2421] uppercase tracking-wider mb-1.5">
                Account Role
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, role: 'user' })}
                  className={`p-3 rounded border text-left flex items-center gap-2.5 transition-colors ${
                    formData.role === 'user'
                      ? 'border-[#1B4332] bg-[#EBF3EE] text-[#1E2421]'
                      : 'border-[#E2DDD4] bg-white text-[#4A534E] hover:bg-[#FAF8F5]'
                  }`}
                >
                  <User className={`w-4 h-4 shrink-0 ${formData.role === 'user' ? 'text-[#1B4332]' : 'text-[#6D7671]'}`} />
                  <div>
                    <div className="text-xs font-bold">Normal User</div>
                    <div className="text-[11px] text-[#6D7671]">Request & vote</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, role: 'admin' })}
                  className={`p-3 rounded border text-left flex items-center gap-2.5 transition-colors ${
                    formData.role === 'admin'
                      ? 'border-[#1B4332] bg-[#EBF3EE] text-[#1E2421]'
                      : 'border-[#E2DDD4] bg-white text-[#4A534E] hover:bg-[#FAF8F5]'
                  }`}
                >
                  <Shield className={`w-4 h-4 shrink-0 ${formData.role === 'admin' ? 'text-[#1B4332]' : 'text-[#6D7671]'}`} />
                  <div>
                    <div className="text-xs font-bold">Admin Officer</div>
                    <div className="text-[11px] text-[#6D7671]">Manage & allocate</div>
                  </div>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded text-sm font-semibold text-[#FAF8F5] bg-[#1B4332] hover:bg-[#143326] transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : (
                <>
                  Create Account <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-[#4A534E] border-t border-[#E2DDD4] pt-4">
            Already registered?{' '}
            <Link to="/login" className="text-[#1B4332] hover:underline font-semibold">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
