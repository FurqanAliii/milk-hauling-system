const express = require('express');
const bcrypt = require('bcryptjs');
const { body, param } = require('express-validator');
const { User, Driver, Hauler } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Get all drivers
router.get('/', authenticate, async (req, res) => {
  try {
    const drivers = await Driver.findAll({
      where: { isActive: true },
      include: [
        { model: Hauler, as: 'hauler', attributes: ['id', 'name', 'shipperNumber'] },
        { model: User, as: 'user', attributes: ['id', 'username', 'email'] },
      ],
      order: [['lastName', 'ASC'], ['firstName', 'ASC']],
    });
    res.json(drivers);
  } catch (error) {
    console.error('Get drivers error:', error);
    res.status(500).json({ error: { message: 'Failed to get drivers' } });
  }
});

// Get driver by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid driver ID'),
  validate,
], async (req, res) => {
  try {
    const driver = await Driver.findByPk(req.params.id, {
      include: [
        { model: Hauler, as: 'hauler' },
        { model: User, as: 'user', attributes: { exclude: ['password'] } },
      ],
    });
    if (!driver) {
      return res.status(404).json({ error: { message: 'Driver not found' } });
    }
    res.json(driver);
  } catch (error) {
    console.error('Get driver error:', error);
    res.status(500).json({ error: { message: 'Failed to get driver' } });
  }
});

// Create driver with user account (admin only)
router.post('/', authenticate, requireAdmin, [
  body('username').notEmpty().withMessage('Username is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('haulerId').isUUID().withMessage('Valid hauler ID is required'),
  validate,
], async (req, res) => {
  try {
    const {
      username,
      email,
      password,
      firstName,
      lastName,
      haulerId,
      samplerLicenseNumber,
      samplerLicenseExpiration,
      phone,
    } = req.body;

    // Check for duplicate username/email
    const existingUser = await User.findOne({
      where: { username },
    });
    if (existingUser) {
      return res.status(400).json({ error: { message: 'Username already exists' } });
    }

    const existingEmail = await User.findOne({
      where: { email },
    });
    if (existingEmail) {
      return res.status(400).json({ error: { message: 'Email already exists' } });
    }

    // Verify hauler exists
    const hauler = await Hauler.findByPk(haulerId);
    if (!hauler) {
      return res.status(400).json({ error: { message: 'Hauler not found' } });
    }

    // Create user account
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      role: 'driver',
    });

    // Create driver profile
    const driver = await Driver.create({
      userId: user.id,
      haulerId,
      firstName,
      lastName,
      samplerLicenseNumber,
      samplerLicenseExpiration,
      phone,
    });

    res.status(201).json({
      driver: {
        ...driver.toJSON(),
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
        },
      },
    });
  } catch (error) {
    console.error('Create driver error:', error);
    res.status(500).json({ error: { message: 'Failed to create driver' } });
  }
});

// Update driver (admin only)
router.put('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid driver ID'),
  validate,
], async (req, res) => {
  try {
    const driver = await Driver.findByPk(req.params.id, {
      include: [{ model: User, as: 'user' }],
    });
    if (!driver) {
      return res.status(404).json({ error: { message: 'Driver not found' } });
    }

    const {
      firstName,
      lastName,
      haulerId,
      samplerLicenseNumber,
      samplerLicenseExpiration,
      phone,
      isActive,
      email,
    } = req.body;

    // Update driver
    await driver.update({
      firstName: firstName || driver.firstName,
      lastName: lastName || driver.lastName,
      haulerId: haulerId || driver.haulerId,
      samplerLicenseNumber: samplerLicenseNumber !== undefined ? samplerLicenseNumber : driver.samplerLicenseNumber,
      samplerLicenseExpiration: samplerLicenseExpiration !== undefined ? samplerLicenseExpiration : driver.samplerLicenseExpiration,
      phone: phone !== undefined ? phone : driver.phone,
      isActive: isActive !== undefined ? isActive : driver.isActive,
    });

    // Update user email if provided
    if (email && driver.user) {
      await driver.user.update({ email });
    }

    res.json(driver);
  } catch (error) {
    console.error('Update driver error:', error);
    res.status(500).json({ error: { message: 'Failed to update driver' } });
  }
});

// Delete driver (admin only) - soft delete
router.delete('/:id', authenticate, requireAdmin, [
  param('id').isUUID().withMessage('Invalid driver ID'),
  validate,
], async (req, res) => {
  try {
    const driver = await Driver.findByPk(req.params.id, {
      include: [{ model: User, as: 'user' }],
    });
    if (!driver) {
      return res.status(404).json({ error: { message: 'Driver not found' } });
    }

    await driver.update({ isActive: false });
    if (driver.user) {
      await driver.user.update({ isActive: false });
    }

    res.json({ message: 'Driver deleted successfully' });
  } catch (error) {
    console.error('Delete driver error:', error);
    res.status(500).json({ error: { message: 'Failed to delete driver' } });
  }
});

module.exports = router;
