import express from "express";
import bcrypt from "bcryptjs";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { v4 as uuid } from "uuid";
import { PDFDocument } from "pdf-lib";
import { PORT, CLIENT_ORIGIN, MAX_FILE_MB, PRICES } from "./config.js";
import sessionMiddleware from "./session.js";
import {
  saveJob,
  getJob,
  getAllJobs,
  updateJobStatus
} from "./jobRepository.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, "../uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const allowedExtensions = new Set([
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv",
  ".jpg", ".jpeg", ".png", ".webp"
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuid()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(ext)) {
      return cb(new Error("Unsupported file type. Upload PDF, Word, Excel, CSV or an image."));
    }
    cb(null, true);
  }
});

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
console.log("CORS CLIENT_ORIGIN:", CLIENT_ORIGIN);
app.use(cors({
  origin: CLIENT_ORIGIN.split(",").map(s => s.trim()),
  credentials: true
}));
app.use((req, res, next) => {
  console.log("Request Origin:", req.headers.origin);
  next();
});
app.use(express.json({ limit: "1mb" }));

app.use(sessionMiddleware);
// ==========================================
// OWNER AUTHENTICATION
// ==========================================

// Check whether owner is logged in
app.get("/api/admin/session", (req, res) => {
  res.json({
    authenticated: req.session?.isOwner === true
  });
});

// Owner login
app.post("/api/admin/login", async (req, res) => {
  try {
    const { password } = req.body;
    const storedHash = process.env.OWNER_PASSWORD_HASH;

    if (!storedHash) {
      console.error("OWNER_PASSWORD_HASH is missing.");
      return res.status(500).json({
        error: "Owner authentication is not configured."
      });
    }

    if (typeof password !== "string" || !password) {
      return res.status(400).json({
        error: "Please enter your password."
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      storedHash
    );

    if (!validPassword) {
      return res.status(401).json({
        error: "Incorrect password."
      });
    }

    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({
          error: "Could not create login session."
        });
      }

      req.session.isOwner = true;

      req.session.save((saveError) => {
        if (saveError) {
          return res.status(500).json({
            error: "Could not save login session."
          });
        }

        return res.json({
          message: "Owner login successful."
        });
      });
    });

  } catch (error) {
    console.error("Owner login error:", error.message);

    return res.status(500).json({
      error: "Login failed."
    });
  }
});

// Owner logout
app.post("/api/admin/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        error: "Could not logout."
      });
    }

    res.clearCookie("smart_xerox.sid");

    return res.json({
      message: "Logged out successfully."
    });
  });
});

// Protect all remaining owner dashboard APIs
function requireOwner(req, res, next) {
  if (req.session?.isOwner !== true) {
    return res.status(401).json({
      error: "Owner login required."
    });
  }

  next();
}

app.use("/api/admin", requireOwner);


app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "Smart Xerox API" }));
app.get("/api/config", (_req, res) => res.json({ prices: PRICES, currency: "INR" }));

app.post("/api/jobs", (req, res) => {
  upload.single("document")(req, res, async (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE"
        ? `File is too large. Maximum size is ${MAX_FILE_MB} MB.`
        : err.message || "Upload failed.";
      return res.status(400).json({ error: message });
    }

    if (!req.file) return res.status(400).json({ error: "Please choose a document." });

    try {
      const { colorMode, paperSize, sides, copies } = req.body;
      if (!["bw", "color"].includes(colorMode)) throw new Error("Choose B&W or Colour.");
      if (!["A4", "A3"].includes(paperSize)) throw new Error("Choose A4 or A3 paper.");
      if (!["single", "double"].includes(sides)) throw new Error("Choose single or double-sided printing.");

      const copyCount = Number(copies);
      if (!Number.isInteger(copyCount) || copyCount < 1 || copyCount > 500) {
        throw new Error("Copies must be between 1 and 500.");
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      let pageCount = null;
      if (ext === ".pdf") {
        const bytes = fs.readFileSync(req.file.path);
        const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
        pageCount = pdf.getPageCount();
      } else if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
        pageCount = 1;
      }

      const rate = PRICES[paperSize][colorMode];
      const estimatedSheets = pageCount === null
        ? null
        : Math.ceil(pageCount / (sides === "double" ? 2 : 1)) * copyCount;
      const estimatedPrice = estimatedSheets === null ? null : estimatedSheets * rate;

      const job = {
        id: uuid(),
        originalName: req.file.originalname,
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        colorMode, paperSize, sides, copies: copyCount,
        pageCount,
        estimatedSheets,
        estimatedPrice,
        currency: "INR",
        status: "uploaded",
        createdAt: new Date().toISOString()
      };
      await saveJob(job);


      return res.status(201).json({
        message: "Document uploaded successfully.",
        job: {
          id: job.id,
          originalName: job.originalName,
          pageCount: job.pageCount,
          estimatedSheets: job.estimatedSheets,
          estimatedPrice: job.estimatedPrice,
          currency: job.currency,
          status: job.status
        }
      });
    } catch (error) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: error.message || "Could not process this document." });
    }
  });
});
// Get one customer job from PostgreSQL
app.get("/api/jobs/:id", async (req, res) => {
  try {
    const job = await getJob(req.params.id);

    if (!job) {
      return res.status(404).json({
        error: "Job not found."
      });
    }

    return res.json({
      job: {
        id: job.id,
        originalName: job.originalName,
        status: job.status,
        pageCount: job.pageCount,
        estimatedPrice: job.estimatedPrice,
        createdAt: job.createdAt
      }
    });

  } catch (error) {
    console.error("Error fetching job:", error.message);

    return res.status(500).json({
      error: "Could not retrieve printing job."
    });
  }
});

// ==========================================
// OWNER DASHBOARD API
// ==========================================

// Get all customer jobs from PostgreSQL
app.get("/api/admin/jobs", async (_req, res) => {
  try {
    const allJobs = await getAllJobs();

    return res.json({
      total: allJobs.length,
      jobs: allJobs
    });

  } catch (error) {
    console.error("Error fetching jobs:", error.message);

    return res.status(500).json({
      error: "Could not retrieve printing jobs."
    });
  }
});
// Update job status in PostgreSQL
app.patch("/api/admin/jobs/:id/status", async (req, res) => {
  try {
    const allowedStatuses = [
      "accepted",
      "rejected",
      "printing",
      "completed"
    ];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: "Invalid job status."
      });
    }

    const existingJob = await getJob(req.params.id);

    if (!existingJob) {
      return res.status(404).json({
        error: "Job not found."
      });
    }

    if (
      existingJob.status === "rejected" ||
      existingJob.status === "completed"
    ) {
      return res.status(400).json({
        error: "This job is already closed."
      });
    }

    const updatedJob = await updateJobStatus(
      req.params.id,
      status
    );

    if (!updatedJob) {
      return res.status(409).json({
        error: "Job status changed. Please refresh and try again."
      });
    }

    return res.json({
      message: "Job status updated successfully.",
      job: updatedJob
    });

  } catch (error) {
    console.error("Error updating job status:", error.message);

    return res.status(500).json({
      error: "Could not update job status."
    });
  }
});

// Download customer document using PostgreSQL
app.get("/api/admin/jobs/:id/download", async (req, res) => {
  try {
    const job = await getJob(req.params.id);

    if (!job) {
      return res.status(404).json({
        error: "Job not found."
      });
    }

    const filePath = path.join(uploadDir, job.storedName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        error: "Document file not found."
      });
    }

    return res.download(filePath, job.originalName, (error) => {
      if (error) {
        console.error("Document download failed:", error.message);

        if (!res.headersSent) {
          res.status(500).json({
            error: "Could not download document."
          });
        }
      }
    });

  } catch (error) {
    console.error("Error retrieving document:", error.message);

    return res.status(500).json({
      error: "Could not retrieve document."
    });
  }
});


app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Unexpected server error." });
});

app.listen(PORT, () => console.log(`Smart Xerox API running at http://localhost:${PORT}`));
