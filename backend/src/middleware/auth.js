const jwt = require('jsonwebtoken');
const { User, Driver } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';

// Verify JWT token
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: { message: 'No token provided' } });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findByPk(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: { message: 'Invalid or inactive user' } });
    }

    // Get driver info if user is a driver
    if (user.role === 'driver') {
      const driver = await Driver.findOne({ where: { userId: user.id } });
      req.driver = driver;
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: { message: 'Token expired' } });
    }
    return res.status(401).json({ error: { message: 'Invalid token' } });
  }
};

// Check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: { message: 'Admin access required' } });
  }
  next();
};

// Check if user is driver
const requireDriver = (req, res, next) => {
  if (req.user.role !== 'driver') {
    return res.status(403).json({ error: { message: 'Driver access required' } });
  }
  if (!req.driver) {
    return res.status(403).json({ error: { message: 'Driver profile not found' } });
  }
  next();
};

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      userId: user.id, 
      role: user.role,
      username: user.username 
    },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

module.exports = {
  authenticate,
  requireAdmin,
  requireDriver,
  generateToken,
};
