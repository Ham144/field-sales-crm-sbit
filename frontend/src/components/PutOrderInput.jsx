import axiosInstance from "@/api/axiosInstance";
import { useResponseCollector } from "@/store";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import SearchProductModal from "./SearchProductModal";
import { Search } from "lucide-react";

const PutOrderInput = ({ input, inputRefs, baseProps, isRequirementInput }) => {
  const { requestData, setRequestData, customer } = useResponseCollector();
  const [currentRowIndex, setCurrentRowIndex] = useState(null);

  const {
    data: myAgendaToday,
    isPending: isMyAgendaTodayPending,
    refetch: refetchMyAgendaToday,
  } = useQuery({
    queryKey: ["my-agenda-today"],
    queryFn: async () => {
      const res = await axiosInstance.get(`/api/agenda/my-agenda-today`);
      return res.data;
    },
    enabled: !!requestData,
  });

  const keys = ["no", "brand", "description", "qty"];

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
          "", // note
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
          "", // note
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
          product.targetQty - product.realQty, // remaining qty
          "", // note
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

  const handleProductSelectFromModal = (product, rowIndex) => {
    if (rowIndex !== null && rowIndex !== undefined) {
      // Update existing row
      const currentData = requestData[input._id] || {};
      const tableData = Array.isArray(currentData)
        ? currentData
        : currentData.tableData || [];
      const newTableData = [...tableData];

      if (!newTableData[rowIndex]) {
        newTableData[rowIndex] = { values: keys.map(() => "") };
      }

      newTableData[rowIndex].values[0] =
        product.No || product.no || product.sku || "";
      newTableData[rowIndex].values[1] = product.Brand || product.brand || "";
      newTableData[rowIndex].values[2] =
        product.Description || product.description || product.name || "";
      newTableData[rowIndex].values[3] = product.PreviousQuantity || 1;
      newTableData[rowIndex].values[4] = ""; // note

      const updatedData = {
        ...currentData,
        tableData: newTableData,
      };
      setRequestData(input._id, updatedData);
    } else {
      // Add new row
      const newRow = {
        values: [
          product.No || product.no || product.sku || "", // no
          product.Brand || product.brand || "", // brand
          product.Description || product.description || product.name || "", // description
          product.PreviousQuantity || 1, // qty
          "", // note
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

    toast.success(`Produk ${product.No || product.sku} berhasil ditambahkan`);
  };

  const openProductModal = (rowIndex) => {
    setCurrentRowIndex(rowIndex);
    document.getElementById("searchProductModal").showModal();
  };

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

  const recomendationCustomer =
    customer?.recomendations?.filter((item) => {
      // Check if this product is already in the current order
      const currentOrder = requestData[input._id] || [];
      return !currentOrder.some((row) => {
        const values = Array.isArray(row.values) ? row.values : [];
        return values[0] === item.No; // values[0] is "no" field
      });
    }) || [];

  useEffect(() => {
    if (!requestData[input._id] || requestData[input._id].length === 0) {
      const initialEmptyRow = { values: keys.map(() => "") };
      setRequestData(input._id, [initialEmptyRow]);
    }
  }, [input._id, setRequestData]);

  return (
    <div className="relative p-4 py-12 backdrop-blur-sm w-full max-w-4xl mx-auto space-y-6">
      {/* help */}
      <div className="text-center mb-8">
        <h3 className="text-xl font-light text-indigo-900 mb-2">
          {input.help}
        </h3>
      </div>

      <div
        ref={(el) => (inputRefs.current[input._id] = el)}
        id={input._id}
        className="space-y-2"
      >
        <div className="border  border-gray-200 rounded-lg overflow-x-auto">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-indigo-100 hidden md:table-header-group">
                <tr>
                  <th className="px-3 py-2 md:px-4 md:py-3 text-left text-sm font-semibold text-indigo-900">
                    No
                  </th>
                  <th className="px-3 py-2 md:px-4 md:py-3 text-left text-sm font-semibold text-indigo-900">
                    Brand
                  </th>
                  <th className="px-3 py-2 md:px-4 md:py-3 text-left text-sm font-semibold text-indigo-900">
                    Description
                  </th>
                  <th className="px-3 py-2 md:px-4 md:py-3 text-left text-sm font-semibold text-indigo-900">
                    Qty
                  </th>
                  <th className="px-3 py-2 md:px-4 md:py-3 text-left text-sm font-semibold text-indigo-900">
                    Note
                  </th>
                  {!baseProps?.disabled && (
                    <th className="px-3 py-2 md:px-4 md:py-3 text-right text-sm font-semibold text-indigo-900">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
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
                        className="hover:bg-indigo-50 block md:table-row mb-4 md:mb-0"
                      >
                        {/* Header seluler untuk setiap baris */}
                        <td className="block md:hidden px-4 py-2 bg-indigo-100 font-semibold text-indigo-900 md:px-4 md:py-3 align-top">
                          No
                        </td>
                        <td className="px-4 py-3 align-top block md:table-cell">
                          <div className="relative">
                            <input
                              type="text"
                              className={`input input-bordered w-full pr-10 bg-white  ${
                                baseProps?.disabled ? "cursor-not-allowed" : ""
                              }`}
                              value={values[0] || ""}
                              placeholder="No"
                              readOnly
                              onClick={() => {
                                if (baseProps?.disabled) return;
                                openProductModal(rIdx);
                              }}
                            />
                            <button
                              type="button"
                              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-indigo-600"
                            >
                              <Search size={12} />
                            </button>
                          </div>
                        </td>

                        <td className="block md:hidden px-4 py-2 bg-indigo-100 font-semibold text-indigo-900 md:px-4 md:py-3 align-top">
                          Brand
                        </td>
                        <td className="px-4 py-3 align-top block md:table-cell">
                          <input
                            type="text"
                            disabled
                            className="input input-bordered text-black bg-white w-full"
                            value={values[1] || ""}
                            onChange={(e) => {
                              handleChange(rIdx, 1, e.target.value);
                            }}
                            placeholder="Brand"
                          />
                        </td>

                        <td className="block md:hidden px-4 py-2 bg-indigo-100 font-semibold text-indigo-900 md:px-4 md:py-3 align-top">
                          Description
                        </td>
                        <td className="px-4 py-3 align-top block md:table-cell">
                          <input
                            type="text"
                            disabled
                            className="input input-bordered w-full"
                            value={values[2] || ""}
                            onChange={(e) => {
                              handleChange(rIdx, 2, e.target.value);
                            }}
                            placeholder="Description"
                          />
                        </td>

                        <td className="block md:hidden px-4 py-2 bg-indigo-100 font-semibold text-indigo-900 md:px-4 md:py-3 align-top">
                          Qty
                        </td>
                        <td className="px-4 py-3 align-top block md:table-cell">
                          <input
                            type="number"
                            min="1"
                            className={`input input-bordered w-full pr-10 bg-white  ${
                              baseProps?.disabled ? "cursor-not-allowed" : ""
                            }`}
                            value={values[3] || ""}
                            onChange={(e) => {
                              if (baseProps?.disabled) return;
                              const value = e.target.value;
                              handleChange(rIdx, 3, value);
                            }}
                            placeholder="Qty"
                          />
                        </td>

                        <td className="block md:hidden px-4 py-2 bg-indigo-100 font-semibold text-indigo-900 md:px-4 md:py-3 align-top">
                          Note
                        </td>
                        <td className="px-4 py-3 align-top block md:table-cell">
                          <input
                            type="text"
                            className={`input input-bordered w-full pr-10 bg-white  ${
                              baseProps?.disabled ? "cursor-not-allowed" : ""
                            }`}
                            value={values[4] || ""}
                            onChange={(e) => {
                              if (baseProps?.disabled) return;
                              handleChange(rIdx, 4, e.target.value);
                            }}
                            placeholder="Note"
                          />
                        </td>

                        {!baseProps?.disabled && (
                          <>
                            <td className="block md:hidden px-4 py-2 bg-indigo-100 font-semibold text-indigo-900 md:px-4 md:py-3 align-top">
                              Aksi
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap block md:table-cell">
                              <button
                                onClick={() => removeRow(rIdx)}
                                className="btn btn-sm btn-error btn-outline w-full md:w-auto"
                              >
                                <span className="md:hidden">✕</span>
                                <span className="hidden md:inline">
                                  ✕ Hapus
                                </span>
                              </button>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
            {/* Empty state */}
            {(() => {
              const currentData = requestData[input._id] || {};
              const tableData = Array.isArray(currentData)
                ? currentData
                : currentData.tableData || [];
              return tableData.length === 0;
            })() && (
              <div className="text-center py-8 text-gray-500">
                Tidak ada data yang ditampilkan
              </div>
            )}
          </div>
        </div>
        {!baseProps?.disabled && (
          <button
            className="btn btn-sm btn-outline mt-2 flex items-center gap-2"
            onClick={addLine}
          >
            <span className="i-ph-plus-bold" /> Add Line
          </button>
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
                    onClick={() => addRecommendedProduct(product)}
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
                    onClick={() => addAgendaProduct(product)}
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
                    onClick={() => addAgendaProduct(product)}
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
            values: [product.No, product.Brand, product.Description, 1, ""],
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
    </div>
  );
};

export default PutOrderInput;
