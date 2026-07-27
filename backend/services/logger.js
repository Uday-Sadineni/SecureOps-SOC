const { updateLogs } = require("./logService.js");

async function logger(time, level, category, message) {
  const data = {
    time: time,
    logTitle: level,
    logComment: message,
    managed: category,
  };
  console.log(
    `[${data.logTitle}]             ${data.managed}            ${data.logComment}`,
  );
  await updateLogs(data);
}

module.exports = { logger };
