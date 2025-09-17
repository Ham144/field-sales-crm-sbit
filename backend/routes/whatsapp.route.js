import { Router } from "express";

import sendWa from "../utils/whatsappUtil.js";
import phoneFormating from "../utils/phoneFormating.js";

const router = Router();

router.post("/test", async (req, res) => {
  const { phone } = req.body;

  const phoneFormatted = phoneFormating(phone);

  try {
    const isSuccess = await sendWa({
      phone: phoneFormatted,
      message: "success-200 :D",
    });
    if (!isSuccess) {
      return res.status(400).json({
        message: "Nomor Whatsapp salah atau tidak ditemukan",
      });
    }
    return res.json({
      message: "Testing complete 200",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
});

export default router;
