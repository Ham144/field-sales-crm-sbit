import { ChevronDown, ChevronUp, Clock2 } from "lucide-react";
import React, { useState } from "react";
import ZoomableImage from "./ZoomableImage";
import { useUploadPhoto } from "@/store";

const InformasiSistem = ({ flowInstanceData }) => {
  const [openSystemInfo, setOpenSystemInfo] = useState(false);
  const { url } = useUploadPhoto();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <button
        onClick={() => setOpenSystemInfo(!openSystemInfo)}
        className="w-full flex items-center justify-between px-4 py-3 text-left text-gray-800 dark:text-gray-200 font-semibold text-base hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
      >
        Informasi Sistem (klik untuk melihat lebih banyak)
        {openSystemInfo ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>

      {openSystemInfo && (
        <div className="px-4 pb-4 text-sm text-gray-700 dark:text-gray-300 grid grid-cols-2 gap-y-3 gap-x-4">
          {/* Basic Info */}
          <p className="font-medium">Requested By:</p>
          <p>{flowInstanceData?.data?.requestedBy?.username || "-"}</p>

          <p className="font-medium">Customer:</p>
          <p>
            {flowInstanceData?.data?.customer?.Name || "-"}{" "}
            <a
              className="link"
              href={`/customer-detail/${flowInstanceData?.data?.customer?.No}`}
            >
              Lihat detail {flowInstanceData?.data?.customer?.No || "-"}
            </a>
          </p>

          <p className="font-medium">Overall Status:</p>
          <p>{flowInstanceData?.data?.overallStatus || "-"}</p>

          <p className="font-medium">Approval Length:</p>
          <p>
            {JSON.stringify(flowInstanceData?.data?.statuses.length) || "-"}
          </p>

          <p className="font-medium">isRequestFinished:</p>
          <p>
            {String(
              flowInstanceData.data?.isRequestFinished
                ? "Finished"
                : "unfinished",
            ) || "-"}
          </p>

          <p className="font-medium">Duration Stamp:</p>
          <p>
            {flowInstanceData.data?.timeClockIn &&
            flowInstanceData.data?.timeClockOut
              ? (() => {
                  const diffMs =
                    new Date(flowInstanceData.data.timeClockOut) -
                    new Date(flowInstanceData.data.timeClockIn);

                  const diffMinutes = Math.floor(diffMs / 1000 / 60); // ke menit
                  const diffHours = Math.floor(diffMinutes / 60);

                  // tampilkan jam:menit
                  const minutesRemainder = diffMinutes % 60;
                  return `${diffHours} jam ${minutesRemainder} menit`;
                })()
              : "-"}
          </p>

          {/* Divider */}
          <div className="divider col-span-2 text-primary">
            <Clock2 className="w-7 h-7" /> Absensi Clock-In
          </div>

          {/* Clock In */}
          <p className="font-medium">Waktu Clock-In:</p>
          <p>
            {flowInstanceData.data?.timeClockIn
              ? new Date(flowInstanceData.data.timeClockIn).toLocaleString()
              : "-"}
          </p>

          <p className="font-medium">Koordinat Clock-In:</p>
          <p>
            {flowInstanceData.data?.coordsClockIn?.coordinates?.length === 2
              ? `${flowInstanceData.data.coordsClockIn.coordinates[0]}, ${flowInstanceData.data.coordsClockIn.coordinates[1]} (lng, lat)`
              : "-"}
          </p>

          <p className="font-medium">Status Clock-In:</p>
          <p>{flowInstanceData.data?.statusClockIn || "-"}</p>

          <p className="font-medium">Catatan Clock-In:</p>
          <p>{flowInstanceData.data?.noteClockIn || "-"}</p>

          <p className="font-medium">Foto Clock-In:</p>
          <ZoomableImage
            src={flowInstanceData.data?.faceClockIn || url}
            className="max-h-20"
          />

          {/* Divider */}
          <div className="divider col-span-2 text-red-400">
            <Clock2 className="w-7 h-7" /> Absensi Clock-Out
          </div>

          {/* Clock Out */}
          <p className="font-medium">Waktu Clock-Out:</p>
          <p>
            {flowInstanceData.data?.timeClockOut
              ? new Date(flowInstanceData.data.timeClockOut).toLocaleString()
              : "-"}
          </p>

          <p className="font-medium">Koordinat Clock-Out:</p>
          <p>
            {flowInstanceData.data?.coordsClockOut?.coordinates?.length === 2
              ? `${flowInstanceData.data.coordsClockOut.coordinates[0]}, ${flowInstanceData.data.coordsClockOut.coordinates[1]} (lng, lat)`
              : "-"}
          </p>

          <p className="font-medium">Status Clock-Out:</p>
          <p>{flowInstanceData.data?.statusClockOut || "-"}</p>

          <p className="font-medium">Catatan Clock-Out:</p>
          <p>{flowInstanceData.data?.noteClockOut || "-"}</p>

          <p className="font-medium">Foto Clock-Out:</p>
          <ZoomableImage
            src={flowInstanceData.data?.faceClockOut}
            className="max-h-20"
          />
        </div>
      )}
    </div>
  );
};

export default InformasiSistem;
