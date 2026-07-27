const User = require("../models/user.model.js");
const Alert = require("../models/alert.model.js");

async function getProfile(email) {
  const profile = await User.findOne({ email: email });
  const alertsClosed = await Alert.find({ closedBy: profile.email }).limit(5);
  return { profile, logs: alertsClosed };
}

module.exports = {
  getProfile,
};
