import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { Search, X, Package, Check } from "lucide-react";
import ProductApi from "@/api/productApi";
import { Toaster } from "sonner";
import { formatCurrency } from "@/utils/formatCurrency";

const SearchProductModal = ({ handleProductSelect }) => {
  const [searchKey, setSearchKey] = useState("");

  //search result
  const { data: products, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["products", searchKey],
    queryFn: async () => await ProductApi.getAllProducts(searchKey),
    enabled: searchKey.length > 1,
  });

  const closeModal = () => {
    setSearchKey("");
    document.getElementById("searchProductModal").close();
  };

  const formatProductLabel = (product) => {
    const code = product?.No || product?.no || product?.sku || "";
    const desc =
      product?.Description || product?.description || product?.name || "";
    const brand = product?.Brand || product?.brand || "";

    return {
      code,
      desc,
      brand,
      display:
        code && desc ? `${code} - ${desc}` : desc || code || "(tanpa nama)",
    };
  };

  return (
    <dialog id="searchProductModal" className="modal">
      <Toaster position="top-center" />
      <div className="modal-box w-11/12 max-w-4xl bg-gradient-to-br from-indigo-50 to-purple-50">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <h3 className="font-bold text-xl text-gray-800">Cari Produk</h3>
          </div>
          <button
            onClick={closeModal}
            className="btn btn-sm btn-circle btn-ghost hover:bg-gray-200"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mb-6">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            autoFocus={true}
            placeholder="Cari produk berdasarkan kode atau nama..."
            className="input input-bordered w-full pl-10 bg-white border-gray-300 focus:border-indigo-500 focus:ring-indigo-500"
            value={searchKey}
            onChange={(e) => setSearchKey(e.target.value)}
          />
        </div>

        {/* Search Results */}
        <div className="max-h-96 overflow-y-auto">
          {isLoadingProducts ? (
            <div className="flex justify-center items-center py-8">
              <div className="loading loading-spinner loading-md text-indigo-600"></div>
              <span className="ml-3 text-gray-600">Mencari produk...</span>
            </div>
          ) : products?.data?.length > 0 ? (
            <div className="space-y-2">
              {products.data.map((product) => {
                const formatted = formatProductLabel(product);
                return (
                  <div
                    key={product._id}
                    className="bg-white border border-gray-200 rounded-lg p-4 hover:border-indigo-300 hover:shadow-md transition-all duration-200 cursor-pointer group"
                    onClick={() => handleProductSelect(product)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                            <Package className="w-4 h-4 text-indigo-600" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-800 text-lg">
                              {formatted.code}
                            </h4>
                            {formatted.brand && (
                              <p className="text-sm text-indigo-600 font-medium">
                                Brand: {formatted.brand}
                              </p>
                            )}
                          </div>
                        </div>
                        <p className="text-gray-600 text-sm leading-relaxed">
                          {formatted.desc}
                        </p>
                        <p className="text-gray-600 text-sm leading-relaxed">
                          dealer price: {formatCurrency(Number(product.Dealer))}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition-colors">
                          <Check className="w-4 h-4 text-green-600" />
                        </div>
                        <span className="text-xs text-gray-500 font-medium">
                          Pilih
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : searchKey.length >= 2 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-gray-400" />
              </div>
              <h4 className="text-lg font-medium text-gray-600 mb-2">
                Produk tidak ditemukan
              </h4>
              <p className="text-gray-500 text-sm">
                Coba gunakan kata kunci yang berbeda
              </p>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-indigo-600" />
              </div>
              <h4 className="text-lg font-medium text-gray-600 mb-2">
                Mulai pencarian produk
              </h4>
              <p className="text-gray-500 text-sm">
                Ketik minimal 2 karakter untuk mencari produk
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-action mt-6">
          <button onClick={closeModal} className="btn btn-outline btn-sm">
            Tutup
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default SearchProductModal;
