import {useEffect, useState, type FormEvent} from 'react';
import {
  ArrowLeft,
  FolderOpen,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Phone,
  Settings,
  X,
} from 'lucide-react';
import type {AdminUser, WebsiteSettings} from '../../types';
import {apiRequest, clearAdminSession, setAdminSession} from '../../lib/api';
import AdminOverview from './AdminOverview';
import AdminProducts from './AdminProducts';
import AdminCategories from './AdminCategories';
import AdminInquiries from './AdminInquiries';
import AdminReviews from './AdminReviews';
import AdminContactSettings from './AdminContactSettings';
import AdminWebsiteSettings from './AdminWebsiteSettings';

interface AdminAppProps {
  settings: WebsiteSettings;
  onNavigateHome: () => void;
  onRefreshPublic: () => void;
}

const MENU = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'products', label: 'Products', icon: Package},
  {id: 'categories', label: 'Categories', icon: FolderOpen},
  {id: 'inquiries', label: 'Inquiries', icon: Inbox},
  {id: 'reviews', label: 'Reviews', icon: MessageSquare},
  {id: 'contact', label: 'Contact Channels', icon: Phone},
  {id: 'settings', label: 'Website Settings', icon: Settings},
  {id: 'password', label: 'Password', icon: KeyRound},
];

export default function AdminApp({settings, onNavigateHome, onRefreshPublic}: AdminAppProps) {
  const [checking, setChecking] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [section, setSection] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    document.title = `Admin Dashboard — ${settings.site_name}`;
    apiRequest<{
      has_admin: boolean;
      authenticated: boolean;
      admin?: AdminUser;
      csrfToken?: string;
    }>('/api/admin/status', {isAdmin: true})
      .then((res) => {
        setHasAdmin(res.has_admin);
        if (res.authenticated && res.admin) {
          setAdmin(res.admin);
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [settings.site_name]);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await apiRequest<{
        admin: AdminUser;
        csrfToken: string;
        sessionToken: string;
      }>('/api/admin/setup', {
        method: 'POST',
        isMutation: true,
        body: JSON.stringify({username: username.trim(), password}),
      });
      setAdminSession(res.sessionToken, res.csrfToken);
      setHasAdmin(true);
      setAdmin(res.admin);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await apiRequest<{
        admin: AdminUser;
        csrfToken: string;
        sessionToken: string;
      }>('/api/admin/login', {
        method: 'POST',
        isMutation: true,
        body: JSON.stringify({username: username.trim(), password}),
      });
      setAdminSession(res.sessionToken, res.csrfToken);
      setAdmin(res.admin);
      setPassword('');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', {method: 'POST', isAdmin: true}).catch(() => {});
    clearAdminSession();
    setAdmin(null);
    setSection('overview');
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    try {
      await apiRequest('/api/admin/change-password', {
        method: 'POST',
        isAdmin: true,
        isMutation: true,
        body: JSON.stringify({current_password: currentPw, new_password: newPw}),
      });
      setCurrentPw('');
      setNewPw('');
      setPwMsg('Password updated successfully.');
    } catch (err) {
      setPwErr((err as Error).message);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F5F0E8] flex items-center justify-center p-6">
        <p className="text-sm text-[#6B5748]">Checking workshop dashboard…</p>
      </div>
    );
  }

  // One-time setup or Login view
  if (!admin) {
    const isSetup = !hasAdmin;
    return (
      <div className="min-h-screen bg-[#F5F0E8] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-md surface-card p-7 sm:p-9 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#A47750]">{settings.site_name}</p>
            <h1 className="font-display text-4xl font-medium text-[#39291F] mt-1">
              {isSetup ? 'First-Time Admin Setup' : 'Admin Sign In'}
            </h1>
            <p className="mt-2 text-sm text-[#6B5748] leading-relaxed">
              {isSetup
                ? 'Create your administrator account below. Once completed, this one-time setup screen locks permanently.'
                : 'Sign in to manage pieces, categories, inquiries, reviews, and studio settings.'}
            </p>
          </div>

          {authError && (
            <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
              {authError}
            </div>
          )}

          <form onSubmit={isSetup ? handleSetup : handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-user" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Username
              </label>
              <input
                id="admin-user"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isSetup ? 'e.g. halleta' : 'Enter username'}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="admin-pass" className="block text-sm font-medium text-[#39291F] mb-1.5">
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={isSetup ? 8 : 1}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSetup ? 'At least 8 characters' : 'Enter password'}
                className="field-input"
              />
            </div>
            {isSetup && (
              <div>
                <label htmlFor="admin-pass-confirm" className="block text-sm font-medium text-[#39291F] mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="field-input"
                />
              </div>
            )}
            <button type="submit" disabled={authBusy} className="btn-primary w-full mt-2">
              {authBusy ? 'Please wait…' : isSetup ? 'Create Admin Account' : 'Sign In'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#EFE8DC] text-center">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B5748] hover:text-[#39291F] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to public website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectSection = (id: string) => {
    setSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#39291F] text-[#FFFDF8] px-4 h-14 flex items-center justify-between gap-3">
        <span className="font-display text-lg font-medium truncate">{settings.site_name}</span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle admin menu"
          className="w-10 h-10 rounded-full border border-[#614838] flex items-center justify-center shrink-0 cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:flex lg:flex-col lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-[#39291F] text-[#F5F0E8] p-4 sm:p-5 shrink-0`}
      >
        <div className="hidden lg:block pb-6 border-b border-[#533E30]">
          <p className="text-xs text-[#C5A46D]">Workshop Admin</p>
          <p className="font-display text-2xl font-medium text-[#FFFDF8] mt-0.5 leading-snug">
            {settings.site_name}
          </p>
        </div>

        <nav aria-label="Admin sections" className="lg:mt-6 space-y-1 flex-1">
          {MENU.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 min-h-[44px] py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#533E30] text-[#FFFDF8]'
                    : 'text-[#DDD1C0] hover:bg-[#49362A] hover:text-[#FFFDF8]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-[#C5A46D]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-5 pt-4 border-t border-[#533E30] space-y-1.5">
          <p className="text-xs text-[#CBBCA8] px-3">Signed in as {admin.username}</p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full flex items-center gap-2.5 px-3.5 min-h-[44px] py-2 rounded-xl text-sm text-[#DDD1C0] hover:bg-[#49362A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Public Site</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 min-h-[44px] py-2 rounded-xl text-sm text-[#F2CFC6] hover:bg-[#49362A] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 xl:p-12 w-full min-w-0">
        {section === 'overview' && <AdminOverview onSelectSection={selectSection} />}
        {section === 'products' && <AdminProducts onDataChanged={onRefreshPublic} />}
        {section === 'categories' && <AdminCategories onDataChanged={onRefreshPublic} />}
        {section === 'inquiries' && <AdminInquiries />}
        {section === 'reviews' && <AdminReviews onDataChanged={onRefreshPublic} />}
        {section === 'contact' && <AdminContactSettings onDataChanged={onRefreshPublic} />}
        {section === 'settings' && <AdminWebsiteSettings onDataChanged={onRefreshPublic} />}
        {section === 'password' && (
          <div className="max-w-md space-y-6">
            <div>
              <p className="text-xs font-medium text-[#A47750]">Security</p>
              <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#39291F]">
                Change Password
              </h1>
            </div>
            {pwErr && (
              <div role="alert" className="rounded-xl bg-[#F8ECE8] border border-[#DFBEB4] p-3.5 text-sm text-[#8E3B2E]">
                {pwErr}
              </div>
            )}
            {pwMsg && (
              <div role="status" className="rounded-xl bg-[#EEF3EC] border border-[#C7D7C2] p-3.5 text-sm text-[#2E4F28]">
                {pwMsg}
              </div>
            )}
            <form onSubmit={handleChangePassword} className="surface-card p-6 space-y-4">
              <div>
                <label htmlFor="pw-curr" className="block text-sm font-medium text-[#39291F] mb-1.5">
                  Current Password
                </label>
                <input
                  id="pw-curr"
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="pw-new" className="block text-sm font-medium text-[#39291F] mb-1.5">
                  New Password (min 8 characters)
                </label>
                <input
                  id="pw-new"
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="field-input"
                />
              </div>
              <button type="submit" className="btn-primary">
                Update Password
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
