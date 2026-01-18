import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { ArrowLeft, Save, AlertCircle } from 'lucide-react';

const DriverForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [haulers, setHaulers] = useState([]);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    username: '',
    password: '',
    phone: '',
    haulerId: '',
    samplerLicenseNumber: '',
    samplerLicenseExpiration: '',
    isActive: true,
  });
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
        const driverRes = await api.get(`/drivers/${id}`);
        const driver = driverRes.data;
        setFormData({
          firstName: driver.firstName || '',
          lastName: driver.lastName || '',
          username: driver.user?.username || '',
          email: driver.user?.email || '',
          password: '', // Don't populate password
          phone: driver.phone || '',
          haulerId: driver.haulerId || '',
          samplerLicenseNumber: driver.samplerLicenseNumber || '',
          samplerLicenseExpiration: driver.samplerLicenseExpiration 
            ? new Date(driver.samplerLicenseExpiration).toISOString().split('T')[0] 
            : '',
          isActive: driver.isActive ?? true,
        });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const payload = { ...formData };
      
      // Remove empty password on edit
      if (isEdit && !payload.password) {
        delete payload.password;
      }

      if (isEdit) {
        await api.put(`/drivers/${id}`, payload);
      } else {
        await api.post('/drivers', payload);
      }
      navigate('/admin/drivers');
    } catch (err) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || 'Failed to save driver');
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
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin/drivers" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? 'Edit Driver' : 'Add Driver'}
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
          <h2 className="font-semibold text-gray-900 mb-4">Personal Information</h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">First Name *</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Last Name *</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="input"
                  required
                />
              </div>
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

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Account Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="label">Username *</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="input"
                required
                disabled={isEdit}
              />
              {isEdit && (
                <p className="text-sm text-gray-500 mt-1">Username cannot be changed</p>
              )}
            </div>

            <div>
              <label className="label">Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">
                Password {isEdit ? '(leave blank to keep current)' : '*'}
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="input"
                required={!isEdit}
                minLength={6}
                placeholder={isEdit ? '••••••••' : ''}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Assignment</h2>
          
          <div className="space-y-4">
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
                    {hauler.name} ({hauler.shipperNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">License Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="label">Sampler License Number</label>
              <input
                type="text"
                name="samplerLicenseNumber"
                value={formData.samplerLicenseNumber}
                onChange={handleChange}
                className="input"
              />
            </div>

            <div>
              <label className="label">License Expiry Date</label>
              <input
                type="date"
                name="samplerLicenseExpiration"
                value={formData.samplerLicenseExpiration}
                onChange={handleChange}
                className="input"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Status</h2>
          
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleChange}
              className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-gray-700">Active driver</span>
          </label>
        </div>

        <div className="flex gap-3">
          <Link to="/admin/drivers" className="btn btn-secondary flex-1">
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
                {isEdit ? 'Update Driver' : 'Create Driver'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DriverForm;
