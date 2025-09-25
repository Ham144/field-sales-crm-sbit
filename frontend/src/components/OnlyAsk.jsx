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
        ...prev,
        {
          ...prod,
          qty: 1,
          priceGroupKey: targetKey,
          price: matchedPrice,
          stockAvailable: stockAvailable + " - " + customerLocation, // ✅ hanya stok yang match
          selectedForSalesOrder: false,
        },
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
      products: [...remainingUniqueSalesOrderProd, ...askedProductOn],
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
      <div className="modal-box p-4 max-w-full sm:max-w-md mx-auto">
        {/* Header Minimalis */}
        <div className="text-center mb-4">
          <h3 className="font-bold text-xl text-gray-800 mb-1">
            Diskusi Produk
          </h3>
          <p className="text-xs text-gray-500">Tambah produk ke sales order</p>
        </div>

        {/* Search Bar Compact */}
        <div className="mb-4">
          <div className="relative">
            <input
              disabled={!salesOrder.customer?.No}
              placeholder={
                salesOrder.customer?.No
                  ? "Cari produk..."
                  : "Pilih customer dulu"
              }
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="w-full pl-3 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              onKeyDown={handleKeyDown}
            />
          </div>

          {/* Product Suggestions Compact */}
          {productList?.data?.length > 0 && (
            <div className="mt-1 bg-white border border-gray-200 rounded-lg shadow-sm max-h-40 overflow-y-auto">
              <ul className="text-sm">
                {productList.data?.map((prod, index) => (
                  <li
                    key={prod._id}
                    className="border-b border-gray-100 last:border-b-0"
                  >
                    <button
                      className={`w-full text-left px-3 py-2 flex items-center gap-2 ${
                        index === activeProductOptionIdx
                          ? "bg-blue-50"
                          : "hover:bg-gray-50"
                      }`}
                      onClick={() => addProduct(prod)}
                    >
                      <span className="font-medium text-blue-600">
                        ({prod.No})
                      </span>
                      <span className="text-gray-600 truncate">
                        {prod.Name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Daftar Produk Compact */}
        {askedProduct?.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium text-gray-700">
                Daftar Produk
              </span>
              <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                {askedProduct.length}
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-2">
              {askedProduct?.map((prod) => (
                <div key={prod.No} className="bg-gray-50 rounded-lg p-3 border">
                  <div className="flex justify-between items-start gap-2">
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

                    {/* Checkbox Minimalis */}
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-accent checkbox-xs"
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
                      <span className="text-xs text-gray-600">Pilih</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button Compact */}
        <div className="modal-action mt-4">
          <button
            disabled={
              !salesOrder?.customer?.No ||
              !askedProduct?.some((p) => p?.selectedForSalesOrder)
            }
            className="btn btn-sm btn-primary w-full text-white py-2 rounded-lg disabled:btn-disabled"
            onClick={handleAddToSalesOrder}
          >
            <span className="text-sm">Tambah ke Sales Order</span>
            <span className="badge badge-sm badge-outline ml-1">
              {askedProduct?.filter((p) => p.selectedForSalesOrder).length || 0}
            </span>
          </button>
        </div>

        {/* Notes Minimalis */}
        <div className="mt-3">
          <p className="text-xs text-gray-500 text-center">
            Produk duplikat akan ditimpa • ESC untuk tutup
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
