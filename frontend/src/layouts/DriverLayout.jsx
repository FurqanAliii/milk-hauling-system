import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSync } from '../contexts/SyncContext';
import {
  Home,
  PlusCircle,
  History,
  User,
  LogOut,
  Wifi,
  WifiOff,
  RefreshCw,
  Bell,
  Menu,
  Truck
} from 'lucide-react';

const DriverLayout = () => {
  const { user, driver, logout } = useAuth();
  const syncContext = useSync();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogoClick = () => {
    navigate('/driver', { replace: true });
  };

  console.log('DriverLayout rendering', { user, driver, syncContext });

  const { isOnline, isSyncing, pendingChanges, syncData } = syncContext;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/driver': return 'Dashboard';
      case '/driver/new-ticket': return 'New Load';
      case '/driver/history': return 'History';
      default: return 'Milk Hauling';
    }
  };

  const navItems = [
    { to: '/driver', icon: Home, label: 'Home', end: true },
    { to: '/driver/new-ticket', icon: PlusCircle, label: 'Start Shift', isStartShift: true },
    { to: '/driver/history', icon: History, label: 'History' },
    { to: '/driver/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="min-h-screen flex bg-secondary-50 font-sans pb-20 md:pb-0">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-secondary-900 text-white shadow-xl z-20">
        <div className="p-6 flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={handleLogoClick}>
          <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-900/20">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-display tracking-tight">Milk Hauling</h1>
            <p className="text-xs text-secondary-400 font-medium">Driver Portal</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          <p className="px-4 text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-2">Main Menu</p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden ${isActive
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-900/20 font-medium'
                  : 'text-secondary-400 hover:bg-secondary-800 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5 relative z-10" />
              <span className="relative z-10">{item.label}</span>
              {/* Active indicator */}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-400 rounded-r-full opacity-0 transition-opacity duration-200" />
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-secondary-800">
          <div className="bg-secondary-800/50 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-inner">
                {driver && driver.firstName ? driver.firstName[0] : (user?.username?.[0] || 'D')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-white">
                  {driver && driver.firstName ? `${driver.firstName} ${driver.lastName}` : (user?.username || 'Driver')}
                </p>
                <p className="text-xs text-secondary-400 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-secondary-700 hover:bg-secondary-600 text-xs font-medium text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 relative h-screen overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0 opacity-5 pointer-events-none">
          <img
            src="/assets/pexels-alpography-14194507.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        {/* Top Header */}
        <header className="bg-primary-600 text-white px-4 py-4 shadow-lg sticky top-0 z-30 lg:hidden">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20 shadow-inner">
                <span className="font-bold font-display text-lg tracking-wider">M</span>
              </div>
              <div>
                <h1 className="text-lg font-bold font-display leading-tight">{getPageTitle()}</h1>
                <p className="text-xs text-primary-100 font-medium opacity-90">
                  {driver && driver.firstName ? `${driver.firstName} ${driver.lastName}` : (user?.username || 'Driver')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={syncData}
                disabled={isSyncing || !isOnline}
                className={`
                  p-2.5 rounded-full transition-all duration-300 relative overflow-hidden group
                  ${isSyncing ? 'bg-primary-500 cursor-wait' : 'hover:bg-primary-500 active:scale-95'}
                `}
              >
                <RefreshCw className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} />
                {pendingChanges > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-yellow-400 border border-primary-600 w-2.5 h-2.5 rounded-full animate-pulse shadow-md"></span>
                )}
              </button>

              <div className={`
                px-3 py-1.5 rounded-full flex items-center gap-2 text-xs font-bold shadow-inner 
                ${isOnline ? 'bg-green-500/20 text-green-100 border border-green-500/30' : 'bg-red-500/20 text-red-100 border border-red-500/30'}
              `}>
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              </div>
            </div>
          </div>
        </header>

        {/* Desktop Action Header */}
        <header className="hidden lg:flex bg-white/80 backdrop-blur-md sticky top-0 z-30 border-b border-secondary-200 px-8 py-4 items-center justify-between shadow-sm">
          <h2 className="text-xl font-bold text-secondary-900">{getPageTitle()}</h2>
          <div className="flex items-center gap-4">
            <button
              onClick={syncData}
              disabled={isSyncing || !isOnline}
              className={`
                    p-2 rounded-full transition-all duration-300 relative text-secondary-500 hover:bg-secondary-100
                    ${isSyncing ? 'animate-spin text-primary-600' : ''}
                  `}
              title="Sync Data"
            >
              <RefreshCw className="w-5 h-5" />
              {pendingChanges > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-yellow-500 rounded-full border-2 border-white"></span>
              )}
            </button>
            <div className="h-8 w-px bg-secondary-200"></div>
            <div className="flex items-center gap-2 text-sm text-secondary-600">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}></span>
              {isOnline ? 'Online' : 'Offline'}
            </div>
          </div>
        </header>

        {/* Sync Warning Banner */}
        {pendingChanges > 0 && (
          <div className="bg-yellow-50 border-b border-yellow-100 px-4 py-2 text-xs text-yellow-800 text-center font-medium lg:px-8">
            You have {pendingChanges} unsynced changes. Tap refresh to sync when online.
          </div>
        )}

        {/* Content */}
        <main className="flex-1 overflow-auto w-full p-4 lg:p-8 max-w-7xl mx-auto z-10 relative">
          <Outlet />
        </main>
      </div>

      {/* Bottom navigation - Mobile Only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-secondary-200 px-6 py-2 safe-area-inset-bottom z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] lg:hidden">
        <div className="flex justify-between items-center max-w-lg mx-auto">
          {navItems.filter(i => !i.isProfile).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center p-2 rounded-xl transition-all duration-300 w-16 group ${isActive ? 'text-primary-600 -translate-y-1' : 'text-secondary-400 hover:text-secondary-600'}`
              }
            >
              {({ isActive }) => (
                <>
                  {item.isStartShift ? (
                    <div className={`
                        absolute -top-6 bg-primary-600 text-white p-3 rounded-full shadow-lg shadow-primary-600/40 border-4 border-secondary-50 transition-transform duration-300
                        ${isActive ? 'scale-110 bg-primary-700' : 'scale-100'}
                     `}>
                      <PlusCircle className="w-7 h-7" />
                    </div>
                  ) : (
                    <div className={`mb-1 p-0.5 rounded-lg transition-colors duration-300 ${isActive ? 'bg-primary-50' : 'bg-transparent'}`}>
                      <item.icon className={`w-6 h-6 ${isActive ? 'fill-current' : ''}`} />
                    </div>
                  )}
                  <span className={`text-[10px] font-medium tracking-wide ${item.isStartShift ? 'mt-7' : ''}`}>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}

          <button
            onClick={handleLogout}
            className="flex flex-col items-center p-2 text-secondary-400 hover:text-red-500 w-16 transition-colors"
          >
            <div className="mb-1 p-0.5">
              <LogOut className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-medium tracking-wide">Logout</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default DriverLayout;
