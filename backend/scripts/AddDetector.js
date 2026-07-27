// example =>
//   node { filename }
// add detectors to db and management
// change detectors data
// change : remove or edit if needed
//
// *** imp ***
// do not push duplicated detectors
// errors:
//       1. do not push multiple times to db -> may create duplications
//       2. change data when pushing detectors when needed
//       3. can also push one detector dont worry

const mongoose = require("mongoose");
const Detector = require("../models/detector.model.js");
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

async function addDetector() {
  try {
    const detectors = [
      {
        no: 1,
        name: "Automation Tool Detector",
        lastEdited: new Date(),
        lastEditedBy: "Admin",
        canEdit: "Admin",
        isActive: true,
        rules: {
          detectHydra: true,
          detectNmap: true,
          detectNikto: true,
          detectNuclei: true,
          detectFfuf: true,
          detectGobuster: true,
        },
      },
      {
        no: 2,
        name: "Brute Force Detector",
        lastEdited: new Date(),
        lastEditedBy: "Admin",
        canEdit: "Admin",
        isActive: true,
        rules: {
          login: 15,
          failedLogin: 10,
          successLogin: 1,
        },
      },
      {
        no: 3,
        name: "Credentials Fuzzing Detector",
        lastEdited: new Date(),
        lastEditedBy: "Admin",
        canEdit: "Admin",
        isActive: true,
        rules: {
          failedAttempts: 10,
          loginSuccess: 1,
        },
      },
      {
        no: 4,
        name: "Subdomain Enumeration Detector",
        lastEdited: new Date(),
        lastEditedBy: "Admin",
        canEdit: "Admin",
        isActive: true,
        rules: {
          uniqueHosts: 10,
        },
      },
      {
        no: 5,
        name: "Web Enumeration Detector",
        lastEdited: new Date(),
        lastEditedBy: "Admin",
        canEdit: "Admin",
        isActive: true,
        rules: {
          uniquePathReqs: 15,
          hit404: 10,
        },
      },
    ];

    await Detector.insertMany(detectors);
    logger(Date(), "INFO", "DETECTORS", "Detectors pushed to DB");
  } catch (err) {
    logger(Date(), "WARNING", "DETECTORS", "Adding detectors to DB failed");
  } finally {
    logger(Date(), "INFO", "DETECTORS", "Process is being terminated");
  }
}

mangoDB();
addDetector();
