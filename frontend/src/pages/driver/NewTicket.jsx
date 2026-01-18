import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { db, createLocalTicket, addRoutePoint } from '../../services/database';
import SignatureCanvas from 'react-signature-canvas';
import { format } from 'date-fns';
import { Truck, Calendar, Route, PenTool, ArrowRight } from 'lucide-react';

const NewTicket = () => {
  const { driver, hauler } = useAuth();
  const navigate = useNavigate();
  const signatureRef = useRef(null);
  
  const [formData, setFormData] = useState({
    pickupDate: format(new Date(), 'yyyy-MM-dd'),
    truckId: '',
    trailerId: '',
    routeNumber: '',
    plantId: '',
  });
  const [plants, setPlants] = useState([]);
  const [signature, setSignature] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [gpsPosition, setGpsPosition] = useState(null);

  useEffect(() => {
    // Load plants from local DB
    const loadPlants = async () => {
      const plantData = await db.plants.toArray();
      setPlants(plantData);
    };
    loadPlants();

    // Get GPS position
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGpsPosition({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.log('GPS not available:', error);
        },
        { enableHighAccuracy: true }
      );
    }
  }, []);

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
      setError('Please provide your signature');
      return;
    }

    setIsLoading(true);

    try {
      console.log('Creating ticket with data:', formData);
      const ticket = await createLocalTicket({
        ...formData,
        driverId: driver?.id,
        haulerId: hauler?.id,
        driverSignature: signature,
        status: 'in_progress',
      });
      console.log('Created ticket:', ticket);

      // Record start GPS point (non-blocking - don't fail ticket creation if GPS fails)
      if (gpsPosition) {
        try {
          await addRoutePoint(
            ticket.id,
            ticket.localId,
            gpsPosition.latitude,
            gpsPosition.longitude,
            'start'
          );
        } catch (gpsError) {
          console.error('Failed to record GPS point:', gpsError);
          // Continue anyway - GPS tracking is optional
        }
      }

      const targetPath = `/driver/ticket/${ticket.id}`;
      console.log('Navigating to:', targetPath);
      navigate(targetPath, { replace: true });
    } catch (err) {
      console.error('Failed to create ticket:', err);
      setError('Failed to create ticket. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Start New Load</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Date */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Pickup Date
          </label>
          <input
            type="date"
            name="pickupDate"
            value={formData.pickupDate}
            onChange={handleChange}
            className="input"
            required
          />
        </div>

        {/* Truck & Trailer */}
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Truck className="w-4 h-4 text-gray-600" />
            <span className="font-medium text-gray-700">Equipment</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Truck ID</label>
              <input
                type="text"
                name="truckId"
                value={formData.truckId}
                onChange={handleChange}
                className="input"
                placeholder="Enter truck ID"
              />
            </div>
            <div>
              <label className="label">Trailer ID</label>
              <input
                type="text"
                name="trailerId"
                value={formData.trailerId}
                onChange={handleChange}
                className="input"
                placeholder="Enter trailer ID"
              />
            </div>
          </div>
        </div>

        {/* Route */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Route className="w-4 h-4" />
            Route Number
          </label>
          <input
            type="text"
            name="routeNumber"
            value={formData.routeNumber}
            onChange={handleChange}
            className="input"
            placeholder="Enter route number"
          />
        </div>

        {/* Destination Plant */}
        <div className="card">
          <label className="label">Destination Plant (Optional)</label>
          <select
            name="plantId"
            value={formData.plantId}
            onChange={handleChange}
            className="input"
          >
            <option value="">Select a plant</option>
            {plants.map(plant => (
              <option key={plant.id} value={plant.id}>
                {plant.name} ({plant.plantId})
              </option>
            ))}
          </select>
        </div>

        {/* Signature */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <label className="label flex items-center gap-2 mb-0">
              <PenTool className="w-4 h-4" />
              Driver Signature
            </label>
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
          <p className="text-xs text-gray-500 mt-1">Sign above to confirm</p>
        </div>

        {/* Driver info */}
        <div className="card bg-gray-50">
          <p className="text-sm text-gray-600">
            <strong>Driver:</strong> {driver?.firstName} {driver?.lastName}
          </p>
          <p className="text-sm text-gray-600">
            <strong>Hauler:</strong> {hauler?.name} ({hauler?.shipperNumber})
          </p>
          <p className="text-sm text-gray-600">
            <strong>License:</strong> {driver?.samplerLicenseNumber || 'N/A'}
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="btn btn-primary w-full py-4 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></span>
              Creating...
            </>
          ) : (
            <>
              Start Load
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default NewTicket;
