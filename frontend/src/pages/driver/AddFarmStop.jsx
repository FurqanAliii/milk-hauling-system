import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { db, createLocalFarmStop, getTicketWithStops, getFarmsWithTanks } from '../../services/database';
import {
  ArrowLeft,
  Camera,
  XCircle,
  Thermometer,
  Scale,
  Ruler,
  Save,
  RefreshCw,
  MapPin
} from 'lucide-react';

// Generate a unique tracking number
const generateTrackingNumber = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const timeStr = date.getTime().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TRK-${dateStr}-${timeStr}-${random}`;
};

const AddFarmStop = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [farms, setFarms] = useState([]);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [selectedTank, setSelectedTank] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannerRef, setScannerRef] = useState(null);
  const [gpsPosition, setGpsPosition] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    sampleBarcode: '',
    trackingNumber: generateTrackingNumber(),
    measurementMethod: 'stick_calibration',
    startReading: '',
    endReading: '',
    temperature: '',
    scaleWeight: '',
    estimateVolume: '',
    notes: '',
  });

  // Auto-regenerate tracking number function
  const regenerateTrackingNumber = () => {
    setFormData(prev => ({ ...prev, trackingNumber: generateTrackingNumber() }));
  };

  useEffect(() => {
    loadData();
    getGPSPosition();

    return () => {
      // Cleanup scanner
      if (scannerRef) {
        scannerRef.stop().catch(console.error);
      }
    };
  }, [id]);

  const loadData = async () => {
    try {
      console.log('Loading data for ticket id:', id);
      const [ticketData, farmData] = await Promise.all([
        getTicketWithStops(id),
        getFarmsWithTanks(),
      ]);
      console.log('Loaded ticket:', ticketData);
      console.log('Loaded farms:', farmData);
      setTicket(ticketData);
      setFarms(farmData);
      
      if (!ticketData) {
        setError('Could not find the ticket. Please go back and try again.');
      }
      if (!farmData || farmData.length === 0) {
        setError('No farms found. Please sync data first.');
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      setError('Failed to load data. Please try again.');
    }
  };

  const getGPSPosition = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGpsPosition({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => console.log('GPS not available:', error),
        { enableHighAccuracy: true }
      );
    }
  };

  const startScanner = async () => {
    setIsScanning(true);
    try {
      const html5QrCode = new Html5Qrcode("qr-reader");
      setScannerRef(html5QrCode);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          handleBarcodeScan(decodedText);
          stopScanner(html5QrCode);
        },
        (errorMessage) => {
          // Scanning error - ignore
        }
      );
    } catch (err) {
      console.error('Scanner error:', err);
      setError('Failed to start camera. Please enter barcode manually.');
      setIsScanning(false);
    }
  };

  const stopScanner = async (scanner = scannerRef) => {
    if (scanner) {
      try {
        await scanner.stop();
      } catch (err) {
        console.error('Stop scanner error:', err);
      }
    }
    setIsScanning(false);
    setScannerRef(null);
  };

  const handleBarcodeScan = async (barcode) => {
    setFormData(prev => ({ ...prev, sampleBarcode: barcode }));

    // Try to parse barcode and find farm/tank
    // Format assumption: TRACKING-TANKID-FARMID-PATRONID
    const parts = barcode.split('-');
    if (parts.length >= 4) {
      const patronId = parts[3];
      const tankIdPart = parts[1];

      const farm = farms.find(f => f.patronId === patronId);
      if (farm) {
        setSelectedFarm(farm);
        const tank = farm.tanks?.find(t => t.tankId === tankIdPart);
        if (tank) {
          setSelectedTank(tank);
        }
        setFormData(prev => ({ ...prev, trackingNumber: parts[0] }));
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFarmChange = (farmId) => {
    const farm = farms.find(f => f.id === farmId);
    setSelectedFarm(farm);
    setSelectedTank(null);
  };

  const handleTankChange = (tankId) => {
    const tank = selectedFarm?.tanks?.find(t => t.id === tankId);
    setSelectedTank(tank);
  };

  const calculateVolume = () => {
    if (formData.measurementMethod === 'stick_calibration' && selectedTank) {
      const start = parseFloat(formData.startReading) || 0;
      const end = parseFloat(formData.endReading) || 0;

      // Use calibration chart if available
      if (selectedTank.calibrationChart?.length > 0) {
        const chart = selectedTank.calibrationChart;
        const getVolume = (reading) => {
          const sorted = [...chart].sort((a, b) => a.inches - b.inches);
          for (let i = 0; i < sorted.length; i++) {
            if (sorted[i].inches >= reading) {
              if (i === 0) return sorted[0].gallons;
              const prev = sorted[i - 1];
              const curr = sorted[i];
              const ratio = (reading - prev.inches) / (curr.inches - prev.inches);
              return prev.gallons + ratio * (curr.gallons - prev.gallons);
            }
          }
          return sorted[sorted.length - 1].gallons;
        };

        const startVol = getVolume(start);
        const endVol = getVolume(end);
        return Math.max(0, startVol - endVol);
      }

      // Basic horizontal cylinder calculation
      if (selectedTank.diameter && selectedTank.length) {
        const r = selectedTank.diameter / 2;
        const l = selectedTank.length;

        const segmentArea = (h) => {
          h = Math.max(0, Math.min(h, selectedTank.diameter));
          return Math.pow(r, 2) * Math.acos((r - h) / r) - (r - h) * Math.sqrt(2 * r * h - Math.pow(h, 2));
        };

        const startArea = segmentArea(start);
        const endArea = segmentArea(end);
        const volumeCubicIn = (startArea - endArea) * l;
        return Math.max(0, volumeCubicIn / 231); // Convert to gallons
      }
    }

    if (formData.measurementMethod === 'scale_at_farm') {
      return (parseFloat(formData.scaleWeight) || 0) / 8.6;
    }

    if (formData.measurementMethod === 'estimate') {
      return parseFloat(formData.estimateVolume) || 0;
    }

    return 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!ticket) {
      setError('Ticket not found. Please try again.');
      return;
    }

    if (!selectedFarm) {
      setError('Please select a farm');
      return;
    }

    setIsLoading(true);

    try {
      console.log('Submitting farm stop:', { ticket, selectedFarm, selectedTank, formData });
      const volume = calculateVolume();
      const weight = volume * 8.6; // Convert gallons to pounds

      const stopNumber = (ticket?.farmStops?.length || 0) + 1;

      const stopData = {
        ticketId: ticket.id,
        ticketLocalId: ticket.localId,
        farmId: selectedFarm.id,
        tankId: selectedTank?.id,
        stopNumber,
        sampleBarcode: formData.sampleBarcode,
        trackingNumber: formData.trackingNumber,
        measurementMethod: formData.measurementMethod,
        startReading: formData.startReading ? parseFloat(formData.startReading) : null,
        endReading: formData.endReading ? parseFloat(formData.endReading) : null,
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
        scaleWeight: formData.scaleWeight ? parseFloat(formData.scaleWeight) : null,
        volume: Math.round(volume * 100) / 100,
        weight: Math.round(weight * 100) / 100,
        notes: formData.notes,
        latitude: gpsPosition?.latitude,
        longitude: gpsPosition?.longitude,
        arrivedAt: new Date().toISOString(),
      };

      console.log('Creating local farm stop with data:', stopData);
      await createLocalFarmStop(stopData);

      // Update ticket totals in local DB
      const allStops = await db.farmStops
        .where('ticketId').equals(ticket.id)
        .or('ticketLocalId').equals(ticket.localId || '')
        .toArray();

      const totalVolume = allStops.reduce((sum, s) => sum + (s.volume || 0), 0) + volume;
      const totalWeight = allStops.reduce((sum, s) => sum + (s.weight || 0), 0) + weight;

      await db.tickets.update(ticket.id, { totalVolume, totalWeight });

      console.log('Farm stop saved successfully, navigating back...');
      navigate(`/driver/ticket/${id}`);
    } catch (err) {
      console.error('Failed to add farm stop:', err);
      // Log the full error object structure to help debug
      console.error('Error details:', JSON.stringify(err, Object.getOwnPropertyNames(err)));
      setError(`Failed to add farm stop: ${err.message || 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-gray-900">Add Farm Stop</h1>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Sample Tracking Number - Auto Generated */}
        <div className="card">
          <label className="label">Sample Tracking Number</label>
          <div className="flex gap-2">
            <input
              type="text"
              name="trackingNumber"
              value={formData.trackingNumber}
              onChange={handleChange}
              className="input flex-1 font-mono text-sm"
              placeholder="Auto-generated tracking number"
              readOnly
            />
            <button
              type="button"
              onClick={regenerateTrackingNumber}
              className="btn btn-secondary px-3"
              title="Generate new tracking number"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">Auto-generated unique tracking number for this sample</p>
        </div>

        {/* Barcode Scanner (Optional) */}
        <div className="card">
          <label className="label">Sample Barcode <span className="text-gray-400 font-normal">(Optional)</span></label>

          {isScanning ? (
            <div className="space-y-3">
              <div id="qr-reader" className="rounded-lg overflow-hidden"></div>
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
                  name="sampleBarcode"
                  value={formData.sampleBarcode}
                  onChange={handleChange}
                  className="input flex-1"
                  placeholder="Scan or enter barcode (optional)"
                />
                <button
                  type="button"
                  onClick={startScanner}
                  className="btn btn-secondary px-4"
                >
                  <Camera className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Farm Selection */}
        {farms.length > 0 && (
          <div className="card">
            <label className="label flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Quick Select Farm
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              {farms.slice(0, 6).map(farm => (
                <button
                  key={farm.id}
                  type="button"
                  onClick={() => handleFarmChange(farm.id)}
                  className={`p-2 text-sm rounded-lg border-2 transition-all ${selectedFarm?.id === farm.id
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                    }`}
                >
                  <div className="font-medium truncate">{farm.name}</div>
                  <div className="text-xs text-gray-500">{farm.patronId}</div>
                </button>
              ))}
            </div>

            {/* Full dropdown for all farms */}
            <select
              value={selectedFarm?.id || ''}
              onChange={(e) => handleFarmChange(e.target.value)}
              className="input"
              required
            >
              <option value="">-- Select from all farms --</option>
              {farms.map(farm => (
                <option key={farm.id} value={farm.id}>
                  {farm.name} ({farm.patronId})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Tank Selection */}
        {selectedFarm && selectedFarm.tanks?.length > 0 && (
          <div className="card">
            <label className="label">Tank</label>

            {/* Quick tank buttons */}
            <div className="flex flex-wrap gap-2 mb-3">
              {selectedFarm.tanks.map(tank => (
                <button
                  key={tank.id}
                  type="button"
                  onClick={() => handleTankChange(tank.id)}
                  className={`px-3 py-2 text-sm rounded-lg border-2 transition-all ${selectedTank?.id === tank.id
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                    }`}
                >
                  {tank.tankId} {tank.name ? `- ${tank.name}` : ''}
                </button>
              ))}
            </div>

            <select
              value={selectedTank?.id || ''}
              onChange={(e) => handleTankChange(e.target.value)}
              className="input"
            >
              <option value="">Select a tank</option>
              {selectedFarm.tanks.map(tank => (
                <option key={tank.id} value={tank.id}>
                  {tank.tankId} - {tank.name || 'Tank'}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Measurement Method */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Scale className="w-4 h-4" />
            Measurement Method
          </label>
          <select
            name="measurementMethod"
            value={formData.measurementMethod}
            onChange={handleChange}
            className="input"
            required
          >
            <option value="stick_calibration">Stick Calibration</option>
            <option value="scale_at_farm">Scale at Farm</option>
            <option value="scale_at_plant">Scale at Plant</option>
            <option value="estimate">Estimate</option>
          </select>
        </div>

        {/* Stick Readings */}
        {formData.measurementMethod === 'stick_calibration' && (
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Ruler className="w-4 h-4 text-gray-600" />
              <span className="font-medium text-gray-700">Stick Readings (inches)</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Start Reading</label>
                <input
                  type="number"
                  name="startReading"
                  value={formData.startReading}
                  onChange={handleChange}
                  className="input"
                  placeholder="0.0"
                  step="0.1"
                />
              </div>
              <div>
                <label className="label">End Reading</label>
                <input
                  type="number"
                  name="endReading"
                  value={formData.endReading}
                  onChange={handleChange}
                  className="input"
                  placeholder="0.0"
                  step="0.1"
                />
              </div>
            </div>
          </div>
        )}

        {/* Scale Weight */}
        {formData.measurementMethod === 'scale_at_farm' && (
          <div className="card">
            <label className="label">Scale Weight (lbs)</label>
            <input
              type="number"
              name="scaleWeight"
              value={formData.scaleWeight}
              onChange={handleChange}
              className="input"
              placeholder="Enter weight in pounds"
              step="0.01"
            />
          </div>
        )}

        {/* Estimate */}
        {formData.measurementMethod === 'estimate' && (
          <div className="card">
            <label className="label">Estimated Volume (gallons)</label>
            <input
              type="number"
              name="estimateVolume"
              value={formData.estimateVolume}
              onChange={handleChange}
              className="input"
              placeholder="Enter estimated gallons"
              step="0.01"
            />
          </div>
        )}

        {/* Temperature */}
        <div className="card">
          <label className="label flex items-center gap-2">
            <Thermometer className="w-4 h-4" />
            Temperature (°F)
          </label>
          <input
            type="number"
            name="temperature"
            value={formData.temperature}
            onChange={handleChange}
            className="input"
            placeholder="Enter temperature"
            step="0.1"
          />
        </div>

        {/* Notes */}
        <div className="card">
          <label className="label">Notes (Optional)</label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="input"
            rows={3}
            placeholder="Any additional notes..."
          />
        </div>

        {/* Calculated values preview */}
        {(formData.startReading || formData.scaleWeight || formData.estimateVolume) && (
          <div className="card bg-blue-50 border-blue-200">
            <p className="text-sm text-blue-800 font-medium mb-2">Estimated Pickup</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xl font-bold text-blue-900">
                  {Math.round(calculateVolume()).toLocaleString()} gal
                </p>
                <p className="text-xs text-blue-600">Volume</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-900">
                  {Math.round(calculateVolume() * 8.6).toLocaleString()} lbs
                </p>
                <p className="text-xs text-blue-600">Weight</p>
              </div>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading || !selectedFarm}
          className="btn btn-primary w-full py-4 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></span>
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Farm Stop
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default AddFarmStop;
