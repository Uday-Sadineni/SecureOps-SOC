const mongoose = require("mongoose");

const dashboardSchema = new mongoose.Schema({
  totalAlerts: Number,
  criticalAlerts: Number,
  highAlerts: Number,
  mediumAlerts: Number,
  lowAlerts: Number,
  resolved: Number,
  inProgress: Number,
  avgResponse: Number,
});

const Dashboard = mongoose.model("Dashboard", dashboardSchema);

module.exports = Dashboard;
