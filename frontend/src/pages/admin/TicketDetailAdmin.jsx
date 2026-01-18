import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { format } from 'date-fns';
import { 
  ArrowLeft, 
  Download,
  Mail,
  MapPin,
  Truck,
  Scale,
  Thermometer,
  Clock,
  User,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

const TicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadTicket();
  }, [id]);

  const loadTicket = async () => {
    try {
      const response = await api.get(`/tickets/${id}`);
      setTicket(response.data);
    } catch (err) {
      setError('Failed to load ticket');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPDF = async () => {
    try {
      const response = await api.get(`/tickets/${id}/pdf`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ticket-${ticket.ticketNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to download PDF:', err);
    }
  };

  const sendEmail = async () => {
    setSending(true);
    try {
      await api.post(`/tickets/${id}/email`);
      alert('Email sent successfully!');
    } catch (err) {
      alert('Failed to send email');
      console.error(err);
    } finally {
      setSending(false);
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

  if (error || !ticket) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-300" />
        <p className="text-red-600">{error || 'Ticket not found'}</p>
        <Link to="/admin/tickets" className="btn btn-primary mt-4">
          Back to Tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Ticket #{ticket.ticketNumber || 'N/A'}
            </h1>
            <p className="text-gray-500">
              {format(new Date(ticket.pickupDate), 'MMMM d, yyyy')}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={downloadPDF}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
          <button
            onClick={sendEmail}
            disabled={sending}
            className="btn btn-primary flex items-center gap-2"
          >
            <Mail className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send Email'}
          </button>
        </div>
      </div>

      {/* Status and Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Status</p>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(ticket.status)}`}>
            {ticket.status?.replace('_', ' ')}
          </span>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Total Weight</p>
          <p className="text-2xl font-bold text-gray-900">
            {(ticket.totalWeight || 0).toLocaleString()} lbs
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500 mb-1">Total Volume</p>
          <p className="text-2xl font-bold text-gray-900">
            {(ticket.totalVolume || 0).toLocaleString()} gal
          </p>
        </div>
      </div>

      {/* Driver and Equipment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <User className="w-5 h-5" />
            Driver Information
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Name</dt>
              <dd className="text-gray-900">
                {ticket.Driver?.firstName} {ticket.Driver?.lastName}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Hauler</dt>
              <dd className="text-gray-900">{ticket.Hauler?.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">License #</dt>
              <dd className="text-gray-900">
                {ticket.Driver?.samplerLicenseNumber || 'N/A'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Truck className="w-5 h-5" />
            Equipment
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Truck ID</dt>
              <dd className="text-gray-900">{ticket.truckId || 'N/A'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Trailer ID</dt>
              <dd className="text-gray-900">{ticket.trailerId || 'N/A'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Route</dt>
              <dd className="text-gray-900">{ticket.routeNumber || 'N/A'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Seal #</dt>
              <dd className="text-gray-900">{ticket.sealNumber || 'N/A'}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Farm Stops */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5" />
          Farm Stops ({ticket.FarmStops?.length || 0})
        </h2>
        
        {ticket.FarmStops?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">#</th>
                  <th className="pb-3 font-medium">Farm</th>
                  <th className="pb-3 font-medium">Patron ID</th>
                  <th className="pb-3 font-medium">Volume</th>
                  <th className="pb-3 font-medium">Weight</th>
                  <th className="pb-3 font-medium">Temp</th>
                  <th className="pb-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {ticket.FarmStops.map((stop) => (
                  <tr key={stop.id} className="border-b last:border-0">
                    <td className="py-3 font-medium">{stop.stopNumber}</td>
                    <td className="py-3">{stop.Farm?.name || 'Unknown'}</td>
                    <td className="py-3 font-mono text-gray-600">
                      {stop.Farm?.patronId}
                    </td>
                    <td className="py-3">{(stop.volume || 0).toLocaleString()} gal</td>
                    <td className="py-3 font-medium">
                      {(stop.weight || 0).toLocaleString()} lbs
                    </td>
                    <td className="py-3">
                      {stop.temperature ? `${stop.temperature}°F` : 'N/A'}
                    </td>
                    <td className="py-3 text-gray-600">
                      {stop.arrivedAt 
                        ? format(new Date(stop.arrivedAt), 'h:mm a')
                        : 'N/A'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td colSpan={3} className="py-3 font-medium">Totals</td>
                  <td className="py-3 font-bold">
                    {(ticket.totalVolume || 0).toLocaleString()} gal
                  </td>
                  <td className="py-3 font-bold">
                    {(ticket.totalWeight || 0).toLocaleString()} lbs
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="text-center text-gray-500 py-4">No farm stops recorded</p>
        )}
      </div>

      {/* Plant Arrival */}
      {ticket.status === 'completed' && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            Plant Arrival
          </h2>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500">Plant</dt>
              <dd className="text-gray-900">{ticket.Plant?.name || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Arrived At</dt>
              <dd className="text-gray-900">
                {ticket.arrivedAt 
                  ? format(new Date(ticket.arrivedAt), 'MMM d, yyyy h:mm a')
                  : 'N/A'
                }
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Plant Scale Weight</dt>
              <dd className="text-gray-900 font-medium">
                {ticket.plantScaleWeight 
                  ? `${ticket.plantScaleWeight.toLocaleString()} lbs`
                  : 'N/A'
                }
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Temperature</dt>
              <dd className="text-gray-900">
                {ticket.plantTemperature 
                  ? `${ticket.plantTemperature}°F`
                  : 'N/A'
                }
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Receiver</dt>
              <dd className="text-gray-900">{ticket.receiverName || 'N/A'}</dd>
            </div>
            {ticket.plantScaleWeight && ticket.totalWeight && (
              <div>
                <dt className="text-gray-500">Weight Variance</dt>
                <dd className={`font-medium ${
                  Math.abs(ticket.plantScaleWeight - ticket.totalWeight) / ticket.totalWeight > 0.02
                    ? 'text-yellow-600'
                    : 'text-green-600'
                }`}>
                  {(ticket.plantScaleWeight - ticket.totalWeight).toFixed(0)} lbs 
                  ({((ticket.plantScaleWeight - ticket.totalWeight) / ticket.totalWeight * 100).toFixed(2)}%)
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Timestamps */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Timeline
        </h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">Created</dt>
            <dd className="text-gray-900">
              {format(new Date(ticket.createdAt), 'MMM d, yyyy h:mm a')}
            </dd>
          </div>
          {ticket.closedAt && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Load Closed</dt>
              <dd className="text-gray-900">
                {format(new Date(ticket.closedAt), 'MMM d, yyyy h:mm a')}
              </dd>
            </div>
          )}
          {ticket.arrivedAt && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Arrived at Plant</dt>
              <dd className="text-gray-900">
                {format(new Date(ticket.arrivedAt), 'MMM d, yyyy h:mm a')}
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-gray-500">Last Updated</dt>
            <dd className="text-gray-900">
              {format(new Date(ticket.updatedAt), 'MMM d, yyyy h:mm a')}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default TicketDetail;
