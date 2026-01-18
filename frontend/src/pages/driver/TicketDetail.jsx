import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getTicketWithStops, db } from '../../services/database';
import { format } from 'date-fns';
import { 
  ArrowLeft, 
  PlusCircle, 
  CheckCircle, 
  Truck, 
  MapPin,
  Thermometer,
  Scale,
  Clock,
  Factory,
  ChevronRight
} from 'lucide-react';

const TicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log('TicketDetail: Loading ticket with id:', id);
    loadTicket();
  }, [id]);

  const loadTicket = async () => {
    try {
      console.log('TicketDetail: Fetching ticket:', id);
      const ticketData = await getTicketWithStops(id);
      console.log('TicketDetail: Got ticket data:', ticketData);
      setTicket(ticketData);
    } catch (error) {
      console.error('Failed to load ticket:', error);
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

  const getMeasurementMethodLabel = (method) => {
    const labels = {
      stick_calibration: 'Stick',
      scale_at_farm: 'Farm Scale',
      scale_at_plant: 'Plant Scale',
      estimate: 'Estimate',
    };
    return labels[method] || method;
  };

  const safeFormat = (dateStr, fmt) => {
    try {
      if (!dateStr) return 'N/A';
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'N/A';
      return format(date, fmt);
    } catch (e) {
      return 'N/A';
    }
  };

  if (isLoading) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="page-container">
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Ticket not found</p>
          <Link to="/driver" className="btn btn-primary">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">
            Ticket #{ticket.ticketNumber || 'Pending'}
          </h1>
          <p className="text-sm text-gray-500">
            {safeFormat(ticket.pickupDate, 'MMMM d, yyyy')}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(ticket.status)}`}>
          {ticket.status.replace('_', ' ')}
        </span>
      </div>

      {/* Summary card */}
      <div className="card mb-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Total Weight</p>
            <p className="text-2xl font-bold text-gray-900">
              {(ticket.totalWeight || 0).toLocaleString()} lbs
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Volume</p>
            <p className="text-2xl font-bold text-gray-900">
              {(ticket.totalVolume || 0).toLocaleString()} gal
            </p>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2 text-gray-600">
            <Truck className="w-4 h-4" />
            <span>Truck: {ticket.truckId || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <Truck className="w-4 h-4" />
            <span>Trailer: {ticket.trailerId || 'N/A'}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      {ticket.status === 'in_progress' && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Link 
            to={`/driver/ticket/${id}/add-stop`}
            className="btn btn-primary flex items-center justify-center gap-2 py-3"
          >
            <PlusCircle className="w-5 h-5" />
            Add Stop
          </Link>
          {ticket.farmStops?.length > 0 && (
            <Link 
              to={`/driver/ticket/${id}/close`}
              className="btn btn-success flex items-center justify-center gap-2 py-3"
            >
              <CheckCircle className="w-5 h-5" />
              Close Load
            </Link>
          )}
        </div>
      )}

      {ticket.status === 'closed' && (
        <Link 
          to={`/driver/ticket/${id}/arrive`}
          className="btn btn-primary w-full flex items-center justify-center gap-2 py-3 mb-4"
        >
          <Factory className="w-5 h-5" />
          Arrive at Plant
        </Link>
      )}

      {/* Farm Stops */}
      <div className="mb-4">
        <h2 className="font-semibold text-gray-900 mb-3">
          Farm Stops ({ticket.farmStops?.length || 0})
        </h2>
        
        {ticket.farmStops?.length > 0 ? (
          <div className="space-y-3">
            {ticket.farmStops.map((stop) => (
              <div key={stop.id} className="card">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-sm">
                      {stop.stopNumber}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {stop.farm?.name || 'Unknown Farm'}
                      </p>
                      <p className="text-sm text-gray-500">
                        Patron: {stop.farm?.patronId || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">
                      {(stop.weight || 0).toLocaleString()} lbs
                    </p>
                    <p className="text-sm text-gray-500">
                      {(stop.volume || 0).toLocaleString()} gal
                    </p>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t flex flex-wrap gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Scale className="w-4 h-4" />
                    <span>{getMeasurementMethodLabel(stop.measurementMethod)}</span>
                  </div>
                  {stop.temperature && (
                    <div className="flex items-center gap-1">
                      <Thermometer className="w-4 h-4" />
                      <span>{stop.temperature}°F</span>
                    </div>
                  )}
                  {stop.arrivedAt && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{safeFormat(stop.arrivedAt, 'h:mm a')}</span>
                    </div>
                  )}
                </div>
                
                {stop.sampleBarcode && (
                  <div className="mt-2 text-xs text-gray-500">
                    Sample: {stop.sampleBarcode}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card text-center py-8 text-gray-500">
            <MapPin className="w-12 h-12 mx-auto mb-2 text-gray-300" />
            <p>No farm stops yet</p>
            {ticket.status === 'in_progress' && (
              <Link 
                to={`/driver/ticket/${id}/add-stop`}
                className="text-primary-600 hover:text-primary-700 text-sm mt-2 inline-block"
              >
                Add your first stop
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Ticket Details */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Ticket Details</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">Route Number</dt>
            <dd className="text-gray-900">{ticket.routeNumber || 'N/A'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Created</dt>
            <dd className="text-gray-900">
              {safeFormat(ticket.createdAt, 'MMM d, yyyy h:mm a')}
            </dd>
          </div>
          {ticket.closedAt && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Closed</dt>
              <dd className="text-gray-900">
                {safeFormat(ticket.closedAt, 'MMM d, yyyy h:mm a')}
              </dd>
            </div>
          )}
          {ticket.arrivedAt && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Arrived at Plant</dt>
              <dd className="text-gray-900">
                {safeFormat(ticket.arrivedAt, 'MMM d, yyyy h:mm a')}
              </dd>
            </div>
          )}
          {!ticket.synced && (
            <div className="flex justify-between">
              <dt className="text-gray-500">Sync Status</dt>
              <dd className="text-yellow-600">Pending sync</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
};

export default TicketDetail;
