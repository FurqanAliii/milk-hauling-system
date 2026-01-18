import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { format, subDays, startOfMonth } from 'date-fns';
import {
  Truck,
  Users,
  MapPin,
  Factory,
  FileText,
  TrendingUp,
  TrendingDown,
  Scale,
  Calendar,
  AlertCircle
} from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Load various stats
      const [ticketsRes, haulersRes, driversRes, farmsRes, plantsRes] = await Promise.all([
        api.get('/tickets', { params: { limit: 10, sortBy: 'createdAt', sortOrder: 'desc' } }),
        api.get('/haulers'),
        api.get('/drivers'),
        api.get('/farms'),
        api.get('/plants'),
      ]);

      // Calculate stats
      const today = new Date();
      const thisMonth = startOfMonth(today);
      const lastWeek = subDays(today, 7);

      const tickets = ticketsRes.data.tickets || ticketsRes.data || [];
      const thisMonthTickets = tickets.filter(t => new Date(t.pickupDate) >= thisMonth);
      const lastWeekTickets = tickets.filter(t => new Date(t.pickupDate) >= lastWeek);

      const totalWeight = thisMonthTickets.reduce((sum, t) => sum + (t.totalWeight || 0), 0);
      const totalVolume = thisMonthTickets.reduce((sum, t) => sum + (t.totalVolume || 0), 0);

      setStats({
        haulers: haulersRes.data.length || 0,
        drivers: driversRes.data.length || 0,
        farms: farmsRes.data.length || 0,
        plants: plantsRes.data.length || 0,
        ticketsThisMonth: thisMonthTickets.length,
        ticketsThisWeek: lastWeekTickets.length,
        totalWeightThisMonth: totalWeight,
        totalVolumeThisMonth: totalVolume,
        activeTickets: tickets.filter(t => t.status === 'in_progress').length,
      });

      setRecentTickets(tickets.slice(0, 10));
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      in_progress: 'bg-blue-100 text-blue-800',
      closed: 'bg-yellow-100 text-yellow-800',
      arrived: 'bg-purple-100 text-purple-800',
      completed: 'bg-green-100 text-green-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/haulers" className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Truck className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.haulers || 0}</p>
              <p className="text-sm text-gray-500">Haulers</p>
            </div>
          </div>
        </Link>

        <Link to="/admin/drivers" className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.drivers || 0}</p>
              <p className="text-sm text-gray-500">Drivers</p>
            </div>
          </div>
        </Link>

        <Link to="/admin/farms" className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <MapPin className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.farms || 0}</p>
              <p className="text-sm text-gray-500">Farms</p>
            </div>
          </div>
        </Link>

        <Link to="/admin/plants" className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Factory className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.plants || 0}</p>
              <p className="text-sm text-gray-500">Plants</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Activity Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-gray-600">
              <FileText className="w-5 h-5" />
              <span>This Month</span>
            </div>
            <Calendar className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {stats?.ticketsThisMonth || 0}
          </p>
          <p className="text-sm text-gray-500">tickets created</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-gray-600">
              <Scale className="w-5 h-5" />
              <span>Total Weight</span>
            </div>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {(stats?.totalWeightThisMonth || 0).toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">lbs this month</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-gray-600">
              <Truck className="w-5 h-5" />
              <span>Active Loads</span>
            </div>
            {stats?.activeTickets > 0 && (
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                Active
              </span>
            )}
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {stats?.activeTickets || 0}
          </p>
          <p className="text-sm text-gray-500">in progress</p>
        </div>
      </div>

      {/* Recent Tickets */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Tickets</h2>
          <Link 
            to="/admin/tickets" 
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            View All
          </Link>
        </div>

        {recentTickets.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 border-b">
                  <th className="pb-3 font-medium">Ticket #</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Driver</th>
                  <th className="pb-3 font-medium">Stops</th>
                  <th className="pb-3 font-medium">Weight</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTickets.map(ticket => (
                  <tr key={ticket.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="py-3">
                      <Link 
                        to={`/admin/tickets/${ticket.id}`}
                        className="font-medium text-primary-600 hover:text-primary-700"
                      >
                        #{ticket.ticketNumber || 'N/A'}
                      </Link>
                    </td>
                    <td className="py-3 text-gray-600">
                      {format(new Date(ticket.pickupDate), 'MMM d, yyyy')}
                    </td>
                    <td className="py-3 text-gray-600">
                      {ticket.Driver?.firstName} {ticket.Driver?.lastName}
                    </td>
                    <td className="py-3 text-gray-600">
                      {ticket.FarmStops?.length || 0}
                    </td>
                    <td className="py-3 text-gray-900 font-medium">
                      {(ticket.totalWeight || 0).toLocaleString()} lbs
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(ticket.status)}`}>
                        {ticket.status?.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center py-8 text-gray-500">No tickets yet</p>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
