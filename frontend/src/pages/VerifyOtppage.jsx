import { resendOtpWhatsapp, verifyOTPwhatsapp } from "@/api/authApi";
import { NODE_ENV } from "@/api/constant";
import { useUserInfo } from "@/store";
import { IconArrowBack } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";

const VerifyOtp = () => {
  const [otp, setOtp] = useState("");
  const [seconds, setSeconds] = useState(120); // Timer 2 menit
  const [isResendEnabled, setIsResendEnabled] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  //states untuk verifyotp
  const selectedOrg = searchParams.get("selectedOrg");

  const queryClient = useQueryClient();
  const { setUserInfo } = useUserInfo();

  const { mutateAsync: handleVerify, isPending: isLoading } = useMutation({
    mutationKey: ["verify-otp-wa"],
    mutationFn: async () => {
      return;
      await verifyOTPwhatsapp({
        otp,
        selectedOrg,
      });
    },
    onSuccess: async (res) => {
      console.log("🔍 Full response structure:", res);
      console.log("🔍 NODE_ENV:", NODE_ENV);
      console.log("🔍 res.data:", res?.data);
      console.log("🔍 res.data.token:", res?.data?.token);

      setUserInfo(res?.data?.data);

      // Mode-based token handling
      if (NODE_ENV === "production") {
        console.log(
          "🌐 Production mode: Token akan dikelola oleh cookie backend"
        );
        // Tidak perlu menyimpan ke localStorage, backend sudah handle cookie
      } else if (NODE_ENV === "mobile" || NODE_ENV === "development") {
        console.log(
          "🔧 Development/Mobile mode: Menyimpan token ke localStorage"
        );

        // Simpan token ke localStorage untuk mode mobile/development
        if (res?.token) {
          try {
            // Cek apakah localStorage tersedia
            if (typeof Storage !== "undefined") {
              localStorage.setItem("authToken", res.token);
              console.log(
                "✅ Token disimpan ke localStorage:",
                res.token.substring(0, 20) + "..."
              );

              // Verifikasi bahwa token benar-benar tersimpan
              const savedToken = localStorage.getItem("authToken");
              console.log("🔍 Verifikasi localStorage:", {
                tokenExists: !!savedToken,
                tokenLength: savedToken ? savedToken.length : 0,
                tokenMatch: savedToken === res.token,
              });
            } else {
              console.error("❌ localStorage tidak tersedia di browser ini");
            }
          } catch (error) {
            console.error("❌ Error menyimpan ke localStorage:", error);
            console.error("Error details:", {
              name: error.name,
              message: error.message,
              stack: error.stack,
            });
          }
        } else {
          console.log(
            "❌ Tidak ada token di response untuk disimpan ke localStorage"
          );
          console.log("Response structure:", res);
          console.log("Available keys in res:", Object.keys(res));
        }
      } else {
        console.log("❓ NODE_ENV tidak dikenali:", NODE_ENV);
      }

      //Invalidate query untuk memperbarui data
      queryClient.invalidateQueries(["userInfo"]);
      navigate("/");
      setTimeout(() => {
        navigate("/");
      }, 1000);
    },
    onError: (err) => {
      setError(err?.response?.data?.message || "Terjadi kesalahan server");
    },
  });

  const { mutateAsync: sendOtp, isPending: isSending } = useMutation({
    mutationKey: ["resend-otp-wa"],
    mutationFn: resendOtpWhatsapp,
  });
  // Format countdown timer (mm:ss)
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0"
    )}`;
  };

  // Handle OTP input change
  const handleOtpChange = (e) => {
    setOtp(e.target.value);
  };

  // Handle resend OTP click
  const handleResendClick = async () => {
    if (!selectedOrg) {
      const errorMsg = "selected Organization tidak ditemukan";
      setError(errorMsg);
      return setError(errorMsg);
    }

    try {
      setOtp("");
      const response = await sendOtp({ selectedOrg, otp });
      console.log("Resend OTP response:", response);

      if (response.error) {
        const errorMsg = response.error.data?.errors || "Gagal mengirim OTP";
        setError(errorMsg);
        return toast.error(errorMsg);
      }

      toast.success("Berhasil resend OTP");
      setSeconds(120); // Reset timer
      setIsResendEnabled(false); // Disable resend button while timer is active
    } catch (error) {
      console.error("Resend OTP error:", error);
      setError(error.message || "Gagal mengirim OTP");
      toast.error("Gagal mengirim OTP");
    }
  };

  useEffect(() => {
    if (otp?.length === 6) {
      handleVerify();
    }
  }, [otp]);

  // Timer countdown effect
  useEffect(() => {
    if (seconds === 0) {
      setIsResendEnabled(true); // Enable resend after countdown ends
      return;
    }

    const interval = setInterval(() => {
      setSeconds((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [seconds]);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-800 dark:to-gray-900 p-4">
      <div className="card bg-white dark:bg-gray-800 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden border border-gray-100 dark:border-gray-700">
        <div className="card-body p-6 sm:p-8">
          {/* Error Message */}
          {error && (
            <div className="mb-6 flex items-start gap-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg border border-red-200 dark:border-red-800">
              <button
                onClick={() => {
                  setOtp("");
                  navigate("/login");
                }}
                className="btn btn-ghost btn-circle btn-sm p-1 flex-shrink-0 mt-0.5"
                aria-label="Kembali"
              >
                <ArrowLeft />
              </button>
              <div className="flex-1">
                <div className="font-medium">Terjadi Kesalahan</div>
                <div className="text-sm">{error}</div>
              </div>
            </div>
          )}

          {isLoading || isSending ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="loading loading-ring loading-lg text-primary w-16 h-16"></div>
              <p className="mt-4 text-gray-600 dark:text-gray-400">
                {isSending ? "Mengirim OTP..." : "Memverifikasi..."}
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-8 w-8 text-primary"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                  Verifikasi OTP
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Masukkan 6-digit kode yang dikirim ke perangkat Anda
                </p>
              </div>

              {/* OTP Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Kode OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength="6"
                  value={otp}
                  onChange={handleOtpChange}
                  className="
                    w-full px-4 py-3 
                    text-center tracking-[0.5em] 
                    font-mono text-2xl 
                    border border-gray-300 dark:border-gray-600 
                    rounded-lg 
                    bg-white dark:bg-gray-700 
                    text-gray-800 dark:text-white
                    focus:ring-2 focus:ring-primary/50 
                    focus:border-primary 
                    outline-none
                    transition-all
                    placeholder:text-gray-400 dark:placeholder:text-gray-500
                  "
                  placeholder="------"
                  autoFocus
                />
              </div>

              {/* Timer Countdown */}
              <div className="text-center mb-6">
                <div
                  className={`text-lg font-semibold ${
                    seconds < 30
                      ? "text-red-500"
                      : "text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {formatTime(seconds)}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Kode kadaluarsa dalam
                </p>
              </div>

              {/* Resend Button */}
              <button
                onClick={handleResendClick}
                className={`
                  w-full py-3 px-4 rounded-lg font-medium
                  transition-all duration-300
                  ${
                    isResendEnabled
                      ? "btn-primary hover:bg-primary/90 shadow-md"
                      : "bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                  }
                `}
                disabled={!isResendEnabled}
              >
                {isResendEnabled ? "Kirim Ulang OTP" : "Tunggu sebentar..."}
              </button>

              {/* Footer Note */}
              <div className="text-center mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Tidak menerima kode? Periksa folder spam atau
                  <button
                    onClick={handleResendClick}
                    className="text-primary font-medium ml-1 hover:underline"
                    disabled={!isResendEnabled}
                  >
                    kirim ulang
                  </button>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;
