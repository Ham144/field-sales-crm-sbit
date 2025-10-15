import { testWhatsappOTP, whatsappActivateConfirm } from "@/api/authApi";
import { IconBrandWhatsapp } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowDown, Check } from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";

const ModalWhatsappOtpActivation = ({}) => {
  //2fa authenticator temp states
  const [otp, setOtp] = useState("");

  //send otp to confirm activation
  const { mutateAsync: handleConfirmOtp } = useMutation({
    mutationKey: ["whatsapp-otp"],
    mutationFn: async () => whatsappActivateConfirm({ otp }),
    onSuccess: () => {
      toast.success("Whatsapp OTP login berhasil ditambahkan");
      window.location.reload();
    },
    onError: (err) => {
      setOtp("");
      toast.error(
        err?.response?.data?.message || "2fa activation confirm failed"
      );
    },
  });

  //listener for auto enter when the otp is 6 length
  useEffect(() => {
    if (otp?.length > 5) {
      handleConfirmOtp();
    }
  }, [otp]);

  const { mutateAsync: handleTestOTP } = useMutation({
    mutationFn: async () => await testWhatsappOTP(),
    onError: (err) => {
      toast.error(err?.response?.data?.message);
    },
    onSuccess: (res) => {
      toast("OTP berhasil dikirim");
    },
  });
  

  return (
    <dialog id="ModalWhatsappOtpActivation" className="modal">
      <Toaster position="top-center" />
      <div className="modal-box bg-white rounded-lg p-6">
        <h3 className="text-xl font-bold text-primary mb-4 text-center">
          Activate Whatsapp OTP Login
        </h3>

        <div className="flex flex-col space-y-4">
          <button className="btn bg-green-400" onClick={handleTestOTP}>
            <IconBrandWhatsapp />
            kirim OTP
          </button>
          <ArrowDown className="mt-2 mx-auto" />
          <input
            type="text"
            placeholder="Masukkan OTP Terbaru"
            className="input border mx-auto border-dashed "
            onChange={(e) => setOtp(e.target.value)}
            value={otp}
          />
        </div>

        <div className="modal-action mt-6 flex justify-center">
          <div role="alert" className="alert alert-warning">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="stroke-current shrink-0 h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>
              How to: Tekan kirim OTP lalu masukkan OTP whatsapp yang didapat,
              kemudian tekan konfirmasi
            </span>
            <form method="dialog" className="w-full">
              <button className="btn w-full">Close</button>
            </form>
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default ModalWhatsappOtpActivation;
