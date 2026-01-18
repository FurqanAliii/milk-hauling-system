const express = require('express');
const { body } = require('express-validator');
const { Op } = require('sequelize');
const {
  Ticket, FarmStop, Farm, Tank, Plant, Hauler, Driver, RouteTracking
} = require('../models');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

/**
 * Sync endpoint for offline-first functionality
 * Receives data collected offline and syncs with server
 */

// Get all master data for offline cache
router.get('/master-data', authenticate, async (req, res) => {
  try {
    const [farms, tanks, plants, haulers] = await Promise.all([
      Farm.findAll({ where: { isActive: true } }),
      Tank.findAll({ where: { isActive: true } }),
      Plant.findAll({ where: { isActive: true } }),
      Hauler.findAll({ where: { isActive: true } }),
    ]);

    res.json({
      farms,
      tanks,
      plants,
      haulers,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Get master data error:', error);
    res.status(500).json({ error: { message: 'Failed to get master data' } });
  }
});

// Sync tickets from offline
router.post('/tickets', authenticate, [
  body('tickets').isArray().withMessage('Tickets array is required'),
  validate,
], async (req, res) => {
  try {
    const { tickets } = req.body;
    const results = [];

    for (const ticketData of tickets) {
      try {
        let ticket;
        
        // Check if ticket already exists by localId or id
        if (ticketData.id) {
          ticket = await Ticket.findByPk(ticketData.id);
        } else if (ticketData.localId) {
          ticket = await Ticket.findOne({ where: { localId: ticketData.localId } });
        }

        if (ticket) {
          // Update existing ticket
          await ticket.update({
            ...ticketData,
            syncedAt: new Date(),
          });
        } else {
          // Create new ticket
          const { generateTicketNumber } = require('../utils/ticketNumber');
          ticket = await Ticket.create({
            ...ticketData,
            ticketNumber: ticketData.ticketNumber || await generateTicketNumber(),
            driverId: req.driver?.id || ticketData.driverId,
            haulerId: req.driver?.haulerId || ticketData.haulerId,
            syncedAt: new Date(),
          });
        }

        results.push({
          localId: ticketData.localId,
          serverId: ticket.id,
          ticketNumber: ticket.ticketNumber,
          success: true,
        });
      } catch (error) {
        console.error('Sync ticket error:', error);
        results.push({
          localId: ticketData.localId,
          success: false,
          error: error.message,
        });
      }
    }

    res.json({ results });
  } catch (error) {
    console.error('Sync tickets error:', error);
    res.status(500).json({ error: { message: 'Failed to sync tickets' } });
  }
});

// Sync farm stops from offline
router.post('/farm-stops', authenticate, [
  body('farmStops').isArray().withMessage('Farm stops array is required'),
  validate,
], async (req, res) => {
  try {
    const { farmStops } = req.body;
    const results = [];

    for (const stopData of farmStops) {
      try {
        let farmStop;

        // Check if farm stop already exists
        if (stopData.id) {
          farmStop = await FarmStop.findByPk(stopData.id);
        } else if (stopData.localId) {
          farmStop = await FarmStop.findOne({ where: { localId: stopData.localId } });
        }

        // Resolve ticket ID from localId if needed
        let ticketId = stopData.ticketId;
        if (!ticketId && stopData.ticketLocalId) {
          const ticket = await Ticket.findOne({ where: { localId: stopData.ticketLocalId } });
          if (ticket) {
            ticketId = ticket.id;
          }
        }

        if (!ticketId) {
          throw new Error('Could not resolve ticket ID');
        }

        if (farmStop) {
          await farmStop.update({
            ...stopData,
            ticketId,
          });
        } else {
          farmStop = await FarmStop.create({
            ...stopData,
            ticketId,
          });
        }

        results.push({
          localId: stopData.localId,
          serverId: farmStop.id,
          success: true,
        });
      } catch (error) {
        console.error('Sync farm stop error:', error);
        results.push({
          localId: stopData.localId,
          success: false,
          error: error.message,
        });
      }
    }

    // Update ticket totals for affected tickets
    const ticketIds = [...new Set(farmStops.map(s => s.ticketId).filter(Boolean))];
    for (const ticketId of ticketIds) {
      const allStops = await FarmStop.findAll({ where: { ticketId } });
      const totalVolume = allStops.reduce((sum, stop) => sum + (parseFloat(stop.volume) || 0), 0);
      const totalWeight = allStops.reduce((sum, stop) => sum + (parseFloat(stop.weight) || 0), 0);
      await Ticket.update({ totalVolume, totalWeight }, { where: { id: ticketId } });
    }

    res.json({ results });
  } catch (error) {
    console.error('Sync farm stops error:', error);
    res.status(500).json({ error: { message: 'Failed to sync farm stops' } });
  }
});

// Sync route tracking points from offline
router.post('/route-tracking', authenticate, [
  body('points').isArray().withMessage('Points array is required'),
  validate,
], async (req, res) => {
  try {
    const { points } = req.body;
    const results = [];

    for (const pointData of points) {
      try {
        // Resolve ticket ID from localId if needed
        let ticketId = pointData.ticketId;
        if (!ticketId && pointData.ticketLocalId) {
          const ticket = await Ticket.findOne({ where: { localId: pointData.ticketLocalId } });
          if (ticket) {
            ticketId = ticket.id;
          }
        }

        if (!ticketId) {
          throw new Error('Could not resolve ticket ID');
        }

        const point = await RouteTracking.create({
          ...pointData,
          ticketId,
        });

        results.push({
          localId: pointData.localId,
          serverId: point.id,
          success: true,
        });
      } catch (error) {
        console.error('Sync route point error:', error);
        results.push({
          localId: pointData.localId,
          success: false,
          error: error.message,
        });
      }
    }

    res.json({ results });
  } catch (error) {
    console.error('Sync route tracking error:', error);
    res.status(500).json({ error: { message: 'Failed to sync route tracking' } });
  }
});

// Get changes since last sync
router.get('/changes', authenticate, async (req, res) => {
  try {
    const { since } = req.query;
    const sinceDate = since ? new Date(since) : new Date(0);

    const where = {
      updatedAt: { [Op.gt]: sinceDate },
    };

    // For drivers, only return their tickets
    const ticketWhere = { ...where };
    if (req.user.role === 'driver' && req.driver) {
      ticketWhere.driverId = req.driver.id;
    }

    const [tickets, farms, tanks, plants] = await Promise.all([
      Ticket.findAll({
        where: ticketWhere,
        include: [
          {
            model: FarmStop,
            as: 'farmStops',
            include: [
              { model: Farm, as: 'farm' },
              { model: Tank, as: 'tank' },
            ],
          },
        ],
      }),
      Farm.findAll({ where }),
      Tank.findAll({ where }),
      Plant.findAll({ where }),
    ]);

    res.json({
      tickets,
      farms,
      tanks,
      plants,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Get changes error:', error);
    res.status(500).json({ error: { message: 'Failed to get changes' } });
  }
});

module.exports = router;
