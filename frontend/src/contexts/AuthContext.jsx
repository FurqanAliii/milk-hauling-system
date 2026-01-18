import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { db } from '../services/database';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [driver, setDriver] = useState(null);
  const [hauler, setHauler] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data.user);
      setDriver(response.data.driver);
      setHauler(response.data.hauler);
      
      // Store user data in IndexedDB for offline access
      await db.settings.put({ key: 'user', value: response.data.user });
      await db.settings.put({ key: 'driver', value: response.data.driver });
      await db.settings.put({ key: 'hauler', value: response.data.hauler });
    } catch (error) {
      console.error('Failed to fetch user:', error);
      // Try to get from IndexedDB for offline access
      try {
        const cachedUser = await db.settings.get('user');
        const cachedDriver = await db.settings.get('driver');
        const cachedHauler = await db.settings.get('hauler');
        if (cachedUser) {
          setUser(cachedUser.value);
          setDriver(cachedDriver?.value);
          setHauler(cachedHauler?.value);
        } else {
          logout();
        }
      } catch {
        logout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username, password) => {
    const response = await api.post('/auth/login', { username, password });
    const { token: newToken, user: userData, driver: driverData, hauler: haulerData } = response.data;
    
    // Clear any existing local data from previous users
    try {
      await db.tickets.clear();
      await db.farmStops.clear();
      await db.routeTracking.clear();
      await db.pendingTickets.clear();
      await db.pendingFarmStops.clear();
      await db.pendingRouteTracking.clear();
    } catch (error) {
      console.error('Error clearing old local data:', error);
    }
    
    localStorage.setItem('token', newToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    
    setToken(newToken);
    setUser(userData);
    setDriver(driverData);
    setHauler(haulerData);
    
    // Store in IndexedDB
    await db.settings.put({ key: 'user', value: userData });
    await db.settings.put({ key: 'driver', value: driverData });
    await db.settings.put({ key: 'hauler', value: haulerData });
    await db.settings.put({ key: 'token', value: newToken });
    
    return userData;
  };

  const register = async (username, email, password) => {
    const response = await api.post('/auth/register', { username, email, password });
    const { token: newToken, user: userData, driver: driverData, hauler: haulerData } = response.data;
    
    localStorage.setItem('token', newToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    
    setToken(newToken);
    setUser(userData);
    setDriver(driverData);
    setHauler(haulerData);
    
    // Store in IndexedDB
    await db.settings.put({ key: 'user', value: userData });
    await db.settings.put({ key: 'driver', value: driverData });
    await db.settings.put({ key: 'hauler', value: haulerData });
    await db.settings.put({ key: 'token', value: newToken });
    
    return userData;
  };

  const logout = async () => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    
    setToken(null);
    setUser(null);
    setDriver(null);
    setHauler(null);
    
    // Clear all user-specific data from IndexedDB
    try {
      await db.settings.clear();
      await db.tickets.clear();
      await db.farmStops.clear();
      await db.routeTracking.clear();
      await db.pendingTickets.clear();
      await db.pendingFarmStops.clear();
      await db.pendingRouteTracking.clear();
      console.log('Cleared all local data on logout');
    } catch (error) {
      console.error('Error clearing local data:', error);
    }
  };

  const forgotPassword = async (email) => {
    await api.post('/auth/forgot-password', { email });
  };

  const resetPassword = async (token, password) => {
    await api.post('/auth/reset-password', { token, password });
  };

  const changePassword = async (currentPassword, newPassword) => {
    await api.post('/auth/change-password', { currentPassword, newPassword });
  };

  return (
    <AuthContext.Provider value={{
      user,
      driver,
      hauler,
      token,
      isLoading,
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      changePassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
