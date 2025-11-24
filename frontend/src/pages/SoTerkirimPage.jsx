"use client";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import SalesOrderApi from "@/api/SalesOrderApi";
import { toast } from "sonner";
import { useUserInfo } from "@/store";
import { useNavigate } from "react-router";
import { Delete, Plus, Search } from "lucide-react";
import SalesOrderDetailModal from "@/components/SalesOrderDetailModal";

function SoTerkirimPage() {
  const [selectedSalesOrder, setSelectedSalesOrder] = useState(null);

  const { userInfo } = useUserInfo();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const {
    data: salesOrderList,
    isLoading: isLoadingList,
    refetch: refetchSalesOrder,
  } = useQuery({
    queryKey: ["salesOrders", search, page], // ✅ search dimasukkan agar query auto update
    queryFn: async () =>
      await SalesOrderApi.getAllSalesOrder({
        page: page,
        searchKey: search,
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
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (search.trim().length === 0) {
            toast.error("Kolom pencarian tidak boleh kosong");
            return;
          }
          refetchSalesOrder();
        }}
        className="flex items-center  gap-2 relative w-full max-w-md"
      >
        {/* Input dengan tombol clear di dalamnya */}
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Cari SO"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2" />
          {search.length > 0 && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-1 top-1/2 -translate-y-1/2 py-1 text-sm  rounded-lg hover:bg-gray-300 transition-colors duration-200"
            >
              <Delete />
            </button>
          )}
        </div>
      </form>

      {/* Detail inline (mengganti dialog) */}
      <SalesOrderDetailModal
        key={"SalesOrderDetailModal"}
        selectedSalesOrder={selectedSalesOrder}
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
              className="bg-white p-3 rounded-sm text-slate-600"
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
      <button
        onClick={() => navigate("/so-langsung")}
        className="
    p-3 flex items-center space-x-2 rounded-full fixed bottom-24
    left-5 md:left-1/2 md:-translate-x-1/2
    bg-blue-600 text-white btn-secondary
  "
      >
        <Plus />
        <span className="max-md:hidden">Buat SO Langsung</span>
      </button>
    </div>
  );
}

export default SoTerkirimPage;
