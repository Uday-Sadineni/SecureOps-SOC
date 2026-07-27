const detector = require("../models/detector.model.js");
const { logger } = require("../services/logger.js");

const detectorConfig = {};
logger(Date(), "INFO", "CACHE", "Detector caching started");

async function loadDetectors() {
  try {
    const detectors = await detector.find();

    for (const detector of detectors) {
      detectorConfig[detector.name] = detector;
    }
    logger(Date(), "INFO", "CACHE", "Detector caching successfully ended ");
  } catch (err) {
    logger(Date(), "ERROR", "CACHE", "Error in Detector caching process");
  }
}

module.exports = {
  loadDetectors,
  detectorConfig,
};
