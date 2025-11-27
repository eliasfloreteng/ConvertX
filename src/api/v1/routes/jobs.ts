import { mkdir } from "node:fs/promises";
import path from "node:path";
import { rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { Elysia, t } from "elysia";
import sanitize from "sanitize-filename";
import * as tar from "tar";
import { outputDir, uploadsDir } from "../../..";
import { handleConvert } from "../../../converters/main";
import db from "../../../db/db";
import { Filename, Jobs, User } from "../../../db/types";
import { normalizeFiletype } from "../../../helpers/normalizeFiletype";
import { apiKeyAuth } from "../middleware/apiKeyAuth";

export const jobs = new Elysia({ prefix: "/jobs" })
  .use(apiKeyAuth)
  .post(
    "/",
    async ({ body, user }: any) => {
      const { files, targetFormat, converter } = body;

      if (!files || files.length === 0) {
        throw new Error("No files provided");
      }

      // Generate jobId
      const jobId = randomUUID();

      // Create job in database
      db.query(
        "INSERT INTO jobs (id, user_id, date_created, status, num_files) VALUES (?, ?, ?, ?, ?)",
      ).run(jobId, user.id, new Date().toISOString(), "pending", files.length);

      // Create upload directory
      const userUploadsDir = `${uploadsDir}${user.id}/${jobId}/`;
      const userOutputDir = `${outputDir}${user.id}/${jobId}/`;

      await mkdir(userUploadsDir, { recursive: true });
      await mkdir(userOutputDir, { recursive: true });

      // Save files
      const fileNames: string[] = [];
      for (const file of files) {
        const sanitizedName = sanitize(file.name);
        await Bun.write(`${userUploadsDir}${sanitizedName}`, file);
        fileNames.push(sanitizedName);
      }

      // Normalize target format
      const convertTo = normalizeFiletype(targetFormat);

      // Start conversion in background
      handleConvert(fileNames, userUploadsDir, userOutputDir, convertTo, converter || "", jobId)
        .then(() => {
          db.query("UPDATE jobs SET status = 'completed' WHERE id = ?").run(jobId);
        })
        .catch((error) => {
          console.error("Error in conversion process:", error);
          db.query("UPDATE jobs SET status = 'failed' WHERE id = ?").run(jobId);
        });

      return {
        jobId,
        status: "pending",
        numFiles: files.length,
        createdAt: new Date().toISOString(),
      };
    },
    {
      body: t.Object({
        files: t.Files(),
        targetFormat: t.String(),
        converter: t.Optional(t.String()),
      }),
    },
  )
  .get("/:jobId", async ({ params, user }: any) => {
    const job = db
      .query("SELECT * FROM jobs WHERE id = ? AND user_id = ?")
      .as(Jobs)
      .get(params.jobId, user.id);

    if (!job) {
      throw new Error("Job not found");
    }

    const files = db
      .query("SELECT * FROM file_names WHERE job_id = ?")
      .as(Filename)
      .all(params.jobId);

    const completedFiles = files.filter((f) => f.status === "Done").length;

    return {
      jobId: job.id.toString(),
      status: job.status,
      numFiles: job.num_files,
      completedFiles,
      createdAt: job.date_created,
      files: files.map((f) => ({
        id: f.id,
        inputName: f.file_name,
        outputName: f.output_file_name,
        status: f.status,
        downloadUrl: `/api/v1/jobs/${params.jobId}/files/${f.id}`,
      })),
    };
  })
  .get("/:jobId/files/:fileId", async ({ params, user, set }: any) => {
    // Verify job ownership
    const job = db
      .query("SELECT * FROM jobs WHERE id = ? AND user_id = ?")
      .as(Jobs)
      .get(params.jobId, user.id);

    if (!job) {
      throw new Error("Job not found");
    }

    // Get file info
    const file = db
      .query("SELECT * FROM file_names WHERE id = ? AND job_id = ?")
      .as(Filename)
      .get(params.fileId, params.jobId);

    if (!file) {
      throw new Error("File not found");
    }

    const filePath = `${outputDir}${user.id}/${params.jobId}/${file.output_file_name}`;

    set.headers["Content-Disposition"] = `attachment; filename="${file.output_file_name}"`;

    return Bun.file(filePath);
  })
  .get("/:jobId/archive", async ({ params, user, set }: any) => {
    // Verify job ownership
    const job = db
      .query("SELECT * FROM jobs WHERE id = ? AND user_id = ?")
      .as(Jobs)
      .get(params.jobId, user.id);

    if (!job) {
      throw new Error("Job not found");
    }

    const outputPath = `${outputDir}${user.id}/${params.jobId}`;
    const outputTar = path.join(outputPath, `converted_files_${params.jobId}.tar`);

    await tar.create(
      {
        file: outputTar,
        cwd: outputPath,
        filter: (path) => {
          return !path.match(".*\\.tar");
        },
      },
      ["."],
    );

    set.headers["Content-Disposition"] = `attachment; filename="converted_files_${params.jobId}.tar"`;

    return Bun.file(outputTar);
  })
  .delete("/:jobId", async ({ params, user }: any) => {
    // Verify job ownership
    const job = db
      .query("SELECT * FROM jobs WHERE id = ? AND user_id = ?")
      .as(Jobs)
      .get(params.jobId, user.id);

    if (!job) {
      throw new Error("Job not found");
    }

    // Delete files
    rmSync(`${outputDir}${user.id}/${params.jobId}`, {
      recursive: true,
      force: true,
    });
    rmSync(`${uploadsDir}${user.id}/${params.jobId}`, {
      recursive: true,
      force: true,
    });

    // Delete from database
    db.query("DELETE FROM file_names WHERE job_id = ?").run(params.jobId);
    db.query("DELETE FROM jobs WHERE id = ?").run(params.jobId);

    return { success: true };
  })
  .get("/", async ({ query, user }: any) => {
    const limit = Math.min(Number(query.limit) || 50, 100);
    const offset = Number(query.offset) || 0;
    const statusFilter = query.status;

    let sqlQuery = "SELECT * FROM jobs WHERE user_id = ?";
    const params: any[] = [user.id];

    if (statusFilter) {
      sqlQuery += " AND status = ?";
      params.push(statusFilter);
    }

    sqlQuery += " ORDER BY date_created DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    const jobs = db.query(sqlQuery).as(Jobs).all(...params);

    const totalQuery = statusFilter
      ? "SELECT COUNT(*) as count FROM jobs WHERE user_id = ? AND status = ?"
      : "SELECT COUNT(*) as count FROM jobs WHERE user_id = ?";

    const totalParams = statusFilter ? [user.id, statusFilter] : [user.id];
    const total = (db.query(totalQuery).get(...totalParams) as { count: number }).count;

    return {
      jobs: jobs.map((job) => ({
        jobId: job.id.toString(),
        status: job.status,
        numFiles: job.num_files,
        createdAt: job.date_created,
      })),
      total,
      limit,
      offset,
    };
  });
