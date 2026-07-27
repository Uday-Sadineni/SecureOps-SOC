const Alert = require("../models/alert.model.js");
const { updateDashboard } = require("./dashboardService.js");
const { getIO } = require("./socketService.js");
const { logger } = require("../services/logger.js");

async function updateData(data) {
  try {
    await Alert.insertMany(
      data.map((alert) => ({
        type: alert.type,
        ip: alert.ip,
        score: alert.risk,
        isopen: alert.isopen,
        timestamp: new Date(),
      })),
    );
  } catch (err) {
    await logger(Date(), "ERROR", "SERVICES", "Alert service failed");
  }
}

async function getData() {
  const dataToSend = await Alert.find({ isopen: true });
  return dataToSend;
}

async function updateLogs(id, isClosed, assignTo, report, userClosed) {
  try {
    if (assignTo === "me") {
      await Alert.findByIdAndUpdate(id, {
        isopen: !isClosed,
        assignedTo: userClosed,
        closedBy: isClosed ? userClosed : null,
        timeEllipsed: Date(),
        report: report,
      });
    } else if (assignTo === "l2") {
      await Alert.findByIdAndUpdate(id, {
        isopen: !isClosed,
        assignedTo: "L2 Group",
        closedBy: isClosed ? userClosed : null,
        timeEllipsed: Date(),
        report: report,
      });
    } else {
      await Alert.findByIdAndUpdate(id, {
        isopen: !isClosed,
        assignedTo: "Admin",
        closedBy: isClosed ? userClosed : null,
        timeEllipsed: Date(),
        report: report,
      });
    }
    await logger(Date(), "INFO", "ALERTS", `Alert ${id} closed`);
  } catch (err) {
    console.log(err);
    await logger(
      Date(),
      "ERROR",
      "SERVICES",
      "Alert service failed to Update log",
    );
  }
}

const changeStream = Alert.watch([], {
  fullDocument: "updateLookup",
});

changeStream.on("change", (change) => {
  updateDashboard(change);
  const io = getIO();
  io.emit("new-alert", change.fullDocument);
});

module.exports = {
  updateData,
  getData,
  updateLogs,
  changeStream,
};
