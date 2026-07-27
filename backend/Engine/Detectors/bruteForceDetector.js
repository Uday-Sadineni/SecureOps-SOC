const { client } = require("../../dataBases/redisDB");
const { detectorConfig } = require("../../cache/detectors.cache.js");
const { logger } = require("../../services/logger.js");

async function bruteForceDetector(data, summary) {
  const ip = data.ip;
  const config = detectorConfig["Brute Force Detector"];

  if (!config.isActive) {
    logger(Date(), "WARN", "DETECTOR", "Detector is turned off");
    return null;
  }

  if (!(summary.login >= config.rules.login)) {
    if (
      !(
        summary.failedLogin >= config.rules.failedLogin &&
        summary.successLogin >= config.rules.successLogin
      )
    ) {
      return null;
    }
  }

  const isRecorded = await client.set(`alert:bruteforce:${ip}`, "true", {
    NX: true,
    EX: 1200,
  });

  if (!isRecorded) {
    return null;
  }

  return {
    type: "Brute Forcing Login",
    ip: data.ip,
    risk: "high",
    isopen: true,
  };
}

module.exports = {
  bruteForceDetector,
};
