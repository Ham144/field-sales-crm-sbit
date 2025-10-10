import { Send } from "lucide-react";
import React from "react";
import { Toaster } from "sonner";

const DialogUserNonLdap = ({
  formData,
  handleSubmit,
  handleCloseDialog,
  isEditMode,
  setFormData,
  errors,
  handleTestPhone,
  departments,
  currentUser,
  users,
  isUpdating,
  oldUser,
  setOldUser,
}) => {
  return (
    <dialog id="new-user-edit-user" className="modal">
      <Toaster />
      <div className="modal-box w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            {isEditMode ? "Edit User" : "Tambah User non LDAP (app)"}
          </h2>
          <button onClick={handleCloseDialog} className="btn btn-ghost btn-sm">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Auth Method Selection */}
          {!isEditMode && (
            <div className="form-control">
              <label className="label">
                <span className="label-text">Metode Autentikasi</span>
              </label>
              <select
                value={formData.authMethod}
                disabled
                className="select select-bordered w-full"
              >
                <option value="app">Manual (App)</option>
              </select>
              <label className="label">
                <span className="label-text-alt">
                  User akan dibuat manual dalam sistem
                </span>
              </label>
            </div>
          )}

          {/* Username Field */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">Username</span>
            </label>
            <input
              type="text"
              value={formData.username}
              autoComplete="off"
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              className={`input input-bordered w-full ${
                errors.username ? "input-error" : ""
              }`}
              placeholder="Masukkan username"
              disabled={isEditMode && formData.authMethod === "ldap"}
            />
            {errors.username && (
              <span className="text-error text-sm mt-1">{errors.username}</span>
            )}
          </div>

          {/* Password Field (only for app auth) */}
          {(!isEditMode || formData.authMethod === "app") && (
            <div className="form-control">
              <label className="label">
                <span className="label-text">Password</span>
              </label>
              <input
                type="password"
                value={formData?.password || ""}
                autoComplete="off"
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className={`input input-bordered w-full ${
                  errors.password ? "input-error" : ""
                }`}
                placeholder={
                  isEditMode
                    ? "Masukkan Password baru, atau biarkan kosong"
                    : "Masukkan Password"
                }
                disabled={isEditMode && formData.authMethod === "ldap"}
              />
              {errors.password && (
                <span className="text-error text-sm mt-1">
                  {errors.password}
                </span>
              )}
            </div>
          )}

          {/* Email Field */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">Email</span>
            </label>
            <input
              type="email"
              value={formData?.email || ""}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className={`input input-bordered w-full ${
                errors.email ? "input-error" : ""
              }`}
              placeholder="Masukkan Email"
            />
            {errors.email && (
              <span className="text-error text-sm mt-1">{errors.email}</span>
            )}
          </div>
          {/* phone Field */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">
                Phone (Whatsapp untuk menerima OTP)
              </span>
            </label>
            <div className="flex w-full max-w-md items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="tel"
                  value={formData?.phone || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  className={`w-full px-4 py-2 rounded-lg border-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 ${
                    errors.phone
                      ? "border-red-500 bg-red-50 placeholder-red-300"
                      : "border-gray-300 bg-white"
                  }`}
                  placeholder="Masukkan nomor HP Anda"
                />
                {errors.phone && (
                  <p className="absolute -bottom-6 text-sm text-red-500">
                    {errors.phone}
                  </p>
                )}
              </div>
              <button
                onClick={handleTestPhone}
                type="button"
                className="btn bg-green-500"
              >
                <Send className="w-5 h-5" />
                TEST
              </button>
            </div>

            {errors.phone && (
              <span className="text-error text-sm mt-1">{errors.phone}</span>
            )}
            <label className="underline">
              Tes terlebih dahulu untuk memastikan
            </label>
          </div>

          {/* Department  */}
          {!isEditMode && (
            <div className="form-control">
              <label className="label">
                <span className="label-text">Department</span>
              </label>
              <select
                value={formData.department}
                className="select select-bordered w-full"
                onChange={(e) => {
                  console.log(e.target.value);
                  setFormData({
                    ...formData,
                    department: e.target.value,
                  });
                }}
              >
                <option value="">Pilih department user </option>
                {departments?.data?.map((dep) => (
                  <option value={dep._id}>{dep.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Role Selection - Determines the user's permission level within the system */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">Role</span>
            </label>

            {/* Dropdown for selecting user role */}
            <select
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value })
              }
              className="select select-bordered w-full"
              // Disable selection of supertenant when using LDAP auth method
              disabled={
                formData.authMethod === "ldap" &&
                formData.role === "supertenant"
              }
            >
              {/* "Member" role - Default user, has access to their own department processes */}
              <option value="member">Member</option>

              {/* "Viewer" role - Read-only access, can view all processes regardless of department */}
              <option value="viewer">Viewer</option>

              {/* "Owner" role - Admin-level access for the current tenant */}
              <option value="owner">Owner</option>

              {/* "Supertenant" role - Highest privilege, only one exists and must be created directly in the DB.
      Disabled by default to prevent users from selecting it. */}
              <option disabled value="supertenant">
                supertenant
              </option>

              {/* Conditionally render the "Supertenant" option only if the current user is a supertenant */}
              {currentUser?.role === "supertenant" && (
                <option value="supertenant">Supertenant</option>
              )}
            </select>

            {/* Display a short description based on selected role */}
            {/* Menampilkan deskripsi singkat berdasarkan peran yang dipilih */}
            <label className="label">
              <span className="label-text-alt">
                {formData?.role === "owner"
                  ? "Owner adalah admin tenant ini. Memiliki hak penuh untuk mengatur tenant saat ini."
                  : formData?.role === "viewer"
                  ? "Viewer dapat melihat seluruh proses di semua departemen, namun tidak bisa mengubah data."
                  : "Member hanya dapat melihat dan mengakses proses di departemen mereka sendiri."}
              </span>
            </label>
          </div>

          {/* Advanced Options - Collapsible */}
          <div className="collapse collapse-arrow bg-base-200 mt-4">
            <input type="checkbox" className="peer" />
            <div className="collapse-title font-medium">Advanced Options</div>
            <div className="collapse-content">
              <div className="form-control w-full mt-4">
                <label className="label">
                  <span className="label-text">TARGET (Account Takeover)</span>
                </label>
                <select
                  onChange={(e) => {
                    setOldUser(e.target.value);
                  }}
                  className="select select-bordered w-full"
                >
                  <option disabled selected>
                    Pilih user yang akan diambil alih riwayatnya
                  </option>
                  {users?.data?.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.username} ({user.email})
                    </option>
                  ))}
                </select>
                <label className="label">
                  <span className="label-text-alt text-sm text-red-700 bg-red-50 p-3 rounded-lg border border-red-200 shadow-sm block mt-2">
                    <strong className="font-bold">Peringatan:</strong> akses dan
                    data yang tereferensi dengan akun user pengambil alihan akun
                    ini akan menyebabkan segala yang ditargetkan beralih
                    sepenuhnya ke user ini.
                    <br />
                    <strong className="font-bold">Peringatan:</strong> Setelah
                    ini berhasil maka user yang di target akan hilang
                    <br />
                    <span className="text-red-600 font-semibold">
                      Risiko:
                    </span>{" "}
                    Data yang telah dikerjakan oleh user lama akan sepenuhnya
                    dianggap sebagai milik user ini dan tidak dapat dibedakan
                    lagi dalam riwayat.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-2 mt-6">
            <button
              type="button"
              onClick={handleCloseDialog}
              className="btn btn-ghost"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary text-white"
              disabled={isUpdating}
            >
              {isUpdating ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : isEditMode ? (
                oldUser != null ? (
                  "Take Over"
                ) : (
                  "Simpan perubahan"
                )
              ) : (
                "Buat User"
              )}
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  );
};

export default DialogUserNonLdap;
