import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTicketWithStops, db } from '../../services/database';
import SignatureCanvas from 'react-signature-canvas';
import { format } from 'date-fns';
import { 
  ArrowLeft, 
  Lock, 
  Scale, 
  Thermometer,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

const CloseLoad = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const signatureRef = useRef(null);
  
  const [ticket, setTicket] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [signature, setSignature] = useState(null);
  
  const [formData, setFormData] = useState({
    sealNumber: '',
    tankTemperature: '',
    notes: '',
  });

  useEffect(() => {
    loadTicket();
  }, [id]);

  const loadTicket = async () => {
    try {
      const ticketData = await getTicketWithStops(id);
      setTicket(ticketData);
    } catch (error) {
      console.error('Failed to load ticket:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const clearSignature = () => {
    signatureRef.current?.clear();
    setSignature(null);
  };

  const handleSignatureEnd = () => {
    if (signatureRef.current) {
      setSignature(signatureRef.current.toDataURL());
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!signature) {
      setError('Please provide your signature to confirm load closure');
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedTicket = {
        ...ticket,
        status: 'closed',
        sealNumber: formData.sealNumber,
        tankTemperature: formData.tankTemperature ? parseFloat(formData.tankTemperature) : null,
        closedAt: new Date().toISOString(),
        closureSignature: signature,
        closureNotes: formData.notes,
        synced: false,
        updatedAt: new Date().toISOString(),
      };

      // Update ticket status to closed
      await db.tickets.update(ticket.id, updatedTicket);

      // Add to pending tickets for sync
      await db.pendingTickets.put({
        ...updatedTicket,
        localId: ticket.localId || ticket.id,
      });

      navigate(`/driver/ticket/${id}`);
    } catch (err) {
      console.error('Failed to close load:', err);
      setError('Failed to close load. Please try again.');
    } finally {
      setIsSubmitting(false);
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
        <p className="text-center text-gray-600">Ticket not found</p>
      </div>
    );
  }

  if (!ticket.farmStops?.length) {
    return (
      <div className="page-container">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Close Load</h1>
        </div>
        
        <div className="card bg-yellow-50 border-yellow-200">
          <div className="flex items-center gap-3 text-yellow-800">
            <AlertTriangle className="w-6 h-6" />
            <div>
              <p className="font-medium">Cannot Close Empty Load</p>
              <p className="text-sm">Add at least one farm stop before closing the load.</p>
            </div>
          </div>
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
        <h1 className="text-xl font-bold text-gray-900">Close Load</h1>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Load Summary */}
      <div className="card mb-4 bg-blue-50 border-blue-200">
        <h2 className="font-semibold text-blue-900 mb-3">Load Summary</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-3xl font-bold text-blue-900">
              {(ticket.totalWeight || 0).toLocaleString()}
            </p>
            <p className="text-sm text-blue-700">Total Pounds</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-blue-900">
              {(ticket.totalVolume || 0).toLocaleString()}
            </p>
            <p className="text-sm text-blue-700">Total Gallons</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>{ticket.farmStops.length}</strong> farm stop{ticket.farmStops.length > 1 ? 's' : ''} collected
          </p>
        </div>
      </div>

      {/* Farm Stops Summary */}
      <div className="card mb-4">
        <h3 className="font-semibold text-gray-900 mb-3">Pickup Summary</h3>
        <div className="space-y-2">
          {ticket.farmStops.map((stop) => (
            <div key={stop.id} className="flex justify-between items-center py-2 border-b last:border-0">
              <div>
                <p className="font-medium text-gray-900">
                  #{stop.stopNumber} - {stop.farm?.name || 'Unknown'}
                </p>
                <p className="text-xs text-gray-500">
                  {stop.arrivedAt && format(new Date(stop.arrivedAt), 'h:mm a')}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-900">{(stop.weight || 0).toLocaleString()} lbs</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Seal Number */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Seal Number
          </label>
          <input
            type="text"
            name="sealNumber"
            value={formData.sealNumber}
            onChange={handleChange}
            className="input"
            placeholder="Enter seal number"
          />
        </div>

        {/* Tank Temperature */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Thermometer className="w-4 h-4" />
            Tank Temperature (°F)
          </label>
          <input
            type="number"
            name="tankTemperature"
            value={formData.tankTemperature}
            onChange={handleChange}
            className="input"
            placeholder="Current tank temperature"
            step="0.1"
          />
        </div>

        {/* Notes */}
        <div className="card">
          <label className="label">Closure Notes (Optional)</label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="input"
            rows={3}
            placeholder="Any additional notes about this load..."
          />
        </div>

        {/* Signature */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <label className="label mb-0">Driver Signature</label>
            <button
              type="button"
              onClick={clearSignature}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Clear
            </button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg bg-white">
            <SignatureCanvas
              ref={signatureRef}
              onEnd={handleSignatureEnd}
              canvasProps={{
                className: 'signature-canvas w-full h-32',
              }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            I confirm all pickup information is accurate
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-success w-full py-4 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></span>
              Closing...
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" />
              Close Load
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default CloseLoad;
