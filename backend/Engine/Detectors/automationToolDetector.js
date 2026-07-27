const { client } = require("../../dataBases/redisDB");
const { detectorConfig } = require("../../cache/detectors.cache.js");
const { logger } = require("../../services/logger.js");

async function automationToolDetector(data, summary) {
  const ip = data.ip;
  const tools = ["hydra", "nmap", "nikto", "nuclei", "ffuf", "gobuster"];
  const userAgent = summary.userAgent.toLowerCase() || "";
  const config = detectorConfig["Automation Tool Detector"];

  if (!config.isActive) {
    logger(Date(), "WARN", "DETECTOR", "Detector is turned off");
    return null;
  }

  if (!tools.some((tool) => userAgent.includes(tool))) {
    return null;
  }

  const isRecorded = await client.set(`alert:automation:${ip}`, "true", {
    NX: true,
    EX: 1800,
  });

  if (!isRecorded) {
    return null;
  }

  return {
    type: "Automated Tool Used",
    ip: data.ip,
    risk: "high",
    isopen: true,
  };
}

module.exports = {
  automationToolDetector,
};
