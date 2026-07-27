const mongoose = require("mongoose");

const detectorSchema = new mongoose.Schema({
  no: Number,
  name: String,
  lastEdited: Date,
  lastEditedBy: String,
  canEdit: String,
  isActive: Boolean,
  rules: mongoose.Schema.Types.Mixed,
  report: String,
});

const Detector = mongoose.model("Detector", detectorSchema);

module.exports = Detector;
