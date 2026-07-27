const { z } = require("zod");

function logValidator(data) {
  const logSchema = z.object({
    ip: z.union([z.ipv4(), z.ipv6()]),
    type: z.enum([
      "login",
      "failedLogin",
      "successLogin",
      "reqs",
      "uniquePathReqs",
      "hit404Reqs",
      "userAgent",
      "uniqueHosts",
      "failedAttempts",
      "loginSuccess",
    ]),

    user: z.string().optional(),
    userAgent: z.string().optional(),
  });

  const result = logSchema.safeParse(data);
  return result;
}

function loginValidator(data) {
  const loginSchema = z.object({
    email: z.email(),
    password: z.string().min(8).max(100),
  });

  const result = loginSchema.safeParse(data);
  return result;
}

module.exports = {
  logValidator,
  loginValidator,
};
