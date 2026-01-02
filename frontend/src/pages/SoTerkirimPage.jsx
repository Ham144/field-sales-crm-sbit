"use client";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import SalesOrderApi from "@/api/SalesOrderApi";
import { useUserInfo } from "@/store";
import { useNavigate } from "react-router";
import { CheckCircle, Clock, X, Plus, Search, Ban } from "lucide-react";
import SalesOrderDetailModal from "@/components/SalesOrderDetailModal";

export const STATUS = Object.freeze({
  PENDING: "pending",
  COMPLETED: "completed",
  CANCELED: "canceled",
});

export const RETURN_VALUE_TYPE = Object.freeze({
  SMA: "SMA",
  SMD: "SMD",
});

function SoTerkirimPage() {
  const [selectedSalesOrder, setSelectedSalesOrder] = useState(null);

  const { userInfo } = useUserInfo();
  const navigate = useNavigate();
  const [status, setStatus] = useState(STATUS.COMPLETED);
  const [return_valueType, setReturn_valueType] = useState(
    RETURN_VALUE_TYPE.SMD
  );

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const {
    data: salesOrderList,
    isLoading: isLoadingList,
    refetch: refetchSalesOrder,
  } = useQuery({
    queryKey: ["salesOrders", search, page, status, return_valueType], // ✅ search dimasukkan agar query auto update
    queryFn: async () =>
      await SalesOrderApi.getAllSalesOrder({
        page: page,
        searchKey: search,
        status,
        return_valueType,
      }),
  });

  // tombol clear search
  const handleClearSearch = () => {
    setSearch("");
    refetchSalesOrder(); // optional, karena queryKey sudah berubah
  };

  useEffect(() => {
    if (userInfo?.description === "OVERDUE") {
      navigate("/not-found");
    }
  }, [userInfo?.description]);

  return (
    <div className="flex items-center flex-col mx-auto container min-h-screen justify-center">
      <div className="bg-gradient-to-r from-blue-900 to-blue-800 rounded-2xl p-6 mb-6 shadow-2xl border border-blue-700/50">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Search and Tabs Container */}
          <div className="flex-1 max-w-4xl">
            {/* Search Bar */}
            <div className="relative mb-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-300 z-20" />
                <input
                  type="text"
                  placeholder="Cari sales order..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-12 pr-10 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-300 "
                />
                {search.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-blue-200 hover:text-white transition-colors duration-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-1 border border-white/20">
              <div className="flex space-x-1">
                {/* Complete SO Tab */}
                <button
                  onClick={() => setStatus(STATUS.COMPLETED)}
                  className={`flex items-center justify-center gap-1 px-3 py-4 rounded-lg font-semibold transition-all duration-300 group ${
                    status == STATUS.COMPLETED
                      ? "bg-white text-blue-900 shadow-lg shadow-blue-500/25"
                      : "text-blue-100 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <CheckCircle className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                  Completed
                </button>
                {/* Pending SO Tab */}
                <button
                  onClick={() => setStatus(STATUS.PENDING)}
                  className={`flex items-center justify-center gap-1 px-3 py-4 rounded-lg font-semibold transition-all duration-300 flex-1 group ${
                    status == STATUS.PENDING
                      ? "bg-amber-400 text-amber-900 shadow-lg shadow-amber-500/25"
                      : "text-blue-100 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Clock className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                  Pending
                </button>{" "}
                {/* canceled SO Tab */}
                <button
                  onClick={() => setStatus(STATUS.CANCELED)}
                  className={`flex items-center justify-center gap-1 px-3 py-4 rounded-lg font-semibold transition-all duration-300 flex-1 group ${
                    status == STATUS.CANCELED
                      ? "bg-amber-400 text-amber-900 shadow-lg shadow-amber-500/25"
                      : "text-blue-100 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Ban className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                  Canceled
                </button>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-center lg:justify-end flex-col gap-y-2">
            <button
              onClick={() => navigate("/so-langsung")}
              className="flex items-center gap-2 px-6 py-3 bg-white text-blue-900 hover:bg-blue-50 font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              <Plus className="w-5 h-5" />
              New Order
            </button>
            <div className="form-control space-y-2">
              <label className="flex items-center justify-between p-3 bg-white border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors duration-200">
                <span className="font-medium text-gray-800">SMA</span>
                <input
                  type="radio"
                  name="SMA-SMD"
                  className="radio radio-error"
                  onChange={() => {
                    setReturn_valueType("SMA");
                  }}
                  checked={return_valueType == "SMA"}
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-white border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors duration-200">
                <span className="font-medium text-gray-800">SMD</span>
                <input
                  type="radio"
                  name="SMA-SMD"
                  className="radio radio-error"
                  onChange={() => {
                    setReturn_valueType("SMD");
                  }}
                  checked={return_valueType == "SMD"}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Detail inline (mengganti dialog) */}
      <SalesOrderDetailModal
        key={"SalesOrderDetailModal"}
        selectedSalesOrder={selectedSalesOrder}
        requiringRefecth={refetchSalesOrder}
      />
      {/* Sales Order List */}
      <ul className="max-w-2xl  md:h-[70vh]  max-md:h-[80vh]  overflow-y-auto gap-y-4 flex flex-col mx-auto w-full gap-4 mt-6">
        {isLoadingList ? (
          <div className="flex justify-center items-center">
            <span className="loading loading-ring loading-lg"></span>
          </div>
        ) : (
          salesOrderList.data?.map((so) => (
            <li
              key={so._id}
              onClick={() => {
                setSelectedSalesOrder(so);
                document.getElementById("SalesOrderDetailModal").showModal();
              }}
              className="bg-white p-3 rounded-sm text-slate-600 cursor-pointer"
            >
              <div className="flex flex-col w-full">
                <p className="font-semibold text-gray-800">{so.return_value}</p>

                <div className="flex justify-between mt-1">
                  <p className="text-sm text-gray-600">{so.DocumentNo}</p>

                  <div className="flex flex-col items-end">
                    <p className="text-sm text-gray-700 ">
                      {so.customer?.Name ?? "-"}
                    </p>
                    <p className="text-sm text-gray-700">
                      Rp{" "}
                      {Intl.NumberFormat("id-ID").format(so.SalesLineTotal) ??
                        "-"}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-gray-500 mt-1">
                  {so.RequestDeliveryDate
                    ? new Date(so.RequestDeliveryDate).toLocaleDateString(
                        "id-ID",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )
                    : "-"}
                </p>
              </div>
              <span className="text-gray-400">›</span>
            </li>
          ))
        )}
      </ul>
      <div className="flex items-center justify-center fixed md:translate-x-[300px] bottom-[100px] w-full ">
        <nav className="relative z-0 inline-flex rounded-md shadow-sm md:flex ">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm leading-5 font-medium rounded-l-md text-gray-700 bg-white hover:text-gray-500 focus:z-auto focus:outline-none focus:ring focus:ring-gray-200 disabled:opacity-25 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm leading-5 font-medium rounded-r-md text-gray-700 bg-white hover:text-gray-500 focus:z-auto focus:outline-none focus:ring focus:ring-gray-200">
            {page}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            className="relative ml-1 inline-flex items-center px-4 py-2 border border-gray-300 text-sm leading-5 font-medium rounded-r-md text-gray-700 bg-white hover:text-gray-500 focus:z-auto focus:outline-none focus:ring focus:ring-gray-200 disabled:opacity-25 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </nav>
      </div>
    </div>
  );
}

export default SoTerkirimPage;
