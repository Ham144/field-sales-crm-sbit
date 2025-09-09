import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useUserInfo } from "@/store";
import axiosInstance from "@/api/axiosInstance";
import FileApi from "@/api/fileApi";
import toast from "react-hot-toast";
import {
  ClockArrowUpIcon,
  ClockArrowDownIcon,
  QrCode,
  Search,
  WarehouseIcon,
  CameraIcon,
  MapPinIcon,
} from "lucide-react";

const AbsensiPage = () => {
  const { id: flowTemplateId } = useParams();
  const navigate = useNavigate();
  const { userInfo } = useUserInfo();

  // State untuk absensi
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchKey, setSearchKey] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [isInsideRadius, setIsInsideRadius] = useState(false);
  const [locationStatus, setLocationStatus] = useState("Menentukan lokasi...");
  const [facePhoto, setFacePhoto] = useState(null);
  const [note, setNote] = useState("");
  const [isClockInCompleted, setIsClockInCompleted] = useState(false);

  // Query untuk customer list
  const { data: customerList, isPending: isPendingCustomerList } = useQuery({
    queryKey: ["customers", searchKey],
    queryFn: async () => {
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
      const res = await axiosInstance.post("/api/flowInstance/create-absensi", {
        flowTemplateId,
        ...absensiData,
      });
      return res.data;
    },
    onSuccess: (res) => {
      toast.success("Absensi berhasil disimpan!");
      navigate("/request/create/" + flowTemplateId);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Gagal menyimpan absensi");
    },
  });

  // Get user location
  React.useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setUserLocation([latitude, longitude]);
        },
        (err) => {
          toast.error("Gagal mendapatkan lokasi");
          setLocationStatus("Gagal mendapatkan lokasi");
        }
      );
    }
  }, []);

  // Check if user is inside customer radius
  React.useEffect(() => {
    if (selectedCustomer && userLocation) {
      const [userLat, userLng] = userLocation;
      const [customerLng, customerLat] = selectedCustomer.location.coordinates;
      
      // Simple distance calculation
      const R = 6371e3; // Earth's radius in meters
      const dLat = ((userLat - customerLat) * Math.PI) / 180;
      const dLng = ((userLng - customerLng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((customerLat * Math.PI) / 180) *
          Math.cos((userLat * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      const radius = 50; // 50 meters
      if (distance <= radius) {
        setIsInsideRadius(true);
        setLocationStatus(`✅ Anda berada dalam radius ${radius}m dari customer`);
      } else {
        setIsInsideRadius(false);
        setLocationStatus(`❌ Anda berada di luar radius ${radius}m dari customer`);
      }
    }
  }, [selectedCustomer, userLocation]);

  const handleClockIn = async () => {
    if (!selectedCustomer) {
      toast.error("Pilih customer terlebih dahulu");
      return;
    }

    if (!isInsideRadius && !note.trim()) {
      toast.error("Anda berada di luar radius. Harap tambahkan catatan");
      return;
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
        customer: selectedCustomer._id,
        coordsClockIn: userLocation,
        timeClockIn: new Date().toISOString(),
        faceClockIn: uploadRes.url,
        noteClockIn: note,
        isRequestFinished: false,
      });
    } catch (error) {
      toast.error("Gagal melakukan clock-in");
    }
  };

  const handlePhotoCapture = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFacePhoto(file);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Absensi Kunjungan
          </h1>
          <p className="text-gray-600">
            Silakan lakukan absensi sebelum melanjutkan ke form kunjungan
          </p>
        </div>

        {/* Customer Selection */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Search className="text-blue-600" size={24} />
            </div>
            <h2 className="text-xl font-semibold text-gray-800">
              Pilih Customer
            </h2>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-3.5 text-gray-400" size={20} />
            <input
              type="text"
              onChange={(e) => setSearchKey(e.target.value)}
              value={searchKey}
              placeholder="Cari berdasarkan nama atau nomor customer"
              className="pl-10 pr-4 py-3 w-full border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-colors"
            />
          </div>

          {/* Customer Results */}
          {isPendingCustomerList ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-2 text-gray-500">Mencari customer...</p>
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
                  onClick={() => setSelectedCustomer(customer)}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <WarehouseIcon className="text-blue-600" size={20} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">
                        {customer.Name}
                      </h3>
                      <p className="text-sm text-gray-500">No: {customer.No}</p>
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

        {/* Selected Customer Preview */}
        {selectedCustomer && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 p-5 rounded-xl shadow-md border border-green-200 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <WarehouseIcon className="text-green-600" size={20} />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Customer Terpilih
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <p className="text-sm font-medium text-gray-500 mb-1">Nama</p>
                <p className="text-lg font-semibold text-gray-900">
                  {selectedCustomer.Name}
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <p className="text-sm font-medium text-gray-500 mb-1">Nomor</p>
                <p className="text-lg font-semibold text-gray-900">
                  {selectedCustomer.No}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Location Status */}
        {selectedCustomer && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <MapPinIcon className="text-purple-600" size={24} />
              </div>
              <h2 className="text-xl font-semibold text-gray-800">
                Status Lokasi
              </h2>
            </div>
            <div className={`p-4 rounded-lg ${
              isInsideRadius ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"
            }`}>
              <p className={`font-medium ${
                isInsideRadius ? "text-green-800" : "text-red-800"
              }`}>
                {locationStatus}
              </p>
            </div>
          </div>
        )}

        {/* Photo Capture */}
        {selectedCustomer && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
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
          </div>
        )}

        {/* Note Input */}
        {selectedCustomer && !isInsideRadius && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Catatan Tambahan
            </h2>
            <textarea
              className="textarea textarea-bordered w-full h-24"
              placeholder="Tambahkan catatan mengapa Anda berada di luar radius customer..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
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
  );
};

export default AbsensiPage;
