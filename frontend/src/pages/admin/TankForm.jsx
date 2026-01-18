import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Container, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const TankForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [farms, setFarms] = useState([]);
  const [formData, setFormData] = useState({
    farmId: '',
    tankId: '',
    name: '',
    capacity: '',
    shape: 'cylindrical_horizontal',
    diameter: '',
    length: '',
    width: '',
    height: '',
    calibrationChart: '',
    isActive: true,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(isEdit);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchFarms();
    if (isEdit) {
      fetchTank();
    }
  }, [id]);

  const fetchFarms = async () => {
    try {
      const response = await api.get('/farms');
      // Backend returns array directly
      setFarms(Array.isArray(response.data) ? response.data : (response.data.data || []));
    } catch (err) {
      console.error('Error fetching farms:', err);
    }
  };

  const fetchTank = async () => {
    try {
      const response = await api.get(`/tanks/${id}`);
      // Backend returns object directly
      const tank = response.data.data || response.data;
      setFormData({
        farmId: tank.farmId || '',
        tankId: tank.tankId || '',
        name: tank.name || '',
        capacity: tank.capacity || '',
        shape: tank.shape || 'cylindrical_horizontal',
        diameter: tank.diameter || '',
        length: tank.length || '',
        width: tank.width || '',
        height: tank.height || '',
        calibrationChart: tank.calibrationChart ? JSON.stringify(tank.calibrationChart) : '',
        isActive: tank.isActive !== false,
      });
    } catch (err) {
      setError('Failed to load tank');
      console.error('Error fetching tank:', err);
    } finally {
      setIsFetching(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Parse calibration chart if provided
      let calibrationChart = [];
      if (formData.calibrationChart) {
        try {
          calibrationChart = JSON.parse(formData.calibrationChart);
        } catch (e) {
          // If not valid JSON, store as empty array
          calibrationChart = [];
        }
      }

      const payload = {
        farmId: formData.farmId,
        tankId: formData.tankId,
        name: formData.name || null,
        capacity: formData.capacity ? parseFloat(formData.capacity) : null,
        shape: formData.shape,
        diameter: formData.diameter ? parseFloat(formData.diameter) : null,
        length: formData.length ? parseFloat(formData.length) : null,
        width: formData.width ? parseFloat(formData.width) : null,
        height: formData.height ? parseFloat(formData.height) : null,
        calibrationChart,
        isActive: formData.isActive,
      };

      if (isEdit) {
        await api.put(`/tanks/${id}`, payload);
      } else {
        await api.post('/tanks', payload);
      }
      
      navigate('/admin/tanks');
    } catch (err) {
      setError(err.response?.data?.error?.message || `Failed to ${isEdit ? 'update' : 'create'} tank`);
      console.error('Error saving tank:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button
        onClick={() => navigate('/admin/tanks')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Tanks
      </button>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
            <Container className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isEdit ? 'Edit Tank' : 'Add Tank'}
            </h1>
            <p className="text-gray-500">
              {isEdit ? 'Update tank information' : 'Create a new tank'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Farm *</label>
            <select
              name="farmId"
              value={formData.farmId}
              onChange={handleChange}
              className="input"
              required
            >
              <option value="">Select a farm</option>
              {farms.map(farm => (
                <option key={farm.id} value={farm.id}>{farm.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Tank ID *</label>
            <input
              type="text"
              name="tankId"
              value={formData.tankId}
              onChange={handleChange}
              className="input"
              placeholder="e.g., T1, Tank-001"
              required
            />
          </div>

          <div>
            <label className="label">Tank Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input"
              placeholder="e.g., Main Tank"
            />
          </div>

          <div>
            <label className="label">Capacity (gallons)</label>
            <input
              type="number"
              name="capacity"
              value={formData.capacity}
              onChange={handleChange}
              className="input"
              placeholder="e.g., 5000"
              min="0"
              step="0.01"
            />
          </div>

          <div>
            <label className="label">Tank Shape</label>
            <select
              name="shape"
              value={formData.shape}
              onChange={handleChange}
              className="input"
            >
              <option value="cylindrical_horizontal">Cylindrical Horizontal</option>
              <option value="cylindrical_vertical">Cylindrical Vertical</option>
              <option value="rectangular">Rectangular</option>
            </select>
          </div>

          {(formData.shape === 'cylindrical_horizontal' || formData.shape === 'cylindrical_vertical') && (
            <div>
              <label className="label">Diameter (inches)</label>
              <input
                type="number"
                name="diameter"
                value={formData.diameter}
                onChange={handleChange}
                className="input"
                placeholder="e.g., 48"
                min="0"
                step="0.01"
              />
            </div>
          )}

          {formData.shape === 'cylindrical_horizontal' && (
            <div>
              <label className="label">Length (inches)</label>
              <input
                type="number"
                name="length"
                value={formData.length}
                onChange={handleChange}
                className="input"
                placeholder="e.g., 96"
                min="0"
                step="0.01"
              />
            </div>
          )}

          {formData.shape === 'rectangular' && (
            <>
              <div>
                <label className="label">Length (inches)</label>
                <input
                  type="number"
                  name="length"
                  value={formData.length}
                  onChange={handleChange}
                  className="input"
                  placeholder="e.g., 96"
                  min="0"
                  step="0.01"
                />
              </div>
              <div>
                <label className="label">Width (inches)</label>
                <input
                  type="number"
                  name="width"
                  value={formData.width}
                  onChange={handleChange}
                  className="input"
                  placeholder="e.g., 48"
                  min="0"
                  step="0.01"
                />
              </div>
            </>
          )}

          {(formData.shape === 'cylindrical_vertical' || formData.shape === 'rectangular') && (
            <div>
              <label className="label">Height (inches)</label>
              <input
                type="number"
                name="height"
                value={formData.height}
                onChange={handleChange}
                className="input"
                placeholder="e.g., 72"
                min="0"
                step="0.01"
              />
            </div>
          )}

          <div>
            <label className="label">Calibration Chart (JSON)</label>
            <textarea
              name="calibrationChart"
              value={formData.calibrationChart}
              onChange={handleChange}
              className="input min-h-[100px]"
              placeholder='[{"inches": 0, "gallons": 0}, {"inches": 10, "gallons": 100}]'
            />
            <p className="text-xs text-gray-500 mt-1">
              Optional: Enter calibration data as JSON array of {'{inches, gallons}'} objects
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="isActive"
              id="isActive"
              checked={formData.isActive}
              onChange={handleChange}
              className="h-4 w-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500"
            />
            <label htmlFor="isActive" className="text-sm text-gray-700">
              Tank is active
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate('/admin/tanks')}
              className="flex-1 btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 btn btn-primary flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  {isEdit ? 'Update Tank' : 'Create Tank'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TankForm;
