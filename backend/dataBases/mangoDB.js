const mongoose = require("mongoose");
const { logger } = require("../services/logger.js");
require("dotenv").config();

const url = process.env.MONGO_URL;

async function mangoDB() {
  await mongoose
    .connect(url)
    .then(() => {
      logger(Date(), "INFO", "DATABASE", "mongodb connected");
    })
    .catch((err) => {
      console.error("error in mongodb", err);
      logger(Date(), "ERROR", "DATABASE", "mongodb not connected");
    });
}

module.exports = {
  mangoDB,
};
