import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAllAccount,
  updateUser,
  createAppUser,
  deleteAppUser,
} from "@/api/authApi";
import { Pencil, Plus, TrashIcon } from "lucide-react";
import { toast } from "sonner";
import DepartmentApi from "@/api/DepartmentApi";
import DialogUserNonLdap from "@/components/DialogUserNonLdap";

// Penjelasan Akun
// ----------------------------------------
// - supertenant: Hanya satu akun utama sistem. Bisa berpindah antar organisasi (tenant),
//   membuat tenant baru, tidak terikat dengan LDAP. Digunakan oleh developer/admin utama.
// - owner: Admin organisasi/tenant. Bisa berasal dari login LDAP (automatis) atau dibuat manual (authMethod 'app').
// - member: Pengguna biasa. Bisa dari LDAP (otomatis join) atau dibuat manual (authMethod 'app').
//
// authMethod === 'app'  => username, email, password bisa diubah.
// authMethod === 'ldap' => hanya bisa ubah role (owner/member), tidak bisa ubah username/password.

export default function AccountManagement() {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formData, setFormData] = useState({
    _id: "",
    username: "",
    email: "",
    password: "",
    role: "member",
    isDisabled: false,
    authMethod: "app",
  });
  const [errors, setErrors] = useState({});
  const queryClient = useQueryClient();

  const [selectedUserId, setSelectedUserId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const {
    data: users,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["users", searchTerm],
    queryFn: async () => {
      const result = await getAllAccount({
        username: searchTerm,
      });
      return result;
    },
  });

  const { data: departments } = useQuery({
    queryKey: ["department"],
    queryFn: DepartmentApi.getAllDepartment,
  });

  const handleCloseDialog = () => {
    document.getElementById("new-user-edit-user").close();
    setIsEditMode(false);
    setOldUser(null);
    setFormData({
      _id: "",
      username: "",
      email: "",
      password: "",
      role: "member",
      isDisabled: false,
      authMethod: "app",
      department: "",
      phone: "",
    });
    setErrors({});
  };

  const handleEdit = (user) => {
    setIsEditMode(true);
    setFormData({
      _id: user._id,
      username: user.username,
      email: user.email || "",
      password: "",
      role: user.role,
      isDisabled: user.isDisabled,
      authMethod: user.authMethod,
      phone: user.phone,
    });
    document.getElementById("new-user-edit-user").showModal();
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username) {
      newErrors.username = "Username diperlukan";
    }

    if (!isEditMode || (isEditMode && formData.password)) {
      if (!formData.password && !isEditMode && formData.authMethod === "app") {
        newErrors.password = "Password diperlukan";
      } else if (formData.password) {
        const password = formData.password;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasNumber = /\d/.test(password);
        const isLongEnough = password.length >= 3;

        if (!isLongEnough) {
          newErrors.password = "Password harus lebih dari 3 karakter";
        } else if (!hasUpperCase) {
          newErrors.password = "Password harus memiliki huruf besar";
        } else if (!hasNumber) {
          newErrors.password = "Password harus memiliki angka";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const [oldUser, setOldUser] = useState(null);

  const { mutateAsync: handleTakeOver } = useMutation({
    mutationKey: ["users"],
    mutationFn: async () =>
      takeOverUser({
        oldUser: oldUser,
        newUser: currentUser._id,
      }),
    onSuccess: (res) => {
      toast.success(res?.response?.data.message || "berhasil");
      queryClient.invalidateQueries(["users"]);
      setIsEditMode(false);
      document.getElementById("new-user-edit-user").close();
      setOldUser(null);
      window.location.reload();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "gagal");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(formData);
    const updateData = { ...formData };
    if (validateForm()) {
      if (isEditMode) {
        if (oldUser != null) {
          const confirm = window.confirm(
            "Anda yakin ?, proses bisa dikembalikan dan user takeover akan diambil alih menjadi user anda "
          );
          if (confirm) {
            handleTakeOver();
          }
          return;
        }
        if (currentUser?.authMethod === "ldap") {
          if (!updateData.password) delete updateData.password;
          handleUpdateUser(updateData);
        } else {
          if (!updateData.password) delete updateData.password;
          handleUpdateUser(updateData);
        }
      } else {
        if (!updateData.password) delete updateData.password;
        handleCreateAppUser(updateData);
      }
    }
  };

  async function handleTestPhone() {
    if (formData.phone?.trim().length < 7) {
      toast.error("Masukkan nomor whatsapp yang benar");
    }
    const res = await axiosInstance.post("/api/whatsapp/test", {
      phone: formData.phone,
    });
    if (res.status == 200) {
      toast.success("Nomor Whatsapp berhasil diuji");
    } else {
      toast.error(res?.response?.data?.message || "Ggagl diuji");
    }
  }

  const { mutate: handleUpdateUser, isPending: isUpdating } = useMutation({
    mutationFn: () => updateUser(formData),
    onSuccess: () => {
      queryClient.invalidateQueries(["users"]);
      toast.success("User berhasil diperbarui");
      handleCloseDialog();
      setSelectedUserId(null);
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "Gagal memperbarui user");
    },
  });
  const { mutate: handleDelete } = useMutation({
    mutationFn: async () => deleteAppUser(selectedUserId),
    onSuccess: () => {
      queryClient.invalidateQueries(["users"]);
      toast.success("User berhasil dihapus");
      document.getElementById("confirm-delete")?.close();
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "Gagal memperbarui user");
    },
  });

  const { mutate: handleCreateAppUser } = useMutation({
    mutationFn: createAppUser,
    onSuccess: () => {
      queryClient.invalidateQueries(["users"]);
      toast.success("User berhasil diperbarui");
      handleCloseDialog();
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "Gagal memperbarui user");
    },
  });

  function handleOpenDialog() {
    setIsOpen(true);
    setIsEditMode(false);
    setFormData({
      _id: "",
      username: "",
      email: "",
      password: "",
      role: "member",
      isDisabled: false,
      authMethod: "app",
    });
    setErrors({});
    // Open the HTML dialog
    document.getElementById("new-user-edit-user")?.showModal();
  }

  return (
    <PengelolaSideBarMenu>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl rounded-md font-light">Account Management</h1>
          <button
            onClick={handleOpenDialog}
            className="btn btn-primary rounded-md text-white flex items-center"
          >
            <Plus className="h-5 w-5 mr-1" />
            <span>Tambah User (non LDAP)</span>
          </button>
        </div>

        {/* Dialog for Add/Edit User */}
        <DialogUserNonLdap
          formData={formData}
          handleCloseDialog={handleCloseDialog}
          handleSubmit={handleSubmit}
          isEditMode={isEditMode}
          errors={errors}
          handleTestPhone={handleTestPhone}
          departments={departments}
          setFormData={setFormData}
          currentUser={currentUser}
          users={users}
          isUpdating={isUpdating}
          setOldUser={setOldUser}
          oldUser={oldUser}
          key={"DialogUserNonLdap"}
        />

        {/* User Table */}
        <div className="overflow-x-auto backdrop dark:bg-gray-800 shadow-xl rounded-lg p-4">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Cari user..."
                className="input backdrop rounded-md input-bordered input-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Total: {users?.length || 0} users
            </div>
          </div>

          <table className="table w-full text-left table-auto">
            {/* Table Header */}
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider rounded-tl-lg">
                  No
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Username
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Auth Method
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  2FA Status
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider rounded-tr-lg">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={9}
                    className="text-center py-6 text-gray-500 dark:text-gray-400"
                  >
                    <span className="loading loading-spinner loading-md text-blue-500 mr-2"></span>
                    Loading users...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={9}
                    className="text-center py-6 text-red-500 dark:text-red-400"
                  >
                    Error loading users: {error?.message || "Unknown error"}
                  </td>
                </tr>
              ) : users && users.length > 0 ? (
                users.map((user, index) => (
                  <tr
                    key={user._id}
                    className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-150"
                  >
                    <th className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                      {index + 1}
                    </th>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200">
                      <div className="flex items-center gap-2">
                        {user.username}
                        {user?.role === "supertenant" && (
                          <span className="badge badge-warning badge-xs">
                            SUPER
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200">
                      {user.email || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200 capitalize">
                      <span
                        className={`badge ${
                          user?.role === "supertenant"
                            ? "badge-warning"
                            : user?.role === "owner"
                            ? "badge-primary"
                            : "badge-ghost"
                        }`}
                      >
                        {user?.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`badge text-xs font-semibold px-2 py-1 rounded-full ${
                          user.authMethod === "ldap"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        }`}
                      >
                        {user.authMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200">
                      {user.description || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`badge text-xs font-semibold px-2 py-1 rounded-full ${
                          user._2faIsVerified
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                        }`}
                      >
                        {user._2faIsVerified ? "Verified" : "Not Verified"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-800 dark:text-gray-200 text-sm">
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString()
                        : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            handleEdit(user);
                            setIsEditMode(true);
                          }}
                          className="btn btn-ghost btn-sm text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 tooltip tooltip-top"
                          data-tip="Edit User"
                          disabled={user?.role === "supertenant"}
                        >
                          <Pencil className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => {
                            if (
                              user?.role === "supertenant" ||
                              (user.authMethod === "ldap" &&
                                user?.role === "owner")
                            ) {
                              toast.error(
                                "Menghapus user authMethod= 'LDAP' tidak berdampak apa-apa, disable user di LDAP"
                              );
                            } else {
                              setSelectedUserId(user._id);
                              document
                                .getElementById("confirm-delete")
                                .showModal();
                            }
                          }}
                          className="btn btn-ghost btn-sm text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 tooltip tooltip-top"
                          data-tip="Delete User"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="text-center py-6 text-gray-500 dark:text-gray-400"
                  >
                    Tidak ada user yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <dialog id="confirm-delete" className="modal">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Konfirmasi!</h3>
            <p className="py-4">Apakah anda yakin Menghapus</p>
            <div className="modal-action">
              <form method="dialog " className="gap-x-2 flex">
                <button className="btn">Batal</button>
                <button
                  className="btn"
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDelete();
                  }}
                >
                  Ya, Hapus
                </button>
              </form>
            </div>
          </div>
        </dialog>
      </div>
    </PengelolaSideBarMenu>
  );
}
