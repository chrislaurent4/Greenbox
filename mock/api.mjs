// Local API simulator. All data is fictional and resets on restart.
import { createServer } from "node:http";
import { randomBytes, createHmac } from "node:crypto";
const secret = randomBytes(32);
const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const issued = new Map();
function issue() {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const body =
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({ sub: "42", exp, jti: randomBytes(12).toString("hex") });
  const token =
    body + "." + createHmac("sha256", secret).update(body).digest("base64url");
  issued.set("Bearer " + token, exp * 1000);
  return token;
}
const date = (days) =>
  new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
let frequency = "weekly";
const products = [
  "Carottes fanes",
  "Poires Conférence",
  "Tomates grappe",
  "Brocoli",
].map((name, i) => ({ id: i + 1, name }));
const orders = [89.9, 92.5, 89.9, 85, 90.2].map((total, i) => ({
  id: 501 - i,
  date: date(-3 - i * 7),
  total,
  items: 12 - i,
  status: "delivered",
}));
createServer(async (req, res) => {
  const send = (status, data = {}) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  try {
    let raw = "";
    for await (const part of req) {
      raw += part;
      if (raw.length > 4096) return send(413);
    }
    const input = JSON.parse(raw || "{}");
    const path = req.url;
    if (
      process.env.GB_TEST === "1" &&
      path === "/test/expire" &&
      req.method === "POST" &&
      process.env.DEMO_PASSWORD &&
      input.password === process.env.DEMO_PASSWORD
    ) {
      issued.clear();
      return send(200);
    }
    if (path === "/login" && req.method === "POST") {
      if (
        !process.env.DEMO_PASSWORD ||
        input.email !== "demo@example.test" ||
        input.password !== process.env.DEMO_PASSWORD
      )
        return send(401);
      return send(200, { userId: 42, token: issue() });
    }
    if (path === "/api/products") return send(200, products);
    if (!(issued.get(req.headers.authorization) > Date.now())) return send(401);
    if (path === "/api/subscriptions/42/frequency" && req.method === "PATCH") {
      if (process.env.GB_TEST && input.frequency === "biweekly")
        return send(500);
      if (!["weekly", "biweekly", "monthly"].includes(input.frequency))
        return send(400);
      frequency = input.frequency;
      return send(200, { frequency });
    }
    if (req.method !== "GET") return send(405);
    if (path === "/api/subscriptions/42")
      return send(200, {
        id: 128,
        userId: 42,
        plan: "Panier Famille Bio",
        frequency,
        nextDelivery: date(4),
        status: "active",
        monthlyPrice: 89.9,
        pausedUntil: null,
      });
    if (path === "/api/orders/42?limit=5") return send(200, orders);
    send(404);
  } catch {
    send(400);
  }
}).listen(process.env.GB_TEST ? 4057 : 4056, process.env.HOST || "127.0.0.1");
