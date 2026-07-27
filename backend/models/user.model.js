const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  passwd: String,
  role: String,
  gender: String,
  shift: String,
  critical: Number,
  high: Number,
  medium: Number,
  low: Number,
  true: Number,
  false: Number,
});

const User = mongoose.model("User", userSchema);

module.exports = User;
