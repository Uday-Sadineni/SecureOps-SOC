const { client } = require("../../dataBases/redisDB");
const { detectorConfig } = require("../../cache/detectors.cache.js");
const { logger } = require("../../services/logger.js");

async function credsFuzzingDetector(data, summary) {
  const ip = data.ip;
  const config = detectorConfig["Credentials Fuzzing Detector"];

  if (!config.isActive) {
    logger(Date(), "WARN", "DETECTOR", "Detector is turned off");
    return null;
  }

  if (
    !(
      summary.failedAttempts >= config.rules.failedAttempts &&
      summary.loginSuccess >= config.rules.loginSuccess
    )
  ) {
    return null;
  }

  const isRecorded = await client.set(`alert:credsfuzzing:${ip}`, "true", {
    NX: true,
    EX: 1200,
  });

  if (!isRecorded) {
    return null;
  }

  return {
    type: "Credentials Fuzzed",
    ip: data.ip,
    username: data.user,
    risk: "high",
    isopen: true,
  };
}

module.exports = {
  credsFuzzingDetector,
};
