import "dotenv/config";
import bcrypt from "bcryptjs";

const password = process.env.OWNER_PASSWORD;

if (!password || password.length < 12) {
  console.error("OWNER_PASSWORD must contain at least 12 characters.");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);

console.log("Password hash generated successfully.");
console.log(hash);