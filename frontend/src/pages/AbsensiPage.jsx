import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useCoordinate, useUploadPhoto } from "@/store";
import axiosInstance from "@/api/axiosInstance";
import FileApi from "@/api/fileApi";
import flowInstanceApi from "@/api/flowInstanceApi";
import { toast } from "sonner";
import CustomerApi from "@/api/CustomerApi";
import {
  Clock,
  Building,
  Camera,
  MapPin,
  RefreshCw,
  User,
  CheckCircle,
  QrCode,
  AlertCircle,
  SearchIcon,
  ChevronRight,
  ChevronLeft,
  Map as MapIcon,
  StickyNote,
} from "lucide-react";
import Koordinat from "@/components/Koordinat";
import CameraModal from "@/components/CameraModal";

const AbsensiPage = () => {
  const { id: flowTemplateId } = useParams();
  const navigate = useNavigate();
  const { isInside, userPos } = useCoordinate();
  const [searchParams] = useSearchParams();
  const customer = searchParams.get("customer");

  const { setIsUploading, url, setUrl } = useUploadPhoto();

  // State untuk absensi
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchKey, setSearchKey] = useState("");
  const [facePhoto, setFacePhoto] = useState(null);
  const [noteClockIn, setNoteClockIn] = useState("");
  const [refreshLocation, setRefreshLocation] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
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
  const { data: customerList, isLoading: isPendingCustomerList } = useQuery({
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
  const [instanceId, setInstanceId] = useState("");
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
          res?.data?.instanceId,
      );
      setInstanceId(res.data.instanceId);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Gagal menyimpan absensi");
    },
  });

  const { mutateAsync: handleCreateUnconfirmLocation } = useMutation({
    mutationKey: ["handleCreateUnconfirmLocation", "customer"],
    mutationFn: async () =>
      CustomerApi.updateOne({
        No: selectedCustomer.No,
        location: {
          type: "Point",
          unconfirmCoordinates: userPos,
        },
      }),
    onSuccess: () => {
      toast.success(
        "Berhasil, Terimakasih telah berkontribusi, permintaan segera ditinjau",
      );
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message);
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
      return toast.error("Catatan tidak boleh kosong");
    }

    if (!facePhoto) {
      toast.error("Ambil foto wajah terlebih dahulu");
      return;
    }

    try {
      await saveAbsensi({
        flowTemplateId,
        customer: selectedCustomer._id,
        coordsClockIn: userPos,
        timeClockIn: new Date().toISOString(),
        faceClockIn: url,
        noteClockIn: noteClockIn,
        isRequestFinished: false,
        isInside: isInside,
      });
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Izinkan GPS dan Kamera untuk web ini",
      );
    }
  };

  const handlePhotoCapture = (file) => {
    if (!file) return;

    setIsUploading(true);
    setFacePhoto(file);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("tipe", "faceClockIn");

    FileApi.uploadImage(formData)
      .then(async (res) => {
        setUrl(res.url);
        if (instanceId) {
          await axiosInstance.patch(
            `/api/flowInstance/background/update-image/${instanceId}`,
            {
              faceClockIn: res.url,
            },
          );
        }
      })
      .catch(async (err) => {
        try {
          await FileApi.cancelImage(url);
        } catch (cancelError) {}
        console.error("Upload failed", err);
      })
      .finally(() => {
        setIsUploading(false);
      });
  };

  const handleScanQR = async () => {
    try {
      const hasDetector = "BarcodeDetector" in window;
      if (hasDetector && navigator?.mediaDevices?.getUserMedia) {
        const detector = new window.BarcodeDetector({
          formats: ["qr_code"],
        });
        setIsScanning(true);
        const stream = await navigator.mediaDevices.getUserMedia({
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
            const results = await detector.detect(videoRef.current);
            const code = results?.[0]?.rawValue;
            if (code) {
              setIsScanning(false);
              stopStream();
              toast.loading("Memproses QR code...", { id: "qr-processing" });
              const res = await CustomerApi.scanQr(code);
              toast.dismiss("qr-processing");
              
              if (res?.data?._id) {
                setSelectedCustomer(res.data);
                setSearchKey("");
                toast.success("Customer dipilih dari QR");
                return;
              }
              toast.error("QR tidak valid - data tidak ditemukan");
            }
          } catch (detectError) {
            console.error(detectError);
          }
          requestAnimationFrame(scanLoop);
        };
        requestAnimationFrame(scanLoop);
        return;
      }
      const payload = window.prompt("Paste QR payload:");
      if (!payload) return;
      toast.loading("Memproses QR code...", { id: "qr-processing-fallback" });
      const res = await CustomerApi.scanQr(payload);
      toast.dismiss("qr-processing-fallback");

      if (res?.data?._id) {
        setSelectedCustomer(res.data);
        setSearchKey("");
        toast.success("Customer dipilih dari QR");
      } else {
        toast.error("QR tidak valid");
      }
    } catch (e) {
      toast.error("Gagal memproses QR");
      setIsScanning(false);
      stopStream();
    }
  };

  useEffect(() => {
    if (isScanning) {
      const interval = setInterval(() => {
        handleScanQR();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [isScanning]);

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
      }
    }
  };

  useQuery({
    queryKey: ["selected-customer", selectedCustomer?.No],
    enabled: !!selectedCustomer?.No,
    queryFn: async () => {
      const customerDetail = await CustomerApi.externalGetByNo(
        selectedCustomer.No,
      );
      setSelectedCustomer((prev) => ({
        ...prev,
        customerDetail: customerDetail?.data?.customer,
      }));
      return customerDetail;
    },
  });

  useEffect(() => {
    getCustomerFromHome();
  }, [customer]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-32">
      {/* Header Mobile Style */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-100 px-4 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ChevronLeft className="w-6 h-6 text-gray-700" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 leading-tight">
              Kunjungan
            </h1>
            <p className="text-xs text-gray-500 font-medium">
              Absensi & Laporan
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-6">
        {/* Customer Search Section */}
        <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                <Building className="w-4 h-4" />
              </div>
              <span className="font-bold text-gray-800">Pilih Customer</span>
            </div>
            {!selectedCustomer && (
              <button
                onClick={handleScanQR}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-full text-xs font-bold transition-all border border-gray-100"
              >
                <QrCode className="w-3.5 h-3.5" />
                Scan QR
              </button>
            )}
          </div>

          {!selectedCustomer ? (
            <div className="relative group">
              <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 group-focus-within:text-blue-500 transition-colors" />
              <input
                type="text"
                onChange={(e) => setSearchKey(e.target.value)}
                value={searchKey}
                placeholder="Cari nama atau nomor customer..."
                className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all text-sm font-medium"
              />
            </div>
          ) : (
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-4 text-white shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 bg-white/10 rounded-full -mr-4 -mt-4 blur-2xl group-hover:bg-white/20 transition-all"></div>
              <div className="relative z-10 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-blue-100 text-[10px] font-bold uppercase tracking-wider mb-0.5">
                      Customer Terpilih
                    </p>
                    <h3 className="text-lg font-bold truncate max-w-[200px]">
                      {selectedCustomer.Name}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-4 text-sm font-medium text-blue-50">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>{selectedCustomer.No}</span>
                  </div>
                  <button
                    onClick={() =>
                      navigate(`/customer-detail/${selectedCustomer.No}`)
                    }
                    className="flex items-center gap-1 ml-auto text-xs bg-white/20 px-2.5 py-1 rounded-full hover:bg-white/30 transition-all"
                  >
                    Detail <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Results Dropdown Style */}
          {searchKey && !selectedCustomer && (
            <div className="mt-2 space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
              {isPendingCustomerList ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : customerList?.data?.length > 0 ? (
                customerList.data.map((item) => (
                  <button
                    key={item._id}
                    onClick={() => {
                      setSelectedCustomer(item);
                      setSearchKey("");
                    }}
                    className="w-full flex items-center gap-3 p-3 bg-white hover:bg-blue-50 border border-gray-100 rounded-xl transition-all group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <Building className="w-5 h-5" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {item.Name}
                      </p>
                      <p className="text-[10px] text-gray-500 font-medium">
                        No: {item.No}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-blue-500 transition-colors" />
                  </button>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500 font-medium">
                    Tidak ada hasil ditemukan
                  </p>
                </div>
              )}
            </div>
          )}

          {isScanning && (
            <div className="relative mt-4 overflow-hidden rounded-2xl bg-black aspect-square shadow-2xl">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                muted
                playsInline
              />
              <div className="absolute inset-0 border-[2px] border-blue-500/50 m-12 rounded-xl">
                <div className="absolute inset-0 animate-pulse bg-blue-500/10"></div>
              </div>
              <button
                onClick={() => {
                  setIsScanning(false);
                  stopStream();
                }}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 px-6 py-2 bg-red-500 text-white text-xs font-bold rounded-full shadow-lg"
              >
                Batal Scan
              </button>
            </div>
          )}
        </div>

        {selectedCustomer && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Action Grid */}
            <div className="grid grid-cols-1 gap-4">
              {/* Photo Section */}
              <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-50 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
                      <Camera className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-gray-800">Foto Bukti</span>
                  </div>
                  {facePhoto && (
                    <div className="flex items-center gap-1 text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" /> SIAP
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setIsCameraOpen(true)}
                  className={`w-full group relative overflow-hidden rounded-2xl border-2 border-dashed transition-all aspect-video flex flex-col items-center justify-center gap-2 ${
                    facePhoto
                      ? "border-green-200 bg-green-50"
                      : "border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-blue-300"
                  }`}
                >
                  {facePhoto ? (
                    <>
                      <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg">
                        <Camera className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-green-700">
                        Ambil Ulang Foto
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-gray-400 shadow-sm group-hover:scale-110 transition-transform">
                        <Camera className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-bold text-gray-500">
                        Ambil Foto Wajah
                      </span>
                    </>
                  )}
                </button>

                <CameraModal
                  isOpen={isCameraOpen}
                  onClose={() => setIsCameraOpen(false)}
                  onCapture={handlePhotoCapture}
                />
              </div>

              {/* Note Section */}
              <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-50 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                    <StickyNote className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-gray-800">Catatan</span>
                </div>
                <textarea
                  className="w-full h-24 p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all text-sm font-medium resize-none"
                  placeholder="Ceritakan tentang kunjungan ini..."
                  value={noteClockIn}
                  onChange={(e) => setNoteClockIn(e.target.value)}
                />
              </div>

              {/* Location Section */}
              <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-50 p-5 overflow-hidden">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                      <MapIcon className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-gray-800">
                      Verifikasi Lokasi
                    </span>
                  </div>
                  <button
                    onClick={handleRefreshLocation}
                    className="p-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-gray-600" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl overflow-hidden border border-gray-100 h-40 relative group">
                    {selectedCustomer.location?.coordinates?.length >= 2 ? (
                      <Koordinat
                        key={`koordinat-${selectedCustomer._id}-${refreshLocation}`}
                        refresh={refreshLocation}
                        officeLat={
                          selectedCustomer.location.coordinates[1] || userPos[0]
                        }
                        officeLng={
                          selectedCustomer.location.coordinates[0] || userPos[1]
                        }
                        radius={50}
                      />
                    ) : (
                      <div className="w-full h-full bg-red-50 flex flex-col items-center justify-center text-red-500 p-4 text-center">
                        <AlertCircle className="w-8 h-8 mb-2" />
                        <p className="text-xs font-bold">
                          Koordinat tidak tersedia
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${isInside ? "bg-green-500" : "bg-red-500"} animate-pulse`}
                      ></div>
                      <span className="text-xs font-bold text-gray-600">
                        {isInside
                          ? "Kamu berada di lokasi"
                          : "Kamu di luar jangkauan"}
                      </span>
                    </div>
                    <button
                      onClick={handleCreateUnconfirmLocation}
                      className="text-[10px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 px-2 py-1 rounded-md w-fit"
                    >
                      <MapPin className="w-3 h-3" />
                      Perbarui koordinat toko ini?
                    </button>
                  </div>

                  {selectedCustomer.customerDetail?.Address && (
                    <div className="bg-gray-50 p-3 rounded-xl">
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tight mb-1">
                        Alamat Terdaftar
                      </p>
                      <p className="text-xs text-gray-700 font-medium leading-relaxed">
                        {selectedCustomer.customerDetail.Address}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Bottom Action Bar */}
      {selectedCustomer && (
        <div className="fixed bottom-12 left-0 right-0 p-4 bg-gradient-to-t from-white via-white to-transparent z-50">
          <div className="max-w-md mx-auto">
            <button
              onClick={handleClockIn}
              disabled={isSaving || !facePhoto || !noteClockIn}
              className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 shadow-2xl transition-all active:scale-95 ${
                isSaving || !facePhoto || !noteClockIn
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-bold"
              }`}
            >
              {isSaving ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Clock className="w-5 h-5" />
                  <span>Clock In Kunjungan</span>
                </>
              )}
            </button>
            <p className="text-center text-[10px] text-gray-400 font-medium mt-3">
              Pastikan foto dan catatan sudah sesuai sebelum submit
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AbsensiPage;
