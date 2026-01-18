const express = require('express');
const { body, param } = require('express-validator');
const { FarmStop, Ticket, Farm, Tank } = require('../models');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { calculatePickupVolume, gallonsToPounds } = require('../utils/volumeCalculations');

const router = express.Router();

// Get farm stops for a ticket
router.get('/ticket/:ticketId', authenticate, [
  param('ticketId').isUUID().withMessage('Invalid ticket ID'),
  validate,
], async (req, res) => {
  try {
    const farmStops = await FarmStop.findAll({
      where: { ticketId: req.params.ticketId },
      include: [
        { model: Farm, as: 'farm' },
        { model: Tank, as: 'tank' },
      ],
      order: [['stopNumber', 'ASC']],
    });
    res.json(farmStops);
  } catch (error) {
    console.error('Get farm stops error:', error);
    res.status(500).json({ error: { message: 'Failed to get farm stops' } });
  }
});

// Get farm stop by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid farm stop ID'),
  validate,
], async (req, res) => {
  try {
    const farmStop = await FarmStop.findByPk(req.params.id, {
      include: [
        { model: Farm, as: 'farm' },
        { model: Tank, as: 'tank' },
        { model: Ticket, as: 'ticket' },
      ],
    });
    if (!farmStop) {
      return res.status(404).json({ error: { message: 'Farm stop not found' } });
    }
    res.json(farmStop);
  } catch (error) {
    console.error('Get farm stop error:', error);
    res.status(500).json({ error: { message: 'Failed to get farm stop' } });
  }
});

// Create farm stop
router.post('/', authenticate, [
  body('ticketId').isUUID().withMessage('Valid ticket ID is required'),
  body('farmId').isUUID().withMessage('Valid farm ID is required'),
  body('measurementMethod').isIn(['stick_calibration', 'scale_at_farm', 'scale_at_plant', 'estimate'])
    .withMessage('Valid measurement method required'),
  validate,
], async (req, res) => {
  try {
    const {
      ticketId,
      farmId,
      tankId,
      sampleBarcode,
      trackingNumber,
      measurementMethod,
      startReading,
      endReading,
      temperature,
      scaleWeight,
      latitude,
      longitude,
      notes,
      localId,
    } = req.body;

    // Verify ticket exists and is in progress
    const ticket = await Ticket.findByPk(ticketId);
    if (!ticket) {
      return res.status(400).json({ error: { message: 'Ticket not found' } });
    }
    if (ticket.status !== 'in_progress') {
      return res.status(400).json({ error: { message: 'Ticket is not in progress' } });
    }

    // Verify farm exists
    const farm = await Farm.findByPk(farmId);
    if (!farm) {
      return res.status(400).json({ error: { message: 'Farm not found' } });
    }

    // Get next stop number
    const lastStop = await FarmStop.findOne({
      where: { ticketId },
      order: [['stopNumber', 'DESC']],
    });
    const stopNumber = lastStop ? lastStop.stopNumber + 1 : 1;

    // Calculate volume and weight based on measurement method
    let volume = 0;
    let weight = 0;

    if (measurementMethod === 'stick_calibration' && tankId && startReading !== undefined && endReading !== undefined) {
      const tank = await Tank.findByPk(tankId);
      if (tank) {
        const result = calculatePickupVolume(tank, startReading, endReading);
        volume = result.volume;
        weight = result.weight;
      }
    } else if (measurementMethod === 'scale_at_farm' && scaleWeight) {
      weight = scaleWeight;
      volume = weight / 8.6; // Convert pounds to gallons
    } else if (measurementMethod === 'estimate' && req.body.volume) {
      volume = req.body.volume;
      weight = gallonsToPounds(volume);
    }

    const farmStop = await FarmStop.create({
      ticketId,
      farmId,
      tankId,
      stopNumber,
      sampleBarcode,
      trackingNumber,
      measurementMethod,
      startReading,
      endReading,
      temperature,
      volume,
      weight,
      scaleWeight,
      latitude,
      longitude,
      notes,
      localId,
      arrivedAt: new Date(),
    });

    // Update ticket totals
    const allStops = await FarmStop.findAll({ where: { ticketId } });
    const totalVolume = allStops.reduce((sum, stop) => sum + (parseFloat(stop.volume) || 0), 0);
    const totalWeight = allStops.reduce((sum, stop) => sum + (parseFloat(stop.weight) || 0), 0);
    await ticket.update({ totalVolume, totalWeight });

    res.status(201).json(farmStop);
  } catch (error) {
    console.error('Create farm stop error:', error);
    res.status(500).json({ error: { message: 'Failed to create farm stop' } });
  }
});

// Update farm stop
router.put('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid farm stop ID'),
  validate,
], async (req, res) => {
  try {
    const farmStop = await FarmStop.findByPk(req.params.id, {
      include: [{ model: Ticket, as: 'ticket' }],
    });
    if (!farmStop) {
      return res.status(404).json({ error: { message: 'Farm stop not found' } });
    }

    const {
      tankId,
      sampleBarcode,
      trackingNumber,
      measurementMethod,
      startReading,
      endReading,
      temperature,
      scaleWeight,
      notes,
      isRejected,
      rejectionReason,
      departedAt,
    } = req.body;

    // Recalculate volume/weight if measurement data changed
    let volume = farmStop.volume;
    let weight = farmStop.weight;

    const method = measurementMethod || farmStop.measurementMethod;
    const tank = tankId ? await Tank.findByPk(tankId) : (farmStop.tankId ? await Tank.findByPk(farmStop.tankId) : null);

    if (method === 'stick_calibration' && tank) {
      const start = startReading !== undefined ? startReading : farmStop.startReading;
      const end = endReading !== undefined ? endReading : farmStop.endReading;
      if (start !== null && end !== null) {
        const result = calculatePickupVolume(tank, start, end);
        volume = result.volume;
        weight = result.weight;
      }
    } else if (method === 'scale_at_farm') {
      const scale = scaleWeight !== undefined ? scaleWeight : farmStop.scaleWeight;
      if (scale) {
        weight = scale;
        volume = weight / 8.6;
      }
    }

    await farmStop.update({
      tankId: tankId !== undefined ? tankId : farmStop.tankId,
      sampleBarcode: sampleBarcode !== undefined ? sampleBarcode : farmStop.sampleBarcode,
      trackingNumber: trackingNumber !== undefined ? trackingNumber : farmStop.trackingNumber,
      measurementMethod: measurementMethod || farmStop.measurementMethod,
      startReading: startReading !== undefined ? startReading : farmStop.startReading,
      endReading: endReading !== undefined ? endReading : farmStop.endReading,
      temperature: temperature !== undefined ? temperature : farmStop.temperature,
      scaleWeight: scaleWeight !== undefined ? scaleWeight : farmStop.scaleWeight,
      volume,
      weight,
      notes: notes !== undefined ? notes : farmStop.notes,
      isRejected: isRejected !== undefined ? isRejected : farmStop.isRejected,
      rejectionReason: rejectionReason !== undefined ? rejectionReason : farmStop.rejectionReason,
      departedAt: departedAt !== undefined ? departedAt : farmStop.departedAt,
    });

    // Update ticket totals
    const allStops = await FarmStop.findAll({ where: { ticketId: farmStop.ticketId } });
    const totalVolume = allStops.reduce((sum, stop) => sum + (parseFloat(stop.volume) || 0), 0);
    const totalWeight = allStops.reduce((sum, stop) => sum + (parseFloat(stop.weight) || 0), 0);
    await farmStop.ticket.update({ totalVolume, totalWeight });

    res.json(farmStop);
  } catch (error) {
    console.error('Update farm stop error:', error);
    res.status(500).json({ error: { message: 'Failed to update farm stop' } });
  }
});

// Delete farm stop
router.delete('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid farm stop ID'),
  validate,
], async (req, res) => {
  try {
    const farmStop = await FarmStop.findByPk(req.params.id);
    if (!farmStop) {
      return res.status(404).json({ error: { message: 'Farm stop not found' } });
    }

    const ticketId = farmStop.ticketId;
    await farmStop.destroy();

    // Update ticket totals
    const allStops = await FarmStop.findAll({ where: { ticketId } });
    const totalVolume = allStops.reduce((sum, stop) => sum + (parseFloat(stop.volume) || 0), 0);
    const totalWeight = allStops.reduce((sum, stop) => sum + (parseFloat(stop.weight) || 0), 0);
    await Ticket.update({ totalVolume, totalWeight }, { where: { id: ticketId } });

    // Renumber remaining stops
    const remainingStops = await FarmStop.findAll({
      where: { ticketId },
      order: [['stopNumber', 'ASC']],
    });
    for (let i = 0; i < remainingStops.length; i++) {
      await remainingStops[i].update({ stopNumber: i + 1 });
    }

    res.json({ message: 'Farm stop deleted successfully' });
  } catch (error) {
    console.error('Delete farm stop error:', error);
    res.status(500).json({ error: { message: 'Failed to delete farm stop' } });
  }
});

// Parse barcode data
router.post('/parse-barcode', authenticate, [
  body('barcode').notEmpty().withMessage('Barcode is required'),
  validate,
], async (req, res) => {
  try {
    const { barcode } = req.body;
    
    // Parse barcode format: TRACKING#-TANKID-FARMID-PATRONID
    // This format should be customized based on actual barcode format
    const parts = barcode.split('-');
    
    let result = {
      trackingNumber: barcode,
      tankId: null,
      farmId: null,
      patronId: null,
      farm: null,
      tank: null,
    };

    if (parts.length >= 4) {
      result.trackingNumber = parts[0];
      result.patronId = parts[3];
      
      // Try to find farm by patron ID
      const farm = await Farm.findOne({
        where: { patronId: parts[3] },
        include: [{ model: Tank, as: 'tanks' }],
      });
      
      if (farm) {
        result.farmId = farm.id;
        result.farm = farm;
        
        // Try to find tank
        const tank = farm.tanks.find(t => t.tankId === parts[1]);
        if (tank) {
          result.tankId = tank.id;
          result.tank = tank;
        }
      }
    }

    res.json(result);
  } catch (error) {
    console.error('Parse barcode error:', error);
    res.status(500).json({ error: { message: 'Failed to parse barcode' } });
  }
});

module.exports = router;
