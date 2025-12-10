import SalesOrderApi from "@/api/SalesOrderApi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  X,
  Calendar,
  CheckCircle,
  List,
  Clock,
  User,
  ClipboardCheck,
  Package,
} from "lucide-react";
import React from "react";
import { toast, Toaster } from "sonner";

const SalesOrderDetailModal = ({ selectedSalesOrder }) => {
  // detail order

  const qq = useQueryClient();

  const { data: salesOrderDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ["salesOrderDetail", selectedSalesOrder],
    queryFn: async () => await SalesOrderApi.getById(selectedSalesOrder._id),
    enabled: !!selectedSalesOrder,
  });

  const { mutateAsync: handleCancelSO } = useMutation({
    mutationKey: [selectedSalesOrder],
    mutationFn: () => SalesOrderApi.cancelSO(salesOrderDetail?.data?._id),
    onSuccess: () => {
      toast.success("cancel success");
      document.getElementById("SalesOrderDetailModal")?.close();
      qq.invalidateQueries(["myTasks"]);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message);
    },
  });

  const { data: statusNAV, isLoading: isLoadingStatusNAV } = useQuery({
    queryKey: ["statusNAV"],
    queryFn: async () =>
      await SalesOrderApi.getStatusNav(selectedSalesOrder?.return_value),
    enabled: !!selectedSalesOrder?.return_value,
  });

  return (
    <dialog id="SalesOrderDetailModal" className="modal">
      <div className="modal-box w-full h-screen max-w-3xl p-0 overflow-hidden bg-white overflow-y-auto">
        {/* Header */}
        <div className="bg-leaf-green-50 border-b border-leaf-green-100 px-6 py-4 ">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-leaf-green-100 rounded-lg">
                <FileText className="w-5 h-5 text-leaf-green-600" />
              </div>
              <h3 className="font-bold text-lg text-gray-800">
                Detail Sales Order
              </h3>
            </div>
            <button
              onClick={() => {
                document.getElementById("SalesOrderDetailModal").close();
              }}
              className="btn btn-sm btn-circle btn-ghost hover:bg-leaf-green-100 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isLoadingDetail ? (
          <div className="flex justify-center items-center py-12">
            <div className="flex flex-col items-center space-y-3">
              <span className="loading loading-spinner loading-lg text-leaf-green-500"></span>
              <p className="text-gray-500 text-sm">Memuat detail order...</p>
            </div>
          </div>
        ) : salesOrderDetail?.data ? (
          <div className="p-6 space-y-6">
            {/* Order Status & Basic Info */}
            <div className="">
              <div className="space-y-1 flex flex-col">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-gray-700">
                    Document No:
                  </span>
                  <span className="text-lg font-medium text-gray-900">
                    {salesOrderDetail.data.DocumentNo}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {new Date(
                      salesOrderDetail.data.OrderDate
                    ).toLocaleDateString("id-ID", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>

              <div className="text-right">
                {salesOrderDetail.data.isPending ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                    <Clock className="w-4 h-4 mr-1" />
                    Pending
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-leaf-green-100 text-leaf-green-800">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Completed
                  </span>
                )}
                <div className="text-2xl font-bold text-leaf-green-600 mt-1">
                  {salesOrderDetail.data.return_value}
                </div>
              </div>
            </div>

            {/* Order Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                  <span className="font-medium text-gray-700">
                    Request Delivery Date:
                  </span>
                  <span className="text-gray-900">
                    {new Date(
                      salesOrderDetail.data.RequestDeliveryDate
                    ).toLocaleDateString("id-ID")}
                  </span>
                </div>
                <div className="grid grid-cols-2 items-center p-4 bg-white border border-gray-200 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 rounded-lg">
                      <User className="w-4 h-4 text-gray-600" />
                    </div>
                    <span className="font-medium text-gray-700">Customer</span>
                  </div>

                  <div className="space-y-1">
                    <p className="font-semibold text-gray-900">
                      {salesOrderDetail.data?.customer?.Name ||
                        "Tidak tersedia"}
                    </p>
                    <p className="text-sm text-gray-500">
                      {salesOrderDetail.data?.customer?.No || ""}
                    </p>
                  </div>
                </div>
                <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                  <span className="font-medium text-gray-700">
                    Location Code:
                  </span>
                  <span className="text-gray-900">
                    {salesOrderDetail.data.LocationCode}
                  </span>
                </div>

                {/* Section untuk SOAPI Data */}
                <div className="mt-6">
                  <div className="card bg-white shadow border-teal-100">
                    <div className="card-body">
                      <h3 className="text-lg font-bold text-teal-800 mb-4 flex items-center">
                        <ClipboardCheck className="w-5 h-5 mr-2" />
                        Informasi Picking Order
                      </h3>

                      {statusNAV?.SOAPI && statusNAV?.SOAPI?.length > 0 ? (
                        <div className="space-y-4">
                          {statusNAV?.SOAPI.map((item, index) => (
                            <div
                              key={index}
                              className="bg-teal-50 rounded-lg p-4 border border-teal-200"
                            >
                              {/* Header dengan Nomor Pick Ticket */}
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center">
                                  <div className="bg-teal-100 p-2 rounded mr-3">
                                    <Package className="w-5 h-5 text-teal-600" />
                                  </div>
                                  <div>
                                    <p className="text-xs text-teal-600">
                                      Pick Ticket No
                                    </p>
                                    <p className="font-bold text-teal-900">
                                      {item.Pick_Ticket_No}
                                    </p>
                                  </div>
                                </div>
                                <span className="badge badge-teal badge-sm px-3">
                                  {item.Qty_Picked} items
                                </span>
                              </div>

                              {/* Grid untuk informasi utama */}
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div className="bg-white p-3 rounded border">
                                  <p className="text-xs text-teal-600 mb-1">
                                    Sales Order No
                                  </p>
                                  <p className="font-medium text-teal-800">
                                    {item.No}
                                  </p>
                                </div>

                                <div className="bg-white p-3 rounded border">
                                  <p className="text-xs text-teal-600 mb-1">
                                    Delivery Order No
                                  </p>
                                  <p className="font-medium text-teal-800">
                                    {item.Do_No}
                                  </p>
                                </div>

                                <div className="bg-white p-3 rounded border">
                                  <p className="text-xs text-teal-600 mb-1">
                                    Commercial Invoice
                                  </p>
                                  <p className="font-medium text-teal-800">
                                    {item.CI_No}
                                  </p>
                                </div>
                              </div>

                              {/* Informasi tambahan dalam satu baris */}
                              <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-teal-200">
                                <div>
                                  <p className="text-xs text-teal-600 mb-1">
                                    Shipping Invoice
                                  </p>
                                  <p className="text-sm font-medium text-teal-800">
                                    {item.SI_NO}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs text-teal-600 mb-1">
                                    Item Code
                                  </p>
                                  <p className="text-sm font-medium text-teal-800">
                                    {item.Item_No}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs text-teal-600 mb-1">
                                    Quantity Picked
                                  </p>
                                  <p className="text-sm font-medium text-teal-800">
                                    <span className="text-teal-900 font-bold">
                                      {item.Qty_Picked}
                                    </span>{" "}
                                    units
                                  </p>
                                </div>
                              </div>

                              {/* Key ID (tersembunyi, bisa di-expand) */}
                              <details className="mt-3">
                                <summary className="text-xs text-teal-500 cursor-pointer hover:text-teal-700">
                                  Show System Key
                                </summary>
                                <div className="mt-2 p-2 bg-teal-100 rounded text-xs font-mono break-all">
                                  {item.Key}
                                </div>
                              </details>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <div className="mx-auto w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mb-4">
                            <Package className="w-8 h-8 text-teal-400" />
                          </div>
                          <p className="text-teal-600">
                            Tidak ada data tersedia
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                  <span className="font-medium text-gray-700">
                    External Doc:
                  </span>
                  <span className="text-gray-900">
                    {salesOrderDetail.data.ExtDoc || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                  <span className="font-medium text-gray-700">Area:</span>
                  <span className="text-gray-900">
                    {salesOrderDetail.data.Dim1 || "-"}
                  </span>
                </div>
                <div className="p-3 bg-white border border-gray-200 rounded-lg">
                  <span className="font-medium text-gray-700 block mb-1">
                    Keterangan:
                  </span>
                  <span className="text-gray-900 text-sm">
                    {salesOrderDetail.data.Keterangan || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-lg">
                  <span className="font-medium text-gray-700">
                    Sales Person:
                  </span>
                  <span className="text-gray-900">
                    {salesOrderDetail.data.SalespersonCode}
                  </span>
                </div>
              </div>
            </div>

            {/* Sales Lines */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <List className="w-5 h-5 text-leaf-green-600" />
                <h4 className="font-semibold text-gray-800">Sales Lines</h4>
                <span className="bg-leaf-green-100 text-leaf-green-800 text-xs px-2 py-1 rounded-full">
                  {salesOrderDetail.data.SalesLine?.length || 0} items
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-white border-b border-gray-200">
                      <th className="p-3 text-left font-medium text-gray-700">
                        Item No
                      </th>
                      <th className="p-3 text-right font-medium text-gray-700">
                        Quantity
                      </th>
                      <th className="p-3 text-right font-medium text-gray-700">
                        Unit Price
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesOrderDetail.data.SalesLine?.map((line, index) => (
                      <tr
                        key={line.LineNo}
                        className={`border-b border-gray-100 hover:bg-white transition-colors ${
                          index % 2 === 0 ? "bg-gray-25" : "bg-white"
                        }`}
                      >
                        <td className="p-3 text-gray-900 font-medium">
                          {line.ItemNo}
                        </td>
                        <td className="p-3 text-right text-gray-700">
                          {line.Qty}
                        </td>
                        <td className="p-3 text-right text-gray-900 font-medium">
                          {line.UnitPrice.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <FileText className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="font-semibold text-gray-600 mb-2">
              Data tidak ditemukan
            </h3>
            <p className="text-gray-500 text-sm">
              Tidak dapat memuat detail sales order
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="modal-action pt-4 border-t border-gray-200 px-6 py-4 flex justify-between">
          {salesOrderDetail?.data?.isPending && (
            <div className="grid grid-cols-1 flex-1 gap-x-2">
              <button onClick={handleCancelSO} className="btn bg-red-300">
                Decline
              </button>
            </div>
          )}

          <button
            onClick={() => {
              document.getElementById("SalesOrderDetailModal").close();
            }}
            className="btn btn-ghost text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
      <Toaster position="top-center" />
    </dialog>
  );
};

export default SalesOrderDetailModal;
