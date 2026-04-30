import React, { useState } from "react";
import {
  CameraIcon,
  AlertCircle,
  CheckCircle,
  WarehouseIcon,
  MapPinIcon,
  RefreshCw,
} from "lucide-react";
import Koordinat from "./Koordinat";
import CameraModal from "./CameraModal";


const ClockOut = ({ selectedCustomer, setClockOutData, clockOutData }) => {
  const [refreshLocation, setRefreshLocation] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);


  const handleRefreshLocation = () => {
    setRefreshLocation((prev) => !prev);
  };

  const handlePhotoCapture = (file) => {
    if (file) {
      setClockOutData((prev) => ({
        ...prev,
        faceClockOut: file,
      }));
    }
  };


  return (
    <>
      {/* Photo Capture */}
      {selectedCustomer && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-orange-100 rounded-lg">
              <CameraIcon className="text-orange-600" size={24} />
            </div>
            <h2 className="text-xl font-semibold text-gray-800">Foto Wajah</h2>
          </div>

          <button 
            onClick={() => setIsCameraOpen(true)}
            className="btn btn-primary btn-lg w-full gap-2 h-14 text-lg font-semibold"
          >
            <CameraIcon className="w-5 h-5" />
            {clockOutData.faceClockOut
              ? "Foto Sudah Diambil"
              : "Ambil Foto Wajah"}
          </button>

          <CameraModal 
            isOpen={isCameraOpen}
            onClose={() => setIsCameraOpen(false)}
            onCapture={handlePhotoCapture}
          />


          {clockOutData.faceClockOut && (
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
              Catatan Tambahan
            </h2>
          </div>
          <textarea
            className="textarea textarea-bordered w-full h-24"
            placeholder="Tambahkan catatan"
            value={clockOutData.noteClockOut}
            onChange={(e) =>
              setClockOutData((prev) => ({
                ...prev,
                noteClockOut: e.target.value,
              }))
            }
          />
        </div>
      )}

      <div className="space-y-6">
        {/* Selected Customer Preview */}
        {selectedCustomer && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 p-5 rounded-xl shadow-md border border-green-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <WarehouseIcon className="text-green-600" size={20} />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Customer Terpilih
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4">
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
                <button
                  onClick={handleRefreshLocation}
                  className="btn btn-outline btn-sm gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </button>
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
      </div>
    </>
  );
};

export default ClockOut;
