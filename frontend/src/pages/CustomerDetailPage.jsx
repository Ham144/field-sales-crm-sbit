"use client";
import CustomerApi from "@/api/CustomerApi";
import Koordinat from "@/components/Koordinat";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  LogIn as Logs,
  Map,
  Notebook,
  Rocket,
  ImageIcon,
  MapPin,
  Clock,
  TrendingUp,
  ShoppingCart,
  Calendar,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import UploadImageArea from "@/components/UploadImageArea";
import FileApi from "@/api/fileApi";
import ZoomableImage from "@/components/ZoomableImage";
import { getFileUrl } from "@/api/constant";

const CustomerDetailPage = () => {
  const { no } = useParams();
  const [activeTab, setActiveTab] = useState("map");
  const navigate = useNavigate();
  const [tempCustomerKondisi, setTempCustomerKondisi] = useState("");

  const { data: CustomerDetail, isPending: isPendingCustomer } = useQuery({
    queryFn: () => CustomerApi.getCustomerDetailInfo(no),
    queryKey: ["getCustomerByNo", no],
  });
  const queryClient = useQueryClient();

  const [galleryPage, setGalleryPage] = useState(1);
  const { data: customerGallery } = useQuery({
    queryKey: ["customer-gallery", no, galleryPage],
    queryFn: async () =>
      await CustomerApi.customerGallery({ No: no, page: galleryPage }),
    enabled: activeTab == "gallery",
  });

  const { mutateAsync: handleUploadImage } = useMutation({
    mutationKey: ["upload-customer-gallery"],
    mutationFn: async (body) => {
      const formData = new FormData();
      formData.append("file", body.file);
      const uploadResult = await FileApi.uploadImage(formData);
      if (!uploadResult?.url) {
        return toast.error("Gagal mengupload gambar");
      }
      const res = await CustomerApi.registerNewGallery({
        url: uploadResult.url,
        title: body.title,
        No: CustomerDetail?.customerData?.No,
      });
      toast.success(res?.response?.data?.message || "Berhasil");
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["customer-gallery"]);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Gagal mengupload gambar");
    },
  });

  const { mutateAsync: handleAddCustomKondisi } = useMutation({
    mutationKey: ["getCustomerByNo", no],
    mutationFn: async () => {
      const res = await CustomerApi.laporanPush({
        No: no,
        laporan: tempCustomerKondisi,
      });
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["getCustomerByNo", no]);
      toast.success("Berhasil menambhak kondisi custom");
      document.getElementById("custom-laporan-create").close();
      setTempCustomerKondisi("");
    },
    onError: (_) => {
      toast.error("gagal membuat kondisi custom");
    },
  });

  const { data: historySoCustomer } = useQuery({
    queryKey: ["history-so-customer"],
    queryFn: async () => await CustomerApi.historySoCustomer({ No: no }),
    enabled: activeTab == "sales" || activeTab == "history",
  });

  const { topProducts, last3MonthsHistory, lastOrderDate } = useMemo(() => {
    if (!historySoCustomer?.data) {
      return { topProducts: [], last3MonthsHistory: [], lastOrderDate: null };
    }

    // Get last 3 months data
    const now = new Date();
    const threeMonthsAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 3,
      now.getDate()
    );

    const last3Months = historySoCustomer.data.filter((item) => {
      const itemDate = new Date(item.createdAt || item.date);
      return itemDate >= threeMonthsAgo;
    });

    // Calculate top products (all time)
    const productMap = {};
    historySoCustomer.data.forEach((item) => {
      const key = item.itemNo;
      if (!productMap[key]) {
        productMap[key] = {
          itemNo: item.itemNo,
          description: item.description,
          brand: item.brand,
          totalQty: 0,
          orderCount: 0,
        };
      }
      productMap[key].totalQty += item.qty || 0;
      productMap[key].orderCount += 1;
    });

    const topProds = Object.values(productMap)
      .sort((a, b) => b.totalQty - a.totalQty)
      .slice(0, 5);

    // Get last order date
    const lastOrder = historySoCustomer.data[0];
    const lastDate = lastOrder
      ? new Date(lastOrder.createdAt || lastOrder.date)
      : null;

    return {
      topProducts: topProds,
      last3MonthsHistory: last3Months,
      lastOrderDate: lastDate,
    };
  }, [historySoCustomer]);

  const openGoogleMaps = () => {
    const lat = CustomerDetail?.customerData?.location?.coordinates[1];
    const lng = CustomerDetail?.customerData?.location?.coordinates[0];
    const name = CustomerDetail?.customerData?.Name;

    if (lat && lng) {
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=Current+Location&destination=${lat},${lng}&travelmode=driving`;
      window.open(mapsUrl, "_blank");
      toast.success("Membuka Google Maps...");
    } else {
      toast.error("Koordinat tidak tersedia");
    }
  };

  // Tab components
  const renderTabContent = () => {
    switch (activeTab) {
      case "map":
        return (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-6 border border-teal-200">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-lg font-semibold text-teal-900 mb-2">
                      Informasi Toko
                    </h4>
                    <p className="text-sm text-teal-700">
                      {CustomerDetail?.customerData?.Address}
                    </p>
                  </div>
                  <button
                    onClick={openGoogleMaps}
                    className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors duration-200"
                  >
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm font-medium">Maps</span>
                  </button>
                </div>

                {/* Store Hours */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-teal-200">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-teal-600" />
                      <span className="text-xs font-medium text-gray-600">
                        Jam Buka
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      {CustomerDetail?.customerData?.openTime || "08:00"}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-teal-200">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-orange-600" />
                      <span className="text-xs font-medium text-gray-600">
                        Jam Tutup
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      {CustomerDetail?.customerData?.closeTime || "17:00"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Map */}
            <Koordinat
              officeLat={CustomerDetail?.customerData?.location?.coordinates[1]}
              officeLng={CustomerDetail?.customerData?.location?.coordinates[0]}
              radius={50}
              key={"customer-detail"}
            />
          </div>
        );
      case "visit":
        return (
          <div className="p-4 text-center">
            <h3 className="text-lg font-semibold mb-2">Visit Overview</h3>
            <div className="badge badge-primary">in development</div>
          </div>
        );
      case "sales":
        return (
          <div className="p-6 max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">
                Sales Order
              </h3>
              <p className="text-gray-600">Detail pesanan customer</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-4 border border-teal-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-teal-600 mb-1">
                      Total Items
                    </p>
                    <p className="text-2xl font-bold text-teal-800">
                      {historySoCustomer?.total || 0}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
                    <Logs className="w-5 h-5 text-white" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-orange-600 mb-1">
                      Total Quantity
                    </p>
                    <p className="text-2xl font-bold text-orange-800">
                      {historySoCustomer?.totalQty || 0}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                    <ShoppingCart className="w-5 h-5 text-white" />
                  </div>
                </div>
              </div>
            </div>

            {/* Product List */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-teal-50 to-teal-100 border-b border-teal-200">
                <h4 className="text-lg font-semibold text-gray-800">
                  Daftar Produk
                </h4>
              </div>

              <div className="divide-y divide-gray-100">
                {historySoCustomer?.data?.map((item, index) => (
                  <div
                    key={index}
                    className="p-6 hover:bg-gray-50 transition-colors duration-200"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-teal-100 to-teal-200 rounded-lg flex items-center justify-center flex-shrink-0">
                            <ImageIcon className="w-6 h-6 text-teal-600" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <h5 className="font-semibold text-gray-900 truncate">
                              {item.description}
                            </h5>
                            <div className="flex flex-wrap items-center gap-4 mt-2">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800">
                                {item.itemNo}
                              </span>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                {item.brand}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Quantity</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {item.qty}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {(!historySoCustomer?.data ||
                historySoCustomer.data.length === 0) && (
                <div className="text-center py-12">
                  <ShoppingCart className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">
                    Tidak ada data
                  </h4>
                  <p className="text-gray-600">
                    Belum ada sales order untuk customer ini
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case "history":
        return (
          <div className="p-6 max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">
                Riwayat 3 Bulan
              </h3>
              <p className="text-gray-600">Pesanan dalam 3 bulan terakhir</p>
            </div>

            {/* Last Order Info */}
            {lastOrderDate && (
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-4 mb-6 border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-blue-600">
                    Pesanan Terakhir
                  </span>
                </div>
                <p className="text-lg font-semibold text-blue-900">
                  {lastOrderDate.toLocaleDateString("id-ID", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            )}

            {/* History Table */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-blue-200">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-800">
                      Tanggal
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-800">
                      Produk
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-800">
                      Brand
                    </th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-800">
                      Qty
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {last3MonthsHistory.length > 0 ? (
                    last3MonthsHistory.map((item, index) => (
                      <tr
                        key={index}
                        className="hover:bg-gray-50 transition-colors duration-200"
                      >
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {new Date(
                            item.createdAt || item.date
                          ).toLocaleDateString("id-ID")}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {item.description}
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                            {item.brand}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-right">
                          {item.qty}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="px-6 py-12 text-center">
                        <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                        <p className="text-gray-600">
                          Tidak ada pesanan dalam 3 bulan terakhir
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case "report":
        return (
          <div className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center">
                Laporan Kondisi Toko
              </h3>
              <button
                onClick={() =>
                  document.getElementById("custom-laporan-create").showModal()
                }
                className="btn btn-sm"
              >
                <Plus />
              </button>
            </div>

            <div className="space-y-2 max-w-2xl mx-auto">
              {Array.from(
                new Set([
                  ...(CustomerDetail?.customerData?.kondisiToko || []),
                  "Toko sedang renovasi",
                  "Toko pindah lokasi",
                  "Toko ganti nama",
                  "Toko sementara tutup",
                  "Toko tutup permanen",
                  "Alamat toko tidak valid",
                  "Toko tidak ditemukan di lokasi",
                  "Toko tidak menerima kunjungan sales",
                  "Pemilik sudah ganti orang / manajemen baru",
                  "Toko duplikat (terdaftar dua kali di sistem)",
                ])
              ).map((item) => (
                <button
                  onClick={async () => {
                    await CustomerApi.laporanPush({
                      No: no,
                      laporan: item,
                    }).then((res) => {
                      if (res.message == "success") {
                        toast.message("berhasil menambahkan laporan");
                        queryClient.invalidateQueries(["getCustomerByNo", no]);
                      } else {
                        console.log(res);
                        toast.error(res.message);
                      }
                    });
                    setActiveTab("map");
                    setTimeout(() => setActiveTab("report"), 0);
                  }}
                  key={item}
                  className={`w-full text-left p-3 rounded-lg border transition-all duration-200 hover:shadow-sm ${
                    Array.isArray(CustomerDetail?.customerData?.kondisiToko) &&
                    CustomerDetail?.customerData?.kondisiToko.includes(item)
                      ? "bg-red-50 border-red-200 text-red-700 font-medium"
                      : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{item}</span>
                    {Array.isArray(CustomerDetail?.customerData?.kondisiToko) &&
                      CustomerDetail?.customerData?.kondisiToko.includes(
                        item
                      ) && (
                        <svg
                          className="w-4 h-4 text-red-500 flex-shrink-0"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      case "gallery":
        return (
          <div className="p-4">
            <div className="flex items-center flex-wrap justify-between mb-4">
              <h3 className="text-lg  font-semibold text-center">
                Gallery Customer
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    galleryPage > 1 && setGalleryPage(galleryPage - 1)
                  }
                  className="btn btn-outline btn-sm"
                >
                  Prev
                </button>
                <button
                  onClick={() =>
                    galleryPage < customerGallery?.total &&
                    setGalleryPage(galleryPage + 1)
                  }
                  className="btn btn-outline btn-sm"
                >
                  Next
                </button>
                <button
                  onClick={() =>
                    document.getElementById("upload-image-area").showModal()
                  }
                  className="btn btn-square p-1 btn-sm"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-3 grid-cols-1">
              {customerGallery?.length > 0 ? (
                customerGallery.map((image) => (
                  <div key={image._id} className="relative group">
                    <ZoomableImage
                      src={getFileUrl(image.url)} // Gunakan getFileUrl untuk handle path relatif
                      className="max-h-20"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white text-xs p-2 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="font-medium">{image.title}</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <ImageIcon className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold mb-2 text-gray-600">
                    Belum Ada Gambar
                  </h3>
                  <p className="text-gray-500">
                    Customer ini belum memiliki gambar dalam galeri
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  if (isPendingCustomer) {
    return <div>Sedang memuat...</div>;
  }

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-4">
      {/* Customer Info Header */}
      <div className="card bg-white shadow-md border border-gray-100">
        <div className="card-body">
          <div className="flex justify-between items-start gap-4">
            <button onClick={() => navigate(-1)} className="btn btn-ghost">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 md:text-center">
              <h2 className="md:text-2xl font-bold text-gray-900">
                {CustomerDetail?.customerData?.Name}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Customer No: {CustomerDetail?.customerData?.No}
              </p>
            </div>
          </div>
        </div>
      </div>

      {topProducts.length > 0 && (
        <div className="card bg-white shadow-md border border-gray-100">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-orange-600" />
              <h3 className="text-lg font-semibold text-gray-900">
                Top Produk Terlaris
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {topProducts.map((product, index) => (
                <div
                  key={index}
                  className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-orange-600 mb-1">
                        #{index + 1}
                      </p>
                      <h4 className="font-semibold text-gray-900 text-sm">
                        {product.description}
                      </h4>
                    </div>
                    <span className="badge badge-secondary text-xs">
                      {product.brand}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-orange-200">
                    <span className="text-xs text-gray-600">Total Qty:</span>
                    <span className="font-bold text-orange-700">
                      {product.totalQty}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100">
        <h3 className="text-lg font-semibold mb-4 text-gray-900">Menu</h3>
        <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
          {[
            { id: "map", icon: Map, label: "Map" },
            { id: "visit", icon: Rocket, label: "Visit" },
            { id: "sales", icon: Logs, label: "Sales" },
            { id: "history", icon: Calendar, label: "History" },
            { id: "report", icon: Notebook, label: "Laporan" },
            { id: "gallery", icon: ImageIcon, label: "Gallery" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-teal-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <tab.icon className="w-5 h-5 mb-1" />
              <span className="text-xs font-medium text-center">
                {tab.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white p-4 rounded-xl shadow-md border border-gray-100 min-h-[400px]">
        {renderTabContent()}
      </div>
      <UploadImageArea
        key={"upload-image-area"}
        handleUploadImage={handleUploadImage}
      />
      <dialog id="custom-laporan-create" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">
            Isi kondisi custom untuk toko ini
          </h3>
          <input
            value={tempCustomerKondisi}
            onChange={(e) => setTempCustomerKondisi(e.target.value)}
            type="text"
            placeholder=""
            className="input input-bordered w-full"
          />
          <div className="modal-action">
            <button
              type="button"
              onClick={() => {
                setTempCustomerKondisi("");
                document.getElementById("custom-laporan-create").close();
              }}
              className="btn"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleAddCustomKondisi}
              className="btn"
            >
              Buat
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};

export default CustomerDetailPage;
