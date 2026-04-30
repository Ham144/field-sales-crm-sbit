import React, { useState } from "react";
import Koordinat from "./Koordinat";
import { useCoordinate, useResponseCollector } from "@/store";
import { CameraIcon } from "lucide-react";
import { IconReload } from "@tabler/icons-react";
import { Toaster, toast } from "sonner";
import CameraModal from "./CameraModal";
import FileApi from "@/api/fileApi";


const ModalClockIn = ({ input, baseProps, isRequirementInput }) => {
  const {
    requestData,
    setRequestData,
    currentStatusIndex,
    setRequirement,
    statuses,
  } = useResponseCollector();
  const [toggling, setToggling] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const toggleRefresh = () => setToggling((prev) => !prev);


  const { status, setStatus, isInside, setIsInside } = useCoordinate();

  const submitClockIn = () => {
    //verivikasi
    if (isRequirementInput) {
      if (
        !isInside &&
        !statuses[currentStatusIndex]?.requirementsData[input._id]?.noteClockIn
      ) {
        return toast.error(
          "Anda berada diluar radius customer tersebut, Diperlukan note tambahan"
        );
      }

      //customer check
      if (status[currentStatusIndex]?.requirementsData[input._id]?.customer) {
        return toast?.error("Customer belum ditentukan");
      }
      if (
        status[currentStatusIndex]?.requirementsData[input._id]?.faceClockIn
      ) {
        return toast?.error("Anda Belum mengambil foto wajah");
      }

      if (status[currentStatusIndex]?.requirementsData[input._id]?.customer) {
        return toast?.error("Customer belum ditentukan");
      }

      setRequirement(currentStatusIndex, input._id, {
        ...requestData[input._id],
        timeClockIn: new Date().toISOString(),
      });
    } else {
      if (!requestData[input._id]?.customer) {
        return toast?.error("Customer belum ditentukan");
      }

      setRequestData(input._id, {
        ...requestData,
        [input._id]: {
          ...requestData[input._id],
          timeClockIn: new Date().toISOString(),
        },
      });
    }
  };

  return (
    <dialog id="modalClockIn" className="modal modal-middle">
      <Toaster />
      <div className="modal-box bg-primary p-0 overflow-hidden shadow-xl">
        {/* Header Modal */}
        <div className="bg-primary-focus p-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-primary-content">Clock In</h3>
          <form method="dialog">
            <button className="btn btn-circle btn-ghost btn-sm text-primary-content">
              <span className="sr-only">Close</span>✕<span />
            </button>
          </form>
        </div>

        {/* Konten Utama */}
        <div className="p-6">
          {/* Tombol Refresh */}
          <div className="flex justify-end mb-4">
            <button
              onClick={toggleRefresh}
              className="btn btn-outline btn-sm text-primary-content border-primary-content/20 hover:bg-primary-focus hover:border-primary-content"
            >
              <IconReload className="w-4 h-4" />
              <span>Refresh</span>
            </button>
          </div>

          {/* Komponen Koordinat */}
          <div className="mb-6">
            <Koordinat
              key={"clockIn"}
              refresh={toggling}
              officeLat={
                requestData[input?._id]?.customer?.location.coordinates[1]
              }
              officeLng={
                requestData[input?._id]?.customer?.location?.coordinates[0]
              }
            />
          </div>

          {/* Tombol Aksi */}
          <div className="flex flex-col gap-4">
            <button 
              onClick={() => setIsCameraOpen(true)}
              className="btn btn-secondary btn-lg w-full gap-2 h-14 text-lg font-semibold"
            >
              <CameraIcon className="w-5 h-5" />
              {requestData[input._id]?.faceClockIn ? "Foto Sudah Diambil" : "Ambil Foto Wajah"}
            </button>

            <CameraModal
              isOpen={isCameraOpen}
              onClose={() => setIsCameraOpen(false)}
              onCapture={async (file) => {
                if (!file) {
                  setRequestData(input._id, null);
                  return;
                }

                const formData = new FormData();
                formData.append("file", file);
                formData.append("tipe", input.tipe);

                try {
                  toast.loading("Uploading photo...", { id: "upload-face" });
                  const res = await FileApi.uploadImage(formData);
                  const fileUrl = res.url;
                  toast.success("Photo uploaded", { id: "upload-face" });

                  if (isRequirementInput) {
                    setRequirement(currentStatusIndex, input._id, fileUrl);
                  } else {
                    setRequestData(input._id, fileUrl);
                  }
                } catch (err) {
                  toast.error("Gagal upload file.", { id: "upload-face" });
                  console.error(err);
                }
              }}
            />

          </div>

          <textarea
            className="textarea p-2 rounded-md w-full mt-3"
            placeholder="Note tambahan.. (optional)"
          ></textarea>
        </div>

        {/* Footer Modal */}
        <div className="modal-action p-4 bg-base-200">
          <form method="dialog" className="w-full">
            <button
              onClick={submitClockIn}
              type="button"
              className="btn btn-primary w-full text-primary-content hover:bg-primary-focus"
            >
              Simpan
            </button>
          </form>
        </div>
      </div>

      {/* Backdrop Modal */}
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  );
};

export default ModalClockIn;
