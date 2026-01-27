import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Truck,
  Users,
  Home as FarmIcon,
  Factory,
  Container,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  ChevronDown
} from 'lucide-react';
import { useState } from 'react';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogoClick = () => {
    navigate('/admin', { replace: true });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/admin/haulers', icon: Truck, label: 'Haulers' },
    { to: '/admin/drivers', icon: Users, label: 'Drivers' },
    { to: '/admin/farms', icon: FarmIcon, label: 'Farms' },
    { to: '/admin/plants', icon: Factory, label: 'Plants' },
    { to: '/admin/tanks', icon: Container, label: 'Tanks' },
  ];

  const getPageTitle = () => {
    const currentItem = navItems.find(item => item.to === location.pathname);
    if (currentItem) return currentItem.label;
    if (location.pathname.includes('/admin/haulers')) return 'Hauler Management';
    if (location.pathname.includes('/admin/drivers')) return 'Driver Management';
    if (location.pathname.includes('/admin/farms')) return 'Farm Management';
    if (location.pathname.includes('/admin/plants')) return 'Plant Management';
    if (location.pathname.includes('/admin/tickets')) return 'Ticket Management';
    return 'Dashboard';
  };

  return (
    <div className="min-h-screen flex bg-secondary-50 font-sans">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-secondary-900 text-white shadow-xl z-20">
        <div className="p-6 flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={handleLogoClick}>
          <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-900/20">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-display tracking-tight">Milk Hauling</h1>
            <p className="text-xs text-secondary-400 font-medium">Admin Portal</p>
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
                {user?.username?.[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-white">{user?.username}</p>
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

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-secondary-900/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Mobile */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-secondary-900 text-white transform transition-transform duration-300 cubic-bezier(0.4, 0, 0.2, 1) lg:hidden shadow-2xl
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-secondary-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center text-white">
              <Truck className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg">Milk Hauling</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="text-secondary-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'text-secondary-400 hover:bg-secondary-800 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-secondary-800">
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-3 text-secondary-300 hover:text-white w-full py-3 rounded-xl hover:bg-secondary-800 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 relative">
        {/* Background Image */}
        <div className="absolute inset-0 z-0 opacity-5 pointer-events-none">
          <img
            src="/assets/pexels-polina-tankilevitch-3735192.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        {/* Top Header */}
        <header className="bg-white/80 backdrop-blur-md sticky top-0 z-30 border-b border-secondary-200 px-4 py-3 md:px-8 md:py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-secondary-600 hover:bg-secondary-100 rounded-lg transition-colors">
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-bold text-secondary-900 hidden md:block">{getPageTitle()}</h2>
          </div>

          <div className="flex items-center gap-3 md:gap-6">
            {/* Search Bar - Hidden on small mobile */}
            <div className="hidden md:flex relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400 group-focus-within:text-primary-500 transition-colors" />
              <input
                type="text"
                placeholder="Search..."
                className="pl-9 pr-4 py-2 bg-secondary-100 border-none rounded-full text-sm w-48 focus:w-64 focus:ring-2 focus:ring-primary-500/20 focus:bg-white transition-all duration-300"
              />
            </div>

            <button className="relative p-2 text-secondary-400 hover:text-secondary-600 hover:bg-secondary-100 rounded-full transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>

            <div className="h-8 w-px bg-secondary-200 hidden md:block"></div>

            <div className="flex items-center gap-3">
              <div className="hidden md:block text-right">
                <p className="text-sm font-semibold text-secondary-900">{user?.username}</p>
                <p className="text-xs text-secondary-500">Administrator</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary-100 border-2 border-white shadow-sm flex items-center justify-center text-primary-700 font-bold overflow-hidden">
                {/* Placeholder Avatar */}
                {user?.username?.[0]?.toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 overflow-auto w-full max-w-7xl mx-auto z-10 relative">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
