import cron from "node-cron";
import axios from "axios";
import FlowInstance from "../models/FlowInstance.model.js";
import Agenda from "../models/Agenda.model.js";
import { userService } from "../utils/userServices.js";
import fs from "fs";
import path from "path";
//testing
import { connectDB } from "../utils/connectDB.js";
import "dotenv/config";
import phoneFormating from "../utils/phoneFormating.js";

// Fungsi untuk generate CSV data kunjungan SMD
const generateSMDSummaryCSV = async () => {
  const today = new Date();
  const startOfDay = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const endOfDay = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1
  );

  // Get all SMD users (role SMD atau description mengandung SMD)
  // Karena userService tidak ada findMany, kita gunakan cara lain
  const allUsers = await userService.findByOrganization(
    process.env.DEFAULT_ORG_ID || "688828ded953f48ff0fa7cba"
  );
  const smdUsers = allUsers.filter(
    (user) =>
      user.role === "SMD" ||
      (user.description && user.description.toLowerCase().includes("smd"))
  );

  // Get agenda targets for today
  const agendaTargets = await Agenda.find({
    tanggal: {
      $gte: startOfDay,
      $lt: endOfDay,
    },
  });

  // Get completed visits for today
  const completedVisits = await FlowInstance.find({
    createdAt: {
      $gte: startOfDay,
      $lt: endOfDay,
    },
    isRequestFinished: true,
  });

  // Group agenda by assigned user
  const agendaByUser = {};
  agendaTargets.forEach((agenda) => {
    agenda.assignedUser?.forEach((userId) => {
      if (!agendaByUser[userId]) {
        agendaByUser[userId] = [];
      }
      agendaByUser[userId].push(agenda);
    });
  });

  // Group visits by user
  const visitsByUser = {};
  completedVisits.forEach((visit) => {
    const userId = visit.requestedBy._id;
    if (!visitsByUser[userId]) {
      visitsByUser[userId] = [];
    }
    visitsByUser[userId].push(visit);
  });

  // Generate CSV content
  const csvHeaders = [
    "Nama SMD",
    "Tanggal",
    "Clock In Pertama",
    "Clock Out Terakhir",
    "Target Kunjungan",
    "Kunjungan Tercapai",
    "Produk SO (ItemNo:Qty)",
    "Total Qty SO",
  ];

  const csvRows = [csvHeaders.join(",")];

  smdUsers.forEach((user) => {
    const userId = user._id.toString();
    const userVisits = visitsByUser[userId] || [];
    const userAgendas = agendaByUser[userId] || [];

    // Calculate SO products and qty
    let soProducts = [];
    let totalSoQty = 0;

    userVisits.forEach((visit) => {
      // Extract SO data from putOrder
      Object.keys(visit.requestData || {}).forEach((key) => {
        const data = visit.requestData[key];
        if (data && data.tableData && Array.isArray(data.tableData)) {
          data.tableData.forEach((row) => {
            if (row.values && row.values[0] && row.values[3]) {
              const itemNo = row.values[0];
              const qty = parseInt(row.values[3]) || 0;
              soProducts.push(`${itemNo}:${qty}`);
              totalSoQty += qty;
            }
          });
        }
      });
    });

    // Get first clock in and last clock out
    const clockIns = userVisits
      .filter((v) => v.timeClockIn)
      .map((v) => new Date(v.timeClockIn))
      .sort((a, b) => a - b);

    const clockOuts = userVisits
      .filter((v) => v.timeClockOut)
      .map((v) => new Date(v.timeClockOut))
      .sort((a, b) => b - a);

    const firstClockIn = clockIns[0]
      ? clockIns[0].toLocaleTimeString("id-ID")
      : "-";
    const lastClockOut = clockOuts[0]
      ? clockOuts[0].toLocaleTimeString("id-ID")
      : "-";

    const row = [
      user.username,
      today.toLocaleDateString("id-ID"),
      firstClockIn,
      lastClockOut,
      userAgendas.length,
      userVisits.length,
      soProducts.join("; ") || "-",
      totalSoQty,
    ];

    // Escape CSV values
    const escapedRow = row.map((value) => {
      const str = String(value || "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    });

    csvRows.push(escapedRow.join(","));
  });

  return csvRows.join("\n");
};

// Fungsi untuk mengirim CSV ke WhatsApp
const sendCSVToWhatsApp = async (csvContent, phoneNumber) => {
  try {
    // Create temporary CSV file
    const tempDir = path.join(process.cwd(), "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const fileName = `summary-kunjungan-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    const filePath = path.join(tempDir, fileName);

    fs.writeFileSync(filePath, csvContent, "utf8");

    // Send file via WhatsApp
    const response = await axios.post(
      "http://192.168.169.12:5678/webhook/1831e326-b4da-4e97-8fc4-156d2ffe6930",
      {
        phone: phoneNumber,
        message: `📊 Rangkuman Target Kunjungan SMD - ${new Date().toLocaleDateString(
          "id-ID"
        )}\n\nFile terlampir berisi:\n• Data clock-in/out setiap SMD\n• Target vs kunjungan tercapai\n• Produk SO dan qty yang dihasilkan`,
        purpose: "send-file-by-wa",
        filePath: filePath,
        fileName: fileName,
      },
      {
        headers: {
          "x-api-key": process.env.WA_OTP_API_KEY_N8N,
        },
      }
    );

    // Clean up temporary file
    fs.unlinkSync(filePath);

    return response.status === 200;
  } catch (error) {
    return false;
  }
};

// Cron job untuk mengirim summary harian setiap jam 18:00
cron.schedule("0 18 * * *", async () => {
  try {
    await connectDB();
    const csvContent = await generateSMDSummaryCSV();

    // Kirim ke owner/manager (sesuaikan dengan nomor yang diinginkan)
    const ownerPhone = "6281234567890"; // Ganti dengan nomor owner yang sebenarnya
    await sendCSVToWhatsApp(csvContent, ownerPhone);

    console.log("Summary CSV berhasil dikirim ke WhatsApp");
  } catch (error) {
    console.error("Error sending summary CSV:", error);
  }
});

// Fungsi untuk testing manual
const sendSummaryNow = async () => {
  try {
    await connectDB();
    const csvContent = await generateSMDSummaryCSV();

    // Kirim ke nomor yang diinginkan untuk testing
    const testPhone = "083854026650"; // Ganti dengan nomor testing
    const success = await sendCSVToWhatsApp(
      csvContent,
      phoneFormating(testPhone)
    );

    if (success) {
      console.log("✅ Summary CSV berhasil dikirim ke WhatsApp");
    } else {
      console.log("❌ Gagal mengirim summary CSV");
    }

    return success;
  } catch (error) {
    console.error("Error in sendSummaryNow:", error);
    return false;
  }
};

// Export functions untuk digunakan di tempat lain
export { generateSMDSummaryCSV, sendCSVToWhatsApp, sendSummaryNow };

// Uncomment untuk testing manual
sendSummaryNow();
