import { Router } from "express";
import CronSchedule from "../models/CronSchedule.model.js";
import FlowAndPoint from "../models/FlowAndPoint.model.js";
import FlowInstance from "../models/FlowInstance.model.js";
import { organizationService } from "../utils/organizationService.js";
import { createOrgTransporter } from "../utils/smtpTransport.js";
import ExcelJS from "exceljs";
import { indonesianTime } from "./flowInstance.route.js";

const router = Router();

// ─── helpers (sama persis dengan download-detail-table-column) ────────────────

const idToStr = (id) => (typeof id === "string" ? id : String(id));

function normalizeTableRows(tableData, keys) {
  if (!Array.isArray(tableData)) return [];
  const cols = Array.isArray(keys) ? keys : [];
  return tableData.map((row) => {
    if (Array.isArray(row)) {
      const obj = {};
      cols.forEach((k, i) => {
        obj[k] = row[i] !== undefined ? row[i] : "";
      });
      return obj;
    }
    if (row && typeof row === "object") {
      const rowKeys = Object.keys(row);
      const hasAnyKey = cols.some((k) =>
        Object.prototype.hasOwnProperty.call(row, k),
      );
      if (hasAnyKey) {
        const obj = {};
        cols.forEach((k) => {
          obj[k] = row[k] !== undefined ? row[k] : "";
        });
        return obj;
      }
      if (rowKeys.length === 1) {
        const val = row[rowKeys[0]];
        if (Array.isArray(val)) {
          const obj = {};
          cols.forEach((k, i) => {
            obj[k] = val[i] !== undefined ? val[i] : "";
          });
          return obj;
        }
        const obj = {};
        cols.forEach((k, i) => {
          obj[k] = i === 0 ? val : "";
        });
        return obj;
      }
      const obj = {};
      cols.forEach((k) => {
        const foundKey =
          rowKeys.find((rk) => rk === k) ||
          rowKeys.find((rk) =>
            rk.toString().toLowerCase().includes(k.toString().toLowerCase()),
          ) ||
          null;
        obj[k] = foundKey ? row[foundKey] : "";
      });
      return obj;
    }
    const fallback = {};
    cols.forEach((k, i) => {
      fallback[k] = i === 0 ? row : "";
    });
    return fallback;
  });
}

function filterImageColumnsFromTable(tableData, keys = [], keysType = []) {
  if (!Array.isArray(tableData)) return [];
  const normalized = normalizeTableRows(tableData, keys);
  return normalized.map((row) => {
    const filtered = {};
    keys.forEach((key, idx) => {
      const kt = Array.isArray(keysType) ? keysType[idx] : undefined;
      const value = row[key];
      if (kt === "image") {
        filtered[key] =
          typeof value === "string" && value.startsWith("http") ? value : "";
      } else {
        if (value === undefined || value === null) filtered[key] = "";
        else if (typeof value === "object")
          filtered[key] = JSON.stringify(value);
        else filtered[key] = String(value);
      }
    });
    return filtered;
  });
}

function formatValue(tipe, val, keys = [], keysType = []) {
  if (val === undefined || val === null) return "";
  if (tipe === "date") {
    try {
      return new Date(val).toLocaleDateString("id-ID");
    } catch {
      return String(val);
    }
  }
  if (tipe === "table") {
    const filtered = filterImageColumnsFromTable(val, keys, keysType);
    if (!Array.isArray(filtered) || filtered.length === 0) return [];
    return filtered;
  }
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

/**
 * Generate Excel buffer untuk satu flowTemplate, rentang tanggal tertentu.
 * Format identik dengan /download-detail-table-column.
 */
async function generateExcelBuffer(flowTemplate, instances) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Laporan Mingguan");

  const metaColumns = [
    { header: "Template", key: "meta_flowTemplate", width: 24 },
    { header: "Template Desc", key: "meta_desc", width: 30 },
    { header: "Judul Kunjungan", key: "meta_instanceTitle", width: 24 },
    { header: "Customer", key: "meta_customer", width: 24 },
    { header: "Clock In Coords", key: "meta_coordsClockIn", width: 24 },
    { header: "Clock Out Coords", key: "meta_coordsClockOut", width: 24 },
    { header: "Clock In Time", key: "meta_timeClockIn", width: 24 },
    { header: "Clock Out Time", key: "meta_timeClockOut", width: 24 },
    { header: "Clock In Photo", key: "meta_faceClockIn", width: 24 },
    { header: "Clock Out Photo", key: "meta_faceClockOut", width: 24 },
    { header: "Note Clock In", key: "meta_noteClockIn", width: 24 },
    { header: "Note Clock Out", key: "meta_noteClockOut", width: 24 },
    { header: "Status Clock In", key: "meta_statusClockIn", width: 20 },
    { header: "Status Clock Out", key: "meta_statusClockOut", width: 20 },
    { header: "Vendor", key: "meta_vendor", width: 24 },
    { header: "Global Index", key: "meta_globalIndex", width: 18 },
    { header: "Nama Sales", key: "meta_requestedBy", width: 20 },
    { header: "Waktu Dibuat", key: "meta_createdAt", width: 18 },
    { header: "Status Kunjungan", key: "meta_overallStatus", width: 16 },
    { header: "Tahap Approval", key: "meta_currentStatusIndex", width: 12 },
  ];

  const columns = [...metaColumns];
  const tableInputs = [];

  for (const reqInput of flowTemplate.request || []) {
    const inputId = idToStr(reqInput._id);
    if (reqInput.tipe === "table") {
      tableInputs.push({
        idStr: inputId,
        title: reqInput.title || `req_${inputId}`,
        keys: Array.isArray(reqInput.table?.keys) ? reqInput.table.keys : [],
        keysType: Array.isArray(reqInput.table?.keysType)
          ? reqInput.table.keysType
          : [],
        source: "request",
      });
    } else {
      columns.push({
        header: reqInput.title || `req_${inputId}`,
        key: `req_${inputId}`,
        width: 24,
      });
    }
  }

  for (let i = 0; i < (flowTemplate.status || []).length; i++) {
    const stTpl = flowTemplate.status[i];
    columns.push({ header: stTpl.title, key: `st_${i}_title`, width: 24 });
    columns.push({
      header: `Authorized for ${stTpl.title}`,
      key: `st_${i}_authorized`,
      width: 30,
    });
    for (const req of stTpl.requirements || []) {
      const rId = idToStr(req._id);
      if (req.tipe === "table") {
        tableInputs.push({
          idStr: rId,
          title: req.title || `st_${i}_req_${rId}`,
          keys: Array.isArray(req.table?.keys) ? req.table.keys : [],
          keysType: Array.isArray(req.table?.keysType)
            ? req.table.keysType
            : [],
          source: "status",
          statusIndex: i,
        });
      } else {
        columns.push({
          header: req.title || `st_${i}_req_${rId}`,
          key: `st_${i}_req_${rId}`,
          width: 24,
        });
      }
    }
  }

  const prefixTables = tableInputs.length > 1;
  tableInputs.forEach((t) => {
    const prefix = prefixTables ? `${t.title} | ` : "";
    t.keys.forEach((colName, ci) => {
      const colKey = `tbl_${t.idStr}_${ci}`;
      columns.push({ header: `${prefix}${colName}`, key: colKey, width: 22 });
      if (!t._colMap) t._colMap = [];
      t._colMap.push({ colName, colKey, ci });
    });
  });

  worksheet.columns = columns;
  worksheet.getRow(1).font = { bold: true };
  worksheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "2cd451" },
  };

  for (const inst of instances) {
    const baseMeta = {
      meta_flowTemplate: flowTemplate.title,
      meta_desc: flowTemplate.desc,
      meta_instanceTitle: inst.instanceTitle,
      meta_customer: inst.customer?.Name || "",
      meta_coordsClockIn: inst.coordsClockIn?.coordinates
        ? `[${inst.coordsClockIn.coordinates[0]}, ${inst.coordsClockIn.coordinates[1]}]`
        : "",
      meta_coordsClockOut: inst.coordsClockOut?.coordinates
        ? `[${inst.coordsClockOut.coordinates[0]}, ${inst.coordsClockOut.coordinates[1]}]`
        : "",
      meta_timeClockIn: inst.timeClockIn
        ? indonesianTime(inst.timeClockIn)
        : "",
      meta_timeClockOut: inst.timeClockOut
        ? indonesianTime(inst.timeClockOut)
        : "",
      meta_faceClockIn: inst.faceClockIn || "",
      meta_faceClockOut: inst.faceClockOut || "",
      meta_noteClockIn: inst.noteClockIn || "",
      meta_noteClockOut: inst.noteClockOut || "",
      meta_statusClockIn: inst.statusClockIn || "",
      meta_statusClockOut: inst.statusClockOut || "",
      meta_vendor: inst.vendor?.name || "",
      meta_globalIndex: inst.globalIndex,
      meta_requestedBy: inst.requestedBy?.username || "",
      meta_createdAt: new Date(inst.createdAt).toLocaleDateString("id-ID"),
      meta_overallStatus: inst.overallStatus,
      meta_currentStatusIndex:
        inst.currentStatusIndex + 1 + "/" + inst.statuses.length,
    };

    for (const reqInput of flowTemplate.request || []) {
      if (reqInput.tipe === "table") continue;
      const inputIdStr = idToStr(reqInput._id);
      const rawVal = inst.requestData?.[inputIdStr];
      baseMeta[`req_${inputIdStr}`] = formatValue(
        reqInput.tipe,
        rawVal,
        reqInput.table?.keys,
        reqInput.table?.keysType,
      );
    }

    for (let i = 0; i < (flowTemplate.status || []).length; i++) {
      const stTpl = flowTemplate.status[i];
      const stInst = inst.statuses?.[i] || {};
      baseMeta[`st_${i}_title`] = stTpl.title;
      baseMeta[`st_${i}_authorized`] = (stTpl.authorized || [])
        .map((u) => u?.username)
        .filter(Boolean)
        .join(", ");
      for (const req of stTpl.requirements || []) {
        if (req.tipe === "table") continue;
        const rIdStr = idToStr(req._id);
        const rawVal = stInst?.requirementsData?.[rIdStr];
        baseMeta[`st_${i}_req_${rIdStr}`] = formatValue(
          req.tipe,
          rawVal,
          req.table?.keys,
          req.table?.keysType,
        );
      }
    }

    const tableRowsPerInput = tableInputs.map((t) => {
      let rawVal;
      if (t.source === "request") rawVal = inst.requestData?.[t.idStr];
      else if (t.source === "status")
        rawVal = inst.statuses?.[t.statusIndex]?.requirementsData?.[t.idStr];
      return filterImageColumnsFromTable(rawVal || [], t.keys, t.keysType);
    });

    const maxRows = Math.max(
      1,
      ...tableRowsPerInput.map((r) => (Array.isArray(r) ? r.length : 0)),
    );

    for (let ri = 0; ri < maxRows; ri++) {
      const rowObj = {};
      if (ri === 0) {
        Object.assign(rowObj, baseMeta);
      } else {
        for (const m of metaColumns) rowObj[m.key] = "";
      }
      for (let ti = 0; ti < tableInputs.length; ti++) {
        const t = tableInputs[ti];
        const rows = tableRowsPerInput[ti] || [];
        const currentRow = rows[ri] || {};
        (t._colMap || []).forEach(({ colName, colKey }) => {
          rowObj[colKey] = currentRow[colName] ?? "";
        });
      }
      worksheet.addRow(rowObj);
    }
  }

  return workbook.xlsx.writeBuffer();
}

// ─── CRUD routes ──────────────────────────────────────────────────────────────

// GET semua jadwal milik org
router.get("/", async (req, res) => {
  try {
    const schedules = await CronSchedule.find({ org: req.user.org })
      .populate("flowTemplateIds", "title desc")
      .sort({ createdAt: -1 });
    return res.json({ data: schedules });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// GET satu jadwal by ID
router.get("/:id", async (req, res) => {
  try {
    const schedule = await CronSchedule.findOne({
      _id: req.params.id,
      org: req.user.org,
    }).populate("flowTemplateIds", "title desc");
    if (!schedule)
      return res.status(404).json({ message: "Jadwal tidak ditemukan" });
    return res.json({ data: schedule });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// POST buat jadwal baru
router.post("/", async (req, res) => {
  const {
    name,
    flowTemplateIds,
    recipients,
    cronExpression,
    cronDescription,
    isActive,
    collectDataFrom,
  } = req.body;

  if (
    !name ||
    !flowTemplateIds?.length ||
    !recipients?.length ||
    !cronExpression
  ) {
    return res.status(400).json({
      message:
        "name, flowTemplateIds, recipients, dan cronExpression wajib diisi.",
    });
  }

  try {
    const schedule = await CronSchedule.create({
      org: req.user.org,
      name,
      flowTemplateIds,
      recipients,
      cronExpression,
      cronDescription: cronDescription || cronExpression,
      isActive: isActive !== undefined ? isActive : true,
      collectDataFrom,
      createdBy: req.user.username || req.user._id,
    });

    // Reload cron jobs di runtime
    await reloadCronJobs();

    return res
      .status(201)
      .json({ message: "Jadwal berhasil dibuat", data: schedule });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// PUT update jadwal
router.put("/:id", async (req, res) => {
  const {
    name,
    flowTemplateIds,
    recipients,
    cronExpression,
    cronDescription,
    isActive,
    collectDataFrom,
  } = req.body;

  try {
    const schedule = await CronSchedule.findOneAndUpdate(
      { _id: req.params.id, org: req.user.org },
      {
        name,
        flowTemplateIds,
        recipients,
        cronExpression,
        cronDescription,
        isActive,
        collectDataFrom,
      },
      { new: true, runValidators: true },
    );
    if (!schedule)
      return res.status(404).json({ message: "Jadwal tidak ditemukan" });

    await reloadCronJobs();

    return res.json({ message: "Jadwal berhasil diupdate", data: schedule });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// DELETE jadwal
router.delete("/:id", async (req, res) => {
  try {
    const schedule = await CronSchedule.findOneAndDelete({
      _id: req.params.id,
      org: req.user.org,
    });
    if (!schedule)
      return res.status(404).json({ message: "Jadwal tidak ditemukan" });

    await reloadCronJobs();

    return res.json({ message: "Jadwal berhasil dihapus" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// POST trigger manual (kirim sekarang, data sesuai periode collectDataFrom)
router.post("/:id/trigger", async (req, res) => {
  try {
    const schedule = await CronSchedule.findOne({
      _id: req.params.id,
      org: req.user.org,
    });
    if (!schedule)
      return res.status(404).json({ message: "Jadwal tidak ditemukan" });

    const result = await executeSchedule(schedule);

    return res.json({
      message: result.success
        ? `Berhasil mengirim ke ${result.recipientCount} penerima`
        : `Gagal: ${result.error}`,
      success: result.success,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// ─── Core execution logic ─────────────────────────────────────────────────────

/**
 * Rentang data laporan berdasarkan collectDataFrom pada schedule.
 * Method 1: last_week / weekly / current week -> Rangkuman 7 hari minggu lalu (Senin s/d Minggu)
 * Method 2: last_month / monthly / current month -> Rangkuman 1 bulan lalu (Tgl 1 s/d Akhir Bulan lalu)
 */
function getReportDateRange(schedule) {
  const collectDataFrom = schedule.collectDataFrom || "last_week";
  const now = new Date();
  let startDate, endDate;
  let periodLabel = "";

  if (
    collectDataFrom === "last_week" ||
    collectDataFrom === "weekly" ||
    collectDataFrom === "current week"
  ) {
    // 1. Minggu Lalu (Senin - Minggu yang telah selesai)
    const diffToLastSunday = now.getDay() === 0 ? 7 : now.getDay();

    endDate = new Date(now);
    endDate.setDate(now.getDate() - diffToLastSunday);
    endDate.setHours(23, 59, 59, 999);

    startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);

    periodLabel = "Rangkuman Minggu Lalu (Senin - Minggu)";
  } else if (
    collectDataFrom === "last_month" ||
    collectDataFrom === "monthly" ||
    collectDataFrom === "current month"
  ) {
    // 2. Bulan Lalu (Tanggal 1 s/d Akhir Bulan lalu)
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    periodLabel = "Rangkuman Bulan Lalu";
  } else if (collectDataFrom === "current day") {
    startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
    periodLabel = "Rangkuman Hari Ini";
  } else if (collectDataFrom === "current year") {
    startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);
    periodLabel = "Rangkuman Tahun Ini";
  } else {
    // Fallback: Minggu Lalu
    const diffToLastSunday = now.getDay() === 0 ? 7 : now.getDay();
    endDate = new Date(now);
    endDate.setDate(now.getDate() - diffToLastSunday);
    endDate.setHours(23, 59, 59, 999);

    startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    periodLabel = "Rangkuman Minggu Lalu";
  }

  return { startDate, endDate, collectDataFrom, periodLabel };
}

/**
 * Jalankan satu CronSchedule: generate Excel per flow template, kirim email ke semua recipient.
 */
export async function executeSchedule(schedule) {
  try {
    const org = await organizationService.getSmtpConfig(schedule.org);
    if (!org) throw new Error(`Organization ${schedule.org} tidak ditemukan`);

    const { startDate, endDate, collectDataFrom, periodLabel } =
      getReportDateRange(schedule);

    const rangeLabel = `${startDate.toLocaleDateString("id-ID")}_${endDate.toLocaleDateString("id-ID")}`;

    // Generate Excel per template
    const attachments = [];

    for (const templateId of schedule.flowTemplateIds) {
      const flowTemplate = await FlowAndPoint.findOne({
        _id: templateId,
        org: schedule.org,
      })
        .populate({ path: "request", model: "Input" })
        .populate({ path: "status.requirements", model: "Input" })
        .populate({
          path: "status.authorized",
          model: "UserRefrensi",
          select: "_id username",
        })
        .lean();

      if (!flowTemplate) continue;

      const instances = await FlowInstance.find({
        flowTemplate: templateId,
        org: schedule.org,
        createdAt: { $gte: startDate, $lte: endDate },
      })
        .populate("requestedBy", "username")
        .populate("customer", "Name")
        .populate("vendor")
        .lean();

      if (!instances.length) continue;

      const buffer = await generateExcelBuffer(flowTemplate, instances);
      const safeName = (flowTemplate.title || String(templateId)).replace(
        /[^a-zA-Z0-9\-_]/g,
        "_",
      );
      attachments.push({
        filename: `laporan_${safeName}_${rangeLabel}.xlsx`,
        content: Buffer.from(buffer),
      });
    }

    if (!attachments.length) {
      // Update status tetap (tidak ada data)
      await CronSchedule.findByIdAndUpdate(schedule._id, {
        lastRunAt: new Date(),
        lastErrorMessage: `Tidak ada data untuk periode ${periodLabel} (${startDate.toLocaleDateString("id-ID")} - ${endDate.toLocaleDateString("id-ID")})`,
      });
      return { success: true, recipientCount: 0, note: "Tidak ada data" };
    }

    // Kirim ke semua recipients
    const toList = schedule.recipients.map((r) => r.email).join(", ");
    const subject = `[Laporan Otomatis] ${schedule.name} — ${startDate.toLocaleDateString("id-ID")} s/d ${endDate.toLocaleDateString("id-ID")}`;
    const html = `
      <div style="font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #333;">
        <h2 style="color: #2563eb;">📊 Laporan Otomatis: ${schedule.name}</h2>
        <p>Halo,</p>
        <p>Berikut ini adalah laporan otomatis yang dikirim untuk jadwal <strong>${schedule.name}</strong>.</p>
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 14px 18px; border-radius: 10px; margin: 16px 0;">
          <p style="margin: 0 0 6px 0; font-weight: bold; color: #0f172a;">📌 Informasi Periode Laporan:</p>
          <ul style="margin: 0; padding-left: 20px; color: #334155;">
            <li><strong>Tipe Periode:</strong> ${periodLabel}</li>
            <li><strong>Rentang Tanggal:</strong> ${startDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} s/d ${endDate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</li>
          </ul>
        </div>
        <p>File Excel terlampir dalam email ini:</p>
        <ul>${attachments.map((a) => `<li><strong>${a.filename}</strong></li>`).join("")}</ul>
        <p style="margin-top: 24px; color: #94a3b8; font-size: 12px;">Pesan ini dikirim secara otomatis oleh sistem S-BIT.</p>
      </div>
    `;

    const transporter = createOrgTransporter(org, schedule.org);

    await transporter.sendMail({
      from: org.EMAIL_USER,
      to: toList,
      subject,
      html,
      attachments,
    });

    await CronSchedule.findByIdAndUpdate(schedule._id, {
      lastRunAt: new Date(),
      lastErrorAt: null,
      lastErrorMessage: null,
    });

    return { success: true, recipientCount: schedule.recipients.length };
  } catch (err) {
    console.error(`[CronSchedule] Error executing ${schedule._id}:`, err);
    await CronSchedule.findByIdAndUpdate(schedule._id, {
      lastErrorAt: new Date(),
      lastErrorMessage: String(err?.message || err),
    });
    return { success: false, error: String(err?.message || err) };
  }
}

// ─── Runtime cron manager ─────────────────────────────────────────────────────

import cron from "node-cron";

const activeTasks = new Map(); // scheduleId (string) => cron.Task

export async function initializeCronSchedules() {
  try {
    const schedules = await CronSchedule.find({ isActive: true });
    console.log(
      `[CronSchedule] Initializing ${schedules.length} active schedules...`,
    );
    for (const schedule of schedules) {
      startTask(schedule);
    }
  } catch (err) {
    console.error("[CronSchedule] Failed to initialize:", err);
  }
}

function startTask(schedule) {
  const id = String(schedule._id);

  // Stop existing task jika ada
  if (activeTasks.has(id)) {
    activeTasks.get(id).stop();
    activeTasks.delete(id);
  }

  if (!cron.validate(schedule.cronExpression)) {
    console.warn(
      `[CronSchedule] Invalid cron expression for ${id}: ${schedule.cronExpression}`,
    );
    return;
  }

  const task = cron.schedule(schedule.cronExpression, async () => {
    const fresh = await CronSchedule.findById(id);
    if (!fresh?.isActive) return;
    console.log(`[CronSchedule] Running: ${fresh.name} (${id})`);
    await executeSchedule(fresh);
  });

  activeTasks.set(id, task);
  console.log(
    `[CronSchedule] Registered: ${schedule.name} — "${schedule.cronExpression}"`,
  );
}

export async function reloadCronJobs() {
  // Stop semua
  for (const [, task] of activeTasks) task.stop();
  activeTasks.clear();
  // Re-init dari DB
  await initializeCronSchedules();
}

export default router;
