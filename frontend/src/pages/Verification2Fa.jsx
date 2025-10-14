import { complete2faLogin, verify2Fa } from "@/api/authApi";
import React, { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";

const Verification2Fa = () => {
  const navigate = useNavigate();
  const [otp, setOtp] = useState("");
  const pendingToken =
    typeof window !== "undefined"
      ? sessionStorage.getItem("pending2faToken")
      : null;

  const { mutateAsync: handleConfirmOtp } = useMutation({
    mutationKey: ["2faConfirm", "2faStatus"],
    mutationFn: async () => {
      if (pendingToken) {
        return await complete2faLogin({ otp, pendingToken });
      }
      return await verify2Fa({ otp });
    },
    onSuccess: (res) => {
      toast.dismiss("2faStatus");
      setOtp("");
      if (pendingToken) {
        sessionStorage.removeItem("pending2faToken");
        // Jika backend memberi tahu bahwa WhatsApp OTP masih perlu dilanjutkan
        if (res?.pendingWhatsappToken) {
          sessionStorage.setItem(
            "pendingWhatsappToken",
            res.pendingWhatsappToken
          );
          toast.success("2FA OK, lanjut verifikasi WhatsApp OTP");
          navigate("/verify-otp-wa");
          return;
        }
        toast.success("Login berhasil dengan 2FA");
        navigate("/");
      } else {
        toast.success("2FA activated successfully");
        window.location.reload();
      }
    },
    onError: (err) => {
      toast.dismiss("2faStatus");

      setOtp("");
      toast.error(
        err?.response?.data?.message || "2fa activation confirm failed"
      );
    },
  });

  useEffect(() => {
    if (otp.length == 6) {
      toast.loading("verifying 2fa..", {
        id: "2faStatus",
      });
      handleConfirmOtp();
    }
  }, [otp]);

  return (
    <div className="min-h-screen bg-gradient-to-br  flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8 backdrop rounded-sm  p-5">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-10 w-10 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-800">
              Verifikasi Keamanan
            </h1>
            <p className="text-gray-600 leading-relaxed">
              Untuk melanjutkan, masukkan 6 digit kode OTP dari aplikasi Google
              Authenticator Anda
            </p>
          </div>
        </div>

        {/* OTP Input Section */}
        <div className="space-y-6">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Masukkan 6 digit kode "
              className="w-full pl-10 pr-4 py-4 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-center text-lg font-mono tracking-widest"
              value={otp}
              maxLength={6}
              onChange={(e) => {
                // Only allow numbers and limit to 6 digits
                const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtp(value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleConfirmOtp();
                }
              }}
            />
          </div>

          {/* OTP Digit Indicator */}
          <div className="flex justify-center space-x-2">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className={`w-3 h-3 rounded-full transition-all duration-200 ${
                  index < otp.length ? "bg-green-500 scale-110" : "bg-gray-300"
                }`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              className="w-full py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl shadow-lg hover:from-blue-600 hover:to-indigo-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleConfirmOtp}
              disabled={otp.length !== 6}
            >
              <div className="flex items-center justify-center space-x-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>Verifikasi Sekarang</span>
              </div>
            </button>
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Kode OTP akan berubah setiap 30 detik untuk keamanan akun Anda
          </p>
        </div>
      </div>
    </div>
  );
};

export default Verification2Fa;
