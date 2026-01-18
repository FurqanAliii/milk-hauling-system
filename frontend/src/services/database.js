import Dexie from 'dexie';

export const db = new Dexie('MilkHaulingDB');

db.version(1).stores({
  // Settings and auth
  settings: 'key',
  
  // Master data (cached from server)
  farms: 'id, patronId, name',
  tanks: 'id, farmId, tankId',
  plants: 'id, plantId, name',
  haulers: 'id, shipperNumber, name',
  
  // Tickets and farm stops (local + synced)
  tickets: 'id, localId, ticketNumber, status, pickupDate, driverId',
  farmStops: 'id, localId, ticketId, ticketLocalId, stopNumber, farmId',
  routeTracking: 'id, localId, ticketId, ticketLocalId, recordedAt',
  
  // Pending sync queue
  pendingTickets: 'localId',
  pendingFarmStops: 'localId',
  pendingRouteTracking: 'localId',
});

// Helper functions
export const generateLocalId = () => {
  return `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Ticket operations
export const createLocalTicket = async (ticketData) => {
  const localId = generateLocalId();
  const ticket = {
    ...ticketData,
    localId,
    id: localId, // Use localId as id until synced
    synced: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  await db.tickets.add(ticket);
  await db.pendingTickets.add({ ...ticket, localId });
  
  return ticket;
};

export const updateLocalTicket = async (id, updates) => {
  const ticket = await db.tickets.get(id);
  if (!ticket) return null;
  
  const updated = {
    ...ticket,
    ...updates,
    updatedAt: new Date().toISOString(),
    synced: false,
  };
  
  await db.tickets.put(updated);
  
  // Add to pending if has localId
  if (ticket.localId) {
    await db.pendingTickets.put({ ...updated, localId: ticket.localId });
  }
  
  return updated;
};

// Farm stop operations
export const createLocalFarmStop = async (stopData) => {
  const localId = generateLocalId();
  const farmStop = {
    ...stopData,
    localId,
    id: localId,
    synced: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  await db.farmStops.add(farmStop);
  await db.pendingFarmStops.add({ ...farmStop, localId });
  
  return farmStop;
};

// Route tracking operations
export const addRoutePoint = async (ticketId, ticketLocalId, latitude, longitude, eventType = 'tracking') => {
  const localId = generateLocalId();
  const point = {
    id: localId,  // Use localId as id (primary key)
    localId,
    ticketId,
    ticketLocalId,
    latitude,
    longitude,
    eventType,
    recordedAt: new Date().toISOString(),
  };
  
  await db.routeTracking.add(point);
  await db.pendingRouteTracking.add(point);
  
  return point;
};

// Get farms with tanks
export const getFarmsWithTanks = async () => {
  const farms = await db.farms.toArray();
  const tanks = await db.tanks.toArray();
  
  return farms.map(farm => ({
    ...farm,
    tanks: tanks.filter(t => t.farmId === farm.id),
  }));
};

// Get active ticket
export const getActiveTicket = async () => {
  return await db.tickets
    .where('status')
    .equals('in_progress')
    .first();
};

// Get ticket with stops
export const getTicketWithStops = async (ticketId) => {
  const ticket = await db.tickets.get(ticketId);
  if (!ticket) return null;
  
  const farmStops = await db.farmStops
    .where('ticketId')
    .equals(ticketId)
    .or('ticketLocalId')
    .equals(ticket.localId || '')
    .sortBy('stopNumber');
  
  const farms = await db.farms.toArray();
  const tanks = await db.tanks.toArray();
  
  const stopsWithDetails = farmStops.map(stop => ({
    ...stop,
    farm: farms.find(f => f.id === stop.farmId),
    tank: tanks.find(t => t.id === stop.tankId),
  }));
  
  return {
    ...ticket,
    farmStops: stopsWithDetails,
  };
};

export default db;
