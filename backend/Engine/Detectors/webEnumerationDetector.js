const { client } = require("../../dataBases/redisDB");
const { detectorConfig } = require("../../cache/detectors.cache.js");
const { logger } = require("../../services/logger.js");

async function webEnumerationDetector(data, summary) {
  const ip = data.ip;
  const config = detectorConfig["Web Enumeration Detector"];

  if (!config.isActive) {
    logger(Date(), "WARN", "DETECTOR", "Detector is turned off");
    return null;
  }

  if (
    !(
      summary.uniquePathReqs >= config.rules.uniquePathReqs &&
      summary.hit404Reqs >= config.rules.hit404
    )
  ) {
    return null;
  }

  const isRecorded = await client.set(`alert:webenumeration:${ip}`, "true", {
    NX: true,
    EX: 1200,
  });

  if (!isRecorded) {
    return null;
  }

  return {
    type: "Web Enumeration",
    ip: data.ip,
    risk: "medium",
    isopen: true,
  };
}

module.exports = {
  webEnumerationDetector,
};
