import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../../services/database';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { 
  Search, 
  Filter, 
  ChevronRight,
  Calendar,
  Truck
} from 'lucide-react';

const TicketHistory = () => {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadTickets();
  }, [dateFilter, statusFilter]);

  const loadTickets = async () => {
    setIsLoading(true);
    try {
      let query = db.tickets.orderBy('pickupDate').reverse();

      // Apply date filter
      if (dateFilter !== 'all') {
        const today = new Date();
        let startDate;
        
        switch (dateFilter) {
          case 'today':
            startDate = new Date(today.setHours(0, 0, 0, 0));
            break;
          case 'week':
            startDate = new Date(today.setDate(today.getDate() - 7));
            break;
          case 'month':
            startDate = startOfMonth(today);
            break;
          case 'last_month':
            startDate = startOfMonth(subMonths(today, 1));
            break;
          default:
            startDate = null;
        }
        
        if (startDate) {
          const endDate = dateFilter === 'last_month' 
            ? endOfMonth(subMonths(new Date(), 1)) 
            : new Date();
          
          query = query.filter(t => {
            const date = new Date(t.pickupDate);
            return date >= startDate && date <= endDate;
          });
        }
      }

      let results = await query.toArray();

      // Apply status filter
      if (statusFilter !== 'all') {
        results = results.filter(t => t.status === statusFilter);
      }

      setTickets(results);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      (ticket.ticketNumber && ticket.ticketNumber.toLowerCase().includes(query)) ||
      (ticket.routeNumber && ticket.routeNumber.toLowerCase().includes(query)) ||
      (ticket.truckId && ticket.truckId.toLowerCase().includes(query))
    );
  });

  const groupTicketsByDate = (tickets) => {
    const groups = {};
    tickets.forEach(ticket => {
      const date = format(new Date(ticket.pickupDate), 'yyyy-MM-dd');
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(ticket);
    });
    return groups;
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

  const groupedTickets = groupTicketsByDate(filteredTickets);

  return (
    <div className="page-container">
      <h1 className="page-title">Ticket History</h1>

      {/* Search */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 pr-12"
            placeholder="Search tickets..."
          />
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`absolute right-2 top-1/2 transform -translate-y-1/2 p-1.5 rounded-lg ${
              showFilters ? 'bg-primary-100 text-primary-600' : 'text-gray-400 hover:bg-gray-100'
            }`}
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="card mb-4 space-y-3">
          <div>
            <label className="label flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Date Range
            </label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="last_month">Last Month</option>
            </select>
          </div>
          
          <div>
            <label className="label flex items-center gap-2">
              <Truck className="w-4 h-4" />
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Statuses</option>
              <option value="in_progress">In Progress</option>
              <option value="closed">Closed</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      )}

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Truck className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No tickets found</p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-primary-600 hover:text-primary-700 text-sm mt-2"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedTickets).map(([date, dayTickets]) => (
            <div key={date}>
              <h2 className="text-sm font-semibold text-gray-500 mb-2">
                {format(new Date(date), 'EEEE, MMMM d, yyyy')}
              </h2>
              <div className="space-y-2">
                {dayTickets.map(ticket => (
                  <Link
                    key={ticket.id}
                    to={`/driver/ticket/${ticket.id}`}
                    className="card flex items-center justify-between hover:shadow-lg transition-shadow"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">
                          #{ticket.ticketNumber || 'Pending'}
                        </p>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusBadge(ticket.status)}`}>
                          {ticket.status.replace('_', ' ')}
                        </span>
                        {!ticket.synced && (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-700">
                            Pending sync
                          </span>
                        )}
                      </div>
                      <div className="flex gap-4 mt-1 text-sm text-gray-500">
                        {ticket.routeNumber && (
                          <span>Route: {ticket.routeNumber}</span>
                        )}
                        {ticket.truckId && (
                          <span>Truck: {ticket.truckId}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {(ticket.totalWeight || 0).toLocaleString()} lbs
                        </p>
                        <p className="text-xs text-gray-500">
                          {(ticket.totalVolume || 0).toLocaleString()} gal
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {filteredTickets.length > 0 && (
        <div className="mt-6 card bg-gray-50">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {filteredTickets.length}
              </p>
              <p className="text-xs text-gray-500">Tickets</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {filteredTickets.reduce((sum, t) => sum + (t.totalWeight || 0), 0).toLocaleString()}
              </p>
              <p className="text-xs text-gray-500">Total lbs</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {filteredTickets.reduce((sum, t) => sum + (t.totalVolume || 0), 0).toLocaleString()}
              </p>
              <p className="text-xs text-gray-500">Total gal</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketHistory;
