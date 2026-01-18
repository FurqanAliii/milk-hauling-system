const express = require('express');
const { body, param } = require('express-validator');
const { Hauler, Driver } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all haulers
router.get('/', authenticate, async (req, res) => {
  try {
    const haulers = await Hauler.findAll({
      where: { isActive: true },
      order: [['name', 'ASC']],
    });
    res.json(haulers);
  } catch (error) {
    console.error('Get haulers error:', error);
    res.status(500).json({ error: { message: 'Failed to get haulers' } });
  }
});

// Get hauler by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid hauler ID'),
  validate,
], async (req, res) => {
  try {
    const hauler = await Hauler.findByPk(req.params.id, {
      include: [{ model: Driver, as: 'drivers' }],
    });
    if (!hauler) {
      return res.status(404).json({ error: { message: 'Hauler not found' } });
    }
    res.json(hauler);
  } catch (error) {
    console.error('Get hauler error:', error);
    res.status(500).json({ error: { message: 'Failed to get hauler' } });
  }
});

// Create hauler (admin only)
router.post('/', authenticate, requireAdmin, [
  body('name').notEmpty().withMessage('Name is required'),
  body('shipperNumber').isLength({ min: 2, max: 2 }).withMessage('Shipper number must be 2 digits'),
  validate,
], async (req, res) => {
  try {
    const { name, shipperNumber, address, city, state, zipCode, phone, email } = req.body;

    // Check for duplicate shipper number
    const existing = await Hauler.findOne({ where: { shipperNumber } });
    if (existing) {
      return res.status(400).json({ error: { message: 'Shipper number already exists' } });
    }

    const hauler = await Hauler.create({
      name,
      shipperNumber,
      address,
      city,
      state,
      zipCode,
      phone,
      email,
    });

    res.status(201).json(hauler);
  } catch (error) {
    console.error('Create hauler error:', error);
    res.status(500).json({ error: { message: 'Failed to create hauler' } });
  }
});

// Update hauler (admin only)
router.put('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid hauler ID'),
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  validate,
], async (req, res) => {
  try {
    const hauler = await Hauler.findByPk(req.params.id);
    if (!hauler) {
      return res.status(404).json({ error: { message: 'Hauler not found' } });
    }

    const { name, shipperNumber, address, city, state, zipCode, phone, email, isActive } = req.body;

    // Check for duplicate shipper number if changing
    if (shipperNumber && shipperNumber !== hauler.shipperNumber) {
      const existing = await Hauler.findOne({ where: { shipperNumber } });
      if (existing) {
        return res.status(400).json({ error: { message: 'Shipper number already exists' } });
      }
    }

    await hauler.update({
      name: name || hauler.name,
      shipperNumber: shipperNumber || hauler.shipperNumber,
      address: address !== undefined ? address : hauler.address,
      city: city !== undefined ? city : hauler.city,
      state: state !== undefined ? state : hauler.state,
      zipCode: zipCode !== undefined ? zipCode : hauler.zipCode,
      phone: phone !== undefined ? phone : hauler.phone,
      email: email !== undefined ? email : hauler.email,
      isActive: isActive !== undefined ? isActive : hauler.isActive,
    });

    res.json(hauler);
  } catch (error) {
    console.error('Update hauler error:', error);
    res.status(500).json({ error: { message: 'Failed to update hauler' } });
  }
});

// Delete hauler (admin only) - soft delete
router.delete('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid hauler ID'),
  validate,
], async (req, res) => {
  try {
    const hauler = await Hauler.findByPk(req.params.id);
    if (!hauler) {
      return res.status(404).json({ error: { message: 'Hauler not found' } });
    }

    await hauler.update({ isActive: false });
    res.json({ message: 'Hauler deleted successfully' });
  } catch (error) {
    console.error('Delete hauler error:', error);
    res.status(500).json({ error: { message: 'Failed to delete hauler' } });
  }
});

module.exports = router;
