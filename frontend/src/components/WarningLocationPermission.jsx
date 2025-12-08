import { AlertTriangle, MapPin, Smartphone, Shield } from "lucide-react";

const WarningLocationPermission = () => {
  const handleOk = () => {
    document.getElementById("WarningLocationPermission").close();
  };

  return (
    <dialog
      id="WarningLocationPermission"
      className="modal modal-bottom sm:modal-middle"
    >
      <div className="modal-box bg-gradient-to-br from-white to-blue-50 border-2 border-blue-200 p-0 overflow-hidden max-w-md">
        {/* Header with warning gradient */}
        <div className="bg-gradient-to-r from-blue-500 to-blue-500 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-bold text-xl text-white">
              Izin Lokasi Diperlukan
            </h3>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Main Message */}
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
            <p className="text-gray-700">
              Mohon izinkan akses lokasi untuk menggunakan aplikasi ini
              sepenuhnya.
            </p>
          </div>

          {/* Features List */}
          <div className="space-y-3 ml-8">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-gray-600">
                Clock-in & Clock-out yang akurat
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-gray-600">
                Pelacakan kehadiran berbasis lokasi
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-gray-600">Verifikasi posisi karyawan</span>
            </div>
          </div>

          {/* Privacy Note */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mt-4">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-800">
                  Privasi Terjaga
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Lokasi Anda hanya digunakan untuk keperluan absensi dan tidak
                  dibagikan ke pihak ketiga.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action */}
        <div className="modal-action px-6 pb-6">
          <button
            onClick={handleOk}
            className="btn bg-gradient-to-r from-blue-500 to-blue-500 border-none text-white hover:from-blue-600 hover:to-blue-600 w-full py-3 font-medium shadow-md hover:shadow-lg transition-all"
          >
            Mengerti, Saya Akan Mengizinkan
          </button>
        </div>
      </div>

      {/* Backdrop Click to Close */}
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  );
};
export default WarningLocationPermission;
