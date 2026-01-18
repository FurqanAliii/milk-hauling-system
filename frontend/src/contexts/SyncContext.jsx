import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { db } from '../services/database';
import api from '../services/api';

const SyncContext = createContext(null);

export const useSync = () => {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within SyncProvider');
  }
  return context;
};

export const SyncProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [pendingChanges, setPendingChanges] = useState(0);
  const isSyncingRef = useRef(false);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Count pending changes
  const countPendingChanges = useCallback(async () => {
    try {
      const pendingTickets = await db.pendingTickets.count();
      const pendingStops = await db.pendingFarmStops.count();
      const pendingTracking = await db.pendingRouteTracking.count();
      setPendingChanges(pendingTickets + pendingStops + pendingTracking);
    } catch (error) {
      console.error('Failed to count pending changes:', error);
    }
  }, []);

  useEffect(() => {
    countPendingChanges();
    const interval = setInterval(countPendingChanges, 5000);
    return () => clearInterval(interval);
  }, [countPendingChanges]);

  // Sync master data (farms, tanks, plants, haulers)
  const syncMasterData = useCallback(async () => {
    // Only sync if user is authenticated
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No token, skipping master data sync');
      return;
    }
    
    try {
      console.log('Syncing master data...');
      const response = await api.get('/sync/master-data');
      const { farms, tanks, plants, haulers } = response.data;
      
      // Update local database
      await db.transaction('rw', [db.farms, db.tanks, db.plants, db.haulers], async () => {
        if (farms && farms.length > 0) {
          await db.farms.clear();
          await db.farms.bulkAdd(farms);
        }
        
        if (tanks && tanks.length > 0) {
          await db.tanks.clear();
          await db.tanks.bulkAdd(tanks);
        }
        
        if (plants && plants.length > 0) {
          await db.plants.clear();
          await db.plants.bulkAdd(plants);
        }
        
        if (haulers && haulers.length > 0) {
          await db.haulers.clear();
          await db.haulers.bulkAdd(haulers);
        }
      });
      
      await db.settings.put({ key: 'masterDataSyncedAt', value: new Date().toISOString() });
      console.log('Master data synced successfully');
    } catch (error) {
      console.error('Failed to sync master data:', error);
      throw error;
    }
  }, []);

  // Sync pending changes to server
  const syncPendingChanges = useCallback(async () => {
    // Only sync if user is authenticated
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No token, skipping pending changes sync');
      return;
    }
    
    try {
      // Sync tickets
      const pendingTickets = await db.pendingTickets.toArray();
      console.log('Pending tickets to sync:', pendingTickets.length);
      
      if (pendingTickets.length > 0) {
        const response = await api.post('/sync/tickets', { tickets: pendingTickets });
        console.log('Ticket sync response:', response.data);
        for (const result of response.data.results) {
          if (result.success) {
            await db.pendingTickets.delete(result.localId);
            // Update local ticket with server ID
            await db.tickets.where('localId').equals(result.localId).modify({
              id: result.serverId,
              ticketNumber: result.ticketNumber,
              synced: true,
            });
          }
        }
      }
      
      // Sync farm stops
      const pendingStops = await db.pendingFarmStops.toArray();
      console.log('Pending farm stops to sync:', pendingStops.length);
      
      if (pendingStops.length > 0) {
        const response = await api.post('/sync/farm-stops', { farmStops: pendingStops });
        console.log('Farm stops sync response:', response.data);
        for (const result of response.data.results) {
          if (result.success) {
            await db.pendingFarmStops.delete(result.localId);
            await db.farmStops.where('localId').equals(result.localId).modify({
              id: result.serverId,
              synced: true,
            });
          }
        }
      }
      
      // Sync route tracking
      const pendingTracking = await db.pendingRouteTracking.toArray();
      console.log('Pending route tracking to sync:', pendingTracking.length);
      
      if (pendingTracking.length > 0) {
        const response = await api.post('/sync/route-tracking', { points: pendingTracking });
        console.log('Route tracking sync response:', response.data);
        for (const result of response.data.results) {
          if (result.success) {
            await db.pendingRouteTracking.delete(result.localId);
          }
        }
      }
      
      // Recount pending changes
      await countPendingChanges();
    } catch (error) {
      console.error('Failed to sync pending changes:', error);
      throw error;
    }
  }, [countPendingChanges]);

  // Full sync
  const syncData = useCallback(async () => {
    // Use ref to prevent multiple concurrent syncs
    if (isSyncingRef.current) {
      console.log('Sync already in progress, skipping');
      return;
    }
    
    if (!navigator.onLine) {
      console.log('Offline, skipping sync');
      return;
    }
    
    isSyncingRef.current = true;
    setIsSyncing(true);
    
    try {
      console.log('Starting full sync...');
      await syncPendingChanges();
      await syncMasterData();
      const now = new Date();
      setLastSyncTime(now);
      await db.settings.put({ key: 'lastSyncTime', value: now.toISOString() });
      console.log('Full sync completed successfully');
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [syncPendingChanges, syncMasterData]);

  // Initial sync on mount
  useEffect(() => {
    const initSync = async () => {
      try {
        const setting = await db.settings.get('lastSyncTime');
        if (setting) {
          setLastSyncTime(new Date(setting.value));
        }
      } catch (error) {
        console.error('Failed to load last sync time:', error);
      }
      
      if (navigator.onLine) {
        // Delay initial sync slightly to ensure auth is ready
        setTimeout(() => {
          syncData();
        }, 1000);
      }
    };
    
    initSync();
  }, [syncData]);

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline) {
      syncData();
    }
  }, [isOnline, syncData]);

  // Periodic sync
  useEffect(() => {
    if (!isOnline) return;
    
    const interval = setInterval(() => {
      syncData();
    }, 60000); // Sync every minute
    
    return () => clearInterval(interval);
  }, [isOnline, syncData]);

  return (
    <SyncContext.Provider value={{
      isOnline,
      isSyncing,
      lastSyncTime,
      pendingChanges,
      syncData,
      syncMasterData,
    }}>
      {children}
    </SyncContext.Provider>
  );
};
