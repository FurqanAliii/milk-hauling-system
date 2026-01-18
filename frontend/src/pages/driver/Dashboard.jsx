import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import { db, getActiveTicket, getTicketWithStops } from '../../services/database';
import {
  PlusCircle,
  Truck,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import { format, differenceInDays, isPast, parseISO } from 'date-fns';

const Dashboard = () => {
  const { driver, hauler } = useAuth();
  const { isOnline, pendingChanges } = useSync();
  const [activeTicket, setActiveTicket] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Get active ticket
      console.log('Dashboard: Loading active ticket...');
      const active = await getActiveTicket();
      console.log('Dashboard: Active ticket result:', active);
      if (active) {
        const ticketWithStops = await getTicketWithStops(active.id);
        console.log('Dashboard: Ticket with stops:', ticketWithStops);
        setActiveTicket(ticketWithStops);
      }

      // Get recent completed tickets
      const tickets = await db.tickets
        .where('status')
        .anyOf(['closed', 'completed'])
        .reverse()
        .limit(5)
        .toArray();
      setRecentTickets(tickets);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'closed': return 'bg-yellow-100 text-yellow-800';
      case 'arrived': return 'bg-purple-100 text-purple-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const safeFormat = (dateStr, fmt) => {
    try {
      if (!dateStr) return 'N/A';
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return format(date, fmt);
    } catch (e) {
      console.error('Date formatting error:', e);
      return 'Error';
    }
  };

  // Check license expiration
  const getLicenseStatus = () => {
    if (!driver?.samplerLicenseExpiration) return null;
    
    try {
      const expDate = typeof driver.samplerLicenseExpiration === 'string' 
        ? parseISO(driver.samplerLicenseExpiration) 
        : new Date(driver.samplerLicenseExpiration);
      
      if (isNaN(expDate.getTime())) return null;
      
      const daysUntilExpiry = differenceInDays(expDate, new Date());
      
      if (isPast(expDate)) {
        return { status: 'expired', days: Math.abs(daysUntilExpiry), date: expDate };
      } else if (daysUntilExpiry <= 30) {
        return { status: 'expiring', days: daysUntilExpiry, date: expDate };
      }
      return null;
    } catch (e) {
      console.error('License date error:', e);
      return null;
    }
  };

  const licenseStatus = getLicenseStatus();

  if (isLoading) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Welcome section */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Hello, {driver?.firstName || 'Driver'}!
        </h1>
        <p className="text-gray-600">
          {hauler?.name} • Route {hauler?.shipperNumber}
        </p>
      </div>

      {/* Sync status alert */}
      {pendingChanges > 0 && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600" />
          <div>
            <p className="text-sm font-medium text-yellow-800">
              {pendingChanges} pending change{pendingChanges > 1 ? 's' : ''} to sync
            </p>
            <p className="text-xs text-yellow-600">
              {isOnline ? 'Syncing...' : 'Will sync when online'}
            </p>
          </div>
        </div>
      )}

      {/* License expiration warning */}
      {licenseStatus && (
        <div className={`mb-4 p-3 rounded-lg flex items-center gap-3 ${
          licenseStatus.status === 'expired' 
            ? 'bg-red-50 border border-red-200' 
            : 'bg-orange-50 border border-orange-200'
        }`}>
          <AlertTriangle className={`w-5 h-5 ${
            licenseStatus.status === 'expired' ? 'text-red-600' : 'text-orange-600'
          }`} />
          <div>
            <p className={`text-sm font-medium ${
              licenseStatus.status === 'expired' ? 'text-red-800' : 'text-orange-800'
            }`}>
              {licenseStatus.status === 'expired' 
                ? `Sampler License Expired ${licenseStatus.days} day${licenseStatus.days !== 1 ? 's' : ''} ago!`
                : `Sampler License Expires in ${licenseStatus.days} day${licenseStatus.days !== 1 ? 's' : ''}`
              }
            </p>
            <p className={`text-xs ${
              licenseStatus.status === 'expired' ? 'text-red-600' : 'text-orange-600'
            }`}>
              {licenseStatus.status === 'expired' 
                ? 'Please renew immediately to continue operations'
                : `Expiration: ${format(licenseStatus.date, 'MMM d, yyyy')}`
              }
            </p>
          </div>
        </div>
      )}

      {/* Active ticket */}
      {activeTicket ? (
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Active Load</h2>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(activeTicket.status)}`}>
              In Progress
            </span>
          </div>

          <Link to={`/driver/ticket/${activeTicket.id}`} className="block">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-gray-600">
                <Truck className="w-4 h-4" />
                <span className="text-sm">Ticket #{activeTicket.ticketNumber || 'Pending'}</span>
              </div>

              <div className="flex items-center gap-2 text-gray-600">
                <MapPin className="w-4 h-4" />
                <span className="text-sm">{activeTicket.farmStops?.length || 0} stops</span>
              </div>

              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-4 h-4" />
                <span className="text-sm">
                  Started {safeFormat(activeTicket.createdAt, 'h:mm a')}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {(activeTicket.totalWeight || 0).toLocaleString()} lbs
                </p>
                <p className="text-sm text-gray-500">Total weight</p>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </Link>
        </div>
      ) : (
        <Link
          to="/driver/new-ticket"
          className="card mb-6 border-2 border-dashed border-primary-300 bg-primary-50 hover:bg-primary-100 transition-colors flex items-center justify-center py-8"
        >
          <div className="text-center">
            <PlusCircle className="w-12 h-12 text-primary-600 mx-auto mb-2" />
            <p className="font-semibold text-primary-700">Start Shift</p>
            <p className="text-sm text-primary-600">Tap to begin a new pickup route</p>
          </div>
        </Link>
      )}

      {/* Quick actions */}
      {activeTicket && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Link
            to={`/driver/ticket/${activeTicket.id}/add-stop`}
            className="btn btn-primary flex items-center justify-center gap-2 py-3"
          >
            <PlusCircle className="w-5 h-5" />
            Add Farm Stop
          </Link>

          {activeTicket.farmStops?.length > 0 && (
            <Link
              to={`/driver/ticket/${activeTicket.id}/close`}
              className="btn btn-success flex items-center justify-center gap-2 py-3"
            >
              <CheckCircle className="w-5 h-5" />
              Close Load
            </Link>
          )}
        </div>
      )}

      {/* Recent tickets */}
      {recentTickets.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-3">Recent Loads</h2>
          <div className="space-y-2">
            {recentTickets.map((ticket) => (
              <Link
                key={ticket.id}
                to={`/driver/ticket/${ticket.id}`}
                className="card flex items-center justify-between hover:shadow-lg transition-shadow"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    #{ticket.ticketNumber || 'Pending'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {safeFormat(ticket.pickupDate, 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">
                    {(ticket.totalWeight || 0).toLocaleString()} lbs
                  </p>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusColor(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <Link
            to="/driver/history"
            className="block text-center text-primary-600 hover:text-primary-700 mt-4 text-sm font-medium"
          >
            View All History
          </Link>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
