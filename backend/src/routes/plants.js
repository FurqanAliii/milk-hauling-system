const express = require('express');
const { body, param } = require('express-validator');
const { Plant } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all plants
router.get('/', authenticate, async (req, res) => {
  try {
    const plants = await Plant.findAll({
      where: { isActive: true },
      order: [['name', 'ASC']],
    });
    res.json(plants);
  } catch (error) {
    console.error('Get plants error:', error);
    res.status(500).json({ error: { message: 'Failed to get plants' } });
  }
});

// Get plant by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid plant ID'),
  validate,
], async (req, res) => {
  try {
    const plant = await Plant.findByPk(req.params.id);
    if (!plant) {
      return res.status(404).json({ error: { message: 'Plant not found' } });
    }
    res.json(plant);
  } catch (error) {
    console.error('Get plant error:', error);
    res.status(500).json({ error: { message: 'Failed to get plant' } });
  }
});

// Create plant (admin only)
router.post('/', authenticate, requireAdmin, [
  body('plantId').notEmpty().withMessage('Plant ID is required'),
  body('name').notEmpty().withMessage('Name is required'),
  validate,
], async (req, res) => {
  try {
    const {
      plantId,
      name,
      address,
      city,
      state,
      zipCode,
      latitude,
      longitude,
      phone,
      email,
      intakeEmail,
    } = req.body;

    // Check for duplicate plant ID
    const existing = await Plant.findOne({ where: { plantId } });
    if (existing) {
      return res.status(400).json({ error: { message: 'Plant ID already exists' } });
    }

    const plant = await Plant.create({
      plantId,
      name,
      address,
      city,
      state,
      zipCode,
      latitude,
      longitude,
      phone,
      email,
      intakeEmail,
    });

    res.status(201).json(plant);
  } catch (error) {
    console.error('Create plant error:', error);
    res.status(500).json({ error: { message: 'Failed to create plant' } });
  }
});

// Update plant (admin only)
router.put('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid plant ID'),
  validate,
], async (req, res) => {
  try {
    const plant = await Plant.findByPk(req.params.id);
    if (!plant) {
      return res.status(404).json({ error: { message: 'Plant not found' } });
    }

    const {
      plantId,
      name,
      address,
      city,
      state,
      zipCode,
      latitude,
      longitude,
      phone,
      email,
      intakeEmail,
      isActive,
    } = req.body;

    // Check for duplicate plant ID if changing
    if (plantId && plantId !== plant.plantId) {
      const existing = await Plant.findOne({ where: { plantId } });
      if (existing) {
        return res.status(400).json({ error: { message: 'Plant ID already exists' } });
      }
    }

    await plant.update({
      plantId: plantId || plant.plantId,
      name: name || plant.name,
      address: address !== undefined ? address : plant.address,
      city: city !== undefined ? city : plant.city,
      state: state !== undefined ? state : plant.state,
      zipCode: zipCode !== undefined ? zipCode : plant.zipCode,
      latitude: latitude !== undefined ? latitude : plant.latitude,
      longitude: longitude !== undefined ? longitude : plant.longitude,
      phone: phone !== undefined ? phone : plant.phone,
      email: email !== undefined ? email : plant.email,
      intakeEmail: intakeEmail !== undefined ? intakeEmail : plant.intakeEmail,
      isActive: isActive !== undefined ? isActive : plant.isActive,
    });

    res.json(plant);
  } catch (error) {
    console.error('Update plant error:', error);
    res.status(500).json({ error: { message: 'Failed to update plant' } });
  }
});

// Delete plant (admin only) - soft delete
router.delete('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid plant ID'),
  validate,
], async (req, res) => {
  try {
    const plant = await Plant.findByPk(req.params.id);
    if (!plant) {
      return res.status(404).json({ error: { message: 'Plant not found' } });
    }

    await plant.update({ isActive: false });
    res.json({ message: 'Plant deleted successfully' });
  } catch (error) {
    console.error('Delete plant error:', error);
    res.status(500).json({ error: { message: 'Failed to delete plant' } });
  }
});

module.exports = router;
