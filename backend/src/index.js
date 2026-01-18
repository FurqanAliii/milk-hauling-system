require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { sequelize } = require('./models');
const authRoutes = require('./routes/auth');
const haulerRoutes = require('./routes/haulers');
const driverRoutes = require('./routes/drivers');
const farmRoutes = require('./routes/farms');
const plantRoutes = require('./routes/plants');
const tankRoutes = require('./routes/tanks');
const ticketRoutes = require('./routes/tickets');
const farmStopRoutes = require('./routes/farmStops');
const syncRoutes = require('./routes/sync');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files for generated PDFs
app.use('/pdfs', express.static(path.join(__dirname, '../generated-pdfs')));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/haulers', haulerRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/tanks', tankRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/farm-stops', farmStopRoutes);
app.use('/api/sync', syncRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: { message: 'Route not found' } });
});

// Start server
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Sync models in development (use migrations in production)
    if (process.env.NODE_ENV === 'development') {
      // Use force: false to avoid recreating tables, alter causes issues with SQLite
      await sequelize.sync({ force: false });
      console.log('✅ Database models synchronized');
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Unable to start server:', error);
    process.exit(1);
  }
};

startServer();
