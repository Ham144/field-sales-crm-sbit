import { Router } from "express";
import nodemailer from "nodemailer";
import authenticate from "../middlewares/authenticate.js";
import { organizationService } from "../utils/organizationService.js";

const router = Router();

// GET /api/config/all
router.get("/all", authenticate, async (req, res) => {
  try {
    const org = await organizationService.findById(req.user.org);
    if (!org) return res.status(404).json({ message: "Organisasi tidak ditemukan" });
    return res.json({ data: org });
  } catch (err) {
    console.error("Get config error:", err);
    return res.status(500).json({ message: "Gagal mengambil konfigurasi" });
  }
});

// PUT /api/config/all
router.put("/all", authenticate, async (req, res) => {
  try {
    const result = await organizationService.updateConfig(req.user.org, req.body);
    return res.json({ message: "Konfigurasi berhasil diperbarui", data: result });
  } catch (err) {
    console.error("Update config error:", err);
    return res.status(500).json({ 
      message: err.message || "Gagal memperbarui konfigurasi",
      error: err 
    });
  }
});

// POST /api/config/smtp/test
router.post("/smtp/test", authenticate, async (req, res) => {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASS, recipient } = req.body;

  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS || !recipient) {
    return res.status(400).json({ message: "Konfigurasi SMTP dan recipient wajib diisi." });
  }

  try {
    const transportOptions = {
      host: EMAIL_HOST,
      port: parseInt(EMAIL_PORT),
      secure: EMAIL_SECURE === "true" || EMAIL_SECURE === true,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
      connectionTimeout: 10000,
      family: 4,
    };

    const transporter = nodemailer.createTransport(transportOptions);

    const mailOptions = {
      from: EMAIL_USER,
      to: recipient,
      subject: "Test Koneksi SMTP - CSI",
      html: `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2 style="color: #28a745;">✅ Koneksi Berhasil!</h2>
          <p>Halo,</p>
          <p>Email ini dikirim untuk memverifikasi pengaturan SMTP Anda pada sistem <strong>CSI Flow Management</strong>.</p>
          <p>Jika Anda menerima email ini, berarti konfigurasi SMTP Anda sudah benar dan siap digunakan untuk fitur otomatisasi laporan.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #777;">Email ini dikirim secara otomatis. Mohon jangan membalas.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return res.json({ message: "Email test berhasil dikirim!" });
  } catch (error) {
    console.error("SMTP Test Error:", error);
    return res.status(500).json({ 
      message: "Gagal mengirim email test. Periksa kembali host, port, dan kredensial Anda.",
      error: error.message 
    });
  }
});

// Mock for getAllConfig and updateAllConfig if they are supposed to be local
// But based on user's current setup, they are likely proxied.
// However, since the proxy is giving 404, we might need to handle them or fix the proxy.

export default router;
