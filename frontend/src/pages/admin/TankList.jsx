import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, Search, Container, MapPin, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const TankList = () => {
  const [tanks, setTanks] = useState([]);
  const [farms, setFarms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFarm, setFilterFarm] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchTanks();
    fetchFarms();
  }, []);

  const fetchTanks = async () => {
    try {
      const response = await api.get('/tanks');
      // Backend returns array directly
      setTanks(Array.isArray(response.data) ? response.data : (response.data.data || []));
    } catch (err) {
      setError('Failed to load tanks');
      console.error('Error fetching tanks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFarms = async () => {
    try {
      const response = await api.get('/farms');
      // Backend returns array directly
      setFarms(Array.isArray(response.data) ? response.data : (response.data.data || []));
    } catch (err) {
      console.error('Error fetching farms:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/tanks/${id}`);
      setTanks(tanks.filter(tank => tank.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to delete tank');
    }
  };

  const getFarmName = (farmId) => {
    const farm = farms.find(f => f.id === farmId);
    return farm?.name || 'Unknown Farm';
  };

  const filteredTanks = tanks.filter(tank => {
    const matchesSearch = 
      tank.tankId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tank.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getFarmName(tank.farmId).toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFarm = !filterFarm || String(tank.farmId) === String(filterFarm);
    
    return matchesSearch && matchesFarm;
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tanks</h1>
        <Link to="/admin/tanks/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Tank
        </Link>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search tanks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
        <select
          value={filterFarm}
          onChange={(e) => setFilterFarm(e.target.value)}
          className="input w-full sm:w-48"
        >
          <option value="">All Farms</option>
          {farms.map(farm => (
            <option key={farm.id} value={farm.id}>{farm.name}</option>
          ))}
        </select>
      </div>

      {/* Tanks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTanks.map(tank => (
          <div key={tank.id} className="bg-white rounded-lg shadow-md p-4 border border-gray-200">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Container className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Tank #{tank.tankId}</h3>
                  {tank.name && <p className="text-xs text-gray-600">{tank.name}</p>}
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {getFarmName(tank.farmId)}
                  </p>
                </div>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                tank.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {tank.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Capacity</span>
                <span className="text-gray-900 font-medium">{tank.capacity?.toLocaleString() || 0} gallons</span>
              </div>
              {tank.shape && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Shape</span>
                  <span className="text-gray-900">{tank.shape.replace(/_/g, ' ')}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-3 border-t border-gray-100">
              <Link
                to={`/admin/tanks/${tank.id}`}
                className="flex-1 btn btn-secondary text-sm flex items-center justify-center gap-1"
              >
                <Edit className="w-4 h-4" />
                Edit
              </Link>
              <button
                onClick={() => setDeleteConfirm(tank.id)}
                className="btn bg-red-50 text-red-600 hover:bg-red-100 text-sm flex items-center justify-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredTanks.length === 0 && (
        <div className="text-center py-12">
          <Container className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No tanks found</h3>
          <p className="text-gray-500 mb-4">
            {searchTerm || filterFarm 
              ? 'Try adjusting your search or filters'
              : 'Get started by adding your first tank'}
          </p>
          {!searchTerm && !filterFarm && (
            <Link to="/admin/tanks/new" className="btn btn-primary inline-flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add Tank
            </Link>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Tank?</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete this tank? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 btn bg-red-600 text-white hover:bg-red-700"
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

export default TankList;
