// server components
const http = require("http");
const express = require("express");
const app = express();
const server = http.createServer(app);
const { Server } = require("socket.io");
const path = require("path");
const { getIO } = require("./services/socketService.js");

// cache
const { loadDetectors } = require("./cache/detectors.cache.js");
const { loadDashboard } = require("./cache/dashboard.cache.js");

//auth components
const cors = require("cors");
const session = require("express-session");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const { RedisStore } = require("connect-redis");

// middlewares
const { CheckLogin } = require("./middlewares/CheckLogin.js");
const { logValidator } = require("./middlewares/validator.js");
const { loginValidator } = require("./middlewares/validator.js");

// services
const { getDashboard } = require("./services/dashboardService");
const { getData } = require("./services/alertService");
const { updateLogs } = require("./services/alertService.js");
const { setIO } = require("./services/socketService.js");
const { logger } = require("./services/logger.js");
const { getProfile } = require("./services/profileService.js");
const { getDetectorInfo } = require("./services/managementService.js");
const { updateDetectorsData } = require("./services/managementService.js");
const { changeStream } = require("./services/alertService.js");
const { dashboardStream } = require("./services/dashboardService.js");

// databases
const Normalizer = require("./Engine/Normalizer");
const { mangoDB } = require("./dataBases/mangoDB");
const mongoose = require("mongoose");
const { client } = require("./dataBases/redisDB");

// cors -- not needed for now -- migrated to single server
//
// app.use(
//   cors({
//     origin: "http://localhost:5173",
//     credentials: true,
//   }),
// );

// web sockets

const io = new Server(
  server,
  // -- migrated to single server
  // , {
  // cors: {
  //   origin: "http://localhost:5173",
  //   credentials: true,
  // },
  // }
);

async function startServer() {
  await mangoDB();
  server.listen(3000, "0.0.0.0", () => {});
  await logger(Date(), "INFO", "SERVER", "Server is running");
  await setIO(io);
  await loadDetectors();
  await loadDashboard();
}

app.use(express.json());
startServer();
process.on("SIGINT", stopServer);

// serve react build comps
app.use(express.static(path.join(__dirname, "../frontend/dist")));

// auth and sessions

const sessions = session({
  store: new RedisStore({
    client: client,
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    maxAge: 3600000,
  },
});

const loginLimiter = rateLimit({
  windowMs: 3 * 60 * 1000,
  max: 3,
  skip: (req) => req.method === "OPTIONS",
  standardHeaders: true,
  handler: async (req, res) => {
    await logger(Date(), "ALERT", "AUTH", `Rate limit exceeded from ${req.ip}`);
    res.status(429).json({
      error: "Too many attempts, ativity logged",
    });
  },
});

// io auth
//

async function ioAuthCheck(socket, next) {
  const client = socket.request.session.user;
  if (!client) {
    logger(Date(), "WARNING", "AUTH", `io auth failed for user ${client}`);
    return next(new Error("Unauthorized"));
  }
  next();
}

io.use((socket, next) => {
  sessions(socket.request, {}, next);
});

io.use(ioAuthCheck);
app.use(sessions);
app.use(helmet());

// auth functions

function auth(req, res, next) {
  if (!req.session.user) {
    logger(Date(), "WARNING", "AUTH", `login failed user ${req.session.user}`);
    return res.sendStatus(401);
  }
  logger(Date(), "INFO", "AUTH", `${req.session.user} logged in`);
  next();
}

function auth2(req, res, next) {
  if (!req.session.user) {
    logger(Date(), "WARNING", "AUTH", `login failed user ${req.session.user}`);
    return res.sendStatus(401);
  }
  next();
}

// socs online

function emitSOCCount() {
  getIO().emit("socClients", {
    count: getIO().engine.clientsCount,
  });
}

io.on("connection", (socket) => {
  emitSOCCount();

  socket.on("disconnect", emitSOCCount);
});

//  all routes

// get routes

app.get("/pre-fetch-dashboard", auth, async (req, res) => {
  const data = await getDashboard();
  res.send(data);
});

app.get("/pre-fetch-logs", auth, async (req, res) => {
  const data = await getData();
  res.send(data);
});

app.get("/ping", auth2, (req, res) => {
  res.send(true);
});

app.get("/api/profile", auth, async (req, res) => {
  const profile = await getProfile(req.session.user);
  res.send(profile);
});

app.get("/api/detectordata", auth, async (req, res) => {
  const data = await getDetectorInfo();
  res.send(data);
});

// post method
//
app.post("/logs", async (req, res) => {
  const safeData = logValidator(req.body);
  if (!safeData.success) {
    return res.status(400).json({
      error: "invalid logs",
    });
  }
  await Normalizer.normalizer(safeData.data);
  res.send("okay");
});

app.post("/api/login", loginLimiter, async (req, res) => {
  const safeLoginData = await loginValidator(req.body);
  if (!safeLoginData.success) {
    return res.status(400).json({
      error: "Invalid input",
    });
  }
  const { email, password } = safeLoginData.data;
  const isAuthorized = await CheckLogin(email, password);
  if (!isAuthorized) {
    return res.sendStatus(401);
  }
  req.session.user = email;
  res.json({
    message: "Login Done!",
  });
});

app.post("/api/me", (req, res) => {
  if (!req.session.user) {
    return res.sendStatus(401);
  }

  res.send({
    user: req.session.user,
  });
});

app.post("/api/update/alert", auth, async (req, res) => {
  const userClosed = req.session.user;
  const { id, isClosed, assignTo, report } = req.body;
  await updateLogs(id, isClosed, assignTo, report, userClosed);
  res.json({ message: "Updated successfully" });
});

app.post("/api/update/detector", auth, async (req, res) => {
  const { id, isActive, report } = req.body;
  await updateDetectorsData(id, isActive, report);
  res.send("updating");
});

// all other routes to index.html
app.get("/*splat", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
});

// terminating the server

async function stopServer() {
  try {
    await io.close();
    await logger(Date(), "INFO", "WEBSOCKETS", "Gracefully shutting down...");
    await changeStream.close();
    await dashboardStream.close();
    await mongoose.connection.close();
    await logger(Date(), "INFO", "DATABASE", "Gracefully shutting down...");
    await client.quit();
    await logger(Date(), "INFO", "DATABASE", "Gracefully shutting down...");
    server.close(() => {
      logger(Date(), "INFO", "SERVER", "Gracefully shutting down...");
      process.exit(0);
    });
  } catch (err) {
    await logger(
      Date(),
      "ERROR",
      "SHUTDOWN",
      `Error in shutting down: ${err.stack || err}`,
    );
    process.exit(1);
  }
}
