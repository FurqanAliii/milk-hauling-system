import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { getTicketWithStops, db } from '../../services/database';
import SignatureCanvas from 'react-signature-canvas';
import { format } from 'date-fns';
import { 
  ArrowLeft, 
  Factory,
  Scale,
  Thermometer,
  CheckCircle,
  User,
  Camera,
  XCircle,
  Barcode
} from 'lucide-react';

const PlantArrival = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const driverSignatureRef = useRef(null);
  const receiverSignatureRef = useRef(null);
  
  const [ticket, setTicket] = useState(null);
  const [plants, setPlants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [driverSignature, setDriverSignature] = useState(null);
  const [receiverSignature, setReceiverSignature] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannerRef, setScannerRef] = useState(null);
  
  const [formData, setFormData] = useState({
    plantId: '',
    scaleWeight: '',
    plantTemperature: '',
    receiverName: '',
    commingledSampleBarcode: '',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [ticketData, plantData] = await Promise.all([
        getTicketWithStops(id),
        db.plants.toArray(),
      ]);
      setTicket(ticketData);
      setPlants(plantData);
      
      if (ticketData.plantId) {
        setFormData(prev => ({ ...prev, plantId: ticketData.plantId }));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Barcode scanner functions
  const startScanner = async () => {
    try {
      const html5QrCode = new Html5Qrcode('commingled-qr-reader');
      setScannerRef(html5QrCode);
      setIsScanning(true);

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 100 },
        },
        (decodedText) => {
          setFormData(prev => ({ ...prev, commingledSampleBarcode: decodedText }));
          stopScanner(html5QrCode);
        },
        () => {}
      );
    } catch (err) {
      console.error('Failed to start scanner:', err);
      setError('Failed to access camera. Please enter barcode manually.');
      setIsScanning(false);
    }
  };

  const stopScanner = async (scanner = scannerRef) => {
    if (scanner) {
      try {
        await scanner.stop();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setIsScanning(false);
    setScannerRef(null);
  };

  // Cleanup scanner on unmount
  useEffect(() => {
    return () => {
      if (scannerRef) {
        scannerRef.stop().catch(console.error);
      }
    };
  }, [scannerRef]);

  const handleDriverSignatureEnd = () => {
    if (driverSignatureRef.current) {
      setDriverSignature(driverSignatureRef.current.toDataURL());
    }
  };

  const handleReceiverSignatureEnd = () => {
    if (receiverSignatureRef.current) {
      setReceiverSignature(receiverSignatureRef.current.toDataURL());
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.plantId) {
      setError('Please select a plant');
      return;
    }

    if (!driverSignature) {
      setError('Please provide driver signature');
      return;
    }

    if (!receiverSignature) {
      setError('Please get receiver signature');
      return;
    }

    setIsSubmitting(true);

    try {
      const arrivalData = {
        status: 'completed',
        plantId: formData.plantId,
        arrivedAt: new Date().toISOString(),
        plantScaleWeight: formData.scaleWeight ? parseFloat(formData.scaleWeight) : null,
        plantTemperature: formData.plantTemperature ? parseFloat(formData.plantTemperature) : null,
        commingledSampleBarcode: formData.commingledSampleBarcode || null,
        receiverName: formData.receiverName,
        receiverSignature: receiverSignature,
        deliverySignature: driverSignature,
        deliveryNotes: formData.notes,
        synced: false,
        updatedAt: new Date().toISOString(),
      };

      const updatedTicket = { ...ticket, ...arrivalData };

      // Update ticket
      await db.tickets.update(ticket.id, arrivalData);

      // Add to pending tickets for sync
      await db.pendingTickets.put({
        ...updatedTicket,
        localId: ticket.localId || ticket.id,
      });

      navigate(`/driver/ticket/${id}`);
    } catch (err) {
      console.error('Failed to complete delivery:', err);
      setError('Failed to complete delivery. Please try again.');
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

  const selectedPlant = plants.find(p => p.id === formData.plantId);

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-gray-900">Plant Arrival</h1>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Load Summary */}
      <div className="card mb-4 bg-green-50 border-green-200">
        <div className="flex items-center gap-2 mb-2">
          <Factory className="w-5 h-5 text-green-700" />
          <h2 className="font-semibold text-green-900">Delivery Summary</h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-2xl font-bold text-green-900">
              {(ticket.totalWeight || 0).toLocaleString()} lbs
            </p>
            <p className="text-sm text-green-700">Expected Weight</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-green-900">
              {ticket.farmStops?.length || 0}
            </p>
            <p className="text-sm text-green-700">Farm Stops</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-green-200 text-sm text-green-800">
          <p><strong>Ticket:</strong> #{ticket.ticketNumber || 'Pending'}</p>
          <p><strong>Seal:</strong> {ticket.sealNumber || 'N/A'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Plant Selection */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Factory className="w-4 h-4" />
            Receiving Plant
          </label>
          <select
            name="plantId"
            value={formData.plantId}
            onChange={handleChange}
            className="input"
            required
          >
            <option value="">Select a plant</option>
            {plants.map(plant => (
              <option key={plant.id} value={plant.id}>
                {plant.name} ({plant.plantId})
              </option>
            ))}
          </select>
          
          {selectedPlant && (
            <p className="text-sm text-gray-600 mt-2">
              {selectedPlant.address}, {selectedPlant.city}, {selectedPlant.state}
            </p>
          )}
        </div>

        {/* Commingled Sample Barcode Scanner */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Barcode className="w-4 h-4" />
            Commingled Sample Barcode
          </label>

          {isScanning ? (
            <div className="space-y-3">
              <div id="commingled-qr-reader" className="rounded-lg overflow-hidden"></div>
              <button
                type="button"
                onClick={() => stopScanner()}
                className="btn btn-secondary w-full flex items-center justify-center gap-2"
              >
                <XCircle className="w-5 h-5" />
                Cancel Scan
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  name="commingledSampleBarcode"
                  value={formData.commingledSampleBarcode}
                  onChange={handleChange}
                  className="input flex-1"
                  placeholder="Scan or enter barcode"
                />
                <button
                  type="button"
                  onClick={startScanner}
                  className="btn btn-secondary px-4"
                >
                  <Camera className="w-5 h-5" />
                </button>
              </div>
              {formData.commingledSampleBarcode && (
                <p className="text-sm text-green-600 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  Barcode captured
                </p>
              )}
            </div>
          )}
        </div>

        {/* Scale Weight */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Scale className="w-4 h-4" />
            Plant Scale Weight (lbs)
          </label>
          <input
            type="number"
            name="scaleWeight"
            value={formData.scaleWeight}
            onChange={handleChange}
            className="input"
            placeholder="Weight at plant scale"
            step="0.01"
          />
          {formData.scaleWeight && ticket.totalWeight && (
            <p className={`text-sm mt-2 ${
              Math.abs(parseFloat(formData.scaleWeight) - ticket.totalWeight) / ticket.totalWeight > 0.02 
                ? 'text-yellow-600' 
                : 'text-green-600'
            }`}>
              Difference: {(parseFloat(formData.scaleWeight) - ticket.totalWeight).toFixed(2)} lbs 
              ({((parseFloat(formData.scaleWeight) - ticket.totalWeight) / ticket.totalWeight * 100).toFixed(2)}%)
            </p>
          )}
        </div>

        {/* Temperature */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Thermometer className="w-4 h-4" />
            Milk Temperature (°F)
          </label>
          <input
            type="number"
            name="plantTemperature"
            value={formData.plantTemperature}
            onChange={handleChange}
            className="input"
            placeholder="Temperature at arrival"
            step="0.1"
          />
        </div>

        {/* Receiver Info */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <User className="w-4 h-4" />
            Receiver Name
          </label>
          <input
            type="text"
            name="receiverName"
            value={formData.receiverName}
            onChange={handleChange}
            className="input"
            placeholder="Name of person receiving"
          />
        </div>

        {/* Notes */}
        <div className="card">
          <label className="label">Delivery Notes (Optional)</label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="input"
            rows={2}
            placeholder="Any issues or notes..."
          />
        </div>

        {/* Driver Signature */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <label className="label mb-0">Driver Signature</label>
            <button
              type="button"
              onClick={() => {
                driverSignatureRef.current?.clear();
                setDriverSignature(null);
              }}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Clear
            </button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg bg-white">
            <SignatureCanvas
              ref={driverSignatureRef}
              onEnd={handleDriverSignatureEnd}
              canvasProps={{
                className: 'signature-canvas w-full h-28',
              }}
            />
          </div>
        </div>

        {/* Receiver Signature */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <label className="label mb-0">Receiver Signature</label>
            <button
              type="button"
              onClick={() => {
                receiverSignatureRef.current?.clear();
                setReceiverSignature(null);
              }}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Clear
            </button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-lg bg-white">
            <SignatureCanvas
              ref={receiverSignatureRef}
              onEnd={handleReceiverSignatureEnd}
              canvasProps={{
                className: 'signature-canvas w-full h-28',
              }}
            />
          </div>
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
              Completing...
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" />
              Complete Delivery
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default PlantArrival;
