const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema({
  type: String,
  ip: String,
  score: String,
  isopen: Boolean,
  timestamp: Date,
  assignedTo: String,
  closedBy: String,
  timeEllipsed: Date,
  report: String,
});

const Alert = mongoose.model("Alert", alertSchema);

module.exports = Alert;
