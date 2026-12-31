import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Boxes,
  LayoutDashboard,
  Vote,
  ListOrdered,
  History,
  LogOut,
  User,
  Shield,
  Plus,
  ChevronDown
} from 'lucide-react';

export function Navbar({ onOpenRequestModal }) {
  const { user, isAdmin, logout, quickLogin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [demoDropdownOpen, setDemoDropdownOpen] = useState(false);
  const [switchError, setSwitchError] = useState('');
  const dropdownRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDemoDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleDemoSwitch = async (email) => {
    setSwitchError('');
    setDemoDropdownOpen(false);
    try {
      const switched = await quickLogin(email);
      navigate(switched.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setSwitchError(err.response?.data?.error || 'Could not switch profile.');
    }
  };

  const navLinks = isAdmin
    ? [
        { path: '/admin', label: 'Admin Console', icon: LayoutDashboard },
        { path: '/ranking', label: 'Allocation Ranking', icon: ListOrdered },
        { path: '/resources', label: 'Resource Inventory', icon: Boxes },
        { path: '/history', label: 'Allocation History', icon: History }
      ]
    : [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/resources', label: 'Resources', icon: Boxes },
        { path: '/voting', label: 'Community Voting', icon: Vote },
        { path: '/ranking', label: 'Allocation Ranking', icon: ListOrdered }
      ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E2DDD4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand */}
          <div className="flex items-center gap-6 min-w-0 flex-1">
            <Link
              to={isAdmin ? '/admin' : '/dashboard'}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-8 h-8 rounded bg-[#1B4332] text-[#FAF8F5] flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
                CRA
              </div>
              <div className="leading-tight min-w-0">
                <span className="block text-sm sm:text-base font-bold text-[#1E2421] tracking-tight truncate">
                  <span className="sm:hidden">Resource Allocator</span>
                  <span className="hidden sm:inline">Crowd Resource Allocator</span>
                </span>
                <span className="hidden sm:block text-[11px] text-[#6D7671] truncate">
                  Civic Prioritization & Fair Dispatch
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#EBF3EE] text-[#1B4332] font-semibold'
                        : 'text-[#4A534E] hover:text-[#1E2421] hover:bg-[#F3F0EA]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!isAdmin && onOpenRequestModal && (
              <button
                type="button"
                onClick={onOpenRequestModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Request</span>
                <span className="sm:hidden">Request</span>
              </button>
            )}

            {/* Persona Switcher */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDemoDropdownOpen(!demoDropdownOpen)}
                aria-expanded={demoDropdownOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-[#FAF8F5] border border-[#DCD7CC] hover:bg-[#F3F0EA] text-[#1E2421] transition-colors"
              >
                <span className="hidden md:inline text-[#6D7671]">Account:</span>
                <span className="font-semibold">{user?.name?.split(' ')[0] || 'User'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6D7671]" />
              </button>

              {demoDropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-64 rounded-md bg-white border border-[#DCD7CC] shadow-lg py-1.5 z-50"
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6D7671] border-b border-[#E2DDD4]">
                    Switch Evaluation Account
                  </div>
                  {[
                    { email: 'admin@allocator.com', name: 'Admin Officer', badge: 'Admin', role: 'admin' },
                    { email: 'alice@example.com', name: 'Alice Green', badge: 'User A', role: 'user' },
                    { email: 'bob@example.com', name: 'Bob Vance', badge: 'User B', role: 'user' },
                    { email: 'charlie@example.com', name: 'Dr. Charlie Kelly', badge: 'User C', role: 'user' }
                  ].map((acct) => (
                    <button
                      key={acct.email}
                      type="button"
                      role="menuitem"
                      onClick={() => handleDemoSwitch(acct.email)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-[#F3F0EA] flex items-center justify-between text-[#1E2421]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {acct.role === 'admin' ? (
                          <Shield className="w-3.5 h-3.5 text-[#1B4332] shrink-0" />
                        ) : (
                          <User className="w-3.5 h-3.5 text-[#4A534E] shrink-0" />
                        )}
                        <div className="truncate">
                          <div className="font-semibold truncate">{acct.name}</div>
                          <div className="text-[11px] text-[#6D7671] truncate">{acct.email}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F3F0EA] text-[#4A534E] border border-[#E2DDD4]">
                        {acct.badge}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* User identity & logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-[#E2DDD4]">
              <div className="hidden xl:block text-right leading-tight">
                <div className="text-xs font-semibold text-[#1E2421]">{user?.name}</div>
                <div className="text-[11px] text-[#6D7671] capitalize">{user?.role}</div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="p-2 rounded text-[#4A534E] hover:text-[#991B1B] hover:bg-[#FDF2F2] transition-colors"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tablet/Mobile Nav */}
        <nav aria-label="Mobile" className="lg:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-[#E2DDD4]">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                  active
                    ? 'bg-[#EBF3EE] text-[#1B4332] font-semibold'
                    : 'text-[#4A534E] hover:bg-[#F3F0EA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {switchError && (
          <div className="py-1.5 text-xs text-[#991B1B] border-t border-[#E5B4B4]">
            {switchError}
          </div>
        )}
      </div>
    </header>
  );
}
