import axios from "axios";
import { BASE_URL, NODE_ENV } from "./constant";

const axiosInstance = axios.create({
  withCredentials: true,
  baseURL: `${BASE_URL}`,
});

// Tambahkan counter untuk mencegah infinite loop
let redirectCount = 0;
const MAX_REDIRECTS = 3;

// Request interceptor berdasarkan mode
axiosInstance.interceptors.request.use(
  (config) => {
    // Mode production: Hanya gunakan cookie, tidak perlu localStorage
    if (NODE_ENV === "production") {
      return config;
    }

    // Mode mobile/development: Gunakan localStorage sebagai fallback
    if (NODE_ENV === "mobile" || NODE_ENV === "development") {
      const token = localStorage.getItem("authToken");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        // Hanya log untuk debugging, bukan setiap request
        if (config.url.includes("/getUserInfo")) {
          console.log("🔑 Token dari localStorage ditambahkan ke getUserInfo");
        }
      }
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

//interceptor ini untuk menangani error 401 dari authenticate, karena getUserInfo dari  levelWrapper.jsx hanya dipanggil jika fullreload atau berada di /login untuk mengurangi beban server, karena authenticate cukup terpercaya dengan deode token di middleware tanpa hit database. jika tidak ada interceptor ini, maka kita masih bisa navigasi kemana mana walau token sudah tidak berlaku atau terhapus karena levelWrapper hanya mengecek userInfo di store, jika tidak ada barulah ia akan refetch getUSerInfo seperti misalnya fullreload
axiosInstance.interceptors.response.use(
  (response) => {
    // Reset redirect counter jika login berhasil
    if (response.config.url.includes("/login")) {
      redirectCount = 0;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Tangani jika ada respons error
    if (error.response) {
      // Jika status adalah 401 UNAUTHORIZED
      if (error.response.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true; // Tandai request ini sudah dicoba

        console.log("🚨 401 Unauthorized:", {
          url: originalRequest.url,
          message: error.response.data?.message || error.message,
        });

        // Hapus token dari localStorage juga (hanya untuk mode mobile/development)
        if (NODE_ENV === "mobile" || NODE_ENV === "development") {
          localStorage.removeItem("authToken");
          console.log("🗑️ Token dihapus dari localStorage karena 401");
        }

        // Hanya redirect jika bukan request ke /login dan belum terlalu banyak redirect
        // Dan pastikan tidak sedang di halaman login
        if (
          !originalRequest.url.includes("/login") &&
          !window.location.pathname.includes("/login") &&
          redirectCount < MAX_REDIRECTS
        ) {
          redirectCount++;
          console.log(
            `🔄 Redirecting to login... (${redirectCount}/${MAX_REDIRECTS})`
          );
          window.location.href = "/login";
        } else if (redirectCount >= MAX_REDIRECTS) {
          console.log(
            "🚨 Too many redirects, stopping to prevent infinite loop"
          );
          redirectCount = 0; // Reset counter
        }

        return Promise.reject(error); // Tolak promise untuk menghentikan request asli
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
