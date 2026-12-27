import dotenv from "dotenv";
dotenv.config();

export const PORT = Number(process.env.PORT || 5000);
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
export const MAX_FILE_MB = Number(process.env.MAX_FILE_MB || 50);

// Demo shop rates in INR. Change these to the actual shop rates.
export const PRICES = {
  A4: { bw: 2, color: 10 },
  A3: { bw: 4, color: 20 }
};
