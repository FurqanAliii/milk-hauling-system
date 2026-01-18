const { Ticket } = require('../models');
const { Op } = require('sequelize');

/**
 * Generate a unique ticket number
 * Format: YYYYMMDD-XXXX (e.g., 20240115-0001)
 * @returns {Promise<string>} Unique ticket number
 */
const generateTicketNumber = async () => {
  const today = new Date();
  const datePrefix = today.toISOString().slice(0, 10).replace(/-/g, '');
  
  // Find the highest ticket number for today
  const lastTicket = await Ticket.findOne({
    where: {
      ticketNumber: {
        [Op.like]: `${datePrefix}-%`,
      },
    },
    order: [['ticketNumber', 'DESC']],
  });

  let sequence = 1;
  if (lastTicket) {
    const lastSequence = parseInt(lastTicket.ticketNumber.split('-')[1], 10);
    sequence = lastSequence + 1;
  }

  return `${datePrefix}-${sequence.toString().padStart(4, '0')}`;
};

module.exports = {
  generateTicketNumber,
};
