import pool from "./db.js";

// Convert a PostgreSQL row into the format used by your frontend.
function formatJob(row) {
  return {
    id: row.id,
    originalName: row.original_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    colorMode: row.color_mode,
    paperSize: row.paper_size,
    sides: row.sides,
    copies: row.copies,
    pageCount: row.page_count,
    estimatedSheets: row.estimated_sheets,
    estimatedPrice:
      row.estimated_price === null
        ? null
        : Number(row.estimated_price),
    currency: row.currency,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at?.toISOString()
  };
}

// Save a new printing job.
export async function saveJob(job) {
  const result = await pool.query(
    `INSERT INTO print_jobs_v2 (
      id, original_name, stored_name, mime_type,
      size_bytes, color_mode, paper_size, sides,
      copies, page_count, estimated_sheets,
      estimated_price, currency, status, created_at
    )
    VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9, $10,
      $11, $12, $13, $14, $15
    )
    RETURNING *`,
    [
      job.id,
      job.originalName,
      job.storedName,
      job.mimeType,
      job.sizeBytes,
      job.colorMode,
      job.paperSize,
      job.sides,
      job.copies,
      job.pageCount,
      job.estimatedSheets,
      job.estimatedPrice,
      job.currency,
      job.status,
      job.createdAt
    ]
  );

  return formatJob(result.rows[0]);
}

// Get a printing job by ID.
export async function getJob(id) {
  const result = await pool.query(
    "SELECT * FROM print_jobs_v2 WHERE id = $1",
    [id]
  );

  return result.rows[0]
    ? formatJob(result.rows[0])
    : null;
}

// Get all printing jobs.
export async function getAllJobs() {
  const result = await pool.query(
    "SELECT * FROM print_jobs_v2 ORDER BY created_at DESC"
  );

  return result.rows.map(formatJob);
}

// Update printing status.
export async function updateJobStatus(id, status) {
  const result = await pool.query(
    `UPDATE print_jobs_v2
     SET status = $2,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND status NOT IN ('rejected', 'completed')
     RETURNING *`,
    [id, status]
  );

  return result.rows[0]
    ? formatJob(result.rows[0])
    : null;
}