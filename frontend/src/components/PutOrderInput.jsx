import axiosInstance from "@/api/axiosInstance";
import { useResponseCollector } from "@/store";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useRef } from "react";

const PutOrderInput = ({ input, inputRefs, baseProps, isRequirementInput }) => {
  const { requestData, setRequestData, customer } = useResponseCollector();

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

  const keys = ["no", "brand", "description", "qty", "note"];
  const keysType = ["text", "text", "text", "text", "text"];

  const addLine = () => {
    const newRow = { values: keys.map(() => "") };
    const currentData = requestData[input._id] || [];
    setRequestData(input._id, [...currentData, newRow]);
  };

  const removeRow = (index) => {
    const currentData = requestData[input._id] || [];
    const newData = currentData.filter((_, i) => i !== index);
    setRequestData(input._id, newData);
  };

  const handleChange = (rowIndex, colIndex, value) => {
    const currentData = requestData[input._id] || [];
    const newData = [...currentData];
    if (!newData[rowIndex]) {
      newData[rowIndex] = { values: keys.map(() => "") };
    }
    newData[rowIndex].values[colIndex] = value;
    setRequestData(input._id, newData);
  };

  const addRecommendedProduct = (product) => {
    const newRow = {
      values: [
        product.No, // no
        product.Brand, // brand
        product.Description, // description
        product.PreviousQuantity || 1, // qty
        "", // note
      ],
    };
    const currentData = requestData[input._id] || [];
    setRequestData(input._id, [...currentData, newRow]);
  };

  const addAgendaProduct = (product) => {
    const newRow = {
      values: [
        product.No, // no
        product.Brand, // brand
        product.Description, // description
        product.targetQty - product.realQty, // remaining qty
        "", // note
      ],
    };
    const currentData = requestData[input._id] || [];
    setRequestData(input._id, [...currentData, newRow]);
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
        <div className="border border-gray-200 rounded-lg overflow-x-auto">
          <table className="table w-full">
            <thead className="bg-gray-100">
              <tr>
                <th
                  key="no"
                  className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                >
                  No
                </th>
                <th
                  key="brand"
                  className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                >
                  Brand
                </th>
                <th
                  key="description"
                  className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                >
                  Description
                </th>
                <th
                  key="qty"
                  className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                >
                  Qty
                </th>
                <th
                  key="note"
                  className="px-4 py-3 text-left text-sm font-semibold text-gray-700"
                >
                  Note
                </th>
                {!baseProps?.disabled && (
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">
                    Aksi
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(requestData[input._id] || []).map((row, rIdx) => {
                const values = Array.isArray(row.values)
                  ? row.values
                  : keys.map(() => "");

                return (
                  <tr key={rIdx} className="hover:bg-gray-50">
                    {values.map((val, cIdx) => {
                      const colType = keysType[cIdx] || "text";
                      const isQtyField = cIdx === 3; // qty field is index 3

                      return (
                        <td key={cIdx} className="px-4 py-3 align-top">
                          {isQtyField ? (
                            <input
                              type="number"
                              min="1"
                              {...baseProps}
                              className="input input-bordered w-full max-w-xs text-right"
                              value={val || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                handleChange(rIdx, cIdx, value);
                              }}
                            />
                          ) : (
                            <input
                              type="text"
                              {...baseProps}
                              className="input input-bordered w-full max-w-xs"
                              value={val || ""}
                              onChange={(e) => {
                                handleChange(rIdx, cIdx, e.target.value);
                              }}
                            />
                          )}
                        </td>
                      );
                    })}

                    {!baseProps?.disabled && (
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        <button
                          onClick={() => removeRow(rIdx)}
                          className="btn btn-sm btn-error btn-outline"
                        >
                          ✕ Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!baseProps?.disabled && (
          <button
            className="btn btn-sm btn-outline mt-2 flex items-center gap-2"
            onClick={addLine}
          >
            <span className="i-ph-plus-bold" /> Add Line
          </button>
        )}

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
                      <p className="font-medium text-green-800">{product.No}</p>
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
        {productWajibAllAgenda.length > 0 && (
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
                      <p className="font-medium text-green-800">{product.No}</p>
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
                      <p className="font-medium text-blue-800">{product.No}</p>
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
  );
};

export default PutOrderInput;
