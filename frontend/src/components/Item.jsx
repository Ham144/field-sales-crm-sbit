import ProductApi from "@/api/productApi";
import { formatRupiah } from "@/utils/formatRupiah";
import { useQuery } from "@tanstack/react-query";
import React from "react";
/**
 * Item component
 * @param {Object} prod - product object
 * @param {Function} updateProductQty - function to update product quantity
 * @param {Function} setManualQty - function to set manual quantity
 * @param {Function} removeProduct - function to remove product
 * @param {string} selectedLocationCode - selected location code
 */
const Item = ({
  prod,
  updateProductQty,
  setManualQty,
  removeProduct,
  selectedLocationCode,
}) => {
  console.log(prod);
  //pengambilan stock berdasarkan
  const { data: stockData, isLoading: isStockLoading } = useQuery({
    queryKey: ["product", prod.No, selectedLocationCode || "no-location"],
    queryFn: () =>
      ProductApi.getStockByNo({
        No: prod.No,
        locationCode: selectedLocationCode,
      }),
    enabled: !!prod?.No,
    refetchOnWindowFocus: false,
  });

  if (isStockLoading)
    return (
      <div className="h-24 w-full flex justify-center items-center">
        <p>Loading...</p>
      </div>
    );
  return (
    <div
      key={prod.No}
      className="border-b border-gray-100 dark:border-gray-700 pb-3"
    >
      <div className="flex items-start justify-between gap-3">
        {/* Left: Product Info (Compact) */}
        <div className="flex-1 min-w-0">
          {/* Product Name & SKU */}
          <div className="mb-2">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-2 leading-tight">
              {prod.Description}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
              {prod.No}
            </p>
          </div>

          {/* Price & Stock in one line */}
          <div className="flex items-center gap-3 mb-2">
            {/* Price */}
            <span
              className={`text-sm font-bold ${
                prod === "not Granted"
                  ? "text-red-600 dark:text-red-400"
                  : "text-green-600 dark:text-green-400"
              }`}
            >
              {prod === "not Granted" ? prod : formatRupiah(Number(prod.price))}
            </span>

            {/* Stock */}
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
              <span className="text-xs text-gray-600 dark:text-gray-300">
                Stok: {stockData?.stockResult || 0}
              </span>
            </div>
          </div>

          {/* Location Warning - Only show when needed */}
          {!selectedLocationCode && (
            <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/20 rounded-md px-2 py-1">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3 w-3 text-amber-500 flex-shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-xs text-amber-700 dark:text-amber-300">
                Pilih lokasi
              </span>
            </div>
          )}
        </div>

        {/* Right: Quantity Controls (Ultra Compact) */}
        <div className="flex flex-col items-end gap-2">
          {/* Quantity Controls */}
          <div className="flex items-center gap-1">
            {/* Decrease Button */}
            <button
              onClick={() => {
                const newQty = prod.qty - 1;
                if (newQty >= 0) {
                  updateProductQty.length === 2
                    ? updateProductQty(prod.No, -1)
                    : updateProductQty(newQty);
                }
              }}
              disabled={prod.qty <= 0}
              className="w-7 h-7 flex items-center justify-center rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 12H4"
                />
              </svg>
            </button>

            {/* Quantity Display */}
            <div className="w-8 h-7 bg-white dark:bg-gray-600 border border-gray-200 dark:border-gray-500 rounded-md flex items-center justify-center">
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {prod.qty}
              </span>
            </div>

            {/* Increase Button */}
            <button
              onClick={() => {
                const newQty = prod.qty + 1;
                const maxStock = stockData?.stockResult || 999999;
                updateProductQty.length === 2
                  ? updateProductQty(prod.No, 1)
                  : updateProductQty(newQty);
              }}
              className="w-7 h-7 flex items-center justify-center rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
            </button>
          </div>

          {/* Delete Button */}
          <button
            onClick={() => {
              removeProduct.length === 1
                ? removeProduct(prod.No)
                : removeProduct();
            }}
            className="w-7 h-7 flex items-center justify-center rounded-md bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
            title="Hapus"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Item;
