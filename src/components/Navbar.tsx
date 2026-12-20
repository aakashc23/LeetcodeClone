import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { 
  Code, 
  Menu, 
  X, 
  User, 
  LogOut, 
  Shield, 
  Moon, 
  Sun, 
  Coins,
  Flame,
  ChevronDown,
  Search,
  Rss,
  ListChecks,
  GraduationCap,
  RotateCcw,
  Settings as SettingsIcon,
  Bell
} from 'lucide-react';
import { OPEN_PALETTE_EVENT } from './ux/GlobalUX';
import NotificationBell from './social/NotificationBell';

/** Personal pages shown in the account menu (desktop) and the drawer (mobile). */
const ACCOUNT_LINKS = [
  { to: '/feed', label: 'Following feed', icon: Rss },
  { to: '/lists', label: 'My lists', icon: ListChecks },
  { to: '/study-plans', label: 'Study plans', icon: GraduationCap },
  { to: '/review', label: 'Review queue', icon: RotateCcw },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');
  const profileRef = useRef<HTMLDivElement>(null);

  // Close menus on route change, Escape and outside click.
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsProfileOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setIsProfileOpen(false); setIsMobileMenuOpen(false); }
    };
    const onDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, []);
  useEffect(() => {
    // Lock background scroll while the mobile drawer is open.
    if (!isMobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isMobileMenuOpen]);

  const navItems = [
    { path: '/problems', label: 'Problems' },
    { path: '/top', label: 'Discuss' },
    { path: '/contest', label: 'Contest' },
    { path: '/game', label: 'Game' },
    { path: '/interview', label: 'Interview' },
    { path: '/meet', label: 'Meet' },
    { path: '/chats', label: 'Chat' }
  ];

  // Emit game leave event when navigating away from game page
  const handleNavigation = (path: string) => {
    if (location.pathname.includes('/game') && !path.includes('/game')) {
      const event = new CustomEvent('gameNavigation', { detail: { leavingGame: true } });
      window.dispatchEvent(event);
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <nav aria-label="Primary" className={`sticky top-0 z-50 border-b transition-colors duration-200 ${
      isDark 
        ? 'glass-black border-transparent' 
        : 'bg-white/85 backdrop-blur-md border-yellow-700/20'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link 
            to="/" 
            onClick={() => handleNavigation('/')} 
            className="flex items-center space-x-2 group shrink-0"
            aria-label="CodeThrone home"
          >
            <div className="p-1.5 rounded-lg bg-gradient-to-br from-yellow-300 to-yellow-600 shadow-gold-sm group-hover:shadow-gold-glow transition-shadow">
              <Code className="h-5 w-5 text-black" aria-hidden="true" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-gold-gradient">
              CodeThrone
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => handleNavigation(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3 xl:px-4 py-2 text-[15px] font-semibold transition-colors duration-200 rounded-lg whitespace-nowrap ${
                    active
                      ? isDark ? 'text-yellow-300' : 'text-yellow-800'
                      : isDark
                        ? 'text-gray-300 hover:text-white hover:bg-yellow-400/10'
                        : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute left-3 right-3 -bottom-[13px] h-0.5 rounded-full bg-gradient-to-r from-yellow-300 to-yellow-600 transition-all duration-300 origin-center ${
                      active ? 'opacity-100 scale-x-100 shadow-[0_0_10px_rgba(245,197,24,0.7)]' : 'opacity-0 scale-x-0'
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          {/* Desktop Right Section */}
          <div className="hidden lg:flex items-center space-x-3">
            {/* Command palette trigger */}
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search (command palette)"
              aria-keyshortcuts="Control+K Meta+K"
              className={`group flex items-center gap-2 pl-3 pr-2 h-9 rounded-lg border text-sm transition-colors ${
                isDark
                  ? 'border-white/10 bg-white/5 text-gray-400 hover:text-white hover:border-yellow-400/40'
                  : 'border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-800 hover:border-yellow-500/60'
              }`}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline pr-1">Search</span>
              <kbd className="ct-kbd">{IS_MAC ? '\u2318K' : 'Ctrl K'}</kbd>
            </button>
            {/* Streak Fire Icon */}
            {user && (
              <div className={`flex items-center px-3 py-1.5 rounded-lg border transition-colors duration-200 ${isDark ? 'bg-orange-900/20 border-orange-800 text-orange-400' : 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100'}`}
                   title="Current Streak">
                <Flame className="h-4 w-4 mr-1 animate-pulse" />
                <span className="text-sm font-medium">{user.stats?.currentStreak || 0}</span>
              </div>
            )}
            {user && <NotificationBell />}
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg transition-colors duration-200 ${
                isDark
                  ? 'text-gray-400 hover:text-white hover:bg-gray-800'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              }`}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            {user ? (
              <div className="flex items-center space-x-3">
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className={`flex items-center gap-1.5 px-3 h-9 rounded-lg border text-sm font-semibold transition-colors ${
                      isActive('/admin')
                        ? 'btn-gold border-transparent'
                        : isDark
                          ? 'border-yellow-400/40 text-yellow-300 hover:bg-yellow-400/10'
                          : 'border-yellow-600/50 text-yellow-800 hover:bg-yellow-50'
                    }`}
                  >
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    Admin
                  </Link>
                )}
                {/* Coins */}
                <Link
                  to="/redeem"
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border transition-colors duration-200 ${
                    isDark
                      ? 'bg-yellow-900/20 border-yellow-800 text-yellow-400 hover:bg-yellow-900/30'
                      : 'bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100'
                  }`}
                >
                  <Coins className="h-4 w-4" />
                  <span className="text-sm font-medium">{user.coins || 0}</span>
                </Link>

                {/* Profile Dropdown */}
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    aria-haspopup="menu"
                    aria-expanded={isProfileOpen}
                    aria-label="Account menu"
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border transition-colors duration-200 ${
                      isDark
                        ? 'border-gray-700 hover:bg-gray-800'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {user.profile?.avatar && !user.profile.avatar.startsWith('default:') ? (
                      <img
                        src={user.profile.avatar}
                        alt={user.username}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-6 h-6 bg-gradient-to-br from-yellow-300 to-yellow-600 text-black rounded-full flex items-center justify-center">
                        <User className="h-3 w-3 text-black" />
                      </div>
                    )}
                    <span className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      {user.username}
                    </span>
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  </button>
                  
                  {isProfileOpen && (
                    <div role="menu" className={`absolute right-0 mt-2 w-56 rounded-lg shadow-lg border py-1 ${
                      isDark
                        ? 'bg-ink-800 border-yellow-400/20'
                        : 'bg-white border-gray-200'
                    }`}>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          className={`flex items-center px-4 py-2 text-sm transition-colors ${
                            isDark
                              ? 'text-gray-300 hover:bg-gray-700'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <Shield className="h-4 w-4 mr-3" />
                          Admin Dashboard
                        </Link>
                      )}
                      
                      <Link
                        to={`/profile/${user.username}`}
                        className={`flex items-center px-4 py-2 text-sm transition-colors ${
                          isDark
                            ? 'text-gray-300 hover:bg-gray-700'
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <User className="h-4 w-4 mr-3" />
                        Profile
                      </Link>
                      {ACCOUNT_LINKS.map(({ to, label, icon: Icon }) => (
                        <Link
                          key={to}
                          to={to}
                          role="menuitem"
                          className={`flex items-center px-4 py-2 text-sm transition-colors ${
                            isDark
                              ? 'text-gray-300 hover:bg-gray-700'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <Icon className="h-4 w-4 mr-3" aria-hidden="true" />
                          {label}
                        </Link>
                      ))}
                      
                      <hr className={`my-1 ${isDark ? 'border-gray-700' : 'border-gray-200'}`} />
                      
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className={`px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                    isDark
                      ? 'text-gray-300 hover:text-white'
                      : 'text-gray-700 hover:text-gray-900'
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="btn-gold px-4 py-2 rounded-lg text-sm"
                >
                  Start Learning →
                </Link>
              </div>
            )}
          </div>

          {/* Mobile: search + menu */}
          <div className="lg:hidden flex items-center gap-1">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Search"
            className={`p-2 rounded-lg transition-colors duration-200 ${
              isDark ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          {user && <NotificationBell />}
          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            className={`lg:hidden p-2 rounded-lg transition-colors duration-200 ${
              isDark
                ? 'text-gray-400 hover:text-white hover:bg-gray-800'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          </div>
        </div>

        {/* Mobile Navigation Overlay */}
        {isMobileMenuOpen && createPortal(
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            ></div>
            
            {/* Mobile Menu */}
            <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className={`fixed top-0 left-0 w-80 max-w-[85vw] h-full overflow-y-auto z-50 lg:hidden transform transition-transform duration-300 ${
              isDark ? 'bg-ink-900 border-r border-yellow-400/15' : 'bg-white border-r border-gray-200'
            } shadow-2xl`}>
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
                <Link 
                  to="/" 
                  className="flex items-center space-x-2"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Code className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
                  <span className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    CodeThrone
                  </span>
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className={`p-2 rounded-lg transition-colors duration-200 ${
                    isDark
                      ? 'text-gray-400 hover:text-white hover:bg-gray-800'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Navigation Items */}
              <div className="px-6 py-4 space-y-2">
                {navItems.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => handleNavigation(item.path)}
                      aria-current={active ? 'page' : undefined}
                      className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-200 ${
                        active
                          ? isDark ? 'text-yellow-300 bg-yellow-400/10' : 'text-yellow-800 bg-yellow-50'
                          : isDark ? 'text-gray-300 hover:text-white hover:bg-gray-800' : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
              
              {/* User Section */}
              {user ? (
                <div>
                  <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
                    {/* Coins and Streak in same line */}
                    <div className="flex items-center justify-between">
                      <Link
                        to="/redeem"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-200 ${
                          isDark
                            ? 'text-yellow-400 hover:bg-gray-800'
                            : 'text-yellow-700 hover:bg-gray-50'
                        }`}
                      >
                        <Coins className="h-4 w-4 mr-3" />
                        Coins ({user.coins || 0})
                      </Link>
                      {/* Streak Fire Icon inline */}
                      <div className={`flex items-center px-3 py-1.5 rounded-lg border transition-colors duration-200 ${isDark ? 'bg-orange-900/20 border-orange-800 text-orange-400' : 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100'}`}
                           title="Current Streak">
                        <Flame className="h-4 w-4 mr-1 animate-pulse" />
                        <span className="text-sm font-medium">{user.stats?.currentStreak || 0}</span>
                      </div>
                    </div>

                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-200 ${
                        isDark
                          ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                          : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      <Shield className="h-4 w-4 mr-3" />
                      Admin
                    </Link>
                  )}
                  
                  <Link
                    to={`/profile/${user.username}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-200 ${
                      isDark
                        ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                        : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <User className="h-4 w-4 mr-3" />
                    Profile
                  </Link>
                  {ACCOUNT_LINKS.map(({ to, label, icon: Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-200 ${
                        isDark
                          ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                          : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="h-4 w-4 mr-3" aria-hidden="true" />
                      {label}
                    </Link>
                  ))}
                  
                  <button
                    onClick={handleLogout}
                    className="flex items-center w-full px-4 py-3 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-200"
                  >
                    <LogOut className="h-4 w-4 mr-3" />
                    Logout
                  </button>
                </div>
                </div>
              ) : (
                <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 space-y-3">
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`block w-full px-4 py-3 text-center text-sm font-medium border rounded-lg transition-colors duration-200 ${
                      isDark
                        ? 'border-gray-700 text-gray-300 hover:bg-gray-800'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block w-full px-4 py-3 text-center text-sm btn-gold rounded-lg"
                  >
                    Start Learning →
                  </Link>
                </div>
              )}

              {/* Theme Toggle */}
              <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800">
                <button
                  onClick={toggleTheme}
                  className={`flex items-center w-full px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    isDark
                      ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                      : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {isDark ? (
                    <>
                      <Sun className="h-4 w-4 mr-3" />
                      Light Mode
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 mr-3" />
                      Dark Mode
                    </>
                  )}
                </button>
              </div>
            </div>
          </>,
          document.body
        )}
      </div>
    </nav>
  );
};

export default Navbar;
