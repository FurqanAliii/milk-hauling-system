const nodemailer = require('nodemailer');
const path = require('path');

// Create transporter
const createTransporter = () => {
  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.EMAIL_PORT) || 587;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASSWORD;

  console.log('Email config:', { host, port, user: user ? '***' : 'NOT SET', pass: pass ? '***' : 'NOT SET' });

  if (!user || !pass) {
    console.error('EMAIL_USER or EMAIL_PASSWORD not configured in .env file');
  }

  return nodemailer.createTransport({
    service: 'gmail',  // Use Gmail service for easier setup
    host: host,
    port: port,
    secure: false,
    auth: {
      user: user,
      pass: pass,
    },
  });
};

/**
 * Send email with estimated arrival time when load is closed
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {Object} options.ticket - Ticket data
 * @param {Date} options.estimatedArrival - ETA
 */
const sendLoadClosedEmail = async ({ to, ticket, estimatedArrival }) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@milkhauling.com',
    to: to || process.env.INTAKE_EMAIL,
    subject: `Load Closed - Ticket #${ticket.ticketNumber} - ETA ${new Date(estimatedArrival).toLocaleTimeString()}`,
    html: `
      <h2>Load Closed Notification</h2>
      <p>A milk hauling load has been closed and is en route to the plant.</p>
      
      <h3>Ticket Details</h3>
      <table style="border-collapse: collapse; width: 100%; max-width: 500px;">
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Ticket #</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticket.ticketNumber}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Date</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${new Date(ticket.pickupDate).toLocaleDateString()}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Driver</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticket.driver?.firstName} ${ticket.driver?.lastName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Route</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticket.routeNumber || 'N/A'}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Total Weight</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticket.totalWeight?.toFixed(2) || 0} lbs</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Farm Stops</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ticket.farmStops?.length || 0}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>Estimated Arrival</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${new Date(estimatedArrival).toLocaleString()}</td>
        </tr>
      </table>
      
      <p style="margin-top: 20px; color: #666;">This is an automated notification from the Milk Hauling Route Tracking System.</p>
    `,
  };

  try {
    const result = await transporter.sendMail(mailOptions);
    console.log('Load closed email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending load closed email:', error);
    throw error;
  }
};

/**
 * Send email with PDF ticket when load arrives at plant
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {Object} options.ticket - Ticket data
 * @param {string} options.pdfPath - Path to PDF file
 */
const sendTicketPDFEmail = async ({ to, ticket, pdfPath }) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@milkhauling.com',
    to: to || process.env.INTAKE_EMAIL,
    subject: `Milk Ticket #${ticket.ticketNumber} - Arrived at Plant`,
    html: `
      <h2>Milk Hauling Ticket</h2>
      <p>The attached ticket has been completed and the load has arrived at the plant.</p>
      
      <h3>Summary</h3>
      <ul>
        <li><strong>Ticket #:</strong> ${ticket.ticketNumber}</li>
        <li><strong>Date:</strong> ${new Date(ticket.pickupDate).toLocaleDateString()}</li>
        <li><strong>Driver:</strong> ${ticket.driver?.firstName} ${ticket.driver?.lastName}</li>
        <li><strong>Plant:</strong> ${ticket.plant?.name || 'N/A'}</li>
        <li><strong>Total Weight:</strong> ${ticket.totalWeight?.toFixed(2) || 0} lbs</li>
        <li><strong>Farm Stops:</strong> ${ticket.farmStops?.length || 0}</li>
        <li><strong>Arrived:</strong> ${ticket.arrivedAt ? new Date(ticket.arrivedAt).toLocaleString() : 'N/A'}</li>
      </ul>
      
      <p>Please see the attached PDF for full ticket details.</p>
      
      <p style="margin-top: 20px; color: #666;">This is an automated notification from the Milk Hauling Route Tracking System.</p>
    `,
    attachments: [
      {
        filename: `ticket-${ticket.ticketNumber}.pdf`,
        path: pdfPath,
      },
    ],
  };

  try {
    const result = await transporter.sendMail(mailOptions);
    console.log('Ticket PDF email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending ticket PDF email:', error);
    throw error;
  }
};

/**
 * Send password reset email
 * @param {Object} options
 * @param {string} options.to - User email
 * @param {string} options.resetToken - Password reset token
 * @param {string} options.username - User's username
 */
const sendPasswordResetEmail = async ({ to, resetToken, username }) => {
  const transporter = createTransporter();
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@milkhauling.com',
    to,
    subject: 'Password Reset Request - Milk Hauling System',
    html: `
      <h2>Password Reset Request</h2>
      <p>Hello ${username},</p>
      <p>You requested a password reset for your Milk Hauling System account.</p>
      <p>Click the button below to reset your password:</p>
      
      <p style="margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">
          Reset Password
        </a>
      </p>
      
      <p>Or copy and paste this link into your browser:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      
      <p>This link will expire in 1 hour.</p>
      
      <p>If you didn't request this, please ignore this email.</p>
      
      <p style="margin-top: 20px; color: #666;">This is an automated notification from the Milk Hauling Route Tracking System.</p>
    `,
  };

  try {
    const result = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw error;
  }
};

/**
 * Send OTP verification email
 * @param {Object} options
 * @param {string} options.to - User email
 * @param {string} options.otp - OTP code
 * @param {string} options.username - User's username
 */
const sendOtpEmail = async ({ to, otp, username }) => {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@milkhauling.com',
    to,
    subject: 'Email Verification - Milk Hauling System',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Email Verification</h2>
        <p>Hello ${username},</p>
        <p>Thank you for registering with the Milk Hauling System. Please use the following OTP code to verify your email address:</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; text-align: center; margin: 30px 0; border-radius: 8px;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1f2937;">${otp}</span>
        </div>
        
        <p>This code will expire in <strong>10 minutes</strong>.</p>
        
        <p>If you didn't create an account, please ignore this email.</p>
        
        <p style="margin-top: 30px; color: #6b7280; font-size: 12px;">This is an automated notification from the Milk Hauling Route Tracking System.</p>
      </div>
    `,
  };

  try {
    const result = await transporter.sendMail(mailOptions);
    console.log('OTP email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending OTP email:', error);
    throw error;
  }
};

module.exports = {
  sendLoadClosedEmail,
  sendTicketPDFEmail,
  sendPasswordResetEmail,
  sendOtpEmail,
};
