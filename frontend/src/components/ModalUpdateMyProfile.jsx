import { updateMyProfile } from "@/api/authApi";
import { useUserInfo } from "@/store";
import { useMutation } from "@tanstack/react-query";
import React, { useState } from "react";
import { toast } from "sonner";

const ModalUpdateMyProfile = () => {
  const { userInfo } = useUserInfo();

  const initial = {
    password: "",
    oldPassword: "",
    displayName: "",
    email: "",
    phone: "",
  };

  const [updateProfileForm, setUpdateProfileForm] = useState(initial);
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  const { mutateAsync: handleUpdateMyProfile, isPending } = useMutation({
    mutationKey: ["user-info", "update"],
    mutationFn: async () => await updateMyProfile(updateProfileForm),
    onSuccess: (res) => {
      window.location.reload();
    },
    onError: (res) =>
      toast.error(res?.response?.data?.message || "Gagal update profile"),
  });

  const handleClose = () => {
    document.getElementById("ModalUpdateMyProfile").close();
    setUpdateProfileForm(initial);
    setShowPasswordFields(false);
  };

  return (
    <dialog id="ModalUpdateMyProfile" className="modal modal-middle">
      <div className="modal-box max-w-md p-0 overflow-hidden bg-gradient-to-br from-white to-blue-50">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-xl">Update Profile</h3>
              <p className="text-blue-100 text-sm">
                Perbarui informasi akun Anda
              </p>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          <div className="space-y-4">
            {/* Display Name */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  Nama Tampilan
                </span>
              </label>
              <input
                type="text"
                placeholder="Masukkan nama tampilan baru"
                onChange={(e) =>
                  setUpdateProfileForm((prev) => ({
                    ...prev,
                    displayName: e.target.value,
                  }))
                }
                value={updateProfileForm.displayName}
                className="input input-bordered w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  Saat ini:{" "}
                  <span className="font-medium text-blue-600">
                    {userInfo?.displayName || "Belum diatur"}
                  </span>
                </span>
              </label>
            </div>

            {/* Email */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  Email
                </span>
              </label>
              <input
                type="email"
                placeholder="Masukkan email baru"
                onChange={(e) =>
                  setUpdateProfileForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                value={updateProfileForm.email}
                className="input input-bordered w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  Saat ini:{" "}
                  <span className="font-medium text-blue-600">
                    {userInfo?.email || "Belum diatur"}
                  </span>
                </span>
              </label>
            </div>

            {/* Phone */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                  Nomor Telepon
                </span>
              </label>
              <input
                type="tel"
                placeholder="Masukkan nomor telepon baru"
                onChange={(e) =>
                  setUpdateProfileForm((prev) => ({
                    ...prev,
                    phone: e.target.value,
                  }))
                }
                value={updateProfileForm.phone}
                className="input input-bordered w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  Saat ini:{" "}
                  <span className="font-medium text-blue-600">
                    {userInfo?.phone || "Belum diatur"}
                  </span>
                </span>
              </label>
            </div>

            {/* Password Update Toggle */}
            <div
              className={`border-t border-gray-200 pt-4 ${
                userInfo.authMethod == "ldap"
                  ? "hidden"
                  : "border-t border-gray-200 pt-4 "
              }`}
            >
              <button
                type="button"
                onClick={() => setShowPasswordFields(!showPasswordFields)}
                className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 transition-colors"
              >
                <svg
                  className={`w-4 h-4 transition-transform ${
                    showPasswordFields ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
                {showPasswordFields ? "Sembunyikan" : "Ubah"} Password
              </button>
            </div>

            {/* Password Fields */}
            {showPasswordFields && (
              <div className="space-y-4 animate-fade-in">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold flex items-center gap-2">
                      <svg
                        className="w-4 h-4 text-blue-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                      Password Lama
                    </span>
                  </label>
                  <input
                    type="password"
                    placeholder="Masukkan password lama"
                    onChange={(e) =>
                      setUpdateProfileForm((prev) => ({
                        ...prev,
                        oldPassword: e.target.value,
                      }))
                    }
                    value={updateProfileForm.oldPassword}
                    className="input input-bordered w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold flex items-center gap-2">
                      <svg
                        className="w-4 h-4 text-blue-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                        />
                      </svg>
                      Password Baru
                    </span>
                  </label>
                  <input
                    type="password"
                    placeholder="Masukkan password baru"
                    onChange={(e) =>
                      setUpdateProfileForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    value={updateProfileForm.password}
                    className="input input-bordered w-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="modal-action p-6 bg-gray-50 border-t border-gray-200">
          <div className="flex gap-3 w-full">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-outline flex-1 border-gray-300 hover:border-gray-400 text-gray-700"
              disabled={isPending}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleUpdateMyProfile}
              disabled={isPending}
              className="btn btn-primary flex-1 bg-gradient-to-r from-blue-600 to-purple-600 border-0 text-white hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500"
            >
              {isPending ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Memproses...
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Update Profile
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Backdrop */}
      <form method="dialog" className="modal-backdrop">
        <button onClick={handleClose}>close</button>
      </form>
    </dialog>
  );
};

export default ModalUpdateMyProfile;
