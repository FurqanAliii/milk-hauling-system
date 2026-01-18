import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { format } from 'date-fns';
import { 
  Search, 
  Filter,
  FileText,
  ChevronRight,
  Download,
  Eye,
  AlertCircle,
  Calendar
} from 'lucide-react';

const TicketList = () => {
  const [tickets, setTickets] = useState([]);
  const [haulers, setHaulers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [haulerFilter, setHaulerFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [ticketsRes, haulersRes] = await Promise.all([
        api.get('/tickets'),
        api.get('/haulers'),
      ]);
      setTickets(ticketsRes.data.tickets || ticketsRes.data || []);
      setHaulers(haulersRes.data);
    } catch (err) {
      setError('Failed to load tickets');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPDF = async (ticketId) => {
    try {
      const response = await api.get(`/tickets/${ticketId}/pdf`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ticket-${ticketId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to download PDF:', err);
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

  const filteredTickets = tickets.filter(ticket => {
    // Status filter
    if (statusFilter && ticket.status !== statusFilter) return false;
    
    // Hauler filter
    if (haulerFilter && String(ticket.haulerId) !== String(haulerFilter)) return false;
    
    // Date filter
    if (dateFilter) {
      const ticketDate = format(new Date(ticket.pickupDate), 'yyyy-MM-dd');
      if (ticketDate !== dateFilter) return false;
    }
    
    // Search
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      ticket.ticketNumber?.toLowerCase().includes(query) ||
      ticket.Driver?.firstName?.toLowerCase().includes(query) ||
      ticket.Driver?.lastName?.toLowerCase().includes(query) ||
      ticket.routeNumber?.toLowerCase().includes(query)
    );
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Tickets</h1>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10"
              placeholder="Search tickets..."
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'} flex items-center gap-2`}
          >
            <Filter className="w-5 h-5" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="card grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input"
              >
                <option value="">All Statuses</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="label">Hauler</label>
              <select
                value={haulerFilter}
                onChange={(e) => setHaulerFilter(e.target.value)}
                className="input"
              >
                <option value="">All Haulers</option>
                {haulers.map(hauler => (
                  <option key={hauler.id} value={hauler.id}>
                    {hauler.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="input"
              />
            </div>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card bg-blue-50 border-blue-200">
          <p className="text-sm text-blue-600 mb-1">In Progress</p>
          <p className="text-2xl font-bold text-blue-900">
            {tickets.filter(t => t.status === 'in_progress').length}
          </p>
        </div>
        <div className="card bg-yellow-50 border-yellow-200">
          <p className="text-sm text-yellow-600 mb-1">Closed</p>
          <p className="text-2xl font-bold text-yellow-900">
            {tickets.filter(t => t.status === 'closed').length}
          </p>
        </div>
        <div className="card bg-green-50 border-green-200">
          <p className="text-sm text-green-600 mb-1">Completed</p>
          <p className="text-2xl font-bold text-green-900">
            {tickets.filter(t => t.status === 'completed').length}
          </p>
        </div>
        <div className="card bg-gray-50">
          <p className="text-sm text-gray-600 mb-1">Total Weight</p>
          <p className="text-2xl font-bold text-gray-900">
            {tickets.reduce((sum, t) => sum + (t.totalWeight || 0), 0).toLocaleString()} lbs
          </p>
        </div>
      </div>

      {/* Tickets Table */}
      {filteredTickets.length > 0 ? (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="text-left text-sm text-gray-500">
                  <th className="px-6 py-3 font-medium">Ticket #</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 font-medium">Driver</th>
                  <th className="px-6 py-3 font-medium">Hauler</th>
                  <th className="px-6 py-3 font-medium">Stops</th>
                  <th className="px-6 py-3 font-medium">Weight</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredTickets.map(ticket => (
                  <tr key={ticket.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900">
                        #{ticket.ticketNumber || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {format(new Date(ticket.pickupDate), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-900">
                        {ticket.Driver?.firstName} {ticket.Driver?.lastName}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {ticket.Hauler?.name}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {ticket.FarmStops?.length || 0}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {(ticket.totalWeight || 0).toLocaleString()} lbs
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(ticket.status)}`}>
                        {ticket.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/admin/tickets/${ticket.id}`}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => downloadPDF(ticket.id)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card text-center py-12">
          <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-600">No tickets found</p>
          {(searchQuery || statusFilter || haulerFilter || dateFilter) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('');
                setHaulerFilter('');
                setDateFilter('');
              }}
              className="text-primary-600 hover:text-primary-700 text-sm mt-2"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default TicketList;
