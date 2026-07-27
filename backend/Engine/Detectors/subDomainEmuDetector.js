const { client } = require("../../dataBases/redisDB");
const { logger } = require("../../services/logger.js");
const { detectorConfig } = require("../../cache/detectors.cache.js");

async function subDomainEmuDetector(data, summary) {
  const ip = data.ip;
  const config = detectorConfig["Subdomain Enumeration Detector"];

  if (!config.isActive) {
    logger(Date(), "WARN", "DETECTOR", "Detector is turned off");
    return null;
  }

  if (!(summary.uniqueHosts >= config.rules.uniqueHosts)) {
    return null;
  }

  const isRecorded = await client.set(`alert:subdomainemu:${ip}`, "true", {
    NX: true,
    EX: 1200,
  });

  if (!isRecorded) {
    return null;
  }

  return {
    type: "Sub Domain Enumeration",
    ip: data.ip,
    risk: "medium",
    isopen: true,
  };
}

module.exports = {
  subDomainEmuDetector,
};
