/**
 * Volume Calculation Utilities for Milk Hauling
 * Converts stick readings and weights to standardized units
 */

// Milk density: approximately 8.6 lbs per gallon (varies slightly with temperature and fat content)
const MILK_DENSITY_LBS_PER_GALLON = 8.6;

/**
 * Convert gallons to pounds
 * @param {number} gallons - Volume in gallons
 * @returns {number} Weight in pounds
 */
const gallonsToPounds = (gallons) => {
  return gallons * MILK_DENSITY_LBS_PER_GALLON;
};

/**
 * Convert pounds to gallons
 * @param {number} pounds - Weight in pounds
 * @returns {number} Volume in gallons
 */
const poundsToGallons = (pounds) => {
  return pounds / MILK_DENSITY_LBS_PER_GALLON;
};

/**
 * Calculate volume from stick readings for a horizontal cylindrical tank
 * @param {number} diameter - Tank diameter in inches
 * @param {number} length - Tank length in inches
 * @param {number} reading - Stick reading (depth) in inches
 * @returns {number} Volume in gallons
 */
const calculateHorizontalCylinderVolume = (diameter, length, reading) => {
  const radius = diameter / 2;
  
  // Handle edge cases
  if (reading <= 0) return 0;
  if (reading >= diameter) reading = diameter;
  
  // Calculate segment area using formula: A = r² * arccos((r-h)/r) - (r-h) * sqrt(2rh - h²)
  const h = reading;
  const r = radius;
  const segmentArea = (r * r) * Math.acos((r - h) / r) - (r - h) * Math.sqrt(2 * r * h - h * h);
  
  // Volume = Area * Length (in cubic inches)
  const volumeCubicInches = segmentArea * length;
  
  // Convert to gallons (1 gallon = 231 cubic inches)
  return volumeCubicInches / 231;
};

/**
 * Calculate volume from stick readings for a vertical cylindrical tank
 * @param {number} diameter - Tank diameter in inches
 * @param {number} reading - Stick reading (depth) in inches
 * @returns {number} Volume in gallons
 */
const calculateVerticalCylinderVolume = (diameter, reading) => {
  const radius = diameter / 2;
  
  // Volume = π * r² * h (in cubic inches)
  const volumeCubicInches = Math.PI * radius * radius * reading;
  
  // Convert to gallons (1 gallon = 231 cubic inches)
  return volumeCubicInches / 231;
};

/**
 * Calculate volume from stick readings for a rectangular tank
 * @param {number} length - Tank length in inches
 * @param {number} width - Tank width in inches
 * @param {number} reading - Stick reading (depth) in inches
 * @returns {number} Volume in gallons
 */
const calculateRectangularVolume = (length, width, reading) => {
  // Volume = L * W * H (in cubic inches)
  const volumeCubicInches = length * width * reading;
  
  // Convert to gallons (1 gallon = 231 cubic inches)
  return volumeCubicInches / 231;
};

/**
 * Calculate volume using calibration chart (interpolation)
 * @param {Array} calibrationChart - Array of {inches, gallons} pairs
 * @param {number} reading - Stick reading in inches
 * @returns {number} Volume in gallons
 */
const calculateFromCalibrationChart = (calibrationChart, reading) => {
  if (!calibrationChart || calibrationChart.length === 0) return 0;
  
  // Sort chart by inches
  const sorted = [...calibrationChart].sort((a, b) => a.inches - b.inches);
  
  // Find the two points for interpolation
  let lower = sorted[0];
  let upper = sorted[sorted.length - 1];
  
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].inches <= reading && sorted[i + 1].inches >= reading) {
      lower = sorted[i];
      upper = sorted[i + 1];
      break;
    }
  }
  
  // Handle edge cases
  if (reading <= lower.inches) return lower.gallons;
  if (reading >= upper.inches) return upper.gallons;
  
  // Linear interpolation
  const ratio = (reading - lower.inches) / (upper.inches - lower.inches);
  return lower.gallons + ratio * (upper.gallons - lower.gallons);
};

/**
 * Calculate volume picked up based on start and end readings
 * @param {Object} tank - Tank object with shape and dimensions
 * @param {number} startReading - Starting stick reading in inches
 * @param {number} endReading - Ending stick reading in inches
 * @returns {Object} { volume: gallons, weight: pounds }
 */
const calculatePickupVolume = (tank, startReading, endReading) => {
  let startVolume, endVolume;
  
  // Use calibration chart if available
  if (tank.calibrationChart && tank.calibrationChart.length > 0) {
    startVolume = calculateFromCalibrationChart(tank.calibrationChart, startReading);
    endVolume = calculateFromCalibrationChart(tank.calibrationChart, endReading);
  } else {
    // Calculate based on tank shape
    switch (tank.shape) {
      case 'cylindrical_horizontal':
        startVolume = calculateHorizontalCylinderVolume(tank.diameter, tank.length, startReading);
        endVolume = calculateHorizontalCylinderVolume(tank.diameter, tank.length, endReading);
        break;
      case 'cylindrical_vertical':
        startVolume = calculateVerticalCylinderVolume(tank.diameter, startReading);
        endVolume = calculateVerticalCylinderVolume(tank.diameter, endReading);
        break;
      case 'rectangular':
        startVolume = calculateRectangularVolume(tank.length, tank.width, startReading);
        endVolume = calculateRectangularVolume(tank.length, tank.width, endReading);
        break;
      default:
        throw new Error('Unknown tank shape');
    }
  }
  
  // Volume picked up is the difference (start should be higher than end)
  const volume = Math.max(0, startVolume - endVolume);
  const weight = gallonsToPounds(volume);
  
  return {
    volume: Math.round(volume * 100) / 100,
    weight: Math.round(weight * 100) / 100,
  };
};

/**
 * Temperature adjustment factor for milk density
 * Standard temperature is 38°F
 * @param {number} temperature - Temperature in Fahrenheit
 * @returns {number} Adjustment factor
 */
const getTemperatureAdjustment = (temperature) => {
  const standardTemp = 38;
  // Milk density decreases slightly as temperature increases
  // Approximately 0.0002 per degree F
  const adjustment = 1 - (temperature - standardTemp) * 0.0002;
  return Math.max(0.98, Math.min(1.02, adjustment)); // Limit to reasonable range
};

module.exports = {
  MILK_DENSITY_LBS_PER_GALLON,
  gallonsToPounds,
  poundsToGallons,
  calculateHorizontalCylinderVolume,
  calculateVerticalCylinderVolume,
  calculateRectangularVolume,
  calculateFromCalibrationChart,
  calculatePickupVolume,
  getTemperatureAdjustment,
};
