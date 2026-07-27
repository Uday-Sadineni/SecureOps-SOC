let io;

function setIO(server) {
  try {
    io = server;
  } catch (err) {
    console.log("error in socket service file");
  }
}

function getIO() {
  return io;
}

module.exports = {
  getIO,
  setIO,
  io,
};
