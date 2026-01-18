const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const PDF_DIR = process.env.PDF_DIR || './generated-pdfs';

// Ensure PDF directory exists
if (!fs.existsSync(PDF_DIR)) {
  fs.mkdirSync(PDF_DIR, { recursive: true });
}

/**
 * Generate PDF ticket for a completed load
 * @param {Object} ticket - Ticket with all related data
 * @returns {Promise<string>} Path to generated PDF
 */
const generateTicketPDF = async (ticket) => {
  return new Promise((resolve, reject) => {
    try {
      const filename = `ticket-${ticket.ticketNumber}-${Date.now()}.pdf`;
      const filepath = path.join(PDF_DIR, filename);
      
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filepath);
      
      doc.pipe(stream);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('MILK HAULING TICKET', { align: 'center' });
      doc.moveDown(0.5);
      
      // Ticket Info Box
      doc.fontSize(12).font('Helvetica-Bold');
      doc.text(`Ticket #: ${ticket.ticketNumber}`, 50, doc.y);
      doc.text(`Date: ${new Date(ticket.pickupDate).toLocaleDateString()}`, 300, doc.y - 14);
      doc.moveDown();

      // Hauler & Driver Info
      doc.font('Helvetica-Bold').text('HAULER INFORMATION', { underline: true });
      doc.font('Helvetica').fontSize(10);
      doc.text(`Hauler: ${ticket.hauler?.name || 'N/A'} (${ticket.hauler?.shipperNumber || 'N/A'})`);
      doc.text(`Driver: ${ticket.driver?.firstName} ${ticket.driver?.lastName}`);
      doc.text(`Route #: ${ticket.routeNumber || 'N/A'}`);
      doc.text(`Truck ID: ${ticket.truckId || 'N/A'} | Trailer ID: ${ticket.trailerId || 'N/A'}`);
      doc.moveDown();

      // Farm Stops Table
      doc.font('Helvetica-Bold').fontSize(12).text('FARM STOPS', { underline: true });
      doc.moveDown(0.5);

      // Table header
      const tableTop = doc.y;
      const col1 = 50;  // Stop #
      const col2 = 80;  // Farm
      const col3 = 180; // Tank
      const col4 = 240; // Method
      const col5 = 320; // Temp
      const col6 = 370; // Volume
      const col7 = 430; // Weight
      
      doc.font('Helvetica-Bold').fontSize(8);
      doc.text('#', col1, tableTop);
      doc.text('Farm', col2, tableTop);
      doc.text('Tank', col3, tableTop);
      doc.text('Method', col4, tableTop);
      doc.text('Temp °F', col5, tableTop);
      doc.text('Gallons', col6, tableTop);
      doc.text('Pounds', col7, tableTop);
      
      doc.moveTo(50, tableTop + 12).lineTo(550, tableTop + 12).stroke();

      // Table rows
      doc.font('Helvetica').fontSize(8);
      let rowY = tableTop + 18;
      
      if (ticket.farmStops && ticket.farmStops.length > 0) {
        for (const stop of ticket.farmStops) {
          if (rowY > 700) {
            doc.addPage();
            rowY = 50;
          }
          
          doc.text(stop.stopNumber.toString(), col1, rowY);
          doc.text(stop.farm?.name?.substring(0, 15) || 'N/A', col2, rowY);
          doc.text(stop.tank?.tankId || 'N/A', col3, rowY);
          doc.text(formatMethod(stop.measurementMethod), col4, rowY);
          doc.text(stop.temperature?.toString() || '-', col5, rowY);
          doc.text(stop.volume?.toFixed(2) || '0.00', col6, rowY);
          doc.text(stop.weight?.toFixed(2) || '0.00', col7, rowY);
          
          rowY += 14;
        }
      }

      doc.moveTo(50, rowY).lineTo(550, rowY).stroke();
      rowY += 10;

      // Totals
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('TOTALS:', col5, rowY);
      doc.text((ticket.totalVolume || 0).toFixed(2), col6, rowY);
      doc.text((ticket.totalWeight || 0).toFixed(2), col7, rowY);
      doc.moveDown(2);

      // Plant Information
      if (ticket.plant) {
        doc.font('Helvetica-Bold').fontSize(12).text('PLANT INFORMATION', { underline: true });
        doc.font('Helvetica').fontSize(10);
        doc.text(`Plant: ${ticket.plant.name} (${ticket.plant.plantId})`);
        doc.text(`Address: ${ticket.plant.address || ''}, ${ticket.plant.city || ''}, ${ticket.plant.state || ''}`);
        if (ticket.arrivedAt) {
          doc.text(`Arrived: ${new Date(ticket.arrivedAt).toLocaleString()}`);
        }
        if (ticket.commingledSampleBarcode) {
          doc.text(`Commingled Sample: ${ticket.commingledSampleBarcode}`);
        }
        if (ticket.plantScaleWeight) {
          doc.text(`Plant Scale Weight: ${ticket.plantScaleWeight.toFixed(2)} lbs`);
        }
        doc.moveDown();
      }

      // Signature
      if (ticket.driverSignature) {
        doc.font('Helvetica-Bold').fontSize(12).text('DRIVER SIGNATURE', { underline: true });
        doc.moveDown(0.5);
        try {
          // Signature is base64 encoded
          const signatureBuffer = Buffer.from(ticket.driverSignature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
          doc.image(signatureBuffer, { width: 150, height: 50 });
        } catch (e) {
          doc.font('Helvetica').fontSize(10).text('[Signature on file]');
        }
      }

      // Footer
      doc.fontSize(8).font('Helvetica');
      doc.text(
        `Generated: ${new Date().toLocaleString()}`,
        50,
        doc.page.height - 50,
        { align: 'center' }
      );

      doc.end();

      stream.on('finish', () => {
        resolve(filepath);
      });

      stream.on('error', (error) => {
        reject(error);
      });

    } catch (error) {
      reject(error);
    }
  });
};

const formatMethod = (method) => {
  const methods = {
    'stick_calibration': 'Stick',
    'scale_at_farm': 'Farm Scale',
    'scale_at_plant': 'Plant Scale',
    'estimate': 'Estimate',
  };
  return methods[method] || method;
};

module.exports = {
  generateTicketPDF,
};
