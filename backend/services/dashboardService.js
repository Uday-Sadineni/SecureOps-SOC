const Dashboard = require("../models/dashboard.model.js");
const Alert = require("../models/alert.model.js");
const { getIO } = require("./socketService.js");
const { logger } = require("../services/logger.js");
const { fetchDashboardData } = require("../cache/dashboard.cache.js");
const { updateDashboardCache } = require("../cache/dashboard.cache.js");

async function updateDashboard(change) {
  try {
    const documentId = process.env.DOCUMENTID;

    switch (change.operationType) {
      case "insert":
        await Dashboard.findByIdAndUpdate(documentId, {
          $inc: {
            totalAlerts: 1,
            [`${change.fullDocument.score}Alerts`]: 1,
          },
        });
        await updateDashboardCache("insert", change);
        break;
      case "update":
        if (change.updateDescription.updatedFields.isopen === false) {
          await Dashboard.findByIdAndUpdate(documentId, {
            $inc: {
              totalAlerts: -1,
              resolved: 1,
              [`${change.fullDocument.score}Alerts`]: -1,
            },
          });
        }
        await updateDashboardCache("update", change);
        break;
      case "delete":
        await Dashboard.findByIdAndUpdate(documentId, {
          $inc: {
            totalAlerts: -1,
            resolved: 1,
          },
        });
        await updateDashboardCache("delete", change);
        break;
    }
  } catch (err) {
    await logger(Date(), "ERROR", "SERVICES", "Dashboard service failed");
  }
}

async function getDashboard() {
  const data = fetchDashboardData();
  if (data) {
    logger(Date(), "INFO", "CACHE", "Dashboard service using cache");
    return data;
  }
  logger(Date(), "ERROR", "CACHE", "Dashboard service not using cache");
  const documentId = process.env.DOCUMENTID;
  return Dashboard.findById(documentId);
}

const dashboardStream = Dashboard.watch([], {
  fullDocument: "updateLookup",
});

dashboardStream.on("change", (change) => {
  const io = getIO();
  io.emit("dashboardUpdate", change.fullDocument);
});

module.exports = {
  updateDashboard,
  getDashboard,
  dashboardStream,
};
