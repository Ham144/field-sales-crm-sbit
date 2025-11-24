import SalesOrderApi from "@/api/SalesOrderApi";
import { useQuery } from "@tanstack/react-query";
import React from "react";

const SalesOrderDetailModal = ({ selectedSalesOrder }) => {
  // detail order
  const { data: salesOrderDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ["salesOrderDetail", selectedSalesOrder],
    queryFn: async () => await SalesOrderApi.getById(selectedSalesOrder._id),
    enabled: !!selectedSalesOrder,
  });

  return (
    <dialog id="SalesOrderDetailModal" className="modal">
      <div className="modal-box">
        <div className="">
          <div className="flex justify-between items-center p-4 border-b border-gray-200">
            <h3 className="font-bold text-xl">Sales Order Detail</h3>
            <button
              onClick={() => {
                document.getElementById("SalesOrderDetailModal").close();
              }}
              className="text-gray-500 hover:text-gray-800 transition-colors"
            >
              ✕
            </button>
          </div>
          {isLoadingDetail ? (
            <div className="p-6 text-center text-gray-500">Loading...</div>
          ) : salesOrderDetail?.data ? (
            <div className="p-4 space-y-6">
              <div className=" ">
                <p className="flex items-center gap-2 justify-between items-center">
                  <strong className="font-semibold">Return Value:</strong>
                  <span className="text-lg">
                    {salesOrderDetail?.data.return_value}
                  </span>
                  {salesOrderDetail?.data?.isPending && (
                    <p className="text-lg text-red-500 font-semibold">
                      Pending
                    </p>
                  )}
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Document No:</strong>
                  <span className="text-lg">
                    {salesOrderDetail?.data.DocumentNo}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Order Date:</strong>
                  <span className="text-lg">
                    {new Date(
                      salesOrderDetail.data.OrderDate
                    ).toLocaleDateString()}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Ext doc (username):</strong>
                  <span className="text-lg">
                    {salesOrderDetail?.data?.ExtDoc}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">
                    Request Delivery Date:
                  </strong>
                  <span className="text-lg">
                    {new Date(
                      salesOrderDetail.data.RequestDeliveryDate
                    ).toLocaleDateString()}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Location Code:</strong>
                  <span className="text-lg">
                    {salesOrderDetail.data.LocationCode}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Sales Person Code:</strong>
                  <span className="text-lg">
                    {salesOrderDetail.data.SalespersonCode}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Keterangan:</strong>
                  <span className="text-lg">
                    {salesOrderDetail.data.Keterangan}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <strong className="font-semibold">Dim1 (Area):</strong>
                  <span className="text-lg">{salesOrderDetail.data.Dim1}</span>
                </p>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4">
                <h4 className="font-semibold mb-2">Sales Lines</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-2 text-left">Item No</th>
                        <th className="p-2 text-right">Qty</th>
                        <th className="p-2 text-right">Unit Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesOrderDetail?.data?.SalesLine?.map((line) => (
                        <tr key={line.LineNo} className="border-t">
                          <td className="p-2">{line.ItemNo}</td>
                          <td className="p-2 text-right">{line.Qty}</td>
                          <td className="p-2 text-right">
                            {line.UnitPrice.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-gray-500">No Data</div>
          )}
        </div>
        <div className="modal-action">
          <form method="dialog">
            <button className="btn">Close</button>
          </form>
        </div>
      </div>
    </dialog>
  );
};

export default SalesOrderDetailModal;
