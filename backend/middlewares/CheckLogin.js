const bcrypt = require("bcrypt");
const User = require("../models/user.model.js");
const mongoose = require("mongoose");
const { logger } = require("../services/logger.js");

async function CheckLogin(uname, password) {
  const user = await User.findOne({ email: uname });
  if (!user) {
    logger(Date(), "WARNING", "AUTH", `${uname} tired logging in`);
    return false;
  } else {
    const encrypted = user.passwd;
    const valid = await bcrypt.compare(password, encrypted);
    if (!valid) {
      logger(Date(), "WARNING", "AUTH", `${uname} tired logging in`);
      return false;
    } else {
      logger(Date(), "INFO", "AUTH", `${uname}  logged in`);
      return true;
    }
  }
}

module.exports = {
  CheckLogin,
};
