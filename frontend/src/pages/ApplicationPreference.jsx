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

import { useRef, useState } from "react";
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
    [],
  );

  //interval hari kunjungan properties
  const [tempInput, setTempInput] = useState(""); // contoh: "yafizham:28"
  const [specificUserIntervalDays, setSpecificUserIntervalDays] = useState([]); // Array final { username, days, userData }
  const [selectedUsername, setSelectedUsername] = useState(""); // Username yang dipilih dari rekomendasi
  const inputRef = useRef(null);
  const { data: userList } = useQuery({
    queryKey: ["smd-management-email"],
    queryFn: async () => {
      const res = await getAllAccount({
        username: smdManagementSearchKey,
      });
      return res;
    },
  });

  // rekomendasi username spesifik user (fetch sekali, filter di frontend)
  const { data: nameRecommendations, isLoading: isLoadingNameRecommendations } =
    useQuery({
      queryKey: ["specific-user-search"],
      queryFn: getAllAccount,
    });

  const [customerWhiteListKey, setCustomerWhiteListKey] = useState("");
  const [selectedCustomerWhiteListed, setSelectedCustomerWhitelistd] = useState(
    [],
  );
  const { data: customers } = useQuery({
    queryKey: ["customers", customerWhiteListKey],
    queryFn: async () => {
      const res = await CustomerApi.getAllCustomer(customerWhiteListKey);
      return res;
    },
  });

  // ambil data
  const { data: applicationSettingsData } = useQuery({
    queryKey: ["applicationSetting", "full"],
    queryFn: async () => {
      const res = await ApplicationSettingsApi.get();
      if (res?.data) {
        setDays(res.data.days);
        setSelectedUserForEmailTarget(res.data.SMDManagement || []);
        setIsCustomerAroundSectionShow(
          res.data.isCustomerAroundSectionShow || false,
        );
        setSelectedCustomerWhitelistd(res.data.whitelistCustomer || []);
        setSpecificUserIntervalDays(res.data.specificUserIntervalDays || []);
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
        (user) => user._id !== selected._id,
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
  const handleSelectUsername = (username) => {
    setSelectedUsername(username);
    // setelah pilih username, otomatis isi "username:" dan biarkan user ketik angka hari
    setTempInput(`${username}:`);

    // Kembalikan fokus ke input setelah milih username
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setTempInput(value);

    // Reset selectedUsername jika user mengubah username
    if (!value.includes(":")) {
      setSelectedUsername("");
    }

    // Jika sudah ada :, rekomendasi otomatis hilang karena kondisi render di bawah
  };

  const handleInputFocus = () => {};

  const handleEnterToAddSpecificIntervalDays = async () => {
    const parts = tempInput.split(":");
    const username = parts[0]?.trim();
    const days = parts[1]?.trim();

    if (!username || !days) {
      toast.error("Format harus 'username:jumlah hari'");
      return;
    }

    if (isNaN(days) || parseInt(days) <= 0) {
      toast.error("Jumlah hari harus berupa angka positif");
      return;
    }

    try {
      const response = await getAllAccount({ username });
      if (!response?.data?.length) {
        toast.error("Username tidak ditemukan");
        return;
      }

      const isDuplicate = specificUserIntervalDays.some(
        (item) => item.username.toLowerCase() === username.toLowerCase(),
      );

      if (isDuplicate) {
        toast.error("Username sudah ada dalam daftar");
        return;
      }

      setSpecificUserIntervalDays((prev) => [
        ...prev,
        {
          username: username,
          days: parseInt(days),
          userData: response.data[0],
        },
      ]);

      setIsDirty(true);

      // Reset input
      setTempInput("");
      setSelectedUsername("");

      // Fokus kembali ke input
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    } catch (_error) {
      toast.error("Gagal menambahkan user");
    }
  };

  const handleRemoveSpecificUser = (username) => {
    setSpecificUserIntervalDays((prev) =>
      prev.filter((item) => item.username !== username),
    );
    toast.success(`${username} dihapus dari daftar`);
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
      (user) => !user.email,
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
      specificUserIntervalDays: specificUserIntervalDays?.length
        ? specificUserIntervalDays
        : null,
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
                  Application Preference (per Organisasi)
                </h1>
              </div>
              <p className="text-gray-600 mt-2">
                Kelola pengaturan sistem dan preferensi organisasi
              </p>
            </div>
          </div>
        </div>

        {/* Settings Grid */}
        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          {/* Days Interval Setting */}
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="p-6 bg-white rounded-xl shadow-sm">
              {/* Header dengan efek lebih menarik */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center shadow-sm">
                  <RefreshCw className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Interval Hari Kunjungan Customer
                  </h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Atur batasan kunjungan ulang customer
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {/* Info Card dengan desain lebih modern */}
                <div className="relative p-5 bg-gradient-to-r from-blue-50 to-indigo-50/30 rounded-xl border border-blue-100/50 overflow-hidden">
                  {/* Decorative element */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/20 rounded-full -mr-8 -mt-8"></div>

                  <div className="relative">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      Menentukan interval hari pencegahan untuk kunjungan pada
                      customer sama oleh akun yang tidak booking.
                    </p>

                    <div className="mt-3 p-3 bg-white/80 backdrop-blur-sm rounded-lg border border-blue-100">
                      <p className="text-sm text-blue-700 flex items-start gap-2">
                        <span className="text-blue-500 font-medium">📌</span>
                        <span>
                          <span className="font-medium">Contoh 28 hari:</span>{" "}
                          User A tidak boleh mengunjungi toko R lagi hingga 28
                          hari berlalu. Rule ini tidak berlaku untuk user yang
                          booking.
                        </span>
                      </p>
                    </div>

                    <p className="text-xs text-gray-500 mt-3 italic">
                      Jika rule spesifik user tidak ada maka nilai default yang
                      diambil. Jika 0 artinya tidak ada batasan interval
                      kunjungan.
                    </p>
                  </div>
                </div>

                {/* Default Input dengan desain lebih elegan */}
                <div className="group">
                  <label className="flex items-center gap-3 text-sm font-medium text-gray-700 mb-2">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                    Default Interval
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1 max-w-xs">
                      <input
                        type="number"
                        min="0"
                        value={days}
                        onChange={handleDaysChange}
                        placeholder="Contoh: 28"
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all pl-10"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                        📅
                      </span>
                    </div>
                    <span className="text-sm text-gray-600 font-medium bg-gray-100 px-3 py-1.5 rounded-lg">
                      Hari
                    </span>
                  </div>
                </div>

                {/* Spesifik User Section */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                    <span className="text-sm font-medium text-gray-700">
                      Spesifik User (Opsional)
                    </span>
                    {specificUserIntervalDays.length > 0 && (
                      <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">
                        {specificUserIntervalDays.length} user
                      </span>
                    )}
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={tempInput}
                      onChange={handleInputChange}
                      onFocus={handleInputFocus}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && tempInput.includes(":")) {
                          e.preventDefault();
                          handleEnterToAddSpecificIntervalDays();
                        }
                      }}
                      placeholder="Ketik username untuk mencari..."
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all pl-10"
                      ref={inputRef}
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      👤
                    </span>

                    {isLoadingNameRecommendations && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
                      </div>
                    )}
                  </div>

                  {/* Recommendations Card */}
                  {!!tempInput &&
                    !tempInput.includes(":") &&
                    nameRecommendations?.data?.filter((user) =>
                      user.username
                        .toLowerCase()
                        .includes(tempInput.toLowerCase()),
                    ).length > 0 && (
                      <div className="mt-2 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                        <div className="px-3 py-2 bg-gray-50 border-b border-gray-200">
                          <p className="text-xs font-medium text-gray-500">
                            Ditemukan{" "}
                            {
                              nameRecommendations.data.filter((user) =>
                                user.username
                                  .toLowerCase()
                                  .includes(tempInput.toLowerCase()),
                              ).length
                            }{" "}
                            user
                          </p>
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-gray-100">
                          {nameRecommendations.data
                            .filter((user) =>
                              user.username
                                .toLowerCase()
                                .includes(tempInput.toLowerCase()),
                            )
                            .map((user, index) => (
                              <div
                                key={user.id}
                                className="px-4 py-3 hover:bg-blue-50 cursor-pointer transition-all duration-200 flex items-center gap-3 group"
                                onClick={() =>
                                  handleSelectUsername(user.username)
                                }
                              >
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                  <span className="text-xs font-medium text-blue-600">
                                    {user.username.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                                    {user.name}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    @{user.username}
                                  </p>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                  {/* Hint Messages dengan desain lebih menarik */}
                  {selectedUsername && !tempInput.includes(":") && (
                    <div className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50/50 px-3 py-2 rounded-lg">
                      <span className="text-lg">👆</span>
                      <span>Pilih username dari rekomendasi di atas</span>
                    </div>
                  )}

                  {tempInput.includes(":") && (
                    <div className="flex items-center justify-between gap-2 text-sm bg-green-50/50 px-3 py-2 rounded-lg">
                      <div className="flex items-center gap-2 text-green-600">
                        <span className="text-lg">⏎</span>
                        <span>
                          Tekan Enter untuk menambahkan{" "}
                          <span className="font-semibold">
                            {tempInput.split(":")[0]}
                          </span>{" "}
                          dengan{" "}
                          <span className="font-semibold">
                            {tempInput.split(":")[1] || "??"}
                          </span>{" "}
                          hari
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Daftar User Tags */}
                  {specificUserIntervalDays.length > 0 && (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-700">
                          Daftar User Spesifik
                        </p>
                        <p className="text-xs text-gray-500">
                          {specificUserIntervalDays.length} user terpilih
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {specificUserIntervalDays.map((item, index) => (
                          <div
                            key={item.username}
                            className="group relative flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-blue-50 to-blue-100/50 border border-blue-200 rounded-xl hover:shadow-md transition-all"
                            style={{
                              animation: `slideIn 0.3s ease-out ${index * 0.05}s`,
                            }}
                          >
                            <span className="text-sm text-blue-800">
                              <span className="font-medium">
                                {item.username}
                              </span>
                              <span className="text-blue-600 ml-1.5 text-xs bg-white/60 px-1.5 py-0.5 rounded-full">
                                {item.days} hr
                              </span>
                            </span>
                            <button
                              onClick={() =>
                                handleRemoveSpecificUser(item.username)
                              }
                              className="text-blue-300 hover:text-blue-600 focus:outline-none transition-colors"
                              title="Hapus user"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tambahkan CSS untuk animasi */}
            <style jsx>{`
              @keyframes slideIn {
                from {
                  opacity: 0;
                  transform: translateY(10px);
                }
                to {
                  opacity: 1;
                  transform: translateY(0);
                }
              }
            `}</style>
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
                            .includes(smdManagementSearchKey.toLowerCase()),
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
                                    (selected) => selected._id === user._id,
                                  )
                                    ? "bg-blue-600 border-blue-600"
                                    : "border-gray-300"
                                }`}
                              >
                                {selectedUserForEmailTarget.some(
                                  (selected) => selected._id === user._id,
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
                    Salesman Whitelist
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
                          Kunjungan Customer Sekitar" oleh sales tidak booking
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
                                  (selected) => selected._id === customer._id,
                                )
                              ) {
                                return prev.filter(
                                  (user) => user._id !== customer._id,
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
                                  (selected) => selected._id === customer._id,
                                )
                                  ? "bg-blue-600 border-blue-600"
                                  : "border-gray-300"
                              }`}
                            >
                              {selectedCustomerWhiteListed.some(
                                (selected) => selected._id === customer._id,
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
                                prev.filter(
                                  (user) => user._id !== customer._id,
                                ),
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
                        Fitur Customer Sekitar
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
                    applicationSettingsData?.data?.days?.toString() ?? "",
                  );
                  setSelectedUserForEmailTarget(
                    applicationSettingsData?.data?.SMDManagement || [],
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
