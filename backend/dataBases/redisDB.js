const { connect } = require("mongoose");
const { createClient } = require("redis");
const { logger } = require("../services/logger.js");
const client = createClient();

async function connectDB() {
  try {
    await client.connect();
    await logger(Date(), "INFO", "DATABASE", "redis connected");
  } catch (err) {
    console.log("error in redis db", err);
    await logger(Date(), "ERROR", "DATABASE", "redis not connected");
  }
}
connectDB();
async function updateData(data) {
  const ip = data.ip;

  const key = `ip:${ip}`;
  const ttl = await client.ttl(key);
  if (ttl === -1) {
    await client.expire(key, 300);
  }

  const user = data.user;
  const type = data.type;
  switch (type) {
    case "login":
      await client.hIncrBy(`ip:${ip}`, "login", 1);
      break;
    case "failedLogin":
      await client.hIncrBy(`ip:${ip}`, "failedLogin", 1);
      break;
    case "successLogin":
      await client.hIncrBy(`ip:${ip}`, "successLogin", 1);
      break;
    case "reqs":
      await client.hIncrBy(`ip:${ip}`, "reqs", 1);
      break;
    case "uniquePathReqs":
      await client.hIncrBy(`ip:${ip}`, "uniquePathReqs", 1);
      break;
    case "hit404Reqs":
      await client.hIncrBy(`ip:${ip}`, "hit404Reqs", 1);
      break;
    case "userAgent":
      await client.hSet(`ip:${ip}`, "userAgent", data.userAgent);
      break;
    case "uniqueHosts":
      await client.hIncrBy(`ip:${ip}`, "uniqueHosts", 1);
      break;
    case "failedAttempts":
      await client.hIncrBy(`user:${user}`, "failedAttempts", 1);
      break;
    case "loginSuccess":
      await client.hIncrBy(`user:${user}`, "loginSuccess", 1);
      break;
  }
}

async function getData(ip) {
  const data = await client.hGetAll(`ip:${ip}`);

  return data;
}

module.exports = {
  updateData,
  getData,
  client,
};
