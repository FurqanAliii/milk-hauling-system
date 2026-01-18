const express = require('express');
const { body, param } = require('express-validator');
const { Tank, Farm } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all tanks
router.get('/', authenticate, async (req, res) => {
  try {
    const { farmId } = req.query;
    const where = { isActive: true };
    if (farmId) {
      where.farmId = farmId;
    }

    const tanks = await Tank.findAll({
      where,
      include: [{ model: Farm, as: 'farm', attributes: ['id', 'name', 'patronId'] }],
      order: [['tankId', 'ASC']],
    });
    res.json(tanks);
  } catch (error) {
    console.error('Get tanks error:', error);
    res.status(500).json({ error: { message: 'Failed to get tanks' } });
  }
});

// Get tank by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid tank ID'),
  validate,
], async (req, res) => {
  try {
    const tank = await Tank.findByPk(req.params.id, {
      include: [{ model: Farm, as: 'farm' }],
    });
    if (!tank) {
      return res.status(404).json({ error: { message: 'Tank not found' } });
    }
    res.json(tank);
  } catch (error) {
    console.error('Get tank error:', error);
    res.status(500).json({ error: { message: 'Failed to get tank' } });
  }
});

// Create tank (admin only)
router.post('/', authenticate, requireAdmin, [
  body('farmId').isUUID().withMessage('Valid farm ID is required'),
  body('tankId').notEmpty().withMessage('Tank ID is required'),
  validate,
], async (req, res) => {
  try {
    const {
      farmId,
      tankId,
      name,
      capacity,
      shape,
      diameter,
      length,
      width,
      height,
      calibrationChart,
    } = req.body;

    // Verify farm exists
    const farm = await Farm.findByPk(farmId);
    if (!farm) {
      return res.status(400).json({ error: { message: 'Farm not found' } });
    }

    // Check for duplicate tank ID within farm
    const existing = await Tank.findOne({ where: { farmId, tankId } });
    if (existing) {
      return res.status(400).json({ error: { message: 'Tank ID already exists for this farm' } });
    }

    const tank = await Tank.create({
      farmId,
      tankId,
      name,
      capacity,
      shape,
      diameter,
      length,
      width,
      height,
      calibrationChart,
    });

    res.status(201).json(tank);
  } catch (error) {
    console.error('Create tank error:', error);
    res.status(500).json({ error: { message: 'Failed to create tank' } });
  }
});

// Update tank (admin only)
router.put('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid tank ID'),
  validate,
], async (req, res) => {
  try {
    const tank = await Tank.findByPk(req.params.id);
    if (!tank) {
      return res.status(404).json({ error: { message: 'Tank not found' } });
    }

    const {
      tankId,
      name,
      capacity,
      shape,
      diameter,
      length,
      width,
      height,
      calibrationChart,
      isActive,
    } = req.body;

    // Check for duplicate tank ID if changing
    if (tankId && tankId !== tank.tankId) {
      const existing = await Tank.findOne({ where: { farmId: tank.farmId, tankId } });
      if (existing) {
        return res.status(400).json({ error: { message: 'Tank ID already exists for this farm' } });
      }
    }

    await tank.update({
      tankId: tankId || tank.tankId,
      name: name !== undefined ? name : tank.name,
      capacity: capacity !== undefined ? capacity : tank.capacity,
      shape: shape || tank.shape,
      diameter: diameter !== undefined ? diameter : tank.diameter,
      length: length !== undefined ? length : tank.length,
      width: width !== undefined ? width : tank.width,
      height: height !== undefined ? height : tank.height,
      calibrationChart: calibrationChart !== undefined ? calibrationChart : tank.calibrationChart,
      isActive: isActive !== undefined ? isActive : tank.isActive,
    });

    res.json(tank);
  } catch (error) {
    console.error('Update tank error:', error);
    res.status(500).json({ error: { message: 'Failed to update tank' } });
  }
});

// Delete tank (admin only) - soft delete
router.delete('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid tank ID'),
  validate,
], async (req, res) => {
  try {
    const tank = await Tank.findByPk(req.params.id);
    if (!tank) {
      return res.status(404).json({ error: { message: 'Tank not found' } });
    }

    await tank.update({ isActive: false });
    res.json({ message: 'Tank deleted successfully' });
  } catch (error) {
    console.error('Delete tank error:', error);
    res.status(500).json({ error: { message: 'Failed to delete tank' } });
  }
});

module.exports = router;
