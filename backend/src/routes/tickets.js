const express = require('express');
const { body, param, query } = require('express-validator');
const { Ticket, FarmStop, Driver, Hauler, Plant, Farm, Tank, RouteTracking, User } = require('../models');
const { authenticate, requireDriver } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { generateTicketNumber } = require('../utils/ticketNumber');
const { generateTicketPDF } = require('../utils/pdfGenerator');
const { sendLoadClosedEmail, sendTicketPDFEmail } = require('../utils/emailService');
const { gallonsToPounds } = require('../utils/volumeCalculations');

const router = express.Router();

// Get all tickets (with filters)
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, driverId, startDate, endDate, limit = 50, offset = 0 } = req.query;
    
    const where = {};
    
    // Filter by driver if not admin
    if (req.user.role === 'driver' && req.driver) {
      where.driverId = req.driver.id;
    } else if (driverId) {
      where.driverId = driverId;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (startDate || endDate) {
      where.pickupDate = {};
      if (startDate) where.pickupDate[require('sequelize').Op.gte] = startDate;
      if (endDate) where.pickupDate[require('sequelize').Op.lte] = endDate;
    }

    const { count, rows: tickets } = await Ticket.findAndCountAll({
      where,
      include: [
        { model: Driver, as: 'driver', attributes: ['id', 'firstName', 'lastName'] },
        { model: Hauler, as: 'hauler', attributes: ['id', 'name', 'shipperNumber'] },
        { model: Plant, as: 'plant', attributes: ['id', 'name', 'plantId'] },
        { model: FarmStop, as: 'farmStops', attributes: ['id', 'stopNumber', 'farmId'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      tickets,
      total: count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ error: { message: 'Failed to get tickets' } });
  }
});

// Get ticket by ID
router.get('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid ticket ID'),
  validate,
], async (req, res) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id, {
      include: [
        { model: Driver, as: 'driver' },
        { model: Hauler, as: 'hauler' },
        { model: Plant, as: 'plant' },
        {
          model: FarmStop,
          as: 'farmStops',
          include: [
            { model: Farm, as: 'farm' },
            { model: Tank, as: 'tank' },
          ],
          order: [['stopNumber', 'ASC']],
        },
        { model: RouteTracking, as: 'routePoints', order: [['recordedAt', 'ASC']] },
      ],
    });
    
    if (!ticket) {
      return res.status(404).json({ error: { message: 'Ticket not found' } });
    }

    // Check access for drivers
    if (req.user.role === 'driver' && req.driver && ticket.driverId !== req.driver.id) {
      return res.status(403).json({ error: { message: 'Access denied' } });
    }

    res.json(ticket);
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ error: { message: 'Failed to get ticket' } });
  }
});

// Create new ticket (start new load)
router.post('/', authenticate, [
  body('pickupDate').isDate().withMessage('Valid pickup date is required'),
  body('truckId').optional().isString(),
  body('trailerId').optional().isString(),
  body('routeNumber').optional().isString(),
  validate,
], async (req, res) => {
  try {
    const { pickupDate, truckId, trailerId, routeNumber, plantId, driverSignature, localId } = req.body;

    // Get driver info
    if (!req.driver) {
      return res.status(400).json({ error: { message: 'Driver profile not found' } });
    }

    const ticketNumber = await generateTicketNumber();

    const ticket = await Ticket.create({
      ticketNumber,
      driverId: req.driver.id,
      haulerId: req.driver.haulerId,
      plantId,
      pickupDate,
      truckId,
      trailerId,
      routeNumber,
      driverSignature,
      localId,
      status: 'in_progress',
    });

    // Record start GPS point if provided
    if (req.body.latitude && req.body.longitude) {
      await RouteTracking.create({
        ticketId: ticket.id,
        latitude: req.body.latitude,
        longitude: req.body.longitude,
        eventType: 'start',
        recordedAt: new Date(),
      });
    }

    res.status(201).json(ticket);
  } catch (error) {
    console.error('Create ticket error:', error);
    res.status(500).json({ error: { message: 'Failed to create ticket' } });
  }
});

// Update ticket
router.put('/:id', authenticate, [
  param('id').isUUID().withMessage('Invalid ticket ID'),
  validate,
], async (req, res) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: { message: 'Ticket not found' } });
    }

    // Check access for drivers
    if (req.user.role === 'driver' && req.driver && ticket.driverId !== req.driver.id) {
      return res.status(403).json({ error: { message: 'Access denied' } });
    }

    const { truckId, trailerId, routeNumber, plantId, driverSignature, notes } = req.body;

    await ticket.update({
      truckId: truckId !== undefined ? truckId : ticket.truckId,
      trailerId: trailerId !== undefined ? trailerId : ticket.trailerId,
      routeNumber: routeNumber !== undefined ? routeNumber : ticket.routeNumber,
      plantId: plantId !== undefined ? plantId : ticket.plantId,
      driverSignature: driverSignature !== undefined ? driverSignature : ticket.driverSignature,
      notes: notes !== undefined ? notes : ticket.notes,
    });

    res.json(ticket);
  } catch (error) {
    console.error('Update ticket error:', error);
    res.status(500).json({ error: { message: 'Failed to update ticket' } });
  }
});

// Close load
router.post('/:id/close', authenticate, [
  param('id').isUUID().withMessage('Invalid ticket ID'),
  body('estimatedArrivalTime').optional().isISO8601().withMessage('Valid estimated arrival time required'),
  validate,
], async (req, res) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id, {
      include: [
        { model: Driver, as: 'driver' },
        { model: Hauler, as: 'hauler' },
        { model: Plant, as: 'plant' },
        { model: FarmStop, as: 'farmStops' },
      ],
    });

    if (!ticket) {
      return res.status(404).json({ error: { message: 'Ticket not found' } });
    }

    if (ticket.status !== 'in_progress') {
      return res.status(400).json({ error: { message: 'Ticket is not in progress' } });
    }

    const { estimatedArrivalTime, latitude, longitude } = req.body;

    // Calculate totals
    const totalVolume = ticket.farmStops.reduce((sum, stop) => sum + (parseFloat(stop.volume) || 0), 0);
    const totalWeight = ticket.farmStops.reduce((sum, stop) => sum + (parseFloat(stop.weight) || 0), 0);

    await ticket.update({
      status: 'closed',
      closedAt: new Date(),
      estimatedArrivalTime: estimatedArrivalTime || new Date(Date.now() + 2 * 60 * 60 * 1000), // Default 2 hours
      totalVolume,
      totalWeight,
    });

    // Record GPS point
    if (latitude && longitude) {
      await RouteTracking.create({
        ticketId: ticket.id,
        latitude,
        longitude,
        eventType: 'end',
        recordedAt: new Date(),
      });
    }

    // Send email notification
    try {
      const intakeEmail = ticket.plant?.intakeEmail || process.env.INTAKE_EMAIL;
      if (intakeEmail) {
        await sendLoadClosedEmail({
          to: intakeEmail,
          ticket,
          estimatedArrival: ticket.estimatedArrivalTime,
        });
      }
    } catch (emailError) {
      console.error('Failed to send load closed email:', emailError);
      // Don't fail the request if email fails
    }

    res.json(ticket);
  } catch (error) {
    console.error('Close load error:', error);
    res.status(500).json({ error: { message: 'Failed to close load' } });
  }
});

// Arrive at plant
router.post('/:id/arrive', authenticate, [
  param('id').isUUID().withMessage('Invalid ticket ID'),
  validate,
], async (req, res) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id, {
      include: [
        { model: Driver, as: 'driver' },
        { model: Hauler, as: 'hauler' },
        { model: Plant, as: 'plant' },
        {
          model: FarmStop,
          as: 'farmStops',
          include: [
            { model: Farm, as: 'farm' },
            { model: Tank, as: 'tank' },
          ],
        },
      ],
    });

    if (!ticket) {
      return res.status(404).json({ error: { message: 'Ticket not found' } });
    }

    if (ticket.status !== 'closed') {
      return res.status(400).json({ error: { message: 'Ticket must be closed before arrival' } });
    }

    const { commingledSampleBarcode, plantScaleWeight, latitude, longitude } = req.body;

    await ticket.update({
      status: 'arrived',
      arrivedAt: new Date(),
      commingledSampleBarcode,
      plantScaleWeight,
    });

    // Record GPS point
    if (latitude && longitude) {
      await RouteTracking.create({
        ticketId: ticket.id,
        latitude,
        longitude,
        eventType: 'plant_arrival',
        recordedAt: new Date(),
      });
    }

    // Generate PDF
    try {
      const pdfPath = await generateTicketPDF(ticket);
      await ticket.update({
        pdfPath,
        pdfGeneratedAt: new Date(),
        status: 'completed',
      });

      // Send PDF email to plant intake
      const intakeEmail = ticket.plant?.intakeEmail || process.env.INTAKE_EMAIL;
      if (intakeEmail) {
        await sendTicketPDFEmail({
          to: intakeEmail,
          ticket,
          pdfPath,
        });
        console.log('PDF email sent to plant:', intakeEmail);
      }

      // Also send PDF email to driver
      try {
        if (ticket.driver?.userId) {
          const driverUser = await User.findByPk(ticket.driver.userId);
          if (driverUser?.email) {
            await sendTicketPDFEmail({
              to: driverUser.email,
              ticket,
              pdfPath,
            });
            console.log('PDF email sent to driver:', driverUser.email);
          }
        }
      } catch (driverEmailError) {
        console.error('Failed to send PDF to driver:', driverEmailError);
        // Don't fail if driver email fails
      }
    } catch (pdfError) {
      console.error('Failed to generate/send PDF:', pdfError);
      // Continue even if PDF fails
    }

    res.json(ticket);
  } catch (error) {
    console.error('Arrive at plant error:', error);
    res.status(500).json({ error: { message: 'Failed to record arrival' } });
  }
});

// Add GPS tracking point
router.post('/:id/track', authenticate, [
  param('id').isUUID().withMessage('Invalid ticket ID'),
  body('latitude').isFloat().withMessage('Valid latitude required'),
  body('longitude').isFloat().withMessage('Valid longitude required'),
  validate,
], async (req, res) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: { message: 'Ticket not found' } });
    }

    const { latitude, longitude, accuracy, speed, heading } = req.body;

    const trackingPoint = await RouteTracking.create({
      ticketId: ticket.id,
      latitude,
      longitude,
      accuracy,
      speed,
      heading,
      eventType: 'tracking',
      recordedAt: new Date(),
    });

    res.status(201).json(trackingPoint);
  } catch (error) {
    console.error('Add tracking point error:', error);
    res.status(500).json({ error: { message: 'Failed to add tracking point' } });
  }
});

// Download PDF
router.get('/:id/pdf', authenticate, [
  param('id').isUUID().withMessage('Invalid ticket ID'),
  validate,
], async (req, res) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: { message: 'Ticket not found' } });
    }

    if (!ticket.pdfPath) {
      return res.status(404).json({ error: { message: 'PDF not generated yet' } });
    }

    res.download(ticket.pdfPath, `ticket-${ticket.ticketNumber}.pdf`);
  } catch (error) {
    console.error('Download PDF error:', error);
    res.status(500).json({ error: { message: 'Failed to download PDF' } });
  }
});

module.exports = router;
