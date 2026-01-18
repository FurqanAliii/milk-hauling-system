const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { body } = require('express-validator');
const { User, Driver, Hauler } = require('../models');
const { authenticate, generateToken } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendPasswordResetEmail, sendOtpEmail } = require('../utils/emailService');

const router = express.Router();

// Generate 6-digit OTP
const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Register
router.post('/register', [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validate,
], async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Check if username already exists
    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername) {
      return res.status(400).json({ error: { message: 'Username already taken' } });
    }

    // Check if email already exists
    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(400).json({ error: { message: 'Email already registered' } });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate OTP
    const otp = generateOtp();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Create user (default role is 'driver') - not verified yet
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      role: 'driver',
      isActive: true,
      emailVerified: false,
      emailOtp: otp,
      emailOtpExpires: otpExpires,
    });

    // Send OTP email
    try {
      await sendOtpEmail({
        to: email,
        otp,
        username,
      });
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
      // Continue anyway - user can request resend
    }

    res.status(201).json({
      message: 'Registration successful. Please verify your email with the OTP sent.',
      requiresVerification: true,
      email: email,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: { message: 'Registration failed' } });
  }
});

// Login
router.post('/login', [
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
], async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ where: { username } });
    if (!user) {
      return res.status(401).json({ error: { message: 'Invalid credentials' } });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: { message: 'Account is disabled' } });
    }

    // Check if email is verified
    if (!user.emailVerified) {
      // Generate new OTP
      const otp = generateOtp();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
      
      await user.update({
        emailOtp: otp,
        emailOtpExpires: otpExpires,
      });
      
      // Send new OTP
      try {
        await sendOtpEmail({
          to: user.email,
          otp,
          username: user.username,
        });
      } catch (emailError) {
        console.error('Failed to send OTP email:', emailError);
      }
      
      return res.status(403).json({ 
        error: { message: 'Email not verified. A new OTP has been sent to your email.' },
        requiresVerification: true,
        email: user.email,
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: { message: 'Invalid credentials' } });
    }

    // Update last login
    await user.update({ lastLogin: new Date() });

    const token = generateToken(user);

    // Get driver info if applicable
    let driverInfo = null;
    let haulerInfo = null;
    if (user.role === 'driver') {
      const driver = await Driver.findOne({
        where: { userId: user.id },
        include: [{ model: Hauler, as: 'hauler' }],
      });
      if (driver) {
        driverInfo = {
          id: driver.id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          samplerLicenseNumber: driver.samplerLicenseNumber,
          samplerLicenseExpiration: driver.samplerLicenseExpiration,
        };
        haulerInfo = driver.hauler;
      }
    }

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      driver: driverInfo,
      hauler: haulerInfo,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: { message: 'Login failed' } });
  }
});

// Verify OTP
router.post('/verify-otp', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  validate,
], async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ error: { message: 'User not found' } });
    }

    if (user.emailVerified) {
      return res.status(400).json({ error: { message: 'Email already verified' } });
    }

    if (!user.emailOtp || user.emailOtp !== otp) {
      return res.status(400).json({ error: { message: 'Invalid OTP' } });
    }

    if (!user.emailOtpExpires || user.emailOtpExpires < new Date()) {
      return res.status(400).json({ error: { message: 'OTP has expired. Please request a new one.' } });
    }

    // Mark email as verified
    await user.update({
      emailVerified: true,
      emailOtp: null,
      emailOtpExpires: null,
    });

    // Create Driver profile if role is driver
    let driverInfo = null;
    let haulerInfo = null;

    if (user.role === 'driver') {
      const hauler = await Hauler.findOne();
      if (hauler) {
        // Check if driver profile already exists
        let driver = await Driver.findOne({ where: { userId: user.id } });
        if (!driver) {
          driver = await Driver.create({
            userId: user.id,
            haulerId: hauler.id,
            firstName: user.username,
            lastName: 'Driver',
            isActive: true
          });
        }

        driverInfo = {
          id: driver.id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          samplerLicenseNumber: driver.samplerLicenseNumber,
          samplerLicenseExpiration: driver.samplerLicenseExpiration,
        };
        haulerInfo = hauler;
      }
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      message: 'Email verified successfully',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      driver: driverInfo,
      hauler: haulerInfo,
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: { message: 'Verification failed' } });
  }
});

// Resend OTP
router.post('/resend-otp', [
  body('email').isEmail().withMessage('Valid email is required'),
  validate,
], async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Don't reveal if user exists
      return res.json({ message: 'If email exists, OTP has been sent' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ error: { message: 'Email already verified' } });
    }

    // Generate new OTP
    const otp = generateOtp();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    await user.update({
      emailOtp: otp,
      emailOtpExpires: otpExpires,
    });

    // Send OTP email
    await sendOtpEmail({
      to: email,
      otp,
      username: user.username,
    });

    res.json({ message: 'OTP has been sent to your email' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ error: { message: 'Failed to resend OTP' } });
  }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    let driverInfo = null;
    let haulerInfo = null;

    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({
        where: { userId: req.user.id },
        include: [{ model: Hauler, as: 'hauler' }],
      });
      if (driver) {
        driverInfo = {
          id: driver.id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          samplerLicenseNumber: driver.samplerLicenseNumber,
          samplerLicenseExpiration: driver.samplerLicenseExpiration,
        };
        haulerInfo = driver.hauler;
      }
    }

    res.json({
      user: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        role: req.user.role,
      },
      driver: driverInfo,
      hauler: haulerInfo,
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: { message: 'Failed to get user info' } });
  }
});

// Request password reset
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Valid email is required'),
  validate,
], async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Don't reveal if user exists
      return res.json({ message: 'If email exists, reset instructions have been sent' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await user.update({
      passwordResetToken: hashedToken,
      passwordResetExpires: new Date(Date.now() + 3600000), // 1 hour
    });

    // Send email
    await sendPasswordResetEmail({
      to: email,
      resetToken,
      username: user.username,
    });

    res.json({ message: 'If email exists, reset instructions have been sent' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: { message: 'Failed to process request' } });
  }
});

// Reset password
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Token is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validate,
], async (req, res) => {
  try {
    const { token, password } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      where: {
        passwordResetToken: hashedToken,
      },
    });

    if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      return res.status(400).json({ error: { message: 'Invalid or expired token' } });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await user.update({
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpires: null,
    });

    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: { message: 'Failed to reset password' } });
  }
});

// Change password (authenticated)
router.post('/change-password', authenticate, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  validate,
], async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findByPk(req.user.id);

    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ error: { message: 'Current password is incorrect' } });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await user.update({ password: hashedPassword });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: { message: 'Failed to change password' } });
  }
});

module.exports = router;
