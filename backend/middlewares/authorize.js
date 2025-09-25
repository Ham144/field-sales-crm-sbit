import axios from "axios";

const authorize = async (req, res, next) => {
  try {
    // Check if userId is present from previous middleware (e.g., authenticate)
    if (!req?.user._id) {
      return res.status(401).json({
        success: false,
        message: "Akses tidak sah. User ID tidak ditemukan.",
      });
    }

    //ambil data user dari source of truth  external
    const response = await axios({
      method: "GET",
      url: `${process.env.MIDCSI_BASE_URL}/api/auth/getUserInfo`,
      headers: {
        ...req.headers,
        host: undefined, // jangan kirim header host
      },
      data: req.body, // body ikut diteruskan
      validateStatus: () => true, // biar error juga tetap diterusin
    });

    if (response.status > 299) {
      return res.status(response.status).json(response.data);
    }
    const { userInfo } = response?.data;

    // Opsional: Validasi role jika hanya pemilik/owner yang boleh lihat
    if (req.user.role !== "owner" && userDB.role !== "supertenant") {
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
