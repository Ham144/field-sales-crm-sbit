import ApplicationSettingsApi from "@/api/applicationSettingApi";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Settings2,
  Save,
  Users,
  Target,
  Shield,
  MapPin,
  RefreshCw,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";

import { useState } from "react";
import { getAllAccount } from "@/api/authApi";
import CustomerApi from "@/api/CustomerApi";

const ApplicationPreference = () => {
  const queryClient = useQueryClient();
  const [days, setDays] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [isCustomerAroundSectionShow, setIsCustomerAroundSectionShow] =
    useState(false);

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

  const [customerWhiteListKey, setCustomerWhiteListKey] = useState("");
  const [selectedCustomerWhiteListed, setSelectedCustomerWhitelistd] = useState(
    []
  );
  const { data: customers } = useQuery({
    queryKey: ["customers", customerWhiteListKey],
    queryFn: async () => {
      const res = await CustomerApi.getAllCustomer(customerWhiteListKey);
      return res;
    },
  });

  // ambil data
  useQuery({
    queryKey: ["applicationSetting", "full"],
    queryFn: async () => {
      const res = await ApplicationSettingsApi.get();
      if (res?.data) {
        setDays(res.data.days);
        setSelectedUserForEmailTarget(res.data.SMDManagement || []);
        setIsCustomerAroundSectionShow(
          res.data.isCustomerAroundSectionShow || false
        );
        setSelectedCustomerWhitelistd(res.data.whitelistCustomer || []);
      }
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
      isCustomerAroundSectionShow: isCustomerAroundSectionShow,
      selectedCustomerWhiteListed: selectedCustomerWhiteListed,
    });
  };

  return (
    <PengelolaSideBarMenu>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-4 md:p-6 lg:p-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-3">
            <div className="p-3 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg">
              <Settings2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                  Application Preference (per organization)
                </h1>
              </div>
              <p className="text-gray-600 mt-2">
                Kelola pengaturan sistem dan preferensi aplikasi
              </p>
            </div>
          </div>
        </div>

        {/* Settings Grid */}
        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          {/* Days Interval Setting */}
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center">
                  <RefreshCw className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Interval Hari Kunjungan tanpa booking
                  </h3>
                </div>
              </div>

              <div className="space-y-4">
                <input
                  type="number"
                  min="1"
                  value={days}
                  onChange={handleDaysChange}
                  placeholder="Contoh: 28"
                  className="w-full max-w-xs px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />

                <div className="p-4 bg-gradient-to-r from-blue-50 to-gray-50 rounded-lg border border-blue-100">
                  <p className="text-sm text-gray-700 leading-relaxed">
                    Menentukan interval hari pencegahan untuk kunjungan pada
                    customer sama oleh akun yang tidak booking.
                    <span className="font-medium text-blue-700 block mt-2">
                      Contoh: 28 hari berarti user A forbidden karena tidak
                      booking dan mencoba mengunjungi toko R lagi dalam 28 hari
                      ke depan (rule ini tidak berlaku untuk user yang booking)
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Email Target Setting */}
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Target Email Ringkasan Harian
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Pilih user yang akan menerima email laporan harian
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Cari username..."
                  value={smdManagementSearchKey}
                  onChange={(e) => setSmdManagementSearchKey(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />

                {/* User List */}
                <div className="border border-gray-200 rounded-lg overflow-hidden max-h-60">
                  {userList?.data?.length > 0 ? (
                    <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
                      {userList.data
                        .filter((w) =>
                          w.username
                            .toLowerCase()
                            .includes(smdManagementSearchKey.toLowerCase())
                        )
                        .map((user) => (
                          <div
                            key={user.No}
                            className="p-3 hover:bg-blue-50 transition-colors cursor-pointer"
                            onClick={() => handleSelectUser(user)}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-5 h-5 rounded border flex items-center justify-center ${
                                  selectedUserForEmailTarget.some(
                                    (selected) => selected._id === user._id
                                  )
                                    ? "bg-blue-600 border-blue-600"
                                    : "border-gray-300"
                                }`}
                              >
                                {selectedUserForEmailTarget.some(
                                  (selected) => selected._id === user._id
                                ) && (
                                  <CheckCircle className="w-3 h-3 text-white" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">
                                  {user.username}
                                </p>
                                <p className="text-sm text-gray-500 truncate">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Users className="w-6 h-6 text-gray-400" />
                      </div>
                      <p className="text-gray-500">Tidak ada user ditemukan</p>
                    </div>
                  )}
                </div>

                {/* Selected Users */}
                {selectedUserForEmailTarget.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">
                      Dipilih ({selectedUserForEmailTarget.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedUserForEmailTarget.map((user) => (
                        <div
                          key={user._id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-blue-100 to-blue-50 text-blue-800 rounded-lg text-sm font-medium border border-blue-200"
                        >
                          {user.username}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectUser(user);
                            }}
                            className="w-4 h-4 rounded hover:bg-blue-200 transition-colors flex items-center justify-center"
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

          {/* Customer Whitelist */}
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Customer Whitelist
                  </h3>
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mt-2">
                    <p className="text-sm font-medium text-blue-800 mb-2">
                      Dengan whitelist rule berikut akan hilang:
                    </p>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0"></div>
                        <span className="text-sm text-gray-700">
                          Kunjungan hari yang sama dalam satu hari oleh sales
                          yang sama
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0"></div>
                        <span className="text-sm text-gray-700">
                          Kunjungan yang sama dalam aturan "Interval Hari
                          Kunjungan tanpa booking" oleh sales tidak booking
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0"></div>
                        <span className="text-sm text-gray-700">
                          Kunjungan pada toko yang sama sebanyak 3x (maksimal
                          kunjungan toko) dalam satu hari oleh semua sales
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Cari customer..."
                  value={customerWhiteListKey}
                  onChange={(e) => setCustomerWhiteListKey(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />

                {/* Customer List */}
                <div className="border border-gray-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                  {customers?.data?.length > 0 ? (
                    <div className="divide-y divide-gray-100">
                      {customers.data.map((customer) => (
                        <div
                          key={customer.No}
                          className="p-3 hover:bg-blue-50 transition-colors cursor-pointer"
                          onClick={() => {
                            setSelectedCustomerWhitelistd((prev) => {
                              if (
                                prev.some(
                                  (selected) => selected._id === customer._id
                                )
                              ) {
                                return prev.filter(
                                  (user) => user._id !== customer._id
                                );
                              } else {
                                return [...prev, customer];
                              }
                            });
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-5 h-5 rounded border flex items-center justify-center ${
                                selectedCustomerWhiteListed.some(
                                  (selected) => selected._id === customer._id
                                )
                                  ? "bg-blue-600 border-blue-600"
                                  : "border-gray-300"
                              }`}
                            >
                              {selectedCustomerWhiteListed.some(
                                (selected) => selected._id === customer._id
                              ) && (
                                <CheckCircle className="w-3 h-3 text-white" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">
                                {customer.Name}
                              </p>
                              <p className="text-sm text-gray-500 truncate">
                                Kode: {customer.No}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Users className="w-6 h-6 text-gray-400" />
                      </div>
                      <p className="text-gray-500">
                        Tidak ada customer ditemukan
                      </p>
                    </div>
                  )}
                </div>

                {/* Selected Customers */}
                {selectedCustomerWhiteListed.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">
                      Whitelisted ({selectedCustomerWhiteListed.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedCustomerWhiteListed.map((customer) => (
                        <div
                          key={customer._id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-green-100 to-green-50 text-green-800 rounded-lg text-sm font-medium border border-green-200"
                        >
                          {customer.Name}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCustomerWhitelistd((prev) =>
                                prev.filter((user) => user._id !== customer._id)
                              );
                            }}
                            className="w-4 h-4 rounded hover:bg-green-200 transition-colors flex items-center justify-center"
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

          {/* Feature Toggle */}
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        Fitur Customer Terdekat
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        Tampilkan pencarian customer berdasarkan lokasi
                      </p>
                    </div>
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={isCustomerAroundSectionShow}
                        onChange={(e) =>
                          setIsCustomerAroundSectionShow(e.target.checked)
                        }
                        className="sr-only"
                        id="customerAroundToggle"
                      />
                      <label
                        htmlFor="customerAroundToggle"
                        className={`block w-14 h-7 rounded-full cursor-pointer transition-colors duration-300 ${
                          isCustomerAroundSectionShow
                            ? "bg-blue-600"
                            : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                            isCustomerAroundSectionShow ? "translate-x-7" : ""
                          }`}
                        ></span>
                      </label>
                    </div>
                  </div>

                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">
                      Fitur ini akan menampilkan customer di sekitar lokasi user
                      pada halaman Home
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-6 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleSave}
              className={`flex items-center justify-center gap-2 px-6 py-3.5 w-full font-medium transition-all duration-300 btn btn-primary `}
            >
              {isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Simpan Perubahan
                </>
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
                  setSelectedCustomerWhitelistd([]);
                  setIsDirty(false);
                }}
                className="px-6 py-3.5 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 hover:border-gray-400 transition-colors"
              >
                Reset Perubahan
              </button>
            )}
          </div>

          {/* Status Indicator */}
          {isDirty && (
            <div className="mt-4 p-3 bg-gradient-to-r from-yellow-50 to-yellow-25 border border-yellow-200 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                <p className="text-sm text-yellow-800 font-medium">
                  Ada perubahan yang belum disimpan
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </PengelolaSideBarMenu>
  );
};

export default ApplicationPreference;
