import SalesOrderApi from "@/api/SalesOrderApi";
import { useMutation } from "@tanstack/react-query";
import { Trash } from "lucide-react";
import React from "react";
import { toast, Toaster } from "sonner";

const ModalTempOption = ({
  setFrontendSession,
  setSalesOrder,
  tempSalesOrderOption,
  reftechList,
}) => {
  const { mutateAsync: handleDeleteTempSo } = useMutation({
    mutationKey: ["tempSO", "delete"],
    mutationFn: async (id) => {
      const res = await SalesOrderApi.tempDeleteById(id);
      return res;
    },
    onSuccess: () => {
      reftechList();
      toast.success("Berhasil dihapus");
    },
    onError: (err) => {
      reftechList();
    },
  });

  return (
    <dialog id="modal-temp-so" className="modal">
      <Toaster />
      <div className="modal-box  max-w-5xl">
        <h3 className="font-bold text-lg">Pilih Temporary Sales Order</h3>
        <p className="py-2 text-sm text-gray-600">
          Berikut adalah daftar temporary sales order yang tersedia:
        </p>
        <div className="overflow-y-auto">
          {Array.isArray(tempSalesOrderOption?.data) &&
            tempSalesOrderOption?.data?.map((order) => (
              <div key={order._id} className="card bg-base-100 shadow-md mb-4">
                <div className="card-body">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{order.comment}</h4>
                      <p className="text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      className="btn btn-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                      onClick={() => handleDeleteTempSo(order._id)}
                    >
                      <Trash />
                    </button>{" "}
                  </div>
                  <div className="divider my-2"></div>
                  <div className="overflow-x-auto">
                    <table className="table table-zebra table-sm">
                      <thead>
                        <tr>
                          <th>Kode</th>
                          <th>Deskripsi</th>
                          <th className="text-right">Qty</th>
                          <th className="text-right">Harga</th>
                          <th className="text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.products.map((product) => (
                          <tr key={product._id}>
                            <td>{product.No}</td>
                            <td>
                              <div className="flex flex-col">
                                <span className="font-medium">
                                  {product.Description}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {product.Description_2}
                                </span>
                              </div>
                            </td>
                            <td className="text-right">{product.qty}</td>
                            <td className="text-right">
                              {new Intl.NumberFormat("id-ID", {
                                style: "currency",
                                currency: "IDR",
                              }).format(parseFloat(product.price))}
                            </td>
                            <td className="text-right">
                              {new Intl.NumberFormat("id-ID", {
                                style: "currency",
                                currency: "IDR",
                              }).format(
                                product.qty * parseFloat(product.price)
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <th colSpan="4" className="text-right">
                            Total
                          </th>
                          <th className="text-right">
                            {new Intl.NumberFormat("id-ID", {
                              style: "currency",
                              currency: "IDR",
                            }).format(
                              order.products.reduce(
                                (sum, product) =>
                                  sum + product.qty * parseFloat(product.price),
                                0
                              )
                            )}
                          </th>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <button
                    className="btn btn-sm bg-orange-400 text-white rounded-lg"
                    onClick={() => {
                      setFrontendSession(order.frontendSession);
                      setSalesOrder((prev) => ({
                        ...prev,
                        products: order.products,
                        tempToDeleteId: order._id,
                      }));
                      document.getElementById("modal-temp-so").close();
                    }}
                  >
                    Pilih
                  </button>
                </div>
              </div>
            ))}
        </div>

        <div className="modal-action">
          <form method="dialog">
            <button
              className="btn bg-orange-200 w-full btn-ghost rounded-sm"
              onClick={() => document.getElementById("modal-temp-so").close()}
            >
              Tutup Modal "Belum selesai"
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
};

export default ModalTempOption;
