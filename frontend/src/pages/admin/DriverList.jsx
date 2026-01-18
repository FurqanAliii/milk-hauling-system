import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  User,
  AlertCircle,
  Phone,
  Mail
} from 'lucide-react';

const DriverList = () => {
  const [drivers, setDrivers] = useState([]);
  const [haulers, setHaulers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [haulerFilter, setHaulerFilter] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [driversRes, haulersRes] = await Promise.all([
        api.get('/drivers'),
        api.get('/haulers'),
      ]);
      setDrivers(driversRes.data);
      setHaulers(haulersRes.data);
    } catch (err) {
      setError('Failed to load drivers');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/drivers/${id}`);
      setDrivers(drivers.filter(d => d.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      setError('Failed to delete driver');
      console.error(err);
    }
  };

  const filteredDrivers = drivers.filter(driver => {
    if (haulerFilter && String(driver.haulerId) !== String(haulerFilter)) return false;
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      driver.firstName?.toLowerCase().includes(query) ||
      driver.lastName?.toLowerCase().includes(query) ||
      driver.user?.email?.toLowerCase().includes(query) ||
      driver.samplerLicenseNumber?.toLowerCase().includes(query)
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
        <h1 className="text-2xl font-bold text-gray-900">Drivers</h1>
        <Link to="/admin/drivers/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Driver
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10"
            placeholder="Search drivers..."
          />
        </div>
        <select
          value={haulerFilter}
          onChange={(e) => setHaulerFilter(e.target.value)}
          className="input w-full sm:w-48"
        >
          <option value="">All Haulers</option>
          {haulers.map(hauler => (
            <option key={hauler.id} value={hauler.id}>
              {hauler.name}
            </option>
          ))}
        </select>
      </div>

      {/* Drivers Grid */}
      {filteredDrivers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrivers.map(driver => (
            <div key={driver.id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {driver.firstName} {driver.lastName}
                    </p>
                    <p className="text-sm text-gray-500">
                      {driver.Hauler?.name || 'No hauler'}
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  driver.isActive 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {driver.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                {driver.user?.email && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="w-4 h-4" />
                    {driver.user.email}
                  </div>
                )}
                {driver.phone && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4" />
                    {driver.phone}
                  </div>
                )}
                {driver.samplerLicenseNumber && (
                  <p className="text-gray-600">
                    License: {driver.samplerLicenseNumber}
                  </p>
                )}
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t">
                <Link
                  to={`/admin/drivers/${driver.id}`}
                  className="btn btn-secondary flex-1 flex items-center justify-center gap-1"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </Link>
                <button
                  onClick={() => setDeleteConfirm(driver.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-600">No drivers found</p>
          <Link 
            to="/admin/drivers/new" 
            className="text-primary-600 hover:text-primary-700 text-sm mt-2 inline-block"
          >
            Add your first driver
          </Link>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Delete Driver
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this driver? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="btn bg-red-600 text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverList;
