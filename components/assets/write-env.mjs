import { randomBytes } from "crypto";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

const root = process.cwd();
mkdirSync(path.join(root, "data"), { recursive: true });
mkdirSync(path.join(root, "storage", "private"), { recursive: true });
mkdirSync(path.join(root, "storage", "uploads"), { recursive: true });

const secret = randomBytes(32).toString("hex");
const password = randomBytes(12).toString("base64url");
const database = "file:" + path.join(root, "data", "app.db").replace(/\\/g, "/");
const env = [
  `DATABASE_URL="${database}"`,
  `AUTH_SECRET="${secret}"`,
  `NEXT_PUBLIC_SITE_URL="http://localhost:3000"`,
  `ADMIN_EMAIL="admin@studio.local"`,
  `ADMIN_PASSWORD="${password}"`,
  `PAYMENT_INTENT_MINUTES="30"`,
  "",
].join("\n");

writeFileSync(path.join(root, ".env"), env);
writeFileSync(path.join(root, "data", "admin-password.txt"), `admin@studio.local\n${password}\n`);
console.log(password);
