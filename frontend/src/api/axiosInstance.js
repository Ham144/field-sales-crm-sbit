import axios from "axios";
import { BASE_URL, NODE_ENV } from "./constant";

const axiosInstance = axios.create({
  withCredentials: true,
  baseURL: `${BASE_URL}`,
});

// Request interceptor berdasarkan mode
axiosInstance.interceptors.request.use(
  (config) => {
    // Mode production: Hanya gunakan cookie, tidak perlu localStorage
    if (NODE_ENV === "production") {
      console.log(
        "🌐 Production mode: Menggunakan cookie untuk authentication"
      );
      return config;
    }

    // Mode mobile/development: Gunakan localStorage sebagai fallback
    if (NODE_ENV === "mobile" || NODE_ENV === "development") {
      const token = localStorage.getItem("authToken");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log(
          "🔑 Token dari localStorage ditambahkan ke request:",
          config.url
        );
      } else {
        // Hanya log untuk request yang bukan login
        if (!config.url.includes("/login")) {
          console.log(
            "❌ Tidak ada token di localStorage untuk request:",
            config.url
          );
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
  (response) => response, // Jika respons sukses (2xx), langsung teruskan
  async (error) => {
    const originalRequest = error.config;

    // Tangani jika ada respons error
    if (error.response) {
      console.log("🚨 Response Error:", {
        status: error.response.status,
        url: originalRequest.url,
        method: originalRequest.method,
        hasRetry: originalRequest._retry,
        errorMessage: error.response.data?.message || error.message,
      });

      // Jika status adalah 401 UNAUTHORIZED
      if (error.response.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true; // Tandai request ini sudah dicoba
        console.log(
          "🚨 Intercepted 401: Unauthorized. Redirecting to login..."
        );

        // Hapus token dari localStorage juga (hanya untuk mode mobile/development)
        if (NODE_ENV === "mobile" || NODE_ENV === "development") {
          localStorage.removeItem("authToken");
        }

        try {
          // // Gunakan axios biasa untuk logout agar tidak trigger interceptor lagi
          // await axios.delete(`${BASE_URL}/api/auth/logout`, {
          //   withCredentials: true,
          // });
        } catch (logoutErr) {
          console.error("Failed to logout on 401:", logoutErr);
        }

        // Redirect ke halaman login
        window.location.href = "/login";

        return Promise.reject(error); // Tolak promise untuk menghentikan request asli
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
