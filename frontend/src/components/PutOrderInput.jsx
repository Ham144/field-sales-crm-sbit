import axiosInstance from "@/api/axiosInstance";
import { useResponseCollector, useUserInfo } from "@/store";
import { useMutation, useQuery } from "@tanstack/react-query";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import SearchProductModal from "./SearchProductModal";
import { Pencil, Search, Table } from "lucide-react";
import Item from "./Item";
import CustomerApi from "@/api/CustomerApi";
import flowInstanceApi from "@/api/flowInstanceApi";
import { useParams, useSearchParams } from "react-router-dom";

const PutOrderInput = ({
  input,
  inputRefs,
  baseProps,
  setBaseProps,
  isForRequest,
}) => {
  const { requestData, setRequestData, customer, instanceTitle } =
    useResponseCollector();
  const [currentRowIndex, setCurrentRowIndex] = useState(null);
  const { userInfo } = useUserInfo();
  const { instanceId } = useParams();
  const { mutateAsync: handleEditByProcurement } = useMutation({
    mutationKey: ["edit-flow-instance"],
    mutationFn: async () => {
      await flowInstanceApi.editRequestFlowInstance({
        instanceTitle,
        forceFinished: false,
        instanceId: instanceId,
        requestData,
      });
    },
  });

  const { data: myAgendaToday } = useQuery({
    queryKey: ["my-agenda-today"],
    queryFn: async () => {
      const res = await axiosInstance.get(`/api/agenda/my-agenda-today`);
      return res.data;
    },
    enabled: !!requestData,
    refetchOnWindowFocus: false,
  });

  const { data: getCustomerFromSOT } = useQuery({
    queryKey: ["my-agenda-today", customer],
    queryFn: async () => {
      const res = await CustomerApi.externalGetByNo(customer?.No);
      return res?.data?.customer;
    },
    enabled: !!customer,
    refetchOnWindowFocus: false,
  });

  const keys = ["no", "brand", "description", "qty", "dealer"];

  const addLine = () => {
    const newRow = { values: keys.map(() => "") };
    const currentData = requestData[input._id] || {};
    const tableData = Array.isArray(currentData)
      ? currentData
      : currentData.tableData || [];
    const updatedData = {
      ...currentData,
      tableData: [...tableData, newRow],
    };
    setRequestData(input._id, updatedData);
  };

  const removeRow = (index) => {
    const currentData = requestData[input._id] || {};
    const tableData = Array.isArray(currentData)
      ? currentData
      : currentData.tableData || [];
    const newTableData = tableData.filter((_, i) => i !== index);
    const updatedData = {
      ...currentData,
      tableData: newTableData,
    };
    setRequestData(input._id, updatedData);
  };

  const handleChange = (rowIndex, colIndex, value) => {
    const currentData = requestData[input._id] || {};
    const tableData = Array.isArray(currentData)
      ? currentData
      : currentData.tableData || [];
    const newTableData = [...tableData];
    if (!newTableData[rowIndex]) {
      newTableData[rowIndex] = { values: keys.map(() => "") };
    }
    newTableData[rowIndex].values[colIndex] = value;
    const updatedData = {
      ...currentData,
      tableData: newTableData,
    };
    setRequestData(input._id, updatedData);
  };

  const addRecommendedProduct = (product) => {
    const currentData = requestData[input._id] || {};
    const tableData = Array.isArray(currentData)
      ? currentData
      : currentData.tableData || [];
    const existing = tableData.find((item) => item.values[0] === product.No);

    if (existing) {
      const newRow = {
        values: [
          existing.values[0], // no
          existing.values[1], // brand
          existing.values[2], // description
          existing.values[3] + 1, // qty
        ],
      };
      const newTableData = tableData.map((item) =>
        item.values[0] === product.No ? newRow : item
      );
      const updatedData = {
        ...currentData,
        tableData: newTableData,
      };
      setRequestData(input._id, updatedData);
      return;
    }

    const newRow = {
      values: [
        product.No, // no
        product.Brand, // brand
        product.Description, // description
        product.PreviousQuantity || 1, // qty
        "", // note
      ],
    };
    const updatedData = {
      ...currentData,
      tableData: [...tableData, newRow],
    };
    setRequestData(input._id, updatedData);
  };

  const addAgendaProduct = (product) => {
    const currentData = requestData[input._id] || {};
    const tableData = Array.isArray(currentData)
      ? currentData
      : currentData.tableData || [];
    const existing = tableData.find((item) => item.values[0] === product.No);

    if (existing) {
      const newRow = {
        values: [
          existing.values[0], // no
          existing.values[1], // brand
          existing.values[2], // description
          existing.values[3] + 1, // qty
        ],
      };
      const newTableData = tableData.map((item) =>
        item.values[0] === product.No ? newRow : item
      );
      const updatedData = {
        ...currentData,
        tableData: newTableData,
      };
      setRequestData(input._id, updatedData);
    } else {
      const newRow = {
        values: [
          product.No, // no
          product.Brand, // brand
          product.Description, // description
          1,
        ],
      };
      const currentData = requestData[input._id] || {};
      const tableData = Array.isArray(currentData)
        ? currentData
        : currentData.tableData || [];
      const updatedData = {
        ...currentData,
        tableData: [...tableData, newRow],
      };
      setRequestData(input._id, updatedData);
    }
  };

  const openProductModal = (rowIndex) => {
    setCurrentRowIndex(rowIndex);
    document.getElementById("searchProductModal").showModal();
  };

  const recomendationCustomer =
    customer?.recomendations?.filter((item) => {
      // Check if this product is already in the current order
      const currentOrder = requestData[input._id] || [];
      return !currentOrder.some((row) => {
        const values = Array.isArray(row.values) ? row.values : [];
        return values[0] === item.No; // values[0] is "no" field
      });
    }) || [];

  const productTawaranAllAgenda = myAgendaToday?.data.reduce((acc, curr) => {
    const belumTercapai = curr.productTawaran.filter(
      (item) => item.targetQty > item.realQty
    );
    return [...acc, ...belumTercapai];
  }, []);

  const productWajibAllAgenda = myAgendaToday?.data.reduce((acc, curr) => {
    const belumTercapai = curr.productWajib.filter(
      (item) => item.targetQty > item.realQty
    );
    return [...acc, ...belumTercapai];
  }, []);

  useEffect(() => {
    if (!requestData[input._id] || requestData[input._id].length === 0) {
      const initialEmptyRow = { values: keys.map(() => "") };
      setRequestData(input._id, [initialEmptyRow]);
    }
  }, [input._id, setRequestData]);

  return (
    <div className="relative  py-12 backdrop-blur-sm w-full mx-auto space-y-6">
      {/* help */}
      {!isForRequest && (
        <div
          className={`grid ${
            baseProps?.disabled ? "grid-cols-1" : "grid-cols-2 gap-x-3"
          }`}
        >
          {baseProps?.disabled ? (
            <>
              <button
                disabled={
                  userInfo?.description != "IT" &&
                  userInfo?.description != "PROCUREMENT"
                }
                className="btn w-full bg-primary"
                onClick={() =>
                  setBaseProps({
                    disabled: false,
                  })
                }
              >
                Edit
                <Pencil size={15} />
              </button>
            </>
          ) : (
            <div className="grid w-full col-span-6 grid-cols-2 gap-x-2">
              <div className=" md:grid grid-cols-2">
                <button
                  className="btn w-full bg-red-400 text-white"
                  onClick={() => {
                    window.location.reload();
                  }}
                >
                  Batal Edit
                </button>
                <button
                  className="btn w-full bg-primary"
                  onClick={() => {
                    setRequestData(input._id, {
                      tableData: [
                        {
                          values: ["", "", "", "", ""],
                        },
                      ],
                    });
                  }}
                >
                  <span>Kosongkan Order</span>
                  <Table className="max-md:hidden" />
                </button>
              </div>

              <button
                className="btn w-full bg-primary"
                onClick={() => {
                  handleEditByProcurement();
                  setBaseProps({
                    disabled: true,
                  });
                }}
              >
                Konfirmasi Edit
              </button>
            </div>
          )}
        </div>
      )}

      <div className="text-center mb-8">
        <h3 className="text-xl font-light text-indigo-900 mb-2">
          {input.help}
        </h3>
      </div>
      <div
        ref={(el) => (inputRefs.current[input._id] = el)}
        id={input._id}
        className="space-y-2 "
      >
        <div className=" rounded-lg overflow-x-auto">
          <div className="space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto bg-white rounded-lg border border-gray-200">
              <table className="table w-full">
                <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-blue-900">
                      No
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-blue-900">
                      Brand
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-blue-900">
                      Description
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-blue-900">
                      Qty
                    </th>
                    {!baseProps?.disabled && (
                      <th className="px-6 py-4 text-right text-sm font-semibold text-blue-900">
                        Aksi
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(() => {
                    const currentData = requestData[input._id] || {};
                    const tableData = Array.isArray(currentData)
                      ? currentData
                      : currentData.tableData || [];

                    return tableData.map((row, rIdx) => {
                      const values = Array.isArray(row.values)
                        ? row.values
                        : keys.map(() => "");

                      return (
                        <tr
                          key={rIdx}
                          className="hover:bg-blue-50/30 transition-colors"
                        >
                          <td className="px-6 py-4">
                            <div className="relative">
                              <input
                                type="text"
                                className={`input input-bordered w-full pr-10 bg-white ${
                                  baseProps?.disabled
                                    ? "cursor-not-allowed opacity-60"
                                    : "cursor-pointer"
                                }`}
                                value={values[0] || ""}
                                placeholder="Pilih produk..."
                                readOnly
                                onClick={() =>
                                  !baseProps?.disabled && openProductModal(rIdx)
                                }
                              />
                              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <input
                              type="text"
                              disabled
                              className="input input-bordered w-full bg-gray-50 text-gray-600"
                              value={values[1] || ""}
                            />
                          </td>

                          <td className="px-6 py-4">
                            <input
                              type="text"
                              disabled
                              className="input input-bordered w-full bg-gray-50 text-gray-600"
                              value={values[2] || ""}
                            />
                          </td>

                          <td className="px-6 py-4">
                            <input
                              type="number"
                              min="1"
                              className={`input input-bordered w-full ${
                                baseProps?.disabled
                                  ? "cursor-not-allowed opacity-60"
                                  : ""
                              }`}
                              value={values[3] || ""}
                              onChange={(e) =>
                                !baseProps?.disabled &&
                                handleChange(rIdx, 3, e.target.value)
                              }
                            />
                          </td>

                          {!baseProps?.disabled && (
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => removeRow(rIdx)}
                                className="btn btn-error btn-outline btn-sm gap-2"
                              >
                                <span>✕</span>
                              </button>{" "}
                            </td>
                          )}
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-4">
              {(() => {
                const currentData = requestData[input._id] || {};
                const tableData = Array.isArray(currentData)
                  ? currentData
                  : currentData.tableData || [];

                return tableData.map((row, rIdx) => {
                  const values = Array.isArray(row.values)
                    ? row.values
                    : keys.map(() => "");

                  return (
                    <div
                      key={rIdx}
                      className="bg-white rounded-lg border border-gray-200 p-4 space-y-3"
                    >
                      {/* Product Selection */}
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700">
                          Produk
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            className={`input input-bordered w-full pr-10 ${
                              baseProps?.disabled
                                ? "cursor-not-allowed opacity-60"
                                : "cursor-pointer"
                            }`}
                            value={values[0] || ""}
                            placeholder="Pilih produk..."
                            readOnly
                            onClick={() =>
                              !baseProps?.disabled && openProductModal(rIdx)
                            }
                          />
                          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        </div>
                      </div>

                      {/* Brand & Description */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-gray-700">
                            Brand
                          </label>
                          <input
                            type="text"
                            disabled
                            className="input input-bordered w-full bg-gray-50 text-gray-600"
                            value={values[1] || ""}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-gray-700">
                            Description
                          </label>
                          <input
                            type="text"
                            disabled
                            className="input input-bordered w-full bg-gray-50 text-gray-600"
                            value={values[2] || ""}
                          />
                        </div>
                      </div>

                      {/* Quantity & Actions */}
                      <div className="flex justify-between items-end">
                        <div className="space-y-2 flex-1 max-w-[120px]">
                          <label className="text-sm font-semibold text-gray-700">
                            Qty
                          </label>
                          <input
                            type="number"
                            min="1"
                            className={`input input-bordered w-full ${
                              baseProps?.disabled
                                ? "cursor-not-allowed opacity-60"
                                : ""
                            }`}
                            value={values[3] || ""}
                            onChange={(e) =>
                              !baseProps?.disabled &&
                              handleChange(rIdx, 3, e.target.value)
                            }
                          />
                        </div>

                        {!baseProps?.disabled && (
                          <button
                            onClick={() => removeRow(rIdx)}
                            className="btn btn-error btn-outline btn-sm gap-2"
                          >
                            <span>✕</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Empty State */}
            {(() => {
              const currentData = requestData[input._id] || {};
              const tableData = Array.isArray(currentData)
                ? currentData
                : currentData.tableData || [];
              return (
                tableData.length === 0 && (
                  <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 text-sm mb-1">
                      Belum ada produk
                    </p>
                    <p className="text-gray-400 text-xs">
                      Klik untuk memilih produk pertama
                    </p>
                  </div>
                )
              );
            })()}
          </div>
        </div>
        {!baseProps?.disabled && (
          <div className="flex items-center gap-x-2 mx-auto justify-center">
            <button
              className="btn btn-sm btn-outline mt-2 flex items-center gap-2"
              onClick={addLine}
            >
              <span className="i-ph-plus-bold" /> Add Line
            </button>
            <button
              className="btn btn-sm btn-outline mt-2 flex items-center gap-2"
              onClick={() =>
                document.getElementById("lihat-detail").showModal()
              }
            >
              <span className="i-ph-plus-bold" /> Lihat Detail
            </button>
          </div>
        )}
        {/* Properti Tambahan */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
            <h3 className="text-lg font-semibold text-gray-800">
              Properti Tambahan
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium text-gray-700">
                  Request Delivery Date
                </span>
              </label>
              <input
                type="date"
                className="input input-bordered w-full focus:input-primary transition-colors"
                value={requestData[input._id]?.RequestDeliveryDate || ""}
                {...baseProps}
                onChange={(e) => {
                  const value = e.target.value;
                  const currentData = requestData[input._id] || {};
                  const updatedData = {
                    ...currentData,
                    RequestDeliveryDate: value,
                  };
                  setRequestData(input._id, updatedData);
                }}
                max={
                  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                    .toISOString()
                    .split("T")[0]
                }
                placeholder="Pilih tanggal delivery"
              />
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium text-gray-700">
                  Keterangan
                </span>
              </label>
              <textarea
                className="textarea textarea-bordered w-full focus:textarea-primary transition-colors resize-none"
                rows={3}
                value={requestData[input._id]?.Keterangan || ""}
                {...baseProps}
                onChange={(e) => {
                  const value = e.target.value;
                  const currentData = requestData[input._id] || {};
                  const updatedData = { ...currentData, Keterangan: value };
                  setRequestData(input._id, updatedData);
                }}
                placeholder="Masukkan keterangan tambahan..."
              />
            </div>
          </div>
        </div>

        {/* Product Recomendation area */}
        <div className="flex w-full flex-col gap-y-1 max-h-[500px] overflow-y-auto">
          {recomendationCustomer.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-2">
                Rekomendasian Customer berdasar history
              </h4>
              <div className="space-y-2">
                {recomendationCustomer.map((product, index) => (
                  <div
                    key={index}
                    className="bg-green-50 p-3 rounded-lg cursor-pointer hover:bg-green-100 transition-colors"
                    onClick={() => {
                      if (baseProps?.disabled) {
                        return;
                      }
                      addRecommendedProduct(product);
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-green-800">
                          {product.No}
                        </p>
                        <p className="text-sm text-green-600">
                          {product.Description}
                        </p>
                        <p className="text-xs text-gray-500">
                          Brand: {product.Brand}
                        </p>
                      </div>
                      <div className="flex flex-col gap-y-2">
                        <span className="bg-green-200 text-green-800 px-2 py-1 rounded text-sm font-medium">
                          Previous Quantity: {product.PreviousQuantity}
                        </span>
                        <span className="text-xs text-green-600 font-medium">
                          Click to add
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* product wajib */}
          {productWajibAllAgenda?.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-2">
                Produk Wajib Tersisa dari agenda
              </h4>
              <div className="space-y-2">
                {productWajibAllAgenda.map((product, index) => (
                  <div
                    key={index}
                    className="bg-green-50 p-3 rounded-lg cursor-pointer hover:bg-green-100 transition-colors"
                    onClick={() => {
                      if (baseProps?.disabled) {
                        return;
                      }
                      addAgendaProduct(product);
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-green-800">
                          {product.No}
                        </p>
                        <p className="text-sm text-green-600">
                          {product.Description}
                        </p>
                        <p className="text-xs text-gray-500">
                          Brand: {product.Brand}
                        </p>
                      </div>
                      <div className="flex flex-col gap-y-2">
                        <span className="bg-green-200 text-green-800 px-2 py-1 rounded text-sm font-medium">
                          Target: {product.targetQty}
                        </span>
                        <span className="bg-green-200 text-green-800 px-2 py-1 rounded text-sm font-medium">
                          Actual: {product.realQty}
                        </span>
                        <span className="text-xs text-green-600 font-medium">
                          Click to add remaining:{" "}
                          {product.targetQty - product.realQty}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Produk Tawaran */}
          {productTawaranAllAgenda?.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-2">
                Produk Tawaran tersisa dari agenda
              </h4>
              <div className="space-y-2">
                {productTawaranAllAgenda.map((product, index) => (
                  <div
                    key={index}
                    className="bg-blue-50 p-3 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors"
                    onClick={() => {
                      if (baseProps?.disabled) {
                        return;
                      }
                      addAgendaProduct(product);
                    }}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-blue-800">
                          {product.No}
                        </p>
                        <p className="text-sm text-blue-600">
                          {product.Description}
                        </p>
                        <p className="text-xs text-gray-500">
                          Brand: {product.Brand}
                        </p>
                      </div>
                      <div className="flex flex-col gap-y-2">
                        <span className="bg-blue-200 text-blue-800 px-2 py-1 rounded text-sm font-medium">
                          Target: {product.targetQty}
                        </span>
                        <span className="bg-blue-200 text-blue-800 px-2 py-1 rounded text-sm font-medium">
                          Actual: {product.realQty}
                        </span>
                        <span className="text-xs text-blue-600 font-medium">
                          Click to add remaining:{" "}
                          {product.targetQty - product.realQty}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <SearchProductModal
        key="searchProductModal"
        handleProductSelect={(product) => {
          const currentData = requestData[input._id] || {};
          const tableData = Array.isArray(currentData)
            ? currentData
            : currentData.tableData || [];
          const existing = tableData.find(
            (item) => item.values[0] === product.No
          );
          if (existing) {
            return toast.error(
              `Product ${product.No} sudah ada, tidak bisa dipilih`
            );
          }

          const updatedRow = {
            values: [
              product.No,
              product.Brand,
              product.Description,
              1,
              "",
              product.Dealer,
            ],
          };
          const newTableData = [...tableData];
          newTableData[currentRowIndex] = updatedRow;
          const updatedData = {
            ...currentData,
            tableData: newTableData,
          };

          setRequestData(input._id, updatedData);
          document.getElementById("searchProductModal").close();
        }}
      />
      <dialog id="lihat-detail" className="modal">
        <div className="modal-box max-w-4xl w-full max-h-[90vh] p-0 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-6 sticky top-0 z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="font-bold text-xl">
                    Detail Produk
                    <div className="badge  mx-4 badge-accent">beta</div>
                  </h3>

                  <p className="text-gray-300 text-sm mt-1">
                    {requestData[input._id]?.tableData?.length || 0} produk
                    ditampilkan
                  </p>
                </div>
              </div>
              <form method="dialog">
                <button className="btn btn-ghost btn-circle text-white hover:bg-white/20">
                  X
                </button>
              </form>
            </div>
          </div>

          {/* Content Area */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            {requestData[input._id]?.tableData?.length > 0 ? (
              <div className="space-y-4">
                {requestData[input._id].tableData.map((item) => {
                  const product = {
                    No: item.values[0],
                    Description: item.values[1] || "Product Description",
                    price: item.values[5] || 0,
                    qty: item.values[3] || 0,
                  };

                  return (
                    <div
                      key={product.No}
                      className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all duration-200"
                    >
                      <Item
                        prod={product}
                        updateProductQty={() => {}}
                        setManualQty={() => {}}
                        removeProduct={() => {}}
                        selectedLocationCode={getCustomerFromSOT?.Location_Code}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-8 w-8 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                    />
                  </svg>
                </div>
                <h4 className="font-medium text-gray-700 mb-2">
                  Tidak Ada Data
                </h4>
                <p className="text-gray-500 text-sm">
                  Tidak ada produk yang ditampilkan
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 sticky bottom-0">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                Total:{" "}
                <span className="font-semibold">
                  {requestData[input._id]?.tableData?.length || 0} produk
                </span>
              </div>
              <form method="dialog">
                <button className="btn bg-gray-600 hover:bg-gray-700 text-white px-6">
                  Tutup
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Modal Backdrop */}
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </div>
  );
};

export default PutOrderInput;
