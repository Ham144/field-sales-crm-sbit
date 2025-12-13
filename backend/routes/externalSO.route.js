import express from "express";
import axios from "axios";
import vendorAutoCreate from "../utils/vendorAutoCreate.js";

const router = express.Router();

// Forward semua request ke SO
router.all("/*", async (req, res) => {
  try {
    const path = req.originalUrl.replace(/^\/so\/api/, "/api");

    // Kirim ke backend SO pakai axios
    const response = await axios({
      method: req.method,
      url: `${
        process.env.NODE_ENV == "production"
          ? process.env.MIDCSI_BASE_URL_PROD
          : process.env.MIDCSI_BASE_URL_DEV
      }${path}`,
      headers: {
        ...req.headers,
        host: undefined, // jangan kirim header host
      },
      data: req.body, // body ikut diteruskan
      validateStatus: () => true, // biar error juga tetap diterusin
    });

    // Ambil token dari body level atas (bukan di data.data)
    const refresh_token = response?.data?.refresh_token;
    const access_token = response?.data?.access_token;

    // Check if this is logout request
    const isLogout =
      req.method === "DELETE" && req.originalUrl.includes("/logout");
    const isLoginSuccess =
      (req.originalUrl.includes("/login") ||
        req.originalUrl.includes("/2fa-complete") ||
        req.originalUrl.includes("/whatsapp-complete")) &&
      response.status < 299;

    //tambah service tambahan untuk register vendor nya jika berhasil
    if (isLoginSuccess && response?.data?.userInfo) {
      await vendorAutoCreate(response.data.userInfo);
    }

    if (isLogout) {
      // HAPUS COOKIE SAAT LOGOUT - OPSI HARUS SAMA PERSIS DENGAN SAAT SET
      res.clearCookie("refresh_token", {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        path: "/",
      });
      res.clearCookie("access_token", {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        path: "/",
      });
    } else {
      // Set cookie hanya jika token valid string (bukan null/undefined)
      if (typeof refresh_token === "string" && refresh_token.trim() !== "") {
        res.cookie("refresh_token", refresh_token, {
          httpOnly: true,
          secure: true,
          sameSite: "None",
          path: "/",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });
      }
      if (typeof access_token === "string" && access_token.trim() !== "") {
        res.cookie("access_token", access_token, {
          httpOnly: true,
          secure: true,
          sameSite: "None",
          path: "/",
          maxAge: 5 * 60 * 1000,
        });
      }
    }

    // Terusin status dan data ke FE
    return res.status(response.status).json(response.data);
  } catch (error) {
    console.error("SO proxy error:", error.message);
    return res
      .status(500)
      .json({ message: "Gagal terhubung ke Backend Source of Truth (midcsi)" });
  }
});

export default router;
