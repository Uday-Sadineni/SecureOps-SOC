const Detector = require("../models/detector.model.js");
const { logger } = require("../services/logger.js");
const detectorConfig = require("../cache/detectors.cache.js");
const { loadDetectors } = require("../cache/detectors.cache.js");

async function getDetectorInfo() {
  try {
    const data = detectorConfig;
    logger(
      Date(),
      "INFO",
      "SERVICES",
      "Management service working through cache",
    );
    return data;
  } catch (err) {
    logger(
      Date(),
      "ERROR",
      "SERVICES",
      "Management service failed in fetching cache",
    );
  }
  try {
    const data = await Detector.find();
    logger(Date(), "INFO", "SERVICES", "Management service working through DB");
    return data;
  } catch (err) {
    logger(
      Date(),
      "ERROR",
      "SERVICES",
      "Management service failed in fetching DB",
    );
  }
}

async function updateDetectorsData(id, isActive, report) {
  await Detector.findByIdAndUpdate(id, {
    isActive: isActive,
    report: report,
  });
  logger(
    Date(),
    "WARN",
    "DETECTORS",
    `Detector Rules are updated for id: ${id}`,
  );
  await loadDetectors();
  logger(
    Date(),
    "INFO",
    "CACHE",
    "Cache is updated from the Management service",
  );
}

module.exports = {
  getDetectorInfo,
  updateDetectorsData,
};
