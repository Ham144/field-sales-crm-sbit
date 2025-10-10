import { Router } from "express";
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

export default router;
