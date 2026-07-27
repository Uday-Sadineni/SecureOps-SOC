const { logger } = require("../services/logger.js");
const Dashboard = require("../models/dashboard.model.js");

let dashboardData = {};

async function loadDashboard() {
  logger(Date(), "INFO", "CACHE", "Dashboard caching started");
  const documentId = process.env.DOCUMENTID;
  dashboardData = await Dashboard.findById(documentId);
  logger(Date(), "INFO", "CACHE", "Dashboard caching ended");
}

async function fetchDashboardData() {
  return dashboardData;
}

async function updateDashboardCache(type, change) {
  switch (type) {
    case "insert":
      dashboardData.totalAlerts += 1;
      break;
    case "update":
      if (change.updateDescription.updatedFields.isopen === false) {
        const score = change.fullDocument.score;
        dashboardData.totalAlerts -= 1;
        dashboardData.resolved += 1;
        dashboardData[`${score}Alerts`] -= 1;
      }
      break;
    case "delete":
      dashboardData.totalAlerts -= 1;
      dashboardData.resolved += 1;
      break;
  }
}

module.exports = {
  fetchDashboardData,
  loadDashboard,
  updateDashboardCache,
};
