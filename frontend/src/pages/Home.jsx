import React, { useState } from "react";
import {
  Package,
  History,
  Crown,
  CheckCircle,
  ChevronDown,
  Rocket,
} from "lucide-react";
import { APP_DESC, APP_NAME, bulan } from "@/api/constant";
import { useNavigate } from "react-router-dom";
import { useUserInfo } from "@/store";
import { useMutation, useQuery } from "@tanstack/react-query";
import flowInstanceApi from "@/api/flowInstanceApi";
import OrgApi from "@/api/orgApi";
import { switchOrg } from "@/api/authApi";
import toast from "react-hot-toast";
import axiosInstance from "@/api/axiosInstance";

const Home = () => {
  const navigate = useNavigate();
  const { userInfo } = useUserInfo();

  const [selectedCustomer, setSelectedCustomer] = useState("");

  const { data: orgList } = useQuery({
    queryKey: ["orgList"],
    queryFn: () => OrgApi.getAllOrg("*"),
    enabled: !!userInfo._id,
  });

  const { mutateAsync: handleSwitchOrg, isPending: switching } = useMutation({
    mutationKey: ["userInfo"],
    mutationFn: async (id) => switchOrg({ targetOrg: id }),
    onSuccess: async () => {
      window.location.reload();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Terjadi kesalahan");
    },
  });

  const {
    data: customerAround,
    isFetching: isFetchingCustomerAround,
    error: customerAroundError,
  } = useQuery({
    queryKey: ["collectCustomerAround"],
    queryFn: async () => {
      const position = await new Promise((resolve, reject) => {
        window.navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000,
        });
      });
      const res = await axiosInstance.get(
        "/api/customer/collectCustomerAround",
        {
          params: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            maxDistance: 1000, // 1km radius (sesuai default backend)
          },
        }
      );
      return res.data;
    },
    enabled: !!userInfo._id, // Hanya jalankan jika user sudah login
    refetchInterval: 60000, // Refresh setiap  1 menit
    retry: 2,
  });

  const quickActions = [
    {
      title: "Kunjungan Baru",
      description: "Membuat kunjungan baru",
      icon: <Rocket className="w-6 h-6" />,
      color: "bg-blue-100 text-blue-600",
      path: "/kunjungan",
    },
    {
      title: "Lihat Semua Kunjungan yang belum di review",
      description: "Lihat hasil kunjungan anda disini",
      icon: <History className="w-6 h-6" />,
      color: "bg-green-100 text-green-600",
      path: "/process?overallStatus=in-progress",
    },
  ];

  const { data: myTasksQuery, isLoading } = useQuery({
    queryKey: ["myTasks"],
    queryFn: flowInstanceApi.getMyTasks,
  });

  if (switching) {
    return (
      <div className="flex items-center justify-center h-screen">
        <span className="loading loading-ring w-28 loading-xl"></span>
      </div>
    );
  }

  return (
    <div className="relative pb-20 min-h-screen overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      {/* Background only */}
      <div className="max-w-7xl mx-auto max-w-screen overflow-hidden z-10">
        {/* Header with tech badge */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-3 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-sm shadow-sm border border-gray-200">
            <div className="w-2 h-2 bg-green-500 rounded-sm animate-pulse"></div>
            <span className="text-xs font-medium text-gray-600">
              beta 0.0.9
            </span>
          </div>
          <h1 className="text-3xl font-semibold bg-clip-text font-mono text-primary-content">
            {APP_NAME}
            {
              orgList?.data?.find((org) => org._id === userInfo.org)
                ?.organizationName
            }
          </h1>
          <p className="text-secondary">{APP_DESC}</p>
        </div>

        {/* Customer Area Sekitar */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h2 className="text-xl text-start font-semibold text-primary-content">
                Customer di Sekitar
              </h2>
              <p className="text-sm text-secondary-content">
                Daftar customer dalam radius 1km dari lokasi Anda
              </p>
            </div>

            <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-sm">
              <div
                className={`w-2 h-2 rounded-sm animate-pulse ${
                  isFetchingCustomerAround ? "bg-blue-500" : "bg-green-500"
                }`}
              ></div>
              <span className="text-xs font-medium text-blue-800">
                {isFetchingCustomerAround
                  ? "Memuat..."
                  : `${customerAround?.data?.length || 0} Customer`}
              </span>
            </div>
          </div>

          {customerAroundError ? (
            <div className="p-8 backdrop rounded-sm border border-red-200 text-center shadow-sm bg-red-50">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-sm mb-4">
                <svg
                  className="w-8 h-8 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="font-medium text-red-800 mb-1">
                Gagal Mengambil Data Customer
              </h3>
              <p className="text-red-600 text-sm max-w-md mx-auto">
                {customerAroundError.message ||
                  "Tidak dapat mengakses lokasi atau server"}
              </p>
            </div>
          ) : isFetchingCustomerAround ? (
            <div className="grid place-items-center h-48 rounded-sm bg-gray-50">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-sm h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
                <span className="text-sm text-gray-500">
                  Mengambil data customer...
                </span>
              </div>
            </div>
          ) : !customerAround?.data?.length ? (
            <div className="p-8 backdrop rounded-sm border text-center shadow-sm">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-sm mb-4">
                <svg
                  className="w-8 h-8 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <h3 className="font-medium text-primary-content mb-1">
                Tidak Ada Customer di Sekitar
              </h3>
              <p className="text-primary-content text-sm max-w-md mx-auto">
                Tidak ada customer dalam radius 1km dari lokasi Anda saat ini
              </p>
            </div>
          ) : (
            <div className="glass rounded-sm shadow-sm border border-gray-200 overflow-hidden ">
              {/* Table Header */}
              <div className="grid max-md:hidden grid-cols-12 bg-gray-50 px-6 py-3 border-b border-gray-200">
                <div className="col-span-4 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Customer
                </div>
                <div className="col-span-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jarak
                </div>
                <div className="col-span-5 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </div>
              </div>

              <div className="divide-y divide-gray-100 backdrop">
                {customerAround?.data?.map((customer) => (
                  <div
                    key={customer._id}
                    onClick={() => {
                      setSelectedCustomer(customer);
                      document.getElementById("customer-option").showModal();
                    }}
                    className="cursor-pointer transition-colors hover:bg-white"
                  >
                    {/* ✅ Mobile Card View */}
                    <div className="block md:hidden p-4 space-y-2">
                      {/* Nama Customer */}
                      <div>
                        <p className="font-medium text-gray-900 break-words">
                          {customer.Name || "Nama tidak tersedia"}
                        </p>
                        <p className="text-xs text-gray-500">
                          No: {customer.No}
                        </p>
                      </div>

                      {/* Jarak */}
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">
                          {customer.distanceFormatted}
                        </span>
                        {customer.distanceKm < 0.1 && (
                          <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full">
                            <svg
                              className="w-3 h-3 mr-1"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            Dekat
                          </span>
                        )}
                      </div>

                      {/* Kunjungan */}
                      <div className="flex items-center gap-2">
                        {customer.monthlyVisits?.map((visitCount, index) => (
                          <div
                            key={index}
                            className="flex flex-col items-center"
                          >
                            <div
                              className={`w-8 h-8 rounded-sm flex items-center justify-center text-xs font-medium ${
                                visitCount > 0
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {visitCount}
                            </div>
                            <span className="text-primary-content mt-2">
                              {bulan[new Date().getMonth() - 4 + index]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* ✅ Desktop Table/Grid View */}
                    <div className="hidden md:grid md:grid-cols-12 md:px-6 md:py-4 md:items-center">
                      {/* Nama Customer */}
                      <div className="col-span-4">
                        <p className="font-medium text-gray-900 text-wrap">
                          {customer.Name || "Nama tidak tersedia"}
                        </p>
                        <p className="text-xs text-gray-500">
                          No: {customer.No}
                        </p>
                      </div>

                      {/* Jarak */}
                      <div className="col-span-3 flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">
                          {customer.distanceFormatted}
                        </span>
                        {customer.distanceKm < 0.1 && (
                          <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-yellow-800 bg-yellow-100 rounded-full">
                            <svg
                              className="w-3 h-3 mr-1"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            Dekat
                          </span>
                        )}
                      </div>

                      {/* Kunjungan */}
                      <div className="col-span-5 flex items-center gap-2">
                        {customer.monthlyVisits?.map((visitCount, index) => (
                          <div
                            key={index}
                            className="flex flex-col items-center"
                          >
                            <div
                              className={`w-8 h-8 rounded-sm flex items-center justify-center text-xs font-medium ${
                                visitCount > 0
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {visitCount}
                            </div>
                            <span className="text-primary-content mt-2">
                              {bulan[new Date().getMonth() - 4 + index]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* My Tasks Section - Enhanced Modern Table */}
        <div className="mb-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h2 className="text-xl text-start font-semibold text-primary-content">
                Untuk Anda
              </h2>
              <p className="text-sm text-secondary-content max-md:hidden">
                Kelanjutan untuk anda
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-sm">
                <div className="w-2 h-2 bg-blue-500 rounded-sm animate-pulse"></div>
                <span className="text-xs font-medium text-blue-800">
                  {myTasksQuery?.data?.length || 0} Pending
                </span>
              </div>

              <div className="relative group w-full md:w-72">
                <select
                  onChange={(e) => handleSwitchOrg(e.target.value)}
                  className="w-full pl-4 pr-10 py-3 border border-gray-300 rounded-sm bg-white/95 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer font-medium text-gray-700 appearance-none"
                >
                  {orgList?.data?.map((org) => (
                    <option
                      selected={org._id === userInfo?.org}
                      key={org._id}
                      value={org._id}
                    >
                      {org?.organizationName}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none transition-transform duration-300 group-hover:translate-y-0.5">
                  <ChevronDown className="w-5 h-5 text-gray-500 group-hover:text-blue-600 transition-colors" />
                </div>
                <span className="absolute left-4 -top-2.5 px-1.5 text-xs font-medium bg-white text-gray-500 transition-all duration-300 group-focus-within:text-blue-600">
                  Organization
                </span>
              </div>
            </div>
          </div>
          {/* tugas yang sedang berada di saya  */}
          {isLoading ? (
            <div className="grid place-items-center h-48 rounded-sm bg-gray-50">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-sm h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
                <span className="text-sm text-gray-500">Memuat data...</span>
              </div>
            </div>
          ) : !myTasksQuery?.data?.length ? (
            <div className="p-8 backdrop rounded-sm border  text-center shadow-sm">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-50 rounded-sm mb-4">
                <CheckCircle className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-medium text-primary-content mb-1">
                All caught up!
              </h3>
              <p className="text-primary-content text-sm max-w-md mx-auto">
                Tidak ada kunjungan yang membutuhkan kelanjutan anda
              </p>
            </div>
          ) : (
            <div className="glass rounded-sm shadow-sm border border-gray-200 overflow-hidden">
              {myTasksQuery?.data?.length > 0 && (
                <h3 className="text-xl py-2 border-b w-96 mx-auto text-white font-light text-center">
                  Menunggu Kelanjutan Anda
                </h3>
              )}
              {/* Table Header */}
              <div className="grid grid-cols-12 bg-gray-50 px-6 py-3 border-b border-gray-200">
                <div className="col-span-1 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tanggal
                </div>
                <div className="col-span-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Title
                </div>
                <div className="col-span-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </div>
                <div className="col-span-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Requestor
                </div>
                <div className="col-span-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Global Index
                </div>
                <div className="col-span-1 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Template
                </div>
              </div>

              {/* Table Rows */}
              <div className="divide-y backdrop  divide-gray-100">
                {myTasksQuery.data.map((task) => (
                  <div
                    key={task._id}
                    onClick={() => navigate(`/status/fulfillment/${task._id}`)}
                    className="grid grid-cols-12 px-6 py-4 items-center hover:bg-white transition-colors cursor-pointer group"
                  >
                    {/* Tanggal */}
                    <div className="col-span-1">
                      <p className="text-xs text-gray-500">
                        {new Date(task.createdAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(task.createdAt).toLocaleString("id-ID", {
                          timeStyle: "short",
                        })}
                      </p>
                    </div>

                    {/* Permintaan */}
                    <div className="col-span-3">
                      <p className="font-medium text-gray-900 group-hover:text-blue-600 truncate">
                        {task.instanceTitle || "Untitled Request"}
                      </p>
                      <p className="text-xs text-gray-500 truncate flex-wrap text-wrap">
                        {task.flowTemplate?.title}
                      </p>
                    </div>

                    {/* Status */}
                    <div className="col-span-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-sm text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200 ">
                        {task.currentStatusTitle}
                      </span>
                    </div>

                    {/* Requestor */}
                    <div className="col-span-2">
                      <p className="text-sm text-gray-700 truncate">
                        {task.requestedByUsername}
                      </p>
                    </div>

                    {/* Global Index */}
                    <div className="col-span-2">
                      <p className="text-sm text-gray-700">
                        {task.globalIndex}
                      </p>
                    </div>

                    {/* Template */}
                    <div className="col-span-2">
                      <p className="text-sm text-gray-700 truncate">
                        {task.flowTemplateTitle}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions - Startup Style */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-primary-content mb-6">
            Aksi Cepat
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <button
              onClick={() => navigate("/management/flow")}
              className=" p-5 backdrop rounded-sm border border-gray-200 hover:border-blue-300 transition-all text-left group hover:shadow-md"
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-sm  transition-colors`}>
                  <Crown className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-primary-content mb-1">
                    Organization Owner
                  </h3>
                  <p className="text-sm text-primary-content line-clamp-2">
                    {userInfo?.displayName || userInfo?.username}
                  </p>
                  <span className="inline-block mt-2 text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-sm">
                    IT Only
                  </span>
                </div>
              </div>
            </button>

            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => navigate(action.path)}
                className=" p-5 backdrop rounded-sm border border-gray-200 hover:border-blue-300 transition-all text-left group hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-sm ${action.color
                      .replace("bg-", "bg-")
                      .replace(
                        "text-",
                        "text-"
                      )} bg-opacity-10 group-hover:bg-opacity-20 transition-colors`}
                  >
                    {action.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-primary-content mb-1">
                      {action.title}
                    </h3>
                    <p className="text-sm text-primary-content line-clamp-2">
                      {action.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
      <dialog id="customer-option" className="modal">
        <div className="modal-box p-0 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-6">
            <h3 className="font-bold text-xl">Customer Options</h3>
            <p className="text-gray-300 text-sm mt-1">
              Select an action for {selectedCustomer?.Name}
            </p>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="grid grid-cols-1 gap-3">
              <button
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 group"
                onClick={() => {
                  navigate(`/kunjungan?customer=${selectedCustomer?.No}`);
                }}
              >
                <div className="flex items-center">
                  <div className="bg-blue-100 p-2 rounded-lg mr-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 text-blue-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-gray-800">Buat Kunjungan</p>
                    <p className="text-sm text-gray-500">
                      Create a customer visit
                    </p>
                  </div>
                </div>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-gray-400 group-hover:text-blue-500 transition-colors"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>

              <button
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-green-500 hover:bg-green-50 transition-all duration-200 group"
                onClick={() =>
                  navigate(`/customer-detail/${selectedCustomer?.No}`)
                }
              >
                <div className="flex items-center">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 text-green-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-gray-800">Customer Detail</p>
                    <p className="text-sm text-gray-500">
                      View customer information
                    </p>
                  </div>
                </div>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-gray-400 group-hover:text-green-500 transition-colors"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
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

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 flex justify-end">
            <form method="dialog">
              <button className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-lg transition-colors">
                Close
              </button>
            </form>
          </div>
        </div>

        {/* Modal backdrop */}
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </div>
  );
};

export default React.memo(Home);
