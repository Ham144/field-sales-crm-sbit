import ApplicationSettingsApi from "@/api/applicationSettingApi";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings2, Save } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { getAllAccount } from "@/api/authApi";

const ApplicationPreference = () => {
  const queryClient = useQueryClient();
  const [days, setDays] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  //SMD management email target
  const [smdManagementSearchKey, setSmdManagementSearchKey] = useState("");

  const [selectedUserForEmailTarget, setSelectedUserForEmailTarget] = useState(
    []
  );

  const { data: userList } = useQuery({
    queryKey: ["smd-management-email"],
    queryFn: async () => {
      const res = await getAllAccount({
        username: smdManagementSearchKey,
      });
      return res;
    },
  });

  // const {} = useMutation({
  //   mutationKey: [''],
  //   mutationFn: async () => {
  //      const res = await
  //   }
  // })

  // ambil data
  const { data: applicationSettingsData } = useQuery({
    queryKey: ["applicationSetting", "full"],
    queryFn: async () => {
      const res = await ApplicationSettingsApi.get();
      setDays(res?.data?.days);
      // Set selected users untuk SMDManagement dari data yang sudah tersimpan
      setSelectedUserForEmailTarget(res?.data?.SMDManagement || []);
      return res;
    },
  });

  // update data
  const { mutate: updateSetting, isPending } = useMutation({
    mutationFn: (data) => ApplicationSettingsApi.update(data),
    onSuccess: (res) => {
      toast.success(res?.data?.message || "Berhasil update");
      setIsDirty(false);
      // revalidate cache agar data terbaru tampil
      queryClient.invalidateQueries(["applicationSetting", "full"]);
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal update"),
  });

  const handleSelectUser = (selected) => {
    //periksa apakah punya email tidak
    if (!selected?.email || selected?.email == undefined) {
      return toast.error("Email user tersebut tidak ditemukan");
    }

    let newSelectedUsers;
    if (selectedUserForEmailTarget.some((user) => user._id === selected._id)) {
      newSelectedUsers = selectedUserForEmailTarget.filter(
        (user) => user._id !== selected._id
      );
    } else {
      newSelectedUsers = [...selectedUserForEmailTarget, selected];
    }

    setSelectedUserForEmailTarget(newSelectedUsers);
    setIsDirty(true);
  };

  const handleDaysChange = (e) => {
    const value = e.target.value;
    setDays(value);
    setIsDirty(true);
  };

  const handleSave = () => {
    const daysNumber = parseInt(days);

    if (isNaN(daysNumber) || daysNumber < 1) {
      toast.error("Days harus berupa angka positif");
      return;
    }

    // Validasi bahwa semua selected users memiliki email
    const usersWithoutEmail = selectedUserForEmailTarget.filter(
      (user) => !user.email
    );
    if (usersWithoutEmail.length > 0) {
      toast.error("Beberapa user yang dipilih tidak memiliki email");
      return;
    }

    updateSetting({
      days: daysNumber,
      SMDManagement: selectedUserForEmailTarget,
    });
  };

  return (
    <PengelolaSideBarMenu>
      <div className="mx-auto p-6 lg:p-8 min-h-screen bg-white">
        {/* Header Section */}
        <div className="mb-8 pb-6 border-b border-gray-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Settings2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                Application Preference
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">
                  beta
                </span>
              </h1>
              <p className="text-gray-600 text-sm mt-1">
                Kelola pengaturan aplikasi dan preferensi sistem
              </p>
            </div>
          </div>
        </div>
        {/* Settings Content */}
        <div className="w-full space-y-8 grid grid-cols-2 gap-x-2 gap-y-4">
          <div className="flex flex-col">
            {/* Days Setting */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-blue-600 font-semibold text-sm">1</span>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Interval Hari Kunjungan
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={days}
                    onChange={handleDaysChange}
                    placeholder="Masukkan jumlah hari"
                    className="w-full max-w-xs px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  />
                  <p className="text-sm text-gray-600 mt-3 leading-relaxed">
                    Menentukan interval hari untuk kunjungan pada customer yang
                    sama oleh satu akun.
                    <span className="font-medium text-gray-700">
                      {" "}
                      Contoh: 28 hari
                    </span>{" "}
                    berarti user A tidak dapat mengunjungi toko R lagi dalam 28
                    hari ke depan, namun user B masih dapat mengunjunginya.
                  </p>
                </div>
              </div>
            </div>

            {/* Email Target Setting */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-green-600 font-semibold text-sm">
                    2
                  </span>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Target Email untuk Ringkasan Harian
                  </label>

                  <input
                    type="text"
                    placeholder="Cari username..."
                    className="w-full max-w-md px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mb-4"
                    onChange={(e) => setSmdManagementSearchKey(e.target.value)}
                  />

                  {/* User List */}
                  <div className="border border-gray-200 rounded-lg max-h-60 overflow-y-auto">
                    {userList?.data?.length > 0 ? (
                      <div className="divide-y divide-gray-100">
                        {userList?.data
                          .filter((w) =>
                            w.username
                              .toLowerCase()
                              .includes(smdManagementSearchKey.toLowerCase())
                          )
                          .map((user) => (
                            <label
                              key={user?.No}
                              className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={selectedUserForEmailTarget.some(
                                  (selected) => selected._id === user._id
                                )}
                                onChange={() => handleSelectUser(user)}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                              />
                              <div className="flex-1 min-w-0">
                                <span className="font-medium text-gray-900 block">
                                  {user?.username}
                                </span>
                                <span className="text-sm text-gray-500 block">
                                  {user?.email}
                                </span>
                              </div>
                            </label>
                          ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-gray-500">
                        Tidak ada user ditemukan
                      </div>
                    )}
                  </div>

                  {/* Selected Users */}
                  {selectedUserForEmailTarget.length > 0 && (
                    <div className="mt-6">
                      <label className="block text-sm font-semibold text-gray-900 mb-3">
                        User Terpilih ({selectedUserForEmailTarget.length})
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {selectedUserForEmailTarget.map((user) => (
                          <div
                            key={user._id}
                            className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full text-sm font-medium"
                          >
                            {user.username}
                            <button
                              type="button"
                              onClick={() => handleSelectUser(user)}
                              className="w-4 h-4 rounded-full hover:bg-blue-200 transition-colors flex items-center justify-center"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={handleSave}
                disabled={!isDirty || isPending}
                className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                  !isDirty || isPending
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {isPending ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Menyimpan...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    Simpan Perubahan
                  </span>
                )}
              </button>

              {isDirty && (
                <button
                  onClick={() => {
                    setDays(
                      applicationSettingsData?.data?.days?.toString() ?? ""
                    );
                    setSelectedUserForEmailTarget(
                      applicationSettingsData?.data?.SMDManagement || []
                    );
                    setIsDirty(false);
                  }}
                  className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Batalkan
                </button>
              )}
            </div>
          </div>
          {/* right side */}
          <div className="flex flex-col">
            {/* Feature Toggle */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-purple-600 font-semibold text-sm">
                    3
                  </span>
                </div>
                <div className="flex-1">
                  <label className="flex items-center justify-between cursor-pointer group">
                    <div>
                      <span className="block text-sm font-semibold text-gray-900 mb-1">
                        Fitur Customer di Sekitar
                      </span>
                      <span className="text-sm text-gray-600">
                        Tampilkan fitur pencarian customer berdasarkan lokasi
                        terdekat (fitur berada di Home)
                      </span>
                    </div>
                    <input
                      onChange={(e) =>
                        updateSetting({
                          isCustomerAroundSectionShow: e.target.checked,
                        })
                      }
                      type="checkbox"
                      checked={
                        applicationSettingsData?.data
                          ?.isCustomerAroundSectionShow
                      }
                      className="w-11 h-6 bg-gray-200 peer checked:bg-blue-600 rounded-full transition-colors relative"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PengelolaSideBarMenu>
  );
};

export default ApplicationPreference;
