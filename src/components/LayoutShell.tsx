import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  FileText,
  ClipboardCheck,
  BarChart3,
  FileSpreadsheet,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  LogIn,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type { AuthUser, RecentActivityItem } from '../types/analytics';
import { managementApi } from '../services/api';

interface LayoutShellProps {
  children: React.ReactNode;
  academicYear: string;
  academicYears: string[];
  onAcademicYearChange: (year: string) => void;
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;
  recentActivity: RecentActivityItem[];
  liveStreamConnected: boolean;
  lastUpdatedAt: string | null;
  currentUser: AuthUser;
  onUserChange: (user: AuthUser) => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/drives', label: 'Job Drives', icon: Briefcase },
  { to: '/applications', label: 'Applications', icon: FileText },
  { to: '/interviews', label: 'Interview Management', icon: ClipboardCheck },
  { to: '/analytics', label: 'Placement Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  children,
  academicYear,
  academicYears,
  onAcademicYearChange,
  globalSearch,
  onGlobalSearchChange,
  recentActivity,
  liveStreamConnected,
  lastUpdatedAt,
  currentUser,
  onUserChange,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('director@smartplacement.edu');
  const [loginPassword, setLoginPassword] = useState('Admin@2026');
  const [loginError, setLoginError] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const location = useLocation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const user = await managementApi.login(loginEmail, loginPassword);
      onUserChange(user);
      setAuthModalOpen(false);
      setProfileOpen(false);
    } catch (err: any) {
      setLoginError(err?.response?.data?.error || 'Invalid credentials');
    }
  };

  const quickRoleSwitch = async (email: string, password: string) => {
    setLoginEmail(email);
    setLoginPassword(password);
    try {
      const user = await managementApi.login(email, password);
      onUserChange(user);
      setProfileOpen(false);
    } catch {
      setAuthModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/35 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 17l6-6 4 4 6-8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 7h4v4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
              SmartPlacement
            </span>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700">Live Sync</span>
            <span className={liveStreamConnected ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
              {liveStreamConnected ? 'SSE Connected' : 'Reconnecting'}
            </span>
          </div>
          {lastUpdatedAt && (
            <div className="text-[11px] text-slate-400 tabular-nums">
              Updated {new Date(lastUpdatedAt).toLocaleTimeString()}
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search companies, roles, students, roll numbers..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Academic Year Selector */}
            <div className="flex items-center gap-2">
              <label htmlFor="top-academic-year" className="hidden sm:inline text-xs font-medium text-slate-500 whitespace-nowrap">
                Academic Year
              </label>
              <select
                id="top-academic-year"
                value={academicYear}
                onChange={(e) => onAcademicYearChange(e.target.value)}
                className="h-9 px-3 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 tabular-nums"
              >
                <option value="ALL">All Cycles</option>
                {academicYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Placement activity notifications"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {recentActivity.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-600" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Recent Recruitment Updates</span>
                    <span className="text-xs text-slate-500 tabular-nums">{recentActivity.length} latest</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {recentActivity.slice(0, 6).map((act) => (
                      <div key={act.id} className="px-4 py-2.5 text-xs hover:bg-slate-50">
                        <div className="font-medium text-slate-900">
                          {act.studentName} · {act.companyName}
                        </div>
                        <div className="text-slate-500 mt-0.5 flex items-center justify-between">
                          <span>{act.status} · {act.jobRole}</span>
                          <span className="font-mono tabular-nums">{act.salaryLpa} LPA</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className="h-9 pl-1.5 pr-2.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                {!avatarFailed ? (
                  <img
                    src="/src/assets/images/avatar_placement_director_1796977978470.jpg"
                    alt={currentUser.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-6 h-6 rounded-md object-cover shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-md bg-blue-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {currentUser.fullName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="hidden md:flex flex-col items-start leading-tight text-left">
                  <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {currentUser.fullName}
                  </span>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">
                    {currentUser.role.replace('_', ' ')}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-40 p-2">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <div className="text-sm font-semibold text-slate-900">{currentUser.fullName}</div>
                    <div className="text-xs text-slate-500 truncate">{currentUser.email}</div>
                  </div>
                  <div className="px-3 py-1.5 text-[11px] font-medium text-slate-400">
                    Switch RBAC Session
                  </div>
                  <button
                    type="button"
                    onClick={() => quickRoleSwitch('director@smartplacement.edu', 'Admin@2026')}
                    className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between"
                  >
                    <span>Admin · Placement Director</span>
                    {currentUser.role === 'ADMIN' && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => quickRoleSwitch('tpo@smartplacement.edu', 'Officer@2026')}
                    className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between"
                  >
                    <span>Placement Officer</span>
                    {currentUser.role === 'PLACEMENT_OFFICER' && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="w-full mt-1 px-3 py-2 text-left text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-lg flex items-center gap-2 border-t border-slate-100"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In with Credentials</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* JWT Sign-In Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Role-Based Authentication
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              {loginError && (
                <div className="text-xs text-red-600 font-medium">{loginError}</div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Authenticate JWT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
