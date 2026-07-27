const { updateData } = require("../services/alertService.js");
const { logger } = require("../services/logger.js");

async function serviceRoute(data) {
  try {
    await updateData(data);
  } catch (err) {
    await logger(Date(), "ERROR", "SERVICEROUTE", "Error in service route");
  }
}

module.exports = {
  serviceRoute,
};
