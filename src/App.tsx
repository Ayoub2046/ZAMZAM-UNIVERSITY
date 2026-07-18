import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  ClipboardList,
  Bookmark,
  BarChart,
  Users,
  Trash2,
  ListCollapse,
  LogOut,
  LogIn,
  CheckCircle,
  HelpCircle,
  Shield,
  Heart,
  Globe,
  ArrowRight,
  Sun,
  Moon,
  Menu,
  X,
  Settings,
  CalendarDays,
  School
} from 'lucide-react';
import ZustLogo from './components/ZustLogo';
import StudentForm from './components/StudentForm';
import DashboardView from './components/DashboardView';
import ReportCharts from './components/ReportCharts';
import UserManagement from './components/UserManagement';
import EvaluationSection from './components/EvaluationSection';
import ImportSection from './components/ImportSection';
import RecycleBin from './components/RecycleBin';
import BrandingSettings from './components/BrandingSettings';
import YearlyEvaluations from './components/YearlyEvaluations';
import SchoolsSection from './components/SchoolsSection';

type AppTab = 'dashboard' | 'fill-form' | 'evaluations' | 'yearly-evaluation' | 'schools' | 'reports' | 'import' | 'users' | 'recycle-bin' | 'logs' | 'settings';

interface UserSession {
  id: string;
  email: string;
  name: string;
  role: 'Admin' | 'Data Entry';
}

interface SystemLog {
  id: string;
  userName: string;
  userRole: string;
  action: string;
  details: string;
  timestamp: string;
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [isStudentGuestMode, setIsStudentGuestMode] = useState(false);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [portalDisplayName, setPortalDisplayName] = useState<string>('adminHMD');

  // Dark/Light theme mode state with local storage fallback
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setLogoUrl(data.logoUrl || '');
        setPortalDisplayName(
          (data.portalDisplayName || data.portal_display_name || 'adminHMD').toString().trim() || 'adminHMD'
        );
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  const applySettings = (data: { logoUrl?: string; portalDisplayName?: string; portal_display_name?: string }) => {
    if (data.logoUrl !== undefined) setLogoUrl(data.logoUrl || '');
    const name = (data.portalDisplayName || data.portal_display_name || '').toString().trim();
    if (name) setPortalDisplayName(name);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Login Form credentials
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Stats refreshing trigger to sync dashboards when additions/restorations are made
  const [refreshKey, setRefreshKey] = useState(0);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const triggerRefresh = () => setRefreshKey(prev => prev + 1);

  // Fetch server logs for the audit tab
  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Error loading logs:', err);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const email = loginEmail.trim().toLowerCase();
    const password = loginPassword;

    if (!email || !password) {
      setLoginError('Please enter your email and password.');
      return;
    }

    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const usersList = await res.json();
        const userMatched = usersList.find(
          (u: any) => String(u.email || '').trim().toLowerCase() === email
        );
        if (userMatched) {
          if (userMatched.status === 'Inactive') {
            setLoginError('This account is inactive. Contact an Admin.');
            return;
          }
          const defaultPassword =
            userMatched.id === 'usr_1' ? 'admin123' :
            userMatched.id === 'usr_2' ? 'fatima123' :
            userMatched.id === 'usr_3' ? 'abdi123' : '';
          const expectedPassword = userMatched.password || defaultPassword;
          if (password === expectedPassword) {
            setSession({
              id: userMatched.id,
              email: userMatched.email,
              name: userMatched.name,
              role: userMatched.role === 'Super Admin' ? 'Admin' : userMatched.role
            });
            setLoginPassword('');
            setActiveTab('dashboard');
            return;
          }
        }
      }
      setLoginError('Invalid email or password. Please try again.');
    } catch {
      setLoginError('Unable to reach the server. Please try again.');
    }
  };

  const handleLogout = () => {
    setSession(null);
    setIsStudentGuestMode(false);
    setActiveTab('fill-form');
  };

  useEffect(() => {
    fetchSettings();
    if (session) {
      fetchAuditLogs();
    }
  }, [session, activeTab, refreshKey]);

  // Sidebar navigation options
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Admin', 'Data Entry'] },
    { id: 'fill-form', label: 'Add Evaluation Form', icon: ClipboardList, roles: ['Admin', 'Data Entry'] },
    { id: 'evaluations', label: 'Student Evaluations', icon: Bookmark, roles: ['Admin', 'Data Entry'] },
    { id: 'yearly-evaluation', label: 'Yearly Evaluation Hub', icon: CalendarDays, roles: ['Admin'] },
    { id: 'schools', label: 'Schools Directory', icon: School, roles: ['Admin', 'Data Entry'] },
    { id: 'reports', label: 'Activity reports', icon: BarChart, roles: ['Admin'] },
    { id: 'import', label: 'Bulk Import', icon: ClipboardList, roles: ['Admin'] },
    { id: 'users', label: 'User management', icon: Users, roles: ['Admin'] },
    { id: 'recycle-bin', label: 'Recycle bin', icon: Trash2, roles: ['Admin'] },
    { id: 'logs', label: 'System logs', icon: ListCollapse, roles: ['Admin'] },
    { id: 'settings', label: 'Branding & Settings', icon: Settings, roles: ['Admin'] }
  ];

  return (
    <div className="min-h-screen font-sans flex flex-col transition-colors duration-300 relative">

      {/* ADMIN LAYOUT: SIDEBAR FIRST */}
      {session && !isStudentGuestMode ? (
        <div className="flex flex-col md:flex-row w-full min-h-screen relative">
          
          {/* DESKTOP PERMANENT SIDEBAR: FITS ALL THE LEFT SIDE */}
          <aside className="hidden md:flex md:w-64 shrink-0 fixed h-screen top-0 left-0 flex-col justify-between p-4 z-40 overflow-y-auto no-print transition-colors duration-300 section-subtle">
            <div className="space-y-6">
              {/* Branding Section */}
              <div className="flex items-center gap-2.5 pb-4">
                <ZustLogo size={36} logoUrl={logoUrl} />
                <div className="min-w-0">
                  <h2 className="font-display font-bold tracking-tight text-sm leading-none">{portalDisplayName}</h2>
                  <span className="text-[9px] font-bold uppercase tracking-wider block mt-1 truncate opacity-70">ZUST Baidoa Portal</span>
                </div>
              </div>

              {/* Navigation Tabs */}
              <nav className="space-y-1">
                <div className="text-[9px] font-bold uppercase tracking-wider px-2 mb-2 opacity-60">
                  Navigation Menu
                </div>
                {navItems
                  .filter(item => item.roles.includes(session.role))
                  .map(item => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as AppTab)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                          isActive
                            ? 'bg-black font-bold'
                            : 'hover:opacity-80 section-subtle'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
              </nav>
            </div>

            {/* Sticky bottom session info */}
            <div className="pt-4 space-y-3.5">
              <div className="section-subtle p-3 rounded-2xl flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-black flex items-center justify-center font-bold text-[11px] shrink-0 font-display">
                  {session.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-xs font-bold truncate">{session.name}</div>
                  <div className="text-[9px] font-bold uppercase tracking-wider block -mt-0.5 truncate opacity-70">Active Workspace</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 pl-2 text-[10px] font-semibold opacity-70">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black opacity-40"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-black"></span>
                </span>
                <span>System running smoothly</span>
              </div>
            </div>
          </aside>

          {/* MOBILE COLLAPSIBLE SIDEBAR DRAWER */}
          <AnimatePresence>
            {mobileSidebarOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMobileSidebarOpen(false)}
                  className="fixed inset-0 bg-black z-40 md:hidden"
                />
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                  className="fixed top-0 left-0 h-screen w-64 z-50 p-4 flex flex-col justify-between md:hidden"
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between pb-3">
                      <div className="flex items-center gap-2">
                        <ZustLogo size={30} logoUrl={logoUrl} />
                        <div>
                          <h2 className="font-display font-bold tracking-tight text-xs">{portalDisplayName}</h2>
                          <span className="text-[8px] font-bold uppercase tracking-wider opacity-70">ZUST Portal</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setMobileSidebarOpen(false)}
                        className="p-1 opacity-70 hover:opacity-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <nav className="space-y-1">
                      {navItems
                        .filter(item => item.roles.includes(session.role))
                        .map(item => {
                          const Icon = item.icon;
                          const isActive = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                setActiveTab(item.id as AppTab);
                                setMobileSidebarOpen(false);
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                                isActive
                                  ? 'bg-black font-bold'
                                  : 'opacity-80 hover:opacity-100 section-subtle'
                              }`}
                            >
                              <Icon className="w-4 h-4 shrink-0" />
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                    </nav>
                  </div>

                  <div className="pt-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center font-bold text-xs shrink-0">
                        {session.name.charAt(0)}
                      </div>
                      <div>
                        <div className="text-xs font-bold">{session.name}</div>
                        <div className="text-[8px] font-bold uppercase tracking-wider -mt-0.5 opacity-70">{session.role}</div>
                      </div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full section-subtle rounded-xl py-2 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out Session
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* MAIN DESKTOP CONTENT PANEL */}
          <main className="flex-1 min-w-0 md:ml-64 flex flex-col min-h-screen relative">
            
            {/* UNIFIED STICKY TOP NAVBAR */}
            <header className="w-full sticky top-0 z-30 px-4 sm:px-6 py-3 flex items-center justify-between no-print transition-colors duration-300 section-subtle">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Mobile Sidebar Hamburger Toggle */}
                <button
                  onClick={() => setMobileSidebarOpen(true)}
                  className="p-2 rounded-lg md:hidden shrink-0 cursor-pointer opacity-80 hover:opacity-100"
                  title="Open Navigation"
                >
                  <Menu className="w-5 h-5" />
                </button>
                
                {/* Elegant Search Bar */}
                <div className="relative w-full max-w-md hidden sm:block">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none opacity-50">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Search users, orders, reports"
                    className="w-full glass-input pl-10 pr-4 py-2 rounded-xl text-xs font-medium focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Action utilities on the right */}
              <div className="flex items-center gap-3 shrink-0">
                {/* Dark Mode Theme Toggle */}
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="p-2 rounded-xl transition-all cursor-pointer relative opacity-80 hover:opacity-100"
                  title="Toggle theme mood"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {/* Notifications Bell */}
                <button className="p-2 rounded-xl transition-all relative cursor-pointer opacity-80 hover:opacity-100">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black opacity-40"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-black"></span>
                  </span>
                </button>

                {/* Elegant User Dropdown Popup Profile */}
                <div className="relative">
                  <button
                    onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                    className="flex items-center gap-2 px-2.5 py-1.5 section-subtle rounded-xl transition-all cursor-pointer select-none"
                  >
                    <div className="w-7 h-7 rounded-full bg-black flex items-center justify-center font-bold text-xs shrink-0 font-display">
                      {session.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-xs font-bold hidden md:block">
                      {session.name}
                    </span>
                    <svg className={`w-3 h-3 transition-transform duration-200 ${isProfileDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  <AnimatePresence>
                    {isProfileDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setIsProfileDropdownOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 mt-2 w-48 rounded-2xl z-20 py-2 text-xs text-left section-subtle"
                        >
                          <div className="px-4 py-2">
                            <p className="font-bold">{session.name}</p>
                            <p className="text-[10px] font-bold uppercase mt-0.5 opacity-70">{session.role}</p>
                          </div>
                          
                          <button 
                            onClick={() => { setActiveTab('settings'); setIsProfileDropdownOpen(false); }} 
                            className="w-full text-left px-4 py-2 font-medium transition-colors hover:opacity-80"
                          >
                            Profile details
                          </button>
                          <button 
                            onClick={() => { setActiveTab('settings'); setIsProfileDropdownOpen(false); }} 
                            className="w-full text-left px-4 py-2 font-medium transition-colors hover:opacity-80"
                          >
                            Account settings
                          </button>
                          <button
                            onClick={() => { handleLogout(); setIsProfileDropdownOpen(false); }}
                            className="w-full text-left px-4 py-2 font-bold transition-colors hover:opacity-80"
                          >
                            Sign out
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </header>

            {/* Inner responsive padded container layout */}
            <div className="p-4 sm:p-6 lg:p-8 flex-1">
              <section className="flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab + '_' + refreshKey}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                  {activeTab === 'dashboard' && (
                    <DashboardView
                      portalDisplayName={portalDisplayName}
                      onNavigateToForm={() => setActiveTab('fill-form')}
                      onNavigateToEvaluation={() => setActiveTab('evaluations')}
                      onNavigateToReports={() => setActiveTab('reports')}
                    />
                  )}

                  {activeTab === 'fill-form' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-3 px-1">
                        <div>
                          <h3 className="font-display font-bold text-lg">Add New Student Evaluation</h3>
                          <p className="text-xs font-semibold opacity-70">Enter candidate evaluation responses manually in real-time.</p>
                        </div>
                      </div>
                      <StudentForm
                        isAdminMode={true}
                        onSubmitSuccess={() => {
                          triggerRefresh();
                          setActiveTab('evaluations');
                        }}
                      />
                    </div>
                  )}

                  {activeTab === 'evaluations' && (
                    <EvaluationSection
                      currentActorId={session.id}
                      onRefreshTrigger={triggerRefresh}
                    />
                  )}

                  {activeTab === 'yearly-evaluation' && (
                    <YearlyEvaluations currentActorId={session.id} />
                  )}

                  {activeTab === 'schools' && (
                    <SchoolsSection />
                  )}

                  {activeTab === 'reports' && (
                    <ReportCharts />
                  )}

                  {activeTab === 'import' && (
                    <ImportSection
                      currentActorId={session.id}
                      onImportSuccess={() => {
                        triggerRefresh();
                        setActiveTab('evaluations');
                      }}
                    />
                  )}

                  {activeTab === 'users' && (
                    <UserManagement currentActorId={session.id} />
                  )}

                  {activeTab === 'recycle-bin' && (
                    <RecycleBin
                      currentActorId={session.id}
                      onRestoreTrigger={triggerRefresh}
                    />
                  )}

                  {activeTab === 'logs' && (
                    <div className="space-y-4">
                      <div className="pb-2.5">
                        <h2 className="text-lg font-display font-bold flex items-center gap-1.5">
                          <ListCollapse className="w-5 h-5" />
                          Administrative Security Audit Trail
                        </h2>
                        <p className="text-xs mt-0.5 font-medium opacity-70">
                          Immutable security audit logs for actions performed inside the ZUST evaluations system.
                        </p>
                      </div>

                      <div className="glass-panel rounded-xl p-4 max-h-[500px] overflow-y-auto">
                        <div className="space-y-2">
                          {logs.map((log, index) => (
                            <div key={log.id || index} className="p-3 section-subtle rounded-xl flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 text-xs">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold">{log.userName}</span>
                                  <span className="text-[9px] section-subtle px-1.5 py-0.5 rounded font-bold opacity-80">{log.userRole}</span>
                                  <span className="font-bold px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider section-subtle">{log.action}</span>
                                </div>
                                <p className="font-medium opacity-80">{log.details}</p>
                              </div>
                              <span className="text-[9px] font-mono shrink-0 font-bold opacity-70">
                                {new Date(log.timestamp).toLocaleString()}
                              </span>
                            </div>
                          ))}

                          {logs.length === 0 && (
                            <p className="text-xs text-center py-4 font-semibold italic opacity-70">No activity logs recorded yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'settings' && (
                    <BrandingSettings
                      currentActorId={session.id}
                      onSettingsChanged={(data) => {
                        if (data) applySettings(data);
                        else fetchSettings();
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </section>
            </div>
          </main>
        </div>
      ) : (
        
        /* GUEST OR LOGIN MODE */
        <div className="min-h-screen flex flex-col justify-between">
          <header className="sticky top-0 z-40 no-print transition-colors duration-300 section-subtle">
            <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ZustLogo size={32} logoUrl={logoUrl} />
                <div>
                  <span className="font-display font-bold tracking-tight text-xs sm:text-sm">ZUST Baidoa Portal</span>
                  <span className="text-[9px] font-semibold uppercase tracking-wider block -mt-1 opacity-70">Student Evaluations System</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className="p-1.5 rounded-xl opacity-80 hover:opacity-100"
                  title="Toggle theme mood"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {isStudentGuestMode && (
                  <button
                    onClick={() => setIsStudentGuestMode(false)}
                    className="text-[10px] font-semibold flex items-center gap-1 section-subtle px-2.5 py-1.5 rounded-lg transition-all"
                  >
                    ← Sign In Portal
                  </button>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-4 py-6 flex flex-col items-center justify-center">
            {!session && !isStudentGuestMode ? (
              <div className="w-full max-w-md mx-auto my-6">
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-panel rounded-2xl p-6 space-y-5"
                >
                  <div className="text-center space-y-2">
                    <ZustLogo size={64} className="mx-auto" logoUrl={logoUrl} />
                    <h1 className="text-lg md:text-xl font-display font-bold tracking-tight">
                      University Student Evaluations
                    </h1>
                    <p className="text-[11px] font-semibold leading-relaxed opacity-70">
                      Zamzam University of Science and Technology — Baidoa Campus
                    </p>
                  </div>

                  {loginError && (
                    <div className="section-subtle text-[11px] rounded-lg p-2.5 flex gap-2 items-start">
                      <span className="font-bold shrink-0">!</span>
                      <p className="font-semibold">{loginError}</p>
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                    <div>
                      <label htmlFor="loginEmail" className="block font-semibold mb-1">Email</label>
                      <input
                        id="loginEmail"
                        type="email"
                        autoComplete="username"
                        required
                        className="w-full glass-input rounded-xl px-3 py-2.5 text-xs"
                        placeholder="name@zust.edu.so"
                        value={loginEmail}
                        onChange={e => setLoginEmail(e.target.value)}
                      />
                    </div>

                    <div>
                      <label htmlFor="loginPassword" className="block font-semibold mb-1">Password</label>
                      <input
                        id="loginPassword"
                        type="password"
                        autoComplete="current-password"
                        required
                        className="w-full glass-input rounded-xl px-3 py-2.5 text-xs font-semibold"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={e => setLoginPassword(e.target.value)}
                      />
                    </div>

                    <div className="pt-1.5">
                      <button
                        type="submit"
                        className="w-full bg-zust-blue rounded-xl py-2.5 font-display font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs"
                      >
                        <LogIn className="w-3.5 h-3.5" /> Sign In to Dashboard
                      </button>
                    </div>
                  </form>

                  <div className="relative flex py-1 items-center opacity-70">
                    <span className="mx-auto text-[9px] font-bold uppercase tracking-wider">Student Entry Gateway</span>
                  </div>

                  <div className="text-center">
                    <button
                      onClick={() => setIsStudentGuestMode(true)}
                      className="text-xs font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      Fill out Student Interest Form 2026 <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </div>
            ) : (
              <div className="w-full space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-sm font-display font-bold uppercase tracking-wider">Student Academic Registration</h3>
                  <div className="text-[10px] font-semibold italic flex items-center gap-1 section-subtle px-2.5 py-1 rounded-lg">
                    <Globe className="w-3.5 h-3.5" /> Public Portal Form
                  </div>
                </div>

                <StudentForm
                  onSubmitSuccess={() => {
                    triggerRefresh();
                  }}
                />
              </div>
            )}
          </main>
        </div>
      )}

      {/* FOOTER */}
      <footer className="py-4 mt-auto no-print text-center text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition-colors duration-300 section-subtle">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} Zamzam University of Science and Technology. All rights reserved.</span>
          <span>Baidoa Campus, Southwest State of Somalia</span>
        </div>
      </footer>
    </div>
  );
}
