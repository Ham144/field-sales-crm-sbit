import React, { useState } from "react";
import individuTargetApi from "@/api/individuTargetApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { searchAccount } from "@/api/authApi";
import { Search, Table } from "lucide-react";
import BulkPaste from "@/components/BulkPaste";
import axiosInstance from "@/api/axiosInstance";

const IndividuTargetPage = () => {
  const qc = useQueryClient();
  //untuk pencarian user
  // State tambahan yang diperlukan
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const { data: accounts } = useQuery({
    queryKey: ["all-accounts", userSearch],
    queryFn: () => searchAccount({ username: userSearch }),
    enabled: userSearch?.length > 1,
  });
  const [parsed, setParsed] = useState([]);
  const [isFirstRowInclude, setIsFirstRowInclude] = useState(false);
  const [mapping, setMapping] = useState({
    username: "",
    expiredAt: "",
    mode: "",
    interval: "",
    targetNumber: "",
  });

  //pagination individu target
  const [individuTargetPage, setIndividuTargetPage] = useState(1);
  const [individuTargetSearch, setIndividuTargetSearch] = useState("");

  const { data: individuTargetList, isLoading: isLoadingTargets } = useQuery({
    queryKey: [
      "individu-target",
      "all",
      individuTargetPage,
      individuTargetSearch,
    ],
    queryFn: async () =>
      await individuTargetApi.all({
        page: individuTargetPage,
        searchKey: individuTargetSearch,
      }),
  });

  const {
    mutateAsync: handleSubmitBulkData,
    isPending: isPendingSubmitingData,
  } = useMutation({
    mutationKey: ["individu-target", "create"],
    mutationFn: async () => {
      const data = isFirstRowInclude ? parsed.slice(1) : parsed;

      await axiosInstance.post("/api/individu-target/bulk-mutation", data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["individu-target"] });
      setSelectedUsers([]);
      setParsed([]);
      document.getElementById("bulk_paste").close();
      setMapping({
        username: "",
        expiredAt: "",
        mode: "",
        interval: "",
        targetNumber: "",
      });
      toast.success("Berhasil");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Terjadi kesalahan");
    },
  });

  // Reset pagination when search changes
  const handleSearchChange = (value) => {
    setIndividuTargetSearch(value);
    setIndividuTargetPage(1); // Reset to first page
  };

  // Pagination handlers
  const goToNextPage = () => {
    if (individuTargetList?.hasNext) {
      setIndividuTargetPage((prev) => prev + 1);
    }
  };

  const goToPrevPage = () => {
    if (individuTargetList?.hasPrev) {
      setIndividuTargetPage((prev) => prev - 1);
    }
  };

  // Remove unnecessary userOptions layer - use accounts directly

  const [form, setForm] = useState({
    mode: "byVisitQuantity",
    interval: "day",
    targetNumber: 6,
    expiredAt: new Date().toISOString().slice(0, 10),
  });

  const { mutate: createTarget, isPending } = useMutation({
    mutationFn: (body) =>
      individuTargetApi.create({
        mode: body.mode,
        interval: body.interval,
        targetNumber: body.targetNumber,
        expiredAt: body.expiredAt,
        userIds: selectedUsers.map((user) => user._id),
      }),
    onSuccess: (res) => {
      toast.success(res?.message || "Target berhasil dibuat");
      qc.invalidateQueries({ queryKey: ["individu-target"] });
      setSelectedUsers([]);
    },
    onError: (err) => toast.error(err?.response?.data?.message || "error"),
  });

  const { mutate: deleteTarget, isPending: isDeleting } = useMutation({
    mutationFn: () =>
      individuTargetApi.delete({
        userIds: selectedUsers.map((user) => user._id),
      }),
    onSuccess: (res) => {
      toast.success(res?.message || "Target berhasil dihapus");
      qc.invalidateQueries({ queryKey: ["individu-target"] });
      setSelectedUsers([]);
    },
    onError: (err) => toast.error(err?.response?.data?.message || "error"),
  });

  // Filter user options berdasarkan pencarian - use accounts directly
  const filteredUserOptions = (accounts?.data || accounts || []).filter(
    (user) =>
      user.username?.toLowerCase().includes(userSearch.toLowerCase()) ||
      user.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  // Fungsi untuk toggle user selection - work with full user objects
  const toggleUser = (user) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u._id === user._id)
        ? prev.filter((u) => u._id !== user._id)
        : [...prev, user]
    );
  };

  // Fungsi untuk remove user
  const removeUser = (userToRemove) => {
    setSelectedUsers((prev) => prev.filter((u) => u._id !== userToRemove._id));
  };

  // Fungsi untuk clear semua user
  const clearAllUsers = () => {
    setSelectedUsers([]);
  };

  //untuk pencarian user END

  return (
    <div className="mx-auto p-4 space-y-6 w-full backdrop container">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold bg-gradient-to-r uppercase bg-clip-text text-primary text-transparent">
          Individu Target
        </h1>
        <p className="text-secondary-content text-sm mt-1">
          Atur target penjualan untuk tim
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="space-y-4">
            {/* User Selection dengan Multi-select dan Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Untuk User{" "}
              </label>

              {/* Search Input */}
              <div className="relative mb-2">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search color="gray" size={16} />
                </div>
                <input
                  type="text"
                  placeholder="Cari user..."
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>

              {/* Selected Users Chips */}
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {selectedUsers.map((user) => (
                    <div
                      key={user._id}
                      className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-2 rounded-xl text-sm flex items-center gap-2 transition-all hover:scale-105"
                    >
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {user.username?.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium">{user.username}</span>
                      <button
                        onClick={() => removeUser(user)}
                        className="hover:text-blue-900 dark:hover:text-blue-100 transition-colors ml-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* User Options List */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-40 overflow-y-auto bg-white dark:bg-gray-800">
                {filteredUserOptions
                  .filter(
                    (user) =>
                      !selectedUsers.some(
                        (selectedUser) => selectedUser._id === user._id
                      )
                  )
                  .map((user) => (
                    <div
                      key={user._id}
                      className="flex items-center px-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0 cursor-pointer transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/30"
                      onClick={() => toggleUser(user)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedUsers.some((u) => u._id === user._id)}
                        onChange={() => toggleUser(user)}
                        className="checkbox checkbox-sm checkbox-primary mr-3"
                      />
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                          {user.username?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-sm text-gray-900 dark:text-white">
                            {user.username}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {user.email || user.role || "User"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                {filteredUserOptions.filter(
                  (user) =>
                    !selectedUsers.some(
                      (selectedUser) => selectedUser._id === user._id
                    )
                ).length === 0 && (
                  <div className="px-3 py-4 text-center text-gray-500 dark:text-gray-400 text-sm">
                    {filteredUserOptions.length === 0
                      ? "Tidak ada user ditemukan"
                      : "Semua user sudah dipilih"}
                  </div>
                )}
              </div>

              {/* Kosongkan semua */}
              {selectedUsers.length > 0 && (
                <button
                  onClick={clearAllUsers}
                  className="text-xs text-red-500 hover:text-red-700 mt-2 transition-colors"
                >
                  Kosongkan semua
                </button>
              )}
            </div>

            {/* Mode Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mode Target
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className={`btn btn-outline btn-sm ${
                    form.mode === "byProductQuantity"
                      ? "btn-primary border-primary"
                      : ""
                  }`}
                  onClick={() =>
                    setForm((f) => ({ ...f, mode: "byProductQuantity" }))
                  }
                >
                  Product Quantity
                </button>
                <button
                  type="button"
                  className={`btn btn-outline btn-sm ${
                    form.mode === "byVisitQuantity"
                      ? "btn-primary border-primary"
                      : ""
                  }`}
                  onClick={() =>
                    setForm((f) => ({ ...f, mode: "byVisitQuantity" }))
                  }
                >
                  Visit Quantity
                </button>
              </div>
            </div>

            {/* Interval Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Interval
              </label>
              <select
                className="select select-bordered w-full select-sm"
                value={form.interval}
                onChange={(e) =>
                  setForm((f) => ({ ...f, interval: e.target.value }))
                }
              >
                <option value="day">Harian</option>
                <option value="week">Mingguan</option>
                <option value="month">Bulanan</option>
                <option value="year">Tahunan</option>
                <option value="forever">Selamanya</option>
              </select>
            </div>

            {/* Target Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Number
              </label>
              <input
                type="number"
                min={1}
                className="input input-bordered w-full input-sm"
                value={form.targetNumber}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    targetNumber: Number(e.target.value),
                  }))
                }
                placeholder="Masukkan jumlah target"
              />
            </div>

            {/* Expired At */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tanggal Kadaluarsa
              </label>
              <input
                type="date"
                className="input input-bordered w-full input-sm"
                value={form.expiredAt}
                onChange={(e) =>
                  setForm((f) => ({ ...f, expiredAt: e.target.value }))
                }
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                className={`btn btn-primary btn-sm flex-1 ${
                  isPending ? "loading" : ""
                }`}
                onClick={() => createTarget(form)}
                disabled={isPending || selectedUsers.length === 0}
              >
                {isPending ? "Menyimpan..." : "Simpan Target"}
              </button>
              <button
                className={`btn btn-outline btn-error btn-sm ${
                  isDeleting ? "loading" : ""
                }`}
                onClick={() => deleteTarget()}
                disabled={isDeleting}
              >
                {isDeleting ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>

        {/* Target List Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 ">
          <div className="flex items-center gap-2 mb-4 justify-between">
            <h3 className="font-semibold text-gray-800">
              Daftar Target Individu
            </h3>
            <button
              onClick={() => {
                document.getElementById("bulk_paste").showModal();
              }}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
            >
              <Table size={18} />
              Bulk Paste
            </button>
          </div>

          {/* Search Input */}
          <div className="mb-4">
            <input
              value={individuTargetSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              type="text"
              placeholder="Cari berdasarkan username..."
              className="input input-bordered w-full input-sm"
            />
          </div>

          {/* Loading State */}
          {isLoadingTargets && (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-md"></span>
            </div>
          )}

          {/* Target List */}
          {!isLoadingTargets && (
            <>
              {individuTargetList?.data?.length > 0 ? (
                <div className="space-y-4">
                  {/* Target Cards */}
                  <div className="flex flex-col gap-4">
                    {individuTargetList.data.map((target, index) => (
                      <div
                        key={`${target.userId}-${index}`}
                        className={`border-l-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 ${
                          new Date(target.expiredAt) < new Date()
                            ? "border-red-400 bg-red-50"
                            : target.mode === "byProductQuantity"
                            ? "border-blue-400 bg-white"
                            : "border-green-400 bg-white"
                        }`}
                      >
                        <div className="p-4">
                          {/* Header */}
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                {target.username?.charAt(0) || "U"}
                              </div>
                              <div>
                                <h3 className="font-semibold text-gray-800">
                                  {target?.username || "Tidak diketahui"}
                                </h3>
                                <p className="text-xs text-gray-500">
                                  ID: {target._id.slice(-8)}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span
                                className={`badge badge-sm ${
                                  target.mode === "byProductQuantity"
                                    ? "badge-primary"
                                    : "badge-secondary"
                                }`}
                              >
                                {target.mode === "byProductQuantity"
                                  ? "📦 Produk"
                                  : "🧭 Kunjungan"}
                              </span>
                              <span
                                className={`badge badge-sm ${
                                  new Date(target.expiredAt) < new Date()
                                    ? "badge-error"
                                    : "badge-success"
                                }`}
                              >
                                {new Date(target.expiredAt) < new Date()
                                  ? "⏰ Kadaluarsa"
                                  : "✅ Aktif"}
                              </span>
                            </div>
                          </div>

                          {/* Target Details */}
                          <div className="space-y-2 mb-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">
                                Target:
                              </span>
                              <span className="font-semibold text-lg text-blue-600">
                                {target.targetNumber.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">
                                Interval:
                              </span>
                              <span className="font-medium text-gray-700 capitalize">
                                {target.interval === "day" && "Harian"}
                                {target.interval === "week" && "Mingguan"}
                                {target.interval === "month" && "Bulanan"}
                                {target.interval === "year" && "Tahunan"}
                                {target.interval === "forever" && "Selamanya"}
                              </span>
                            </div>
                          </div>

                          {/* Timeline */}
                          <div className="border-t border-gray-200 pt-3">
                            <div className="flex justify-between text-xs text-gray-500">
                              <div className="text-center">
                                <div className="font-medium text-gray-700">
                                  Dibuat
                                </div>
                                <div>
                                  {new Date(
                                    target.createdAt
                                  ).toLocaleDateString("id-ID")}
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="font-medium text-gray-700">
                                  Kadaluarsa
                                </div>
                                <div
                                  className={
                                    new Date(target.expiredAt) < new Date()
                                      ? "text-red-500 font-semibold"
                                      : ""
                                  }
                                >
                                  {new Date(
                                    target.expiredAt
                                  ).toLocaleDateString("id-ID")}
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="font-medium text-gray-700">
                                  Update
                                </div>
                                <div>
                                  {new Date(
                                    target.updatedAt
                                  ).toLocaleDateString("id-ID")}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  {individuTargetList.totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-gray-200">
                      <div className="text-sm text-gray-600">
                        Menampilkan{" "}
                        <span className="font-semibold">
                          {(individuTargetList.page - 1) * 20 + 1}
                        </span>{" "}
                        -{" "}
                        <span className="font-semibold">
                          {Math.min(
                            individuTargetList.page * 20,
                            individuTargetList.total
                          )}
                        </span>{" "}
                        dari{" "}
                        <span className="font-semibold">
                          {individuTargetList.total}
                        </span>{" "}
                        target
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={goToPrevPage}
                          disabled={!individuTargetList.hasPrev}
                          className="btn btn-sm btn-outline gap-2 disabled:btn-disabled"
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
                              strokeWidth={2}
                              d="M15 19l-7-7 7-7"
                            />
                          </svg>
                          Sebelumnya
                        </button>

                        <div className="flex items-center gap-1">
                          <span className="px-3 py-1 bg-blue-500 text-white rounded text-sm font-medium">
                            {individuTargetList.page}
                          </span>
                          <span className="text-gray-500 text-sm">dari</span>
                          <span className="text-gray-700 text-sm font-medium">
                            {individuTargetList.totalPages}
                          </span>
                        </div>

                        <button
                          onClick={goToNextPage}
                          disabled={!individuTargetList.hasNext}
                          className="btn btn-sm btn-outline gap-2 disabled:btn-disabled"
                        >
                          Selanjutnya
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-12 h-12 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    {individuTargetSearch
                      ? "Target tidak ditemukan"
                      : "Belum ada target"}
                  </h3>
                  <p className="text-gray-500 text-sm max-w-md mx-auto">
                    {individuTargetSearch
                      ? "Coba ubah kata kunci pencarian atau buat target baru"
                      : "Mulai dengan membuat target pertama untuk tim Anda"}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <BulkPaste
        key={"bulk_paste"}
        handleSubmitData={handleSubmitBulkData}
        isFirstRowInclude={isFirstRowInclude}
        setIsFirstRowInclude={setIsFirstRowInclude}
        isPendingSubmitingData={isPendingSubmitingData}
        parsed={parsed}
        setParsed={setParsed}
        mapping={mapping}
        setMapping={setMapping}
        infos={[
          "username sebagai identifier utama, jika sama maka itu masih satu agenda",
          "expiredAt format bebas",
          `interval options  : "day", "week", "month", "year", "forever"`,
          `mode harus diantara ini : "byProductQuantity", "byVisitQuantity"`,
          "expired kosong akan diisi nilai default 90 hari",
          "interval boleh kosong, default: day",
        ]}
      />
    </div>
  );
};

export default IndividuTargetPage;
