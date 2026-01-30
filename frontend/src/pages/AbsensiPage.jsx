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
  Search,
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
} from "lucide-react";
import Koordinat from "@/components/Koordinat";

const AbsensiPage = () => {
  const { id: flowTemplateId } = useParams();
  const navigate = useNavigate();
  const { isInside, userPos } = useCoordinate();
  //bawaan dari home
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
      return toast.error("Clock-in tidak boleh kosong");
    }

    if (!facePhoto) {
      toast.error("Ambil foto wajah terlebih dahulu");
      return;
    }

    try {
      // Save absensi data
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
      // Hanya cancel image jika upload berhasil (ada url)
      toast.error(
        error?.response?.data?.message ||
          "Izinkan GPS dan Kamera untuk web ini",
      );
    }
  };

  const handlePhotoCapture = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setFacePhoto(file); // UI update langsung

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
        } catch (cancelError) {
          // Ignore cancel error, tidak perlu menampilkan error tambahan
        }
        console.error("Upload failed", err);
        setUploadError(err?.response?.data?.message);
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
                toast.error("QR tidak valid - data tidak ditemukan");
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
            toast.error(detectError?.message || "Gagal memproses QR");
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
        e?.response?.data?.message || e?.message || "Gagal memproses QR";
      toast.error(msg);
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
        toast.error(
          error?.response?.data?.message || "Gagal mengambil data customer",
        );
      }
    }
  };

  useQuery({
    queryKey: ["selected-customer", selectedCustomer],
    enabled: !!selectedCustomer,
    queryFn: async () => {
      const customerDetail = await CustomerApi.externalGetByNo(
        selectedCustomer.No,
      );
      setSelectedCustomer({
        ...selectedCustomer,
        customerDetail: customerDetail?.data?.customer,
      });
      return customerDetail;
    },
  });

  useEffect(() => {
    getCustomerFromHome();
  }, [customer]);

  return (
    <div className="container mx-auto ">
      <div className="max-w-6xl mx-auto p-4 md:p-6">
        <div
          className={`space-y-6 ${
            selectedCustomer
              ? "md:grid md:grid-cols-2 md:gap-6 md:space-y-0"
              : ""
          }`}
        >
          {/* Customer Selection - Mobile First */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
              {/* Header dengan Scan QR */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Search className="w-5 h-5 text-blue-600" />
                  </div>
                  <h2 className="text-lg md:text-xl font-semibold text-gray-800">
                    Pilih Customer
                  </h2>
                </div>
                <button
                  onClick={handleScanQR}
                  className="btn btn-primary btn-sm md:btn-md gap-2 px-3 md:px-4"
                >
                  <QrCode className="w-4 h-4" />
                  <span className="hidden md:inline">Scan QR</span>
                </button>
              </div>

              {/* Search Input */}
              <div className="relative mb-4">
                <SearchIcon className="absolute left-3 top-3.5 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  onChange={(e) => setSearchKey(e.target.value)}
                  value={searchKey}
                  placeholder="Cari customer..."
                  className="pl-10 pr-4 py-3 w-full border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm md:text-base"
                />
              </div>

              {/* Customer Results */}
              <div className="max-h-80 overflow-y-auto">
                {isPendingCustomerList ? (
                  <div className="text-center py-6">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                    <p className="text-gray-500 text-sm">Memuat customer...</p>
                  </div>
                ) : customerList?.data && customerList.data.length > 0 ? (
                  <div className="space-y-2">
                    {customerList.data.map((customer) => (
                      <div
                        key={customer._id}
                        className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          selectedCustomer?._id === customer._id
                            ? "bg-blue-50 border-blue-500 shadow-sm"
                            : "bg-gray-50 border-gray-200 hover:border-blue-300 hover:bg-blue-25"
                        }`}
                        onClick={() => {
                          setSelectedCustomer(customer);
                          setSearchKey("");
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                            <Building className="w-4 h-4 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-gray-900 text-sm truncate">
                                {customer.Name}
                              </h3>
                              {customer?.visited && (
                                <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
                                  Sudah dikunjungi
                                </span>
                              )}
                            </div>
                            {customer?.kondisiToko?.length > 0 && (
                              <p className="text-xs text-gray-500 truncate mb-1">
                                {customer.kondisiToko.join(", ")}
                              </p>
                            )}
                            <p className="text-xs text-gray-500">
                              No: {customer.No}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchKey ? (
                  <div className="text-center py-8">
                    <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">
                      Tidak ada customer ditemukan
                    </p>
                    <p className="text-gray-400 text-xs mt-1">"{searchKey}"</p>
                  </div>
                ) : (
                  !selectedCustomer && (
                    <div className="text-center py-8">
                      <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm">
                        Coba cari customer
                      </p>
                    </div>
                  )
                )}
              </div>

              {/* QR Scanner */}
              {isScanning && (
                <div className="mt-4 p-4 bg-gray-50 rounded-xl border">
                  <video
                    ref={videoRef}
                    className="w-full h-64 md:h-80 rounded-lg border"
                    muted
                    playsInline
                  ></video>
                  <button
                    className="btn btn-outline btn-sm w-full mt-3"
                    onClick={() => {
                      setIsScanning(false);
                      stopStream();
                    }}
                  >
                    Berhenti Scan
                  </button>
                </div>
              )}

              {/* Selected Customer Preview */}
              {selectedCustomer && (
                <div className="mt-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <User className="w-4 h-4 text-blue-600" />
                      </div>
                      <h3 className="font-semibold text-gray-800">
                        Customer Terpilih
                      </h3>
                    </div>
                    <button
                      onClick={() =>
                        navigate(`/customer-detail/${selectedCustomer.No}`)
                      }
                      className="text-blue-600 text-sm font-medium hover:text-blue-700"
                    >
                      Detail
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="bg-white rounded-lg p-3 border">
                      <p className="text-xs text-gray-500 mb-1">
                        Nama Customer
                      </p>
                      <p className="font-semibold text-gray-900">
                        {selectedCustomer.Name}
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border">
                      <p className="text-xs text-gray-500 mb-1">
                        Nomor Customer
                      </p>
                      <p className="font-semibold text-gray-900">
                        {selectedCustomer.No}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Info Alert */}
              <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  <p className="text-amber-800 text-xs">
                    Hanya info: Kamu tidak bisa mengunjungi customer yang sama
                    dalam waktu terlalu dekat
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Actions */}
          {selectedCustomer && (
            <div className="space-y-4">
              {/* Photo Capture */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-orange-50 rounded-lg">
                    <Camera className="w-5 h-5 text-orange-600" />
                  </div>
                  <h2 className="text-lg md:text-xl font-semibold text-gray-800">
                    Foto Wajah
                  </h2>
                </div>

                <label className="btn btn-primary w-full gap-2 h-12 text-base font-semibold cursor-pointer">
                  <Camera className="w-5 h-5" />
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
                  <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-green-800 font-medium text-sm">
                        Foto berhasil diambil
                      </span>
                    </div>
                  </div>
                )}
              </div>
              {/* Note Input */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-yellow-50 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                  </div>
                  <h2 className="text-lg md:text-xl font-semibold text-gray-800">
                    Catatan Kunjungan
                  </h2>
                </div>
                <textarea
                  className="textarea textarea-bordered w-full h-24 text-sm resize-none rounded-xl"
                  placeholder="Tambahkan catatan atau rencana kunjungan..."
                  value={noteClockIn}
                  onChange={(e) => setNoteClockIn(e.target.value)}
                />
              </div>
              {/* Location Map */}
              {selectedCustomer.location?.coordinates?.length >= 2 ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-purple-50 rounded-lg">
                        <MapPin className="w-5 h-5 text-purple-600" />
                      </div>
                      <h2 className="text-lg md:text-xl font-semibold text-gray-800">
                        Status Lokasi
                      </h2>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleRefreshLocation}
                        className="btn btn-outline btn-sm gap-1"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span className="hidden md:inline">Refresh</span>
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      handleCreateUnconfirmLocation();
                    }}
                    className="w-full mt-3 text-primary btn text-sm font-medium hover:text-blue-700 flex items-center justify-center gap-1"
                  >
                    <MapPin className="w-4 h-4" />
                    Perbarui dengan lokasi anda?
                  </button>
                  <div className="flex flex-col justify-between">
                    <span>Alamat:</span>
                    {
                      <p className="font-semibold text-gray-900">
                        {selectedCustomer.customerDetail?.Address}
                      </p>
                    }
                  </div>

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
                </div>
              ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 md:p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 bg-red-50 rounded-lg">
                      <MapPin className="w-5 h-5 text-red-600" />
                    </div>
                    <h2 className="text-lg md:text-xl font-semibold text-gray-800">
                      Status Lokasi
                    </h2>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-red-800 font-medium text-sm">
                      ⚠️ Koordinat tidak valid
                    </p>
                    <p className="text-red-600 text-xs mt-1">
                      Customer ini tidak memiliki data lokasi yang valid
                    </p>
                  </div>
                </div>
              )}
              {/* Clock In Button */}
              {selectedCustomer && facePhoto && (
                <div className="fixed top-60 right-6 z-50">
                  <div className="backdrop-blur-md rounded-2xl shadow-lg border border-gray-200/80 p-3">
                    <button
                      onClick={handleClockIn}
                      disabled={isSaving}
                      className="flex flex-col items-center justify-center gap-3 p-4 bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl min-h-[140px] w-16 transition-all duration-300 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                      <div
                        className={`transform transition-transform duration-300 ${
                          isSaving ? "animate-spin" : "group-hover:scale-110"
                        }`}
                      >
                        <Clock className="w-6 h-6" />
                      </div>
                      <span className="[writing-mode:vertical-rl] [text-orientation:mixed] text-sm font-semibold tracking-wide whitespace-nowrap transform rotate-180">
                        {isSaving ? "Menyimpan..." : "Clock In Kunjungan"}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AbsensiPage;
