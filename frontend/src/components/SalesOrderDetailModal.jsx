import SalesOrderApi from "@/api/SalesOrderApi";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  FileText,
  X,
  Calendar,
  CheckCircle,
  Clock,
  Package,
  ShoppingCart,
  Truck,
  FileCode,
  Users,
  Building,
  MapPin,
  Clipboard,
  AlertCircle,
} from "lucide-react";
import React, { useState } from "react";
import { toast, Toaster } from "sonner";

const SalesOrderDetailModal = ({ selectedSalesOrder }) => {
  // detail order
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
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message);
    },
  });

  const { data: statusNAV, isLoading: isLoadingStatusNAV } = useQuery({
    queryKey: ["statusNAV", selectedSalesOrder?.return_value],
    queryFn: async () =>
      await SalesOrderApi.getStatusNav(selectedSalesOrder?.return_value),
    enabled: !!selectedSalesOrder?.return_value,
  });

  const getStatusNavByNo = (no) => {
    if (!statusNAV?.data || !Array.isArray(statusNAV?.data)) return null;
    return statusNAV?.data.find((item) => item.Item_No === no);
  };

  const [activeTab, setActiveTab] = useState("details");

  if (!salesOrderDetail?.data) return null;

  const data = salesOrderDetail.data;
  const salesLines = data.SalesLine || [];

  // Calculate totals
  const totalQuantity = salesLines.reduce(
    (sum, line) => sum + (line.Qty || 0),
    0
  );
  const totalAmount = salesLines.reduce((sum, line) => {
    const lineTotal =
      (line.Qty || 0) * (line.UnitPrice || 0) - (line.LineDiscountAmount || 0);
    return sum + lineTotal;
  }, 0);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <dialog id="SalesOrderDetailModal" className="modal modal-middle">
      <div className="modal-box w-full max-w-6xl max-h-[90vh] p-0 overflow-hidden bg-white">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-leaf-green-50 to-emerald-50 border-b border-leaf-green-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-white rounded-xl shadow-sm">
                <FileText className="w-6 h-6 text-leaf-green-600" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-gray-900">
                  Detail Sales Order
                </h3>
                <p className="text-sm text-gray-600">
                  No. Dokumen: {data.DocumentNo || "-"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() =>
                  document.getElementById("SalesOrderDetailModal").close()
                }
                className="btn btn-sm btn-circle btn-ghost hover:bg-leaf-green-100 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {isLoadingDetail ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="loading loading-spinner loading-lg text-leaf-green-500 mb-4"></div>
            <p className="text-gray-600 font-medium">
              Memuat detail sales order...
            </p>
            <p className="text-gray-400 text-sm mt-2">Mohon tunggu sebentar</p>
          </div>
        ) : (
          <div className="p-0">
            {/* Quick Stats Bar */}
            <div className="bg-white border-b border-gray-100 px-6 py-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      {formatDate(data.OrderDate)}
                    </span>
                  </div>
                  <div className="h-4 w-px bg-gray-200"></div>
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      {salesLines.length} Item
                      {salesLines.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="h-4 w-px bg-gray-200"></div>
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      Total: {totalQuantity} unit
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs text-gray-500">Total Nilai</div>
                    <div className="text-2xl font-bold text-leaf-green-600">
                      {formatCurrency(totalAmount)}
                    </div>
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
                      data.isPending
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {data.isPending ? (
                      <>
                        <Clock className="w-4 h-4" />
                        Pending
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Completed
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200 px-6">
              <div className="flex space-x-1">
                <button
                  type="button"
                  className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                    activeTab === "details"
                      ? "border-leaf-green-500 text-leaf-green-700 bg-leaf-green-50"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                  } rounded-t-lg`}
                  onClick={() => setActiveTab("details")}
                  disabled={isLoadingDetail}
                >
                  <div className="flex items-center gap-2">
                    <Clipboard className="w-4 h-4" /> Detail Order
                  </div>
                </button>

                <button
                  type="button"
                  className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                    activeTab === "items"
                      ? "border-leaf-green-500 text-leaf-green-700 bg-leaf-green-50"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                  } rounded-t-lg`}
                  onClick={() => setActiveTab("items")}
                  disabled={isLoadingDetail || !salesLines?.length}
                >
                  <div className="flex items-center gap-2">
                    {Package && <Package className="w-4 h-4" />}
                    Items ({salesLines?.length || 0})
                  </div>
                </button>

                <button
                  type="button"
                  className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                    activeTab === "shipping"
                      ? "border-leaf-green-500 text-leaf-green-700 bg-leaf-green-50"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                  } rounded-t-lg`}
                  onClick={() => setActiveTab("shipping")}
                  disabled={isLoadingDetail}
                >
                  <div className="flex items-center gap-2">
                    {Truck && <Truck className="w-4 h-4" />}
                    Pengiriman & Status
                  </div>
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              {/* Details Tab */}
              {activeTab === "details" && (
                <div className="space-y-6">
                  {/* Order Information Card */}
                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <FileCode className="w-5 h-5 text-leaf-green-600" />
                      Informasi Order
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <div className="text-sm text-gray-500">No. Dokumen</div>
                        <div className="font-medium text-gray-900">
                          {data.DocumentNo}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm text-gray-500">
                          Referensi External
                        </div>
                        <div className="font-medium text-gray-900">
                          {data.ExtDoc || "-"}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm text-gray-500">No. Series</div>
                        <div className="font-medium text-gray-900">
                          {data.NoSeries}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm text-gray-500">
                          Tanggal Order
                        </div>
                        <div className="font-medium text-gray-900">
                          {formatDate(data.OrderDate)}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm text-gray-500">
                          Request Pengiriman
                        </div>
                        <div className="font-medium text-gray-900">
                          {new Date(
                            data.RequestDeliveryDate
                          ).toLocaleDateString("id-ID")}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm text-gray-500">Kode Lokasi</div>
                        <div className="font-medium text-gray-900">
                          {data.LocationCode}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Customer & Sales Info */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Customer Card */}
                    <div className="bg-white border border-gray-200 rounded-xl p-5">
                      <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-leaf-green-600" />
                        Informasi Customer
                      </h4>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-gray-100 rounded-lg">
                            <Building className="w-5 h-5 text-gray-600" />
                          </div>
                          <div className="flex-1">
                            <div className="text-sm text-gray-500">
                              Nama Customer
                            </div>
                            <div className="font-medium text-gray-900">
                              {data.customer?.Name || "Tidak tersedia"}
                            </div>
                            {data.customer?.No && (
                              <div className="text-sm text-gray-500 mt-1">
                                Kode: {data.customer.No}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <div className="text-sm text-gray-500">
                              Ship To Code
                            </div>
                            <div className="font-medium text-gray-900">
                              {data.ShipToCode || "-"}
                            </div>
                          </div>
                          <div>
                            <div className="text-sm text-gray-500">
                              Price Group
                            </div>
                            <div className="font-medium text-gray-900">
                              {data.CustomerPriceGrp}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sales & Location Info */}
                    <div className="bg-white border border-gray-200 rounded-xl p-5">
                      <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-leaf-green-600" />
                        Sales & Lokasi
                      </h4>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm text-gray-500">
                              Sales Person
                            </div>
                            <div className="font-medium text-gray-900">
                              {data.SalespersonCode}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-gray-500">Area</div>
                            <div className="font-medium text-gray-900">
                              {data.Dim1}
                            </div>
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 mb-1">
                            Keterangan
                          </div>
                          <div
                            className={`p-3 bg-gray-50 rounded-lg ${
                              !data.Keterangan && "text-gray-400"
                            }`}
                          >
                            {data.Keterangan || "Tidak ada keterangan tambahan"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Items Tab */}
              {activeTab === "items" && (
                <div className="space-y-6">
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <div className="p-4 bg-gray-50 border-b border-gray-200">
                      <h4 className="font-semibold text-gray-800">
                        Daftar Item
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        Total {salesLines.length} item dengan quantity{" "}
                        {totalQuantity}
                      </p>
                    </div>

                    <div className="overflow-x-auto ">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 ">
                            <th className="p-4 text-left font-medium text-gray-700">
                              index
                            </th>
                            <th className="p-4 text-left font-medium text-gray-700">
                              Item No
                            </th>
                            <th className="p-4 text-right font-medium text-gray-700">
                              Quantity
                            </th>
                            <th className="p-4 text-right font-medium text-gray-700">
                              Unit Price
                            </th>
                            <th className="p-4 text-right font-medium text-gray-700">
                              Subtotal
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {salesLines.map((line, index) => {
                            const subtotal =
                              (line.Qty || 0) * (line.UnitPrice || 0) -
                              (line.LineDiscountAmount || 0);
                            return (
                              <tr
                                key={`${line.DocumentNo}-${line.LineNo}`}
                                className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                              >
                                <td className="p-4 text-gray-600">
                                  {index + 1}
                                </td>
                                <td className="p-4">
                                  <div className="font-medium text-gray-900">
                                    {line.ItemNo}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    Line: {line.LineNo}
                                  </div>
                                </td>
                                <td className="p-4 text-right font-medium text-gray-900">
                                  {line.Qty.toLocaleString()}
                                </td>
                                <td className="p-4 text-right">
                                  <div className="font-medium text-gray-900">
                                    {formatCurrency(line.UnitPrice)}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    per unit
                                  </div>
                                </td>
                                <td className="p-4 text-right">
                                  <div className="font-bold text-leaf-green-700">
                                    {formatCurrency(subtotal)}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot className="bg-gray-50">
                          <tr>
                            <td
                              colSpan="5"
                              className="p-4 text-right font-semibold text-gray-700"
                            >
                              Total Keseluruhan:
                            </td>
                            <td className="p-4 text-right">
                              <div className="text-2xl font-bold text-leaf-green-700">
                                {formatCurrency(totalAmount)}
                              </div>
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Shipping & Status Tab */}
              {activeTab === "shipping" && (
                <div className="space-y-6 pb-20">
                  {/* Shipping Status Timeline */}
                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <h4 className="font-semibold text-gray-800 mb-6 flex items-center gap-2">
                      <Truck className="w-5 h-5 text-leaf-green-600" />
                      Timeline Status Pengiriman
                    </h4>

                    <div className="relative">
                      {/* Timeline line */}
                      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>

                      <div className="space-y-8">
                        {/* Order Created */}
                        <div className="relative pl-16">
                          <div className="absolute left-6 top-0 w-4 h-4 bg-leaf-green-500 rounded-full border-4 border-white shadow"></div>
                          <div>
                            <div className="font-medium text-gray-900">
                              Order Dibuat
                            </div>
                            <div className="text-sm text-gray-600 mt-1">
                              {new Date(data.createdAt).toLocaleString(
                                "id-ID",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Pick Ticket */}
                        {salesLines.map((line, index) => {
                          const status = getStatusNavByNo(line.ItemNo);
                          return status?.Pick_Ticket_No ? (
                            <div key={index} className="relative pl-16">
                              <div className="absolute left-6 top-0 w-4 h-4 bg-blue-500 rounded-full border-4 border-white shadow"></div>
                              <div>
                                <div className="font-medium text-gray-900">
                                  Pick Ticket Diterbitkan
                                </div>
                                <div className="text-sm text-gray-600 mt-1">
                                  No: {status.Pick_Ticket_No}
                                </div>
                                <div className="text-sm text-gray-500">
                                  Item: {line.ItemNo} | Qty Picked:{" "}
                                  {status.Qty_Picked}
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })}

                        {/* Delivery Order */}
                        {salesLines.map((line, index) => {
                          const status = getStatusNavByNo(line.ItemNo);
                          return status?.Do_No ? (
                            <div key={index} className="relative pl-16">
                              <div className="absolute left-6 top-0 w-4 h-4 bg-amber-500 rounded-full border-4 border-white shadow"></div>
                              <div>
                                <div className="font-medium text-gray-900">
                                  Delivery Order
                                </div>
                                <div className="text-sm text-gray-600 mt-1">
                                  No: {status.Do_No}
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })}

                        {/* Completed */}
                        {!data.isPending && (
                          <div className="relative pl-16">
                            <div className="absolute left-6 top-0 w-4 h-4 bg-emerald-500 rounded-full border-4 border-white shadow"></div>
                            <div>
                              <div className="font-medium text-gray-900">
                                Order
                              </div>
                              <div className="text-sm text-gray-600 mt-1">
                                {new Date(data.updatedAt).toLocaleString(
                                  "id-ID",
                                  {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Shipping Documents */}
                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <h4 className="font-semibold text-gray-800 mb-4">
                      Dokumen Pengiriman
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="p-3 text-left font-medium text-gray-700">
                              Item No
                            </th>
                            <th className="p-3 text-left font-medium text-gray-700">
                              Pick Ticket
                            </th>
                            <th className="p-3 text-left font-medium text-gray-700">
                              Delivery Order
                            </th>
                            <th className="p-3 text-left font-medium text-gray-700">
                              Commercial Invoice
                            </th>
                            <th className="p-3 text-left font-medium text-gray-700">
                              Sales Invoice
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {salesLines.map((line) => {
                            const status = getStatusNavByNo(line.ItemNo);
                            return (
                              <tr
                                key={line.ItemNo}
                                className="border-b border-gray-100 hover:bg-gray-50"
                              >
                                <td className="p-3 font-medium text-gray-900">
                                  {line.ItemNo}
                                </td>
                                <td className="p-3">
                                  {status?.Pick_Ticket_No ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                                      {status.Pick_Ticket_No}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400">-</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  {status?.Do_No ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-amber-100 text-amber-800">
                                      {status.Do_No}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400">-</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  {status?.CI_No ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-emerald-100 text-emerald-800">
                                      {status.CI_No}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400">-</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  {status?.SI_NO ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-800">
                                      {status.SI_NO}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Request Delivery */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-gray-800 mb-1">
                          Tanggal Pengiriman Diminta
                        </h4>
                        <p className="text-gray-600">
                          {new Date(
                            data.RequestDeliveryDate
                          ).toLocaleDateString("id-ID", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                      {new Date(data.RequestDeliveryDate) < new Date() && (
                        <div className="flex items-center gap-2 text-amber-600">
                          <AlertCircle className="w-5 h-5" />
                          <span className="text-sm font-medium">
                            Lewat dari jadwal
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Terakhir update:{" "}
              {data.updatedAt
                ? new Date(data.updatedAt).toLocaleString("id-ID")
                : "-"}
            </div>

            <div className="flex items-center gap-3">
              {data.isPending && (
                <button
                  onClick={handleCancelSO}
                  className="btn btn-outline border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400 hover:text-red-800 gap-2"
                >
                  <X className="w-4 h-4" />
                  Decline Order
                </button>
              )}

              <button
                onClick={() =>
                  document.getElementById("SalesOrderDetailModal").close()
                }
                className="btn btn-ghost text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal backdrop */}
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>

      <Toaster position="top-center" />
    </dialog>
  );
};

export default SalesOrderDetailModal;
