import { externalGetUserInfo } from "../utils/userServices.js";

const authorize = async (req, res, next) => {
  try {
    // Check if userId is present from previous middleware (e.g., authenticate)
    const userInfo = await externalGetUserInfo(req, res);
    console.log(userInfo);
    if (!userInfo) {
      return res.status(401).json({
        success: false,
        message:
          "Akses tidak sah. Gagal mendapatkan data user dari source of truth.",
      });
    }

    // Opsional: Validasi role jika hanya pemilik/owner yang boleh lihat
    if (userInfo.description !== "IT" && userInfo.role !== "supertenant") {
      return res.status(401).json({
        success: false,
        message: "Akses ditolak. Hanya owner yang bisa melihat semua akun.",
      });
    }

    req.user = userInfo;
    next();
  } catch (error) {
    // For unexpected errors, pass to the global error handling middleware
    console.error("Authorization error:", error); // Log the error for debugging
    next(error); // Pass the error to the next middleware (global error handler)
  }
};

export default authorize;
