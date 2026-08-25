import mongoose from "mongoose";

/**
 * CronSchedule — satu dokumen = satu jadwal pengiriman laporan otomatis per org.
 * Bisa ada lebih dari satu jadwal per org (misal: dua template flow berbeda).
 */
const cronScheduleSchema = new mongoose.Schema(
  {
    org: {
      type: String,
      required: true,
    },

    // Label/nama jadwal agar mudah diidentifikasi
    name: {
      type: String,
      required: true,
    },

    // Flow template IDs yang diikutkan dalam laporan (multi-template)
    flowTemplateIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "FlowAndPoint",
      },
    ],

    // Penerima email (array of { email, label? })
    recipients: [
      {
        email: { type: String, required: true },
        label: { type: String, default: "" },
      },
    ],

    /**
     * Ekspresi cron.
     * Contoh bawaan (Senin jam 07:00 WIB = 00:00 UTC): "0 0 * * 1"
     * Bisa diubah user melalui UI.
     */
    cronExpression: {
      type: String,
      required: true,
      default: "0 0 * * 1", // setiap Senin jam 00:00 UTC (07:00 WIB)
    },

    // Deskripsi human-readable jadwal, di-generate ulang saat save
    cronDescription: {
      type: String,
      default: "Setiap Senin jam 00:00 UTC",
    },

    // On/off toggle
    isActive: {
      type: Boolean,
      default: true,
    },

    // Waktu terakhir cron berhasil dieksekusi
    lastRunAt: {
      type: Date,
      default: null,
    },

    // Waktu terakhir cron gagal
    lastErrorAt: {
      type: Date,
      default: null,
    },

    // Pesan error terakhir
    lastErrorMessage: {
      type: String,
      default: null,
    },

    collectDataFrom: {
      type: String,
      enum: [
        "last_week",
        "last_month",
        "weekly",
        "monthly",
        "current month",
        "current week",
        "current day",
        "current year",
      ],
      default: "last_week",
    },

    // Siapa yang membuat/mengubah jadwal ini
    createdBy: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

const CronSchedule = mongoose.model("CronSchedule", cronScheduleSchema);
export default CronSchedule;
