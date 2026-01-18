const express = require('express');
const { body, param } = require('express-validator');
const { Farm, Tank } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all farms
router.get('/', authenticate, async (req, res) => {
  try {
    const farms = await Farm.findAll({
      where: { isActive: true },
      include: [{ model: Tank, as: 'tanks', where: { isActive: true }, required: false }],
      order: [['name', 'ASC']],
    });
    res.json(farms);
  } catch (error) {
    console.error('Get farms error:', error);
    res.status(500).json({ error: { message: 'Failed to get farms' } });
  }
});

// Get farm by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid farm ID'),
  validate,
], async (req, res) => {
  try {
    const farm = await Farm.findByPk(req.params.id, {
      include: [{ model: Tank, as: 'tanks' }],
    });
    if (!farm) {
      return res.status(404).json({ error: { message: 'Farm not found' } });
    }
    res.json(farm);
  } catch (error) {
    console.error('Get farm error:', error);
    res.status(500).json({ error: { message: 'Failed to get farm' } });
  }
});

// Get farm by patron ID
router.get('/patron/:patronId', authenticate, async (req, res) => {
  try {
    const farm = await Farm.findOne({
      where: { patronId: req.params.patronId, isActive: true },
      include: [{ model: Tank, as: 'tanks', where: { isActive: true }, required: false }],
    });
    if (!farm) {
      return res.status(404).json({ error: { message: 'Farm not found' } });
    }
    res.json(farm);
  } catch (error) {
    console.error('Get farm by patron error:', error);
    res.status(500).json({ error: { message: 'Failed to get farm' } });
  }
});

// Create farm (admin only)
router.post('/', authenticate, requireAdmin, [
  body('name').notEmpty().withMessage('Name is required'),
  body('patronId').notEmpty().withMessage('Patron ID is required'),
  validate,
], async (req, res) => {
  try {
    const {
      name,
      patronId,
      address,
      city,
      state,
      zipCode,
      latitude,
      longitude,
      phone,
      contactName,
      notes,
    } = req.body;

    // Check for duplicate patron ID
    const existing = await Farm.findOne({ where: { patronId } });
    if (existing) {
      return res.status(400).json({ error: { message: 'Patron ID already exists' } });
    }

    const farm = await Farm.create({
      name,
      patronId,
      address,
      city,
      state,
      zipCode,
      latitude,
      longitude,
      phone,
      contactName,
      notes,
    });

    res.status(201).json(farm);
  } catch (error) {
    console.error('Create farm error:', error);
    res.status(500).json({ error: { message: 'Failed to create farm' } });
  }
});

// Update farm (admin only)
router.put('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid farm ID'),
  validate,
], async (req, res) => {
  try {
    const farm = await Farm.findByPk(req.params.id);
    if (!farm) {
      return res.status(404).json({ error: { message: 'Farm not found' } });
    }

    const {
      name,
      patronId,
      address,
      city,
      state,
      zipCode,
      latitude,
      longitude,
      phone,
      contactName,
      notes,
      isActive,
    } = req.body;

    // Check for duplicate patron ID if changing
    if (patronId && patronId !== farm.patronId) {
      const existing = await Farm.findOne({ where: { patronId } });
      if (existing) {
        return res.status(400).json({ error: { message: 'Patron ID already exists' } });
      }
    }

    await farm.update({
      name: name || farm.name,
      patronId: patronId || farm.patronId,
      address: address !== undefined ? address : farm.address,
      city: city !== undefined ? city : farm.city,
      state: state !== undefined ? state : farm.state,
      zipCode: zipCode !== undefined ? zipCode : farm.zipCode,
      latitude: latitude !== undefined ? latitude : farm.latitude,
      longitude: longitude !== undefined ? longitude : farm.longitude,
      phone: phone !== undefined ? phone : farm.phone,
      contactName: contactName !== undefined ? contactName : farm.contactName,
      notes: notes !== undefined ? notes : farm.notes,
      isActive: isActive !== undefined ? isActive : farm.isActive,
    });

    res.json(farm);
  } catch (error) {
    console.error('Update farm error:', error);
    res.status(500).json({ error: { message: 'Failed to update farm' } });
  }
});

// Delete farm (admin only) - soft delete
router.delete('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid farm ID'),
  validate,
], async (req, res) => {
  try {
    const farm = await Farm.findByPk(req.params.id);
    if (!farm) {
      return res.status(404).json({ error: { message: 'Farm not found' } });
    }

    await farm.update({ isActive: false });
    res.json({ message: 'Farm deleted successfully' });
  } catch (error) {
    console.error('Delete farm error:', error);
    res.status(500).json({ error: { message: 'Failed to delete farm' } });
  }
});

module.exports = router;
