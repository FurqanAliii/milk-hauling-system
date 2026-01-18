import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { ArrowLeft, Save, AlertCircle, Plus, Trash2 } from 'lucide-react';

const FarmForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [haulers, setHaulers] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    patronId: '',
    additionalPatronIds: [],
    haulerId: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    latitude: '',
    longitude: '',
    contactName: '',
    phone: '',
    isActive: true,
    notes: '',
  });
  const [newPatronId, setNewPatronId] = useState('');
  const [tanks, setTanks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const haulersRes = await api.get('/haulers');
      setHaulers(haulersRes.data);

      if (isEdit) {
        const farmRes = await api.get(`/farms/${id}`);
        const farm = farmRes.data;
        setFormData({
          name: farm.name || '',
          patronId: farm.patronId || '',
          additionalPatronIds: farm.patronIds?.filter(p => p !== farm.patronId) || [],
          haulerId: farm.haulerId || '',
          address: farm.address || '',
          city: farm.city || '',
          state: farm.state || '',
          zipCode: farm.zipCode || '',
          latitude: farm.latitude || '',
          longitude: farm.longitude || '',
          contactName: farm.contactName || '',
          phone: farm.phone || '',
          isActive: farm.isActive ?? true,
          notes: farm.notes || '',
        });
        setTanks(farm.Tanks || []);
      }
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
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

  const addTank = () => {
    setTanks([...tanks, {
      tempId: Date.now(),
      tankId: '',
      name: '',
      tankType: 'horizontal_cylindrical',
      diameter: '',
      length: '',
      capacity: '',
      isActive: true,
    }]);
  };

  const updateTank = (index, field, value) => {
    const newTanks = [...tanks];
    newTanks[index] = { ...newTanks[index], [field]: value };
    setTanks(newTanks);
  };

  const removeTank = (index) => {
    setTanks(tanks.filter((_, i) => i !== index));
  };

  const addPatronId = () => {
    if (newPatronId.trim() && !formData.additionalPatronIds.includes(newPatronId.trim())) {
      setFormData(prev => ({
        ...prev,
        additionalPatronIds: [...prev.additionalPatronIds, newPatronId.trim()],
      }));
      setNewPatronId('');
    }
  };

  const removePatronId = (patronIdToRemove) => {
    setFormData(prev => ({
      ...prev,
      additionalPatronIds: prev.additionalPatronIds.filter(p => p !== patronIdToRemove),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const payload = {
        ...formData,
        patronIds: formData.additionalPatronIds,
        latitude: formData.latitude ? parseFloat(formData.latitude) : null,
        longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        tanks: tanks.map(t => ({
          id: t.id,
          tankId: t.tankId,
          name: t.name,
          tankType: t.tankType,
          diameter: t.diameter ? parseFloat(t.diameter) : null,
          length: t.length ? parseFloat(t.length) : null,
          capacity: t.capacity ? parseFloat(t.capacity) : null,
          isActive: t.isActive,
        })),
      };

      if (isEdit) {
        await api.put(`/farms/${id}`, payload);
      } else {
        await api.post('/farms', payload);
      }
      navigate('/admin/farms');
    } catch (err) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Failed to save farm');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin/farms" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? 'Edit Farm' : 'Add Farm'}
        </h1>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Basic Information</h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Farm Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Primary Patron ID *</label>
                <input
                  type="text"
                  name="patronId"
                  value={formData.patronId}
                  onChange={handleChange}
                  className="input"
                  required
                />
              </div>
            </div>

            {/* Additional Patron IDs */}
            <div>
              <label className="label">Additional Patron IDs</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newPatronId}
                  onChange={(e) => setNewPatronId(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPatronId())}
                  className="input flex-1"
                  placeholder="Enter additional patron ID"
                />
                <button
                  type="button"
                  onClick={addPatronId}
                  className="btn btn-secondary px-4"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {formData.additionalPatronIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.additionalPatronIds.map((pid) => (
                    <span 
                      key={pid} 
                      className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm"
                    >
                      {pid}
                      <button
                        type="button"
                        onClick={() => removePatronId(pid)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Add multiple patron IDs if this farm has more than one
              </p>
            </div>

            <div>
              <label className="label">Hauler *</label>
              <select
                name="haulerId"
                value={formData.haulerId}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">Select a hauler</option>
                {haulers.map(hauler => (
                  <option key={hauler.id} value={hauler.id}>
                    {hauler.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Address</h2>
          
          <div className="space-y-4">
            <div>
              <label className="label">Street Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="col-span-2 md:col-span-1">
                <label className="label">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="input"
                />
              </div>
              <div>
                <label className="label">State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="input"
                  maxLength={2}
                />
              </div>
              <div>
                <label className="label">ZIP Code</label>
                <input
                  type="text"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleChange}
                  className="input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Latitude</label>
                <input
                  type="number"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  className="input"
                  step="any"
                />
              </div>
              <div>
                <label className="label">Longitude</label>
                <input
                  type="number"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  className="input"
                  step="any"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Contact Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="label">Contact Name</label>
              <input
                type="text"
                name="contactName"
                value={formData.contactName}
                onChange={handleChange}
                className="input"
              />
            </div>

            <div>
              <label className="label">Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="input"
              />
            </div>
          </div>
        </div>

        {/* Tanks */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Tanks</h2>
            <button
              type="button"
              onClick={addTank}
              className="btn btn-secondary flex items-center gap-1 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Tank
            </button>
          </div>
          
          {tanks.length > 0 ? (
            <div className="space-y-4">
              {tanks.map((tank, index) => (
                <div 
                  key={tank.id || tank.tempId} 
                  className="p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-sm font-medium text-gray-600">
                      Tank {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeTank(index)}
                      className="p-1 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="label text-sm">Tank ID</label>
                      <input
                        type="text"
                        value={tank.tankId}
                        onChange={(e) => updateTank(index, 'tankId', e.target.value)}
                        className="input"
                        placeholder="T1"
                      />
                    </div>
                    <div>
                      <label className="label text-sm">Name</label>
                      <input
                        type="text"
                        value={tank.name}
                        onChange={(e) => updateTank(index, 'name', e.target.value)}
                        className="input"
                        placeholder="Main Tank"
                      />
                    </div>
                    <div>
                      <label className="label text-sm">Type</label>
                      <select
                        value={tank.tankType}
                        onChange={(e) => updateTank(index, 'tankType', e.target.value)}
                        className="input"
                      >
                        <option value="horizontal_cylindrical">Horizontal</option>
                        <option value="vertical_cylindrical">Vertical</option>
                        <option value="rectangular">Rectangular</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="label text-sm">Capacity (gal)</label>
                      <input
                        type="number"
                        value={tank.capacity}
                        onChange={(e) => updateTank(index, 'capacity', e.target.value)}
                        className="input"
                        placeholder="1000"
                      />
                    </div>
                    <div>
                      <label className="label text-sm">Diameter (in)</label>
                      <input
                        type="number"
                        value={tank.diameter}
                        onChange={(e) => updateTank(index, 'diameter', e.target.value)}
                        className="input"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="label text-sm">Length (in)</label>
                      <input
                        type="number"
                        value={tank.length}
                        onChange={(e) => updateTank(index, 'length', e.target.value)}
                        className="input"
                        step="0.1"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-4">
              No tanks added yet. Click "Add Tank" to add one.
            </p>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Additional</h2>
          
          <div className="space-y-4">
            <div>
              <label className="label">Notes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                className="input"
                rows={3}
              />
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-gray-700">Active farm</span>
            </label>
          </div>
        </div>

        <div className="flex gap-3">
          <Link to="/admin/farms" className="btn btn-secondary flex-1">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></span>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                {isEdit ? 'Update Farm' : 'Create Farm'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FarmForm;
