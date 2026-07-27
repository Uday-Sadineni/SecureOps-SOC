const redis = require("../dataBases/redisDB");
const router = require("./router");

// updates redis logs

async function updateRedis(data) {
  await redis.updateData(data);
}

// fetching summary + sending to router

async function fetchSummary(data) {
  const ip = data.ip;
  const summary = await redis.getData(ip);
  router.route(data, summary);
}

async function normalizer(data) {
  await updateRedis(data);
  await fetchSummary(data);
}

module.exports = {
  normalizer,
};
