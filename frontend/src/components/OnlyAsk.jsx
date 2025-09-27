import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast, Toaster } from "sonner";
import Item from "./Item";
import ProductApi from "@/api/productApi";

const OnlyAsk = ({ setSalesOrder, salesOrder, locationCode }) => {
  const [askedProduct, setAskedProduct] = useState([]);

  const [productSearch, setProductSearch] = useState("");

  //UI interactivity
  const [activeProductOptionIdx, setActiveProductOptionIdx] = useState(-1); // -1 artinya tidak ada yg dipilih
  const [isFocusedProduct, setIsFocusedProduct] = useState(false);

  //search result
  const { data: productList } = useQuery({
    queryKey: ["products", productSearch],
    queryFn: async () => await ProductApi.getAllProducts(productSearch),
    enabled: productSearch.length > 1,
  });

  //add product to askedProduct not sales order
  const addProduct = async (prod) => {
    const selectedCustomer = salesOrder.customer;

    if (!selectedCustomer?.Customer_Price_Group) {
      toast.error("Customer tidak memiliki Price Group");
      return;
    }

    const targetKey = selectedCustomer.Customer_Price_Group.toUpperCase();

    // ✅ Normalize keys jadi uppercase
    const normalizedProduct = Object.entries(prod).reduce(
      (acc, [key, value]) => {
        acc[key.toUpperCase()] = value;
        return acc;
      },
      {}
    );

    const matchedPrice = normalizedProduct[targetKey];

    if (matchedPrice == null || Number(matchedPrice) === 0) {
      toast.error(
        `Harga untuk Customer_Price_Group '${targetKey}' tidak ditemukan atau 0`
      );
      return;
    }

    // ✅ Ambil stok terbaru
    const stockResponse = await ProductApi.getStockByNo({
      locationCode,
      No: prod.No,
    });
    const stockDataRaw = stockResponse?.data?.[0] || {};

    // ✅ Cari stok sesuai lokasi customer
    const customerLocation = selectedCustomer._x003C_Area_x003E_; // contoh: "PRMT"
    const matchedStock = Object.entries(stockDataRaw).find(([key]) => {
      return key.toLowerCase() === `inv_${customerLocation.toLowerCase()}`;
    });

    const stockAvailable = matchedStock ? Number(matchedStock[1]) : 0;

    // ✅ Update state
    setAskedProduct((prev) => {
      const exists = prev?.find((p) => p.No === prod.No);

      if (exists) {
        return prev?.map((p) =>
          p.No === prod.No ? { ...p, qty: p.qty + 1 } : p
        );
      }

      return [
        {
          ...prod,
          qty: 1,
          priceGroupKey: targetKey,
          price: matchedPrice,
          stockAvailable: stockAvailable + " - " + customerLocation, // ✅ hanya stok yang match
          selectedForSalesOrder: false,
        },
        ...prev,
      ];
    });

    setProductSearch("");
  };

  // note: product yang duplikat akan ditimpa
  const handleAddToSalesOrder = () => {
    const askedProductOn = askedProduct.filter(
      (p) => p.selectedForSalesOrder === true
    );

    const remainingUniqueSalesOrderProd = salesOrder.products.filter(
      (p) => !askedProductOn.some((ap) => ap.No === p.No)
    );

    setSalesOrder((prev) => ({
      ...prev,
      products: [ ...askedProductOn, ...remainingUniqueSalesOrderProd],
    }));

    setAskedProduct([]);
    document.getElementById("only-ask").close();
  };

  //listener to keydown escape
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setProductSearch("");
        document.getElementById("only-ask").close();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  useEffect(() => {
    if (!isFocusedProduct) {
      // Delay sedikit agar klik list tidak langsung hilang
      const timeout = setTimeout(() => {
        setProductSearch("");
      }, 150);
      return () => clearTimeout(timeout);
    }
  }, [isFocusedProduct]);

  useEffect(() => {
    setActiveProductOptionIdx(-1); // Reset highlight when list changes
  }, [productList]);

  //untuk enter ketika dipilih melalui arrow down
  const handleKeyDown = (e) => {
    if (!productList?.data || productList.data.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveProductOptionIdx((prev) =>
        prev < productList.data.length - 1 ? prev + 1 : 0
      );
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveProductOptionIdx((prev) =>
        prev > 0 ? prev - 1 : productList.data.length - 1
      );
    }

    if (e.key === "Enter" || e.key === "Tab") {
      if (activeProductOptionIdx >= 0) {
        e.preventDefault();
        addProduct(productList.data[activeProductOptionIdx]);
      }
    }
  };

  return (
    <dialog id="only-ask" className="modal modal-bottom sm:modal-middle">
      <Toaster position="top-center" />
      <div className="modal-box p-4 sm:p-6 max-w-md mx-auto w-full sm:max-w-lg">
        {/* Header yang Lebih Clean */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-blue-600"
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
          </div>
          <h3 className="font-bold text-xl text-gray-800 mb-1">
            Diskusi Produk
          </h3>
          <p className="text-sm text-gray-500">Tambah produk ke sales order</p>
        </div>

        {/* Search Section */}
        <div className="mb-6">
          <div className="relative">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 text-gray-400 absolute left-3 top-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              disabled={!salesOrder.customer?.No}
              placeholder={
                salesOrder.customer?.No
                  ? "Cari produk..."
                  : "Pilih customer terlebih dahulu"
              }
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              onKeyDown={handleKeyDown}
            />
          </div>

          {/* Product Suggestions dengan Scroll yang Lebih Baik */}
          {productList?.data?.length > 0 && (
            <div className="mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              <ul className="text-sm py-1">
                {productList.data?.map((prod, index) => (
                  <li
                    key={prod._id}
                    className="border-b border-gray-100 last:border-b-0"
                  >
                    <button
                      className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                        index === activeProductOptionIdx
                          ? "bg-blue-50 text-blue-700"
                          : "hover:bg-gray-50 text-gray-700"
                      }`}
                      onClick={() => addProduct(prod)}
                    >
                      <span className="font-mono text-blue-600 text-xs bg-blue-50 px-2 py-1 rounded">
                        {prod.No}
                      </span>
                      <span className="flex-1 truncate text-sm">
                        {prod.Name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Product List Section dengan Layout yang Responsif */}
        {askedProduct?.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700 text-sm">
                  Daftar Produk
                </span>
                <span className="bg-blue-100 text-blue-600 text-xs px-2 py-1 rounded-full font-medium">
                  {askedProduct.length}
                </span>
              </div>
              <span className="text-xs text-gray-500">
                {askedProduct.filter((p) => p.selectedForSalesOrder).length}{" "}
                terpilih
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
              {askedProduct?.map((prod) => (
                <div
                  key={prod.No}
                  className="bg-white border border-gray-200 rounded-xl p-3 hover:shadow-sm transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                    {/* Product Item Compact */}
                    <div className="flex-1 min-w-0">
                      <Item
                        prod={prod}
                        updateProductQty={(qty) => {
                          setAskedProduct((prev) =>
                            prev.map((p) =>
                              p.No === prod.No ? { ...p, qty } : p
                            )
                          );
                        }}
                        setManualQty={(qty) => {
                          setAskedProduct((prev) =>
                            prev.map((p) =>
                              p.No === prod.No ? { ...p, qty } : p
                            )
                          );
                        }}
                        removeProduct={() => {
                          setAskedProduct((prev) =>
                            prev.filter((p) => p.No !== prod.No)
                          );
                        }}
                        selectedLocationCode={locationCode}
                        compact={true}
                      />
                    </div>

                    {/* Checkbox dengan Label yang Lebih Clear */}
                    <label className="flex items-center gap-2 cursor-pointer sm:pt-2">
                      <div className="relative">
                        <input
                          type="checkbox"
                          className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                          checked={prod.selectedForSalesOrder}
                          onChange={() => {
                            setAskedProduct((prev) =>
                              prev.map((p) =>
                                p.No === prod.No
                                  ? {
                                      ...p,
                                      selectedForSalesOrder:
                                        !p.selectedForSalesOrder,
                                    }
                                  : p
                              )
                            );
                          }}
                        />
                      </div>
                      <span className="text-sm text-gray-600 whitespace-nowrap">
                        Pilih
                      </span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons yang Responsif */}
        <div className="modal-action mt-6 flex flex-col sm:flex-row gap-3">
          <form method="dialog" className="w-full sm:w-auto order-2 sm:order-1">
            <button className="btn btn-outline w-full sm:w-auto text-gray-600 border-gray-300 hover:bg-gray-50">
              Batal
            </button>
          </form>

          <button
            disabled={
              !salesOrder?.customer?.No ||
              !askedProduct?.some((p) => p?.selectedForSalesOrder)
            }
            className="btn btn-primary w-full sm:flex-1 text-white py-3 rounded-xl disabled:bg-gray-300 disabled:border-gray-300 disabled:text-gray-500 order-1 sm:order-2"
            onClick={handleAddToSalesOrder}
          >
            <span className="text-sm font-medium">Tambah ke Sales Order</span>
            <span className="badge badge-sm bg-white text-blue-600 ml-2 border-0">
              {askedProduct?.filter((p) => p.selectedForSalesOrder).length || 0}
            </span>
          </button>
        </div>

        {/* Footer Notes */}
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-400">
            • Produk duplikat akan ditimpa • Tekan ESC untuk menutup
          </p>
        </div>
      </div>

      {/* Modal Backdrop */}
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  );
};

export default OnlyAsk;
