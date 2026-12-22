import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";
const secret = () => randomBytes(32).toString("hex");
const password = secret();
const template = readFileSync(".env.example", "utf8");
try {
  writeFileSync(
    ".env",
    template
      .replace("CHANGE_ME", password)
      .replace("CHANGE_ME", password)
      .replace("CHANGE_ME", secret())
      .replace("CHANGE_ME", secret().slice(0, 16)),
    { flag: "wx", mode: 0o600 },
  );
} catch (e) {
  if (e.code !== "EEXIST") throw e;
  console.log("Existing .env kept.");
}
console.log(
  "Local demo only · demo@example.test ·",
  parse(readFileSync(".env")).DEMO_PASSWORD ?? "not configured",
);
