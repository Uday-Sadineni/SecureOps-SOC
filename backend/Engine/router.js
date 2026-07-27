const { serviceRoute } = require("./serviceRoute");
const { bruteForceDetector } = require("./Detectors/bruteForceDetector");
const {
  webEnumerationDetector,
} = require("./Detectors/webEnumerationDetector");
const { subDomainEmuDetector } = require("./Detectors/subDomainEmuDetector");
const {
  automationToolDetector,
} = require("./Detectors/automationToolDetector");
const { credsFuzzingDetector } = require("./Detectors/credsFuzzingDetector");

const routes = {
  logins: [bruteForceDetector, credsFuzzingDetector],
  reqs: [webEnumerationDetector, subDomainEmuDetector],
  userAgent: [automationToolDetector],
  uniqueHosts: [subDomainEmuDetector],
  creds: [credsFuzzingDetector],
};

function detectDetectors(type) {
  if (type === "login" || type === "failedLogin" || type === "successLogin") {
    return "logins";
  } else if (
    type === "uniquePathReqs" ||
    type === "hit404Reqs" ||
    type === "reqs"
  ) {
    return "reqs";
  } else if (type == "userAgent") {
    return "userAgent";
  } else if (type === "uniqueHosts") {
    return "uniqueHosts";
  } else {
    return "creds";
  }
}

async function route(data, summary) {
  const detectors = routes[detectDetectors(data.type)];
  const alerts = [];
  for (const detector of detectors) {
    const alert = await detector(data, summary);
    if (alert) {
      alerts.push(alert);
    }
  }
  if (!(alerts.length === 0)) {
    await serviceRoute(alerts, summary);
  }
}

module.exports = {
  route,
};
