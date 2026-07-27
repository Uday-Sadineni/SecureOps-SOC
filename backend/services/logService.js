const socketService = require("./socketService.js");

async function updateLogs(data) {
  // logs are not saved for now
  // only alerts does
  // parse data into what we need
  // do not send whole data
  try {
    const io = socketService.getIO();
    if (io) {
      await io.emit("new-log", data);
    }
  } catch (err) {
    console.log("[ERROR]  startup error in logService");
  }
}

module.exports = {
  updateLogs,
};
