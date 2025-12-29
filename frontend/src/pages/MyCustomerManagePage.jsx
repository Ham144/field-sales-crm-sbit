import React, { useState } from "react";
import myCustomerApi from "@/api/myCustomerApi";
import CustomerApi from "@/api/CustomerApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { searchAccount } from "@/api/authApi";
import { Search, Plus, X, Users, Target, Table } from "lucide-react";
import BulkPaste from "@/components/BulkPaste";
import axiosInstance from "@/api/axiosInstance";

const MyCustomerManagePage = () => {
  const qc = useQueryClient();

  // State for user selection
  const [selectedUser, setSelectedUser] = useState(null);
  const [userSearch, setUserSearch] = useState("");

  // State for customer selection
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");

  // State for pagination and search
  const [myCustomerPage, setMyCustomerPage] = useState(0);
  const [myCustomerSearch, setMyCustomerSearch] = useState("");

  //bulk paste
  const [myCustomerParsed, setCustomerParsed] = useState([]);
  const [myCustomerMapping, setCustomerMapping] = useState({
    highlight: "",
    username: "",
    interval: "",
    startDate: "",
    expiredAt: "",
    target_customer_no: "",
    target_customer_number: "",
  });
  const [isFirstRowInclude, setIsFirstRowInclude] = useState(false);
  const {
    mutateAsync: handleSubmitBulkData,
    isPending: isPendingSubmitingData,
  } = useMutation({
    mutationKey: ["my-customers"],
    mutationFn: async () => {
      const data = isFirstRowInclude
        ? myCustomerParsed?.slice(1)
        : myCustomerParsed;
      const res = await axiosInstance.post(
        "/api/my-customer/bulk-mutation",
        data
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success("Customer berhasil di-assign");
      qc.invalidateQueries({ queryKey: ["my-customers"] });
      setCustomerParsed([]);
      document.getElementById("bulk_paste").close();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Terjadi kesalahan");
    },
  });

  // Query for accounts
  const { data: accounts } = useQuery({
    queryKey: ["all-accounts", userSearch],
    queryFn: () => searchAccount({ username: userSearch }),
  });

  // Query for customers
  const { data: customerList } = useQuery({
    queryKey: ["customers", customerSearch],
    queryFn: async () => await CustomerApi.getAllCustomer(),
    enabled: customerSearch?.length > 1,
  });

  // Query for my customer list
  const { data: myCustomerList, isLoading: isLoadingMyCustomers } = useQuery({
    queryKey: ["my-customers", myCustomerPage, myCustomerSearch],
    queryFn: async () =>
      await myCustomerApi.getList({
        page: myCustomerPage,
        searchKey: myCustomerSearch,
      }),
  });

  // Form state sesuai dengan MyCustomer model
  const [form, setForm] = useState({
    highlight: "",
    interval: "day",
    startDate: new Date().toISOString().slice(0, 10),
    expiredAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10), // 30 hari dari sekarang
  });

  // Reset pagination when search changes
  const handleSearchChange = (value) => {
    setMyCustomerSearch(value);
    setMyCustomerPage(0); // Reset to first page
  };

  // Pagination handlers
  const goToNextPage = () => {
    setMyCustomerPage((prev) => prev + 1);
  };

  const goToPrevPage = () => {
    if (myCustomerPage > 0) {
      setMyCustomerPage((prev) => prev - 1);
    }
  };

  // Mutation for assigning customers
  const { mutate: assignCustomers, isPending: isAssigning } = useMutation({
    mutationFn: async () => {
      const target = selectedCustomers.map((customer) => ({
        customer: customer.No, // Customer number
        targetNumber: customer.targetNumber,
      }));

      return await myCustomerApi.assign({
        highlight: form.highlight,
        userId: selectedUser._id,
        interval: form.interval,
        startDate: form.startDate,
        expiredAt: form.expiredAt,
        target: target,
      });
    },
    onSuccess: (res) => {
      toast.success(res?.message || "Customer berhasil di-assign");
      qc.invalidateQueries({ queryKey: ["my-customer-list"] });
      setSelectedUser(null);
      setSelectedCustomers([]);
      setForm({
        highlight: "",
        interval: "day",
        startDate: new Date().toISOString().slice(0, 10),
        expiredAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10),
      });
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Error assigning customers"),
  });

  // Filter user options berdasarkan pencarian - use accounts directly
  const filteredUserOptions = (accounts?.data || accounts || []).filter(
    (user) =>
      user.username?.toLowerCase().includes(userSearch.toLowerCase()) ||
      user.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  // Filter customer options berdasarkan pencarian
  const filteredCustomerOptions = (
    customerList?.data ||
    customerList ||
    []
  ).filter(
    (customer) =>
      customer.No?.toLowerCase().includes(customerSearch.toLowerCase()) ||
      customer.Name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
      customer.Address?.toLowerCase().includes(customerSearch.toLowerCase())
  );

  // Fungsi untuk select user (single selection)
  const selectUser = (user) => {
    setSelectedUser(user);
    setUserSearch("");
  };

  // Fungsi untuk remove selected user
  const removeSelectedUser = () => {
    setSelectedUser(null);
  };

  // Fungsi untuk toggle customer selection
  const toggleCustomer = (customer) => {
    const customerWithTarget = {
      ...customer,
      targetNumber: 1, // Default target number
    };

    setSelectedCustomers((prev) =>
      prev.some((c) => c.No === customer.No)
        ? prev.filter((c) => c.No !== customer.No)
        : [...prev, customerWithTarget]
    );
  };

  // Fungsi untuk remove customer
  const removeCustomer = (customerToRemove) => {
    setSelectedCustomers((prev) =>
      prev.filter((c) => c.No !== customerToRemove.No)
    );
  };

  // Fungsi untuk update customer target number
  const updateCustomerTarget = (customerNo, targetNumber) => {
    setSelectedCustomers((prev) =>
      prev.map((c) =>
        c.No === customerNo
          ? { ...c, targetNumber: Number(targetNumber) || 1 }
          : c
      )
    );
  };

  // Fungsi untuk clear semua customers
  const clearAllCustomers = () => {
    setSelectedCustomers([]);
  };

  return (
    <div className="mx-auto p-4 space-y-6 w-full backdrop container">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-primary">
          My Customer Management
        </h1>
        <p className="text-secondary-content text-sm mt-1">
          Tetapkan customer yang perlu didatangi dengan target quantity
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="space-y-4">
            {/* Highlight Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Highlight judul / nama sales
              </label>
              <input
                type="text"
                placeholder="Masukkan highlight atau judul..."
                className="input input-bordered w-full input-sm"
                value={form.highlight}
                onChange={(e) =>
                  setForm((f) => ({ ...f, highlight: e.target.value }))
                }
              />
            </div>

            {/* User Selection (Single Selection) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Untuk User
              </label>

              {/* Selected User Display */}
              {selectedUser && (
                <div className="flex items-center gap-2 mb-3 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {selectedUser.username?.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-sm text-gray-900 dark:text-white">
                      {selectedUser.username}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {selectedUser.email || selectedUser.role || "User"}
                    </div>
                  </div>
                  <button
                    onClick={removeSelectedUser}
                    className="text-red-500 hover:text-red-700 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Search Input */}
              {!selectedUser && (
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
              )}

              {/* User Options List */}
              {!selectedUser && userSearch.length > 1 && (
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-40 overflow-y-auto bg-white dark:bg-gray-800">
                  {filteredUserOptions.map((user) => (
                    <div
                      key={user._id}
                      className="flex items-center px-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0 cursor-pointer transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/30"
                      onClick={() => selectUser(user)}
                    >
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
                        <Plus className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  ))}

                  {filteredUserOptions.length === 0 && (
                    <div className="px-3 py-4 text-center text-gray-500 dark:text-gray-400 text-sm">
                      Tidak ada user ditemukan
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Customer Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer yang Akan Dikunjungi
              </label>

              {/* Customer Search Input */}
              <div className="relative mb-2">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search color="gray" size={16} />
                </div>
                <input
                  type="text"
                  placeholder="Cari customer..."
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
              </div>

              {/* Selected Customers */}
              {selectedCustomers.length > 0 && (
                <div className="space-y-2 mb-3">
                  {selectedCustomers.map((customer) => (
                    <div
                      key={customer.No}
                      className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/30 rounded-lg"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm text-gray-900 dark:text-white">
                          {customer.No} - {customer.Name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {customer.Address}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-600">Target:</label>
                        <input
                          type="number"
                          min={1}
                          className="w-16 px-2 py-1 text-xs border border-gray-300 rounded"
                          value={customer.targetNumber}
                          onChange={(e) =>
                            updateCustomerTarget(customer.No, e.target.value)
                          }
                        />
                      </div>
                      <button
                        onClick={() => removeCustomer(customer)}
                        className="text-red-500 hover:text-red-700 transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Customer Options List */}
              {customerSearch.length > 1 && (
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-40 overflow-y-auto bg-white dark:bg-gray-800">
                  {filteredCustomerOptions
                    .filter(
                      (customer) =>
                        !selectedCustomers.some(
                          (selected) => selected.No === customer.No
                        )
                    )
                    .map((customer) => (
                      <div
                        key={customer.No}
                        className="flex items-center px-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0 cursor-pointer transition-colors hover:bg-green-50 dark:hover:bg-green-900/30"
                        onClick={() => toggleCustomer(customer)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedCustomers.some(
                            (c) => c.No === customer.No
                          )}
                          onChange={() => toggleCustomer(customer)}
                          className="checkbox checkbox-sm checkbox-success mr-3"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-sm text-gray-900 dark:text-white">
                            {customer.No} - {customer.Name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {customer.Address}
                          </div>
                        </div>
                        <Plus className="w-4 h-4 text-gray-400" />
                      </div>
                    ))}

                  {filteredCustomerOptions.filter(
                    (customer) =>
                      !selectedCustomers.some(
                        (selected) => selected.No === customer.No
                      )
                  ).length === 0 && (
                    <div className="px-3 py-4 text-center text-gray-500 dark:text-gray-400 text-sm">
                      {filteredCustomerOptions.length === 0
                        ? "Tidak ada customer ditemukan"
                        : "Semua customer sudah dipilih"}
                    </div>
                  )}
                </div>
              )}

              {/* Clear All Customers */}
              {selectedCustomers.length > 0 && (
                <button
                  onClick={clearAllCustomers}
                  className="text-xs text-red-500 hover:text-red-700 mt-2 transition-colors"
                >
                  Kosongkan semua customer
                </button>
              )}
            </div>

            {/* Interval Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Interval Kunjungan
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

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  className="input input-bordered w-full input-sm"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal Berakhir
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
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                className={`btn btn-primary btn-sm flex-1 ${
                  isAssigning ? "loading" : ""
                }`}
                onClick={() => assignCustomers()}
                disabled={
                  isAssigning ||
                  !selectedUser ||
                  selectedCustomers.length === 0 ||
                  !form.highlight
                }
              >
                {isAssigning ? "Menyimpan..." : "Assign Customer"}
              </button>
            </div>
          </div>
        </div>

        {/* My Customer List Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4 justify-between">
            <h3 className="font-semibold text-gray-800">
              My Customer Assigment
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
              value={myCustomerSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              type="text"
              placeholder="Cari berdasarkan highlight..."
              className="input input-bordered w-full input-sm"
            />
          </div>

          {/* Loading State */}
          {isLoadingMyCustomers && (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-md"></span>
            </div>
          )}

          {/* My Customer List */}
          {!isLoadingMyCustomers && (
            <>
              {myCustomerList?.data?.length > 0 ? (
                <div className="space-y-4">
                  {/* My Customer Assignment Cards */}
                  <div className="flex flex-col gap-4">
                    {myCustomerList.data.map((myCustomer, index) => (
                      <div
                        key={`${myCustomer.userId}-${index}`}
                        className={`border-l-4 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 ${
                          new Date(myCustomer.expiredAt) < new Date()
                            ? "border-red-400 bg-red-50"
                            : "border-green-400 bg-white"
                        }`}
                      >
                        <div className="p-4">
                          {/* Header */}
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                <Users className="w-4 h-4" />
                              </div>
                              <div>
                                <h3 className="font-semibold text-gray-800">
                                  {myCustomer.highlight ||
                                    "My Customer Assignment"}
                                </h3>
                                <p className="text-xs text-gray-500">
                                  User ID: {myCustomer?.userIdObj?.username}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span
                                className={`badge badge-sm ${
                                  new Date(myCustomer.expiredAt) < new Date()
                                    ? "badge-error"
                                    : "badge-success"
                                }`}
                              >
                                {new Date(myCustomer.expiredAt) < new Date()
                                  ? "⏰ Kadaluarsa"
                                  : "✅ Aktif"}
                              </span>
                              <span className="badge badge-sm badge-info">
                                {myCustomer.target?.length || 0} Customer
                              </span>
                            </div>
                          </div>

                          {/* Customer List */}
                          <div className="space-y-2 mb-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Target className="w-4 h-4 text-blue-500" />
                              <span className="text-sm font-medium text-gray-700">
                                Customer Targets:
                              </span>
                            </div>
                            <div className="grid gap-2 max-h-32 overflow-y-auto">
                              {myCustomer.target
                                ?.slice(0, 5)
                                .map((target, targetIndex) => (
                                  <div
                                    key={targetIndex}
                                    className="flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 rounded-lg px-3 py-2"
                                  >
                                    <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                                      Customer: {target.customer}
                                    </span>
                                    <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
                                      Target: {target.targetNumber}
                                    </span>
                                  </div>
                                ))}
                              {myCustomer.target?.length > 5 && (
                                <div className="text-center">
                                  <span className="text-xs text-gray-500 dark:text-gray-400">
                                    +{myCustomer.target.length - 5} customer
                                    lainnya
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Interval and Dates */}
                          <div className="space-y-2 mb-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">
                                Interval:
                              </span>
                              <span className="font-medium text-gray-700 capitalize">
                                {myCustomer.interval === "day" && "Harian"}
                                {myCustomer.interval === "week" && "Mingguan"}
                                {myCustomer.interval === "month" && "Bulanan"}
                                {myCustomer.interval === "year" && "Tahunan"}
                                {myCustomer.interval === "forever" &&
                                  "Selamanya"}
                              </span>
                            </div>
                          </div>

                          {/* Timeline */}
                          <div className="border-t border-gray-200 pt-3">
                            <div className="flex justify-between text-xs text-gray-500">
                              <div className="text-center">
                                <div className="font-medium text-gray-700">
                                  Mulai
                                </div>
                                <div>
                                  {new Date(
                                    myCustomer.startDate
                                  ).toLocaleDateString("id-ID")}
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="font-medium text-gray-700">
                                  Berakhir
                                </div>
                                <div
                                  className={
                                    new Date(myCustomer.expiredAt) < new Date()
                                      ? "text-red-500 font-semibold"
                                      : ""
                                  }
                                >
                                  {new Date(
                                    myCustomer.expiredAt
                                  ).toLocaleDateString("id-ID")}
                                </div>
                              </div>
                              <div className="text-center">
                                <div className="font-medium text-gray-700">
                                  Update
                                </div>
                                <div>
                                  {new Date(
                                    myCustomer.updatedAt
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
                  {myCustomerPage > 0 && (
                    <div className="flex items-center justify-center gap-4 mt-8 pt-6 border-t border-gray-200">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={goToPrevPage}
                          disabled={myCustomerPage === 0}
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
                            {myCustomerPage + 1}
                          </span>
                        </div>

                        <button
                          onClick={goToNextPage}
                          className="btn btn-sm btn-outline gap-2"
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
                    <Users className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    {myCustomerSearch
                      ? "Assignment tidak ditemukan"
                      : "Belum ada customer assignment"}
                  </h3>
                  <p className="text-gray-500 text-sm max-w-md mx-auto">
                    {myCustomerSearch
                      ? "Coba ubah kata kunci pencarian atau buat assignment baru"
                      : "Mulai dengan membuat assignment customer pertama"}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <BulkPaste
        handleSubmitData={handleSubmitBulkData}
        infos={[
          `Opsi untuk interval adalaah berikut : "day", "week", "month", "year", "forever"`,
        ]}
        isFirstRowInclude={isFirstRowInclude}
        isPendingSubmitingData={isPendingSubmitingData}
        mapping={myCustomerMapping}
        parsed={myCustomerParsed}
        setIsFirstRowInclude={setIsFirstRowInclude}
        setMapping={setCustomerMapping}
        setParsed={setCustomerParsed}
        key={"bulk_paste"}
      />
    </div>
  );
};

export default MyCustomerManagePage;
