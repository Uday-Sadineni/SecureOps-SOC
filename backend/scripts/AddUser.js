// terminal user adding -> manual kinda
// example =>
//   node { filename } name email password role gender shift
// add user to use Dashboard
//
// details needed to adduser :
//
// name: String,
// email: String,
// passwd: String,
// role: String,
// gender: String,
// shift: String,

const mongoose = require("mongoose");
const User = require("../models/user.model.js");
const bcrypt = require("bcrypt");
const name = process.argv[2];
const email = process.argv[3];
const password = process.argv[4];
const role = process.argv[5];
const gender = process.argv[6];
const shift = process.argv[7];
const { logger } = require("../services/logger.js");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "../.env"),
});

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

async function addUser(name, email, password, role, gender, shift) {
  const passwd = await bcrypt.hash(password, 12);
  try {
    await User.insertOne({ name, email, passwd, role, gender, shift });
    await logger(Date(), "INFO", "AUTH", `User added ${email}`);
  } catch (err) {
    console.log(err);
    await logger(Date(), "ERROR", "AUTH", `User tried adding ${email}`);
  } finally {
    await logger(Date(), "INFO", "AUTH", `new user add to db`);
  }
}
mangoDB();
addUser(name, email, password, role, gender, shift);
