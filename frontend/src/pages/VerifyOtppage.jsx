import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

const VerifyOtp = () => {
  //redux
  const [sendOtp] = useSendOtpMutation();
  const [verifyotp, { isLoading }] = useVerifyOtpMutation();

  //others
  const [otp, setOtp] = useState("");
  const [seconds, setSeconds] = useState(120); // Timer 2 menit
  const [isResendEnabled, setIsResendEnabled] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  //states untuk verifyotp
  const email = searchParams.get("email");
  const username = searchParams.get("username");

  useEffect(() => {
    // Log params on component mount to debug
    console.log("Email from params:", email);
    console.log("Username from params:", username);

    if (!email || !username) {
      setError("Email atau username tidak ditemukan dalam URL");
      toast.error("Email atau username tidak ditemukan");
    }
  }, [email, username]);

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
    if (!email || !username) {
      const errorMsg = "Email atau username tidak ditemukan";
      setError(errorMsg);
      return toast.error(errorMsg);
    }

    try {
      setOtp("");
      const response = await sendOtp({ email, username });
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

  async function handleVerify() {
    if (!otp) {
      return toast.error("Masukkan kode OTP");
    }

    try {
      console.log("Verifying OTP:", { otp, email });
      const response = await verifyotp({ otp, email });
      console.log("Verify OTP response:", response);

      if (response?.data?.success) {
        toast.success(response.data.message);
        const args = {
          data: response.data.data,
          token: response.data.token,
        };
        dispatch(setCredentials(args));
        return navigate("/");
      } else {
        const errorMsg =
          response?.error?.data?.errors || "Verifikasi OTP gagal";
        setError(errorMsg);
        toast.error(errorMsg);
      }
    } catch (error) {
      console.error("Verify OTP error:", error);
      setError(error.message || "Terjadi kesalahan saat verifikasi");
      toast.error("Terjadi kesalahan saat verifikasi");
    }
  }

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
    <div className="flex justify-center items-center min-h-screen bg-base-200">
      <div className="card bg-base-100 shadow-xl w-96 p-6 dark:text-secondary">
        {error && (
          <div className="alert alert-error mb-4">
            <span>{error}</span>
          </div>
        )}

        <p className="text-center">
          {email || "Email tidak ditemukan"}{" "}
          <span className="link" onClick={() => navigate("/login")}>
            Email salah?
          </span>
        </p>

        {isLoading ? (
          <span className="loading loading-ring loading-lg self-center mx-auto size-32"></span>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-center mb-4 font-mono">
              Masukkan OTP
            </h2>

            {/* OTP Input */}
            <input
              type="number"
              maxLength="6"
              value={otp}
              onChange={handleOtpChange}
              className="input input-bordered w-full mb-4 text-center"
              placeholder="Masukkan OTP"
            />

            {/* Timer Countdown */}
            <div className="text-xl text-center mb-4">
              {formatTime(seconds)}
            </div>

            {/* Resend Button */}
            <button
              onClick={handleResendClick}
              className={`btn ${
                isResendEnabled ? "btn-primary" : "btn-disabled"
              } w-full`}
              disabled={!isResendEnabled}
            >
              Kirim Ulang OTP
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyOtp;
