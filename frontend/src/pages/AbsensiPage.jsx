import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useCoordinate } from "@/store";
import axiosInstance from "@/api/axiosInstance";
import FileApi from "@/api/fileApi";
import flowInstanceApi from "@/api/flowInstanceApi";
import { toast } from "sonner";
import CustomerApi from "@/api/CustomerApi";
import {
  ClockArrowUpIcon,
  Search,
  WarehouseIcon,
  CameraIcon,
  MapPinIcon,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  QrCodeIcon,
  LucideFileWarning,
} from "lucide-react";
import Koordinat from "@/components/Koordinat";
import { IconQuestionMark } from "@tabler/icons-react";

const AbsensiPage = () => {
  const { id: flowTemplateId } = useParams();
  const navigate = useNavigate();
  const { isInside, userPos } = useCoordinate();
  //bawaan dari home
  const [searchParams] = useSearchParams();
  const customer = searchParams.get("customer");

  // State untuk absensi
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchKey, setSearchKey] = useState("");
  const [facePhoto, setFacePhoto] = useState(null);
  const [noteClockIn, setNoteClockIn] = useState("");
  const [refreshLocation, setRefreshLocation] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const videoRef = useRef(null);

  const stopStream = () => {
    const vid = videoRef.current;
    const stream = vid?.srcObject;
    if (stream && typeof stream.getTracks === "function") {
      stream.getTracks().forEach((t) => t.stop());
    }
    if (vid) vid.srcObject = null;
  };

  // Query untuk customer list
  const { data: customerList, isPending: isPendingCustomerList } = useQuery({
    queryKey: ["customers", searchKey],
    queryFn: async () => {
      if (searchKey?.length < 2) return [];
      const query = new URLSearchParams();
      query.append("searchKey", searchKey);
      query.append("skip", 0);
      query.append("limit", 10);

      const res = await axiosInstance.get("/api/customer/list", {
        params: query,
      });
      return res.data;
    },
    enabled: !!searchKey,
  });

  // Mutation untuk menyimpan absensi
  const { mutateAsync: saveAbsensi, isPending: isSaving } = useMutation({
    mutationFn: async (absensiData) => {
      return await flowInstanceApi.createAbsensi(absensiData);
    },
    onSuccess: (res) => {
      toast.success("Absensi berhasil disimpan!");
      navigate(
        "/request/create/" +
          flowTemplateId +
          "?continue=true&instance=" +
          res?.data?.instanceId
      );
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Gagal menyimpan absensi");
    },
  });

  const handleRefreshLocation = () => {
    setRefreshLocation((prev) => !prev);
  };

  const handleClockIn = async () => {
    if (!selectedCustomer) {
      toast.error("Pilih customer terlebih dahulu");
      return;
    }

    if (!noteClockIn) {
      return toast.error("Clock-in tidak boleh kosong");
    }

    if (!facePhoto) {
      toast.error("Ambil foto wajah terlebih dahulu");
      return;
    }

    try {
      // Upload foto
      const formData = new FormData();
      formData.append("file", facePhoto);
      formData.append("tipe", "faceClockIn");

      const uploadRes = await FileApi.uploadImage(formData);

      // Save absensi data
      await saveAbsensi({
        flowTemplateId,
        customer: selectedCustomer._id,
        coordsClockIn: userPos,
        timeClockIn: new Date().toISOString(),
        faceClockIn: uploadRes.url,
        noteClockIn: noteClockIn,
        isRequestFinished: false,
        isInside: isInside,
      });
    } catch (error) {
      console.log(error);
      toast.error(error?.response?.data?.message || "Gagal melakukan clock-in");
    }
  };

  const handlePhotoCapture = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFacePhoto(file);
    }
  };

  useEffect(() => {
    return () => {
      setIsScanning(false);
      stopStream();
    };
  }, []);

  const getCustomerFromHome = async () => {
    if (customer) {
      try {
        const res = await axiosInstance.post("/api/customer/getByNo", {
          No: customer,
        });
        setSelectedCustomer(res?.data?.data);
      } catch (error) {
        console.error("Error getting customer:", error);
        toast.error(
          error?.response?.data?.message || "Gagal mengambil data customer"
        );
      }
    }
  };

  useEffect(() => {
    getCustomerFromHome();
  }, [customer]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 pb-20">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary mb-2">
            Absensi Kunjungan
          </h1>
          <p className="text-gray-600">
            Silakan lakukan absensi sebelum melanjutkan ke form kunjungan
          </p>
        </div>

        <div
          className={`grid grid-cols-1 ${
            !selectedCustomer ? "grid-cols-1" : "md:grid-cols-2"
          } gap-6`}
        >
          {/* Left Column - Customer Selection */}
          <div className="space-y-6 w-full ">
            {/* Customer Selection */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center ">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Search className="text-blue-600" size={24} />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-800 ml-2">
                    Pilih Customer
                  </h2>
                </div>
                <button
                  className="btn bg-primary"
                  onClick={async () => {
                    try {
                      const hasDetector = "BarcodeDetector" in window;
                      if (
                        hasDetector &&
                        navigator?.mediaDevices?.getUserMedia
                      ) {
                        const detector = new window.BarcodeDetector({
                          formats: ["qr_code"],
                        });
                        setIsScanning(true);
                        const stream =
                          await navigator.mediaDevices.getUserMedia({
                            video: { facingMode: "environment" },
                            audio: false,
                          });
                        if (videoRef.current) {
                          videoRef.current.srcObject = stream;
                          await videoRef.current.play();
                        }
                        const scanLoop = async () => {
                          if (!isScanning) return;
                          try {
                            const results = await detector.detect(
                              videoRef.current
                            );
                            const code = results?.[0]?.rawValue;
                            if (code) {
                              setIsScanning(false);
                              stopStream();
                              try {
                                toast.loading("Memproses QR code...", {
                                  id: "qr-processing",
                                });
                                const res = await CustomerApi.scanQr(code);
                                toast.dismiss("qr-processing");

                                if (res?.data?._id) {
                                  setSelectedCustomer(res.data);
                                  setSearchKey("");
                                  toast.success("Customer dipilih dari QR");
                                  return;
                                }
                                toast.error(
                                  "QR tidak valid - data tidak ditemukan"
                                );
                                return;
                              } catch (qrError) {
                                toast.dismiss("qr-processing");
                                const errorMsg =
                                  qrError?.response?.data?.message ||
                                  qrError?.message ||
                                  "Gagal memproses QR";
                                toast.error(errorMsg);
                                return;
                              }
                            }
                          } catch (detectError) {
                            // Error dalam deteksi QR, lanjutkan scanning
                          }
                          requestAnimationFrame(scanLoop);
                        };
                        requestAnimationFrame(scanLoop);
                        return;
                      }
                      // Fallback: paste payload
                      const payload = window.prompt("Paste QR payload:");
                      if (!payload) return;
                      try {
                        toast.loading("Memproses QR code...", {
                          id: "qr-processing-fallback",
                        });
                        const res = await CustomerApi.scanQr(payload);
                        toast.dismiss("qr-processing-fallback");

                        if (res?.data?._id) {
                          setSelectedCustomer(res.data);
                          setSearchKey("");
                          toast.success("Customer dipilih dari QR");
                        } else {
                          toast.error("QR tidak valid - data tidak ditemukan");
                        }
                      } catch (qrError) {
                        toast.dismiss("qr-processing-fallback");
                        const errorMsg =
                          qrError?.response?.data?.message ||
                          qrError?.message ||
                          "Gagal memproses QR";
                        toast.error(errorMsg);
                      }
                    } catch (e) {
                      const msg =
                        e?.response?.data?.message ||
                        e?.message ||
                        "Gagal memproses QR";
                      toast.error(msg);
                      setIsScanning(false);
                      stopStream();
                    }
                  }}
                >
                  <label className="flex items-center">
                    <QrCodeIcon className="mr-2" />
                    Scan QR
                  </label>
                </button>
              </div>
              <div className="relative mb-4">
                <Search
                  className="absolute left-3 top-3.5 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  onChange={(e) => setSearchKey(e.target.value)}
                  value={searchKey}
                  placeholder="Cari berdasarkan nama atau nomor customer"
                  className="pl-10 pr-4 py-3 w-full border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
                />
              </div>
              {/* Customer Results */}
              <div className="max-h-80 overflow-y-auto">
                {isPendingCustomerList ? (
                  <div className="text-center py-8">
                    <p className="mt-2 text-gray-500">
                      Cari dengan No Customer atau Nama
                    </p>
                  </div>
                ) : customerList?.data && customerList.data.length > 0 ? (
                  <div className="grid gap-3">
                    {customerList.data.map((customer) => (
                      <div
                        key={customer._id}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                          selectedCustomer?._id === customer._id
                            ? "bg-blue-50 border-blue-300"
                            : "bg-gray-50 border-gray-200 hover:bg-blue-50"
                        }`}
                        onClick={() => {
                          // if (customer.visited) {
                          //   toast.error("telah di kunjungi hari ini")
                          //   return;
                          // }
                          setSelectedCustomer(customer);
                          setSearchKey("");
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <WarehouseIcon
                              className="text-blue-600"
                              size={20}
                            />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">
                              {customer.Name}{" "}
                              {customer?.visited && (
                                <span className="text-green-500 text-sm">
                                  {" "}
                                  (hari ini sudah)
                                </span>
                              )}
                            </h3>
                            {customer?.kondisiToko?.length > 0 && (
                              <p className="text-sm text-gray-500">
                                Laporan: {customer?.kondisiToko?.join(", ")}
                              </p>
                            )}
                            <p className="text-sm text-gray-500">
                              No: {customer.No}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchKey ? (
                  <div className="text-center py-8 text-gray-500">
                    <Search size={48} className="opacity-30 mx-auto mb-3" />
                    <p>Tidak ada customer ditemukan untuk "{searchKey}"</p>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <div className="bg-blue-50 p-4 rounded-full w-fit mx-auto mb-4">
                      <Search size={36} className="text-blue-300" />
                    </div>
                    <p>Gunakan kolom pencarian untuk menemukan customer</p>
                  </div>
                )}
              </div>
              {isScanning && (
                <div className="mt-3">
                  <video
                    ref={videoRef}
                    className="mx-auto h-96 w-96 rounded-lg border"
                    muted
                    playsInline
                  ></video>
                  <div className="flex gap-2 mt-2">
                    <button
                      className="btn w-full btn-outline btn-sm"
                      onClick={() => {
                        setIsScanning(false);
                        stopStream();
                      }}
                    >
                      Berhenti
                    </button>
                  </div>
                </div>
              )}
              {/* Selected Customer Preview */}
              {selectedCustomer && (
                <div className="bg-gradient-to-r from-green-50 to-blue-50 p-5 rounded-xl shadow-md border border-green-200">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <WarehouseIcon className="text-green-600" size={20} />
                    </div>
                    <div className="flex  items-center justify-between w-full">
                      <h3 className="text-lg font-semibold flex  text-gray-800">
                        Customer Terpilih
                      </h3>
                      <p
                        className="link"
                        onClick={() =>
                          navigate(`/customer-detail/${selectedCustomer.No}`)
                        }
                      >
                        Customer Detail
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <p className="text-sm font-medium text-gray-500 mb-1">
                        Nama
                      </p>
                      <p className="text-lg font-semibold text-gray-900">
                        {selectedCustomer.Name}
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-gray-200">
                      <p className="text-sm font-medium text-gray-500 mb-1">
                        Nomor
                      </p>
                      <p className="text-lg font-semibold text-gray-900">
                        {selectedCustomer.No}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              <div role="alert" className="alert mt-4 alert-warning">
                <IconQuestionMark />
                <span>
                  hanya info: Kamu tidak bisa mengunjungi customer yang sama
                  dalam waktu terlalu dekat
                </span>
              </div>
            </div>
          </div>

          {/* Right Column - Map and Location */}
          <div className="space-y-6">
            {/* Photo Capture */}
            {selectedCustomer && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <CameraIcon className="text-orange-600" size={24} />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-800">
                    Foto Wajah
                  </h2>
                </div>

                <label className="btn btn-primary btn-lg w-full gap-2 h-14 text-lg font-semibold cursor-pointer">
                  <CameraIcon className="w-5 h-5" />
                  {facePhoto ? "Foto Sudah Diambil" : "Ambil Foto Wajah"}
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={handlePhotoCapture}
                  />
                </label>

                {facePhoto && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="text-green-600" size={20} />
                      <span className="text-green-800 font-medium">
                        Foto berhasil diambil
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Note Input */}
            {selectedCustomer && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <AlertCircle className="text-yellow-600" size={24} />
                  </div>
                  <h2 className="text-xl font-semibold text-gray-800">
                    Planning / Note
                  </h2>
                </div>
                <textarea
                  className="textarea textarea-bordered w-full h-24"
                  placeholder="Tambahkan catatan"
                  value={noteClockIn}
                  onChange={(e) => setNoteClockIn(e.target.value)}
                />
              </div>
            )}
            {/* Location Map */}
            {selectedCustomer &&
              selectedCustomer.location &&
              selectedCustomer.location.coordinates &&
              Array.isArray(selectedCustomer.location.coordinates) &&
              selectedCustomer.location.coordinates.length >= 2 && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <MapPinIcon className="text-purple-600" size={24} />
                      </div>
                      <h2 className="text-xl font-semibold text-gray-800">
                        Status Lokasi
                      </h2>
                    </div>
                    <div className="flex flex-col gap-y-3 ">
                      <button
                        onClick={handleRefreshLocation}
                        className="btn btn-outline btn-sm gap-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Refresh
                      </button>
                      <button
                        onClick={() => {
                          const confirm = window.confirm(
                            "Konfirmasi untuk memperbarui toko ini sesuai lokasi anda? (akan ada persetujuan admin)"
                          );
                          if (confirm) {
                            toast.error("fitur belum tersedia");
                          }
                        }}
                        className="flex underline  btn-sm gap-2"
                      >
                        <MapPinIcon className="w-4 h-4" />
                        Lokasi salah?
                      </button>
                    </div>
                  </div>

                  <Koordinat
                    key={`koordinat-${selectedCustomer._id}-${refreshLocation}`}
                    refresh={refreshLocation}
                    officeLat={selectedCustomer.location.coordinates[1]}
                    officeLng={selectedCustomer.location.coordinates[0]}
                    radius={50}
                  />
                </div>
              )}

            {/* Fallback jika customer tidak memiliki koordinat yang valid */}
            {selectedCustomer &&
              (!selectedCustomer.location ||
                !selectedCustomer.location.coordinates ||
                !Array.isArray(selectedCustomer.location.coordinates) ||
                selectedCustomer.location.coordinates.length < 2) && (
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-red-100 rounded-lg">
                      <MapPinIcon className="text-red-600" size={24} />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-800">
                      Status Lokasi
                    </h2>
                  </div>
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 font-medium">
                      ⚠️ Customer ini tidak memiliki koordinat yang valid
                    </p>
                    <p className="text-red-600 text-sm mt-1">
                      Silakan pilih customer lain atau hubungi admin untuk
                      memperbarui data koordinat.
                    </p>
                  </div>
                </div>
              )}

            {/* Clock In Button */}
            {selectedCustomer && facePhoto && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <button
                  onClick={handleClockIn}
                  disabled={isSaving}
                  className="btn btn-primary btn-lg w-full gap-2 h-14 text-lg font-semibold"
                >
                  <ClockArrowUpIcon className="w-5 h-5" />
                  {isSaving ? "Menyimpan..." : "Clock In"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AbsensiPage;
