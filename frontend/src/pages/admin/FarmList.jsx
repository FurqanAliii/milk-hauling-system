import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  MapPin,
  AlertCircle,
  Database
} from 'lucide-react';

const FarmList = () => {
  const [farms, setFarms] = useState([]);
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
      const [farmsRes, haulersRes] = await Promise.all([
        api.get('/farms'),
        api.get('/haulers'),
      ]);
      setFarms(farmsRes.data);
      setHaulers(haulersRes.data);
    } catch (err) {
      setError('Failed to load farms');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/farms/${id}`);
      setFarms(farms.filter(f => f.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      setError('Failed to delete farm');
      console.error(err);
    }
  };

  const filteredFarms = farms.filter(farm => {
    if (haulerFilter && String(farm.haulerId) !== String(haulerFilter)) return false;
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      farm.name.toLowerCase().includes(query) ||
      farm.patronId?.toLowerCase().includes(query) ||
      farm.address?.toLowerCase().includes(query) ||
      farm.city?.toLowerCase().includes(query)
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
        <h1 className="text-2xl font-bold text-gray-900">Farms</h1>
        <Link to="/admin/farms/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Farm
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
            placeholder="Search farms..."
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

      {/* Farms List */}
      {filteredFarms.length > 0 ? (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="text-left text-sm text-gray-500">
                  <th className="px-6 py-3 font-medium">Farm</th>
                  <th className="px-6 py-3 font-medium">Patron ID</th>
                  <th className="px-6 py-3 font-medium">Location</th>
                  <th className="px-6 py-3 font-medium">Tanks</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredFarms.map(farm => (
                  <tr key={farm.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                          <MapPin className="w-5 h-5 text-yellow-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{farm.name}</p>
                          <p className="text-sm text-gray-500">
                            {farm.Hauler?.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-mono">
                      {farm.patronId}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-900">{farm.city}</p>
                      <p className="text-sm text-gray-500">{farm.state}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-gray-600">
                        <Database className="w-4 h-4" />
                        {farm.Tanks?.length || 0}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        farm.isActive 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {farm.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/admin/farms/${farm.id}/edit`}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteConfirm(farm.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card text-center py-12">
          <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-600">No farms found</p>
          <Link 
            to="/admin/farms/new" 
            className="text-primary-600 hover:text-primary-700 text-sm mt-2 inline-block"
          >
            Add your first farm
          </Link>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Delete Farm
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this farm? This will also delete all associated tanks.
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

export default FarmList;
