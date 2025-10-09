import { Router } from "express";
import {
  generateSMDSummaryCSV,
  sendCSVToWhatsApp,
} from "../cron-jobs/sending-summary-today.js";
import { connectDB } from "../utils/connectDB.js";
import FlowInstance from "../models/FlowInstance.model.js";
import makeCsvSummary from "../utils/makeCsvSummary.js";

const router = Router();

// Route untuk testing manual pengiriman summary CSV
router.post("/send-csv-summary", async (req, res) => {
  try {
    const isSuccess = await makeCsvSummary();
    if(isSuccess){
      return res.json({
        success: true,
        message: "Summary CSV berhasil dikirim",
        data: {
          timestamp: new Date().toISOString(),
        },
      });
    }
    else{
      return res.json({
        success: false,
        message: "Summary CSV gagal dikirim",
        data: {
          timestamp: new Date().toISOString(),
        },
      });
    }
  } catch (error) {
    console.error("Error in send-csv-summary:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengirim summary CSV",
      error: error.message,
    });
  }
});

// Route untuk mendapatkan preview CSV tanpa mengirim
router.get("/preview-csv", async (req, res) => {
  try {
    await connectDB();
    const csvContent = await generateSMDSummaryCSV();

    return res.json({
      success: true,
      message: "Preview CSV berhasil dibuat",
      data: {
        csvContent,
        timestamp: new Date().toISOString(),
        csvLength: csvContent.length,
      },
    });
  } catch (error) {
    console.error("Error in preview-csv:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat membuat preview CSV",
      error: error.message,
    });
  }
});

export default router;
