import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useCoordinate, useResponseCollector } from "@/store";
import flowInstanceApi from "@/api/flowInstanceApi";
import flowApi from "@/api/flowApi";
import PreviewFlow from "@/components/PreviewFlow";
import toast from "react-hot-toast";
import {
  CheckCircle,
  Save,
  Trash,
  ChevronDown,
  ChevronUp,
  Clock2,
} from "lucide-react";
import { useEffect, useState } from "react";
import ZoomableImage from "@/components/ZoomableImage";
import ClockOut from "@/components/ClockOut";
import FileApi from "@/api/fileApi";

export default function RequestStartCreatePage() {
  const { id } = useParams();

  const { isInside, userPos } = useCoordinate();

  const {
    instanceTitle,
    requestData,
    setRequestData,
    resetRequestData,
    overallStatus,
    setOveralStatus,
    selectedAuthorized,
    setSelectedAuthorized,
    setFullRequestData,
    setInstanceTitle,
  } = useResponseCollector();

  const [openSystemInfo, setOpenSystemInfo] = useState(false);

  // TEMPLATE
  const {
    data: flowData,
    isLoading: isFlowLoading,
    isError: isFlowError,
  } = useQuery({
    queryKey: ["flowTemplate", id],
    queryFn: () => flowApi.getFlowById(id),
    enabled: !!id,
  });

  //new: untuk continue pengisian form
  const [searchParams] = useSearchParams();
  const isContinue = searchParams.get("continue");
  const instanceId = searchParams.get("instance");
  const [clockOutData, setClockOutData] = useState({
    timeClockOut: null, //done
    faceClockOut: "", //
    noteClockOut: "", //done
    coordsClockOut: null, //done
    isInside: false, //done
  });

  //instance: jika continue
  const { data: flowInstanceData, isPending: isPendingFlowInstanceData } =
    useQuery({
      queryKey: ["instance", instanceId],
      queryFn: async () => {
        const res = await flowInstanceApi.getFlowInstanceById(instanceId);

        if (res.status == 200) {
          toast.success(res?.response?.data?.message);
        }
        return res;
      },
      enabled: !!instanceId,
    });

  const [authorizedOptionBlinking, setAuthorizedOptionBlinking] =
    useState(false);
  const navigate = useNavigate();

  //main
  const { mutateAsync: handleSubmitContinueRequest, isPending: sendingEmail } =
    useMutation({
      mutationKey: ["flowInstance", id],
      mutationFn: async () => {
        let uploadRes;
        try {
          // Upload foto wajah clock out
          const formData = new FormData();
          formData.append("file", clockOutData.faceClockOut);
          formData.append("tipe", "faceClockOut");

          uploadRes = await FileApi.uploadImage(formData);
        } catch (error) {
          const { faceClockOut, coordsClockOut, timeClockOut } = clockOutData;
          if (faceClockOut && coordsClockOut && timeClockOut) {
            return toast.error(
              "Data absensi tidak cukup untuk menyelesaikan request"
            );
          }
          //jika clockOutData tidak ada maka skip saja
        }

        //masukkan data clockout terbaru ke clouckout
        clockOutData.coordsClockOut = {
          type: "Point",
          coordinates: userPos, //jangan lupa inverse di  BE
        };
        clockOutData.faceClockOut = uploadRes?.url;
        clockOutData.isInside = isInside;
        clockOutData.timeClockOut = new Date().toISOString();

        const res = await flowInstanceApi.editRequestFlowInstance({
          instanceId,
          instanceTitle,
          overallStatus,
          requestData,
          clockOutData,
        });
        return res;
      },
      onSuccess: (res) => {
        console.log(res);
        toast.success(res?.message);
        //kembali instance Id
        setTimeout(() => {
          navigate(`/process?isMyRequestOnlyQuery=true`);
          resetRequestData();
        }, 500);
        setSelectedAuthorized([]);
      },
      onError: (err) => {
        console.log(err);
        toast.error(err?.response?.data?.message);
      },
    });

  useEffect(() => {
    const d = flowInstanceData;
    const req = d?.requestData || d?.data?.requestData;
    const title = d?.instanceTitle || d?.data?.instanceTitle || "";
    if (req) {
      setFullRequestData(req);
    }
    setInstanceTitle(title);
  }, [flowInstanceData, setFullRequestData, setInstanceTitle]);

  useEffect(() => {
    if (authorizedOptionBlinking) {
      const timer = setTimeout(() => {
        setAuthorizedOptionBlinking(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [authorizedOptionBlinking]);

  if (isFlowLoading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  if (isFlowError) {
    return (
      <div className="text-center py-10 text-red-500">
        Terjadi kesalahan saat memuat data.
      </div>
    );
  }

  return (
    <div className="flex flex-col mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-b-xl shadow-md border-t border-gray-200 dark:border-gray-700">
        {/* Save/Update Button */}
        <button
          disabled={sendingEmail}
          onClick={async () => {
            await handleSubmitContinueRequest();
          }}
          className="rounded-sm flex-1 min-w-[150px] sm:min-w-[180px] px-6 py-3
          bg-indigo-500 hover:bg-indigo-600 text-white font-semibold 
          shadow-md transition-all duration-300 ease-in-out
          flex items-center justify-center gap-2
          focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 dark:focus:ring-offset-gray-800
        "
          aria-label="Save or Update Request"
        >
          {sendingEmail ? (
            <span className="loading loading-ring loading-lg"></span>
          ) : (
            <Save className="w-5 h-5" />
          )}
          {sendingEmail ? "Sedang Memeriksa.." : "Selesai"}
        </button>
        {/* Clear Input Button */}
        <button
          onClick={resetRequestData}
          className="
          flex-1 min-w-[150px] sm:min-w-[180px] px-6 py-3
          bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg
          shadow-md transition-all duration-300 ease-in-out
          flex items-center justify-center gap-2
          focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
          aria-label="Clear all input fields"
        >
          <Trash className="w-5 h-5" />
          Bersihkan
        </button>
        {/* Status Dropdown */}
        <div className="relative flex-1 min-w-[150px] sm:min-w-[180px]">
          <select
            onChange={(e) => setOveralStatus(e.target.value)}
            value={overallStatus}
            className="
            appearance-none w-full px-5 py-3 pr-10
            bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600
            rounded-lg shadow-sm text-gray-800 dark:text-gray-100 font-medium
            focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500
            transition-all duration-300 ease-in-out cursor-pointer
          "
            aria-label="Select request status"
          >
            <option value={"draft"}>Draft</option>
            <option value={"in-progress"}>In Progress</option>
          </select>
          {/* Ikon panah kustom untuk dropdown */}
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-700 dark:text-gray-300">
            <CheckCircle className="w-5 h-5" />{" "}
          </div>
        </div>
      </div>
      {/* Untuk memilih authorized User  */}
      <div
        className={`flex flex-col my-6 p-4 bg-white rounded-xl shadow-lg border ${
          authorizedOptionBlinking
            ? "border-red-500 animate-bounce"
            : "border-gray-200 dark:border-gray-700"
        }`}
      >
        <p className="text-lg font-medium text-gray-700 mb-4 px-2">
          Berikut Pilihan yang telah ditetapkan untuk pemberitahuan langsung
          <span className="block text-sm text-gray-500 mt-1 font-normal">
            (yang tidak dipilih juga dapat mengisi persetujuan sebagai
            alternatif)
          </span>
        </p>

        <div className="flex flex-wrap gap-3 p-2">
          {flowData?.data.status[0].authorized.map((authorizedFirstStatus) => {
            const isSelected = selectedAuthorized?.includes(
              authorizedFirstStatus._id
            );
            return (
              <button
                key={authorizedFirstStatus._id}
                className={`cursor-pointer px-5 py-2.5 rounded-full shadow-sm transition-all duration-300 flex-shrink-0 
            flex items-center space-x-2 border-2
            ${
              isSelected
                ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-700 shadow-md transform scale-105"
                : "bg-white text-gray-700 hover:bg-blue-50 border-gray-200 hover:border-blue-300"
            }`}
                onClick={() => {
                  console.log("Selected ID:", authorizedFirstStatus._id);
                  setSelectedAuthorized(authorizedFirstStatus._id);
                }}
              >
                <span className="font-medium">
                  {authorizedFirstStatus.displayName ||
                    authorizedFirstStatus.username}
                </span>
                {isSelected && (
                  <span className="bg-white text-blue-600 rounded-full p-0.5">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1  overflow-y-auto px-2 pb-36 pt-2 custom-scrollbar">
        {" "}
        {/* Added custom-scrollbar class */}
        <div className="mx-auto max-w-4xl space-y-4">
          {/* Informasi Sistem */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <button
              onClick={() => setOpenSystemInfo(!openSystemInfo)}
              className="w-full flex items-center justify-between px-4 py-3 text-left text-gray-800 dark:text-gray-200 font-semibold text-base hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
            >
              Informasi Sistem (klik untuk melihat lebih banyak)
              {openSystemInfo ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {openSystemInfo && (
              <div className="px-4 pb-4 text-sm text-gray-700 dark:text-gray-300 grid grid-cols-2 gap-y-3 gap-x-4">
                {/* Basic Info */}
                <p className="font-medium">Requested By:</p>
                <p>{flowInstanceData.data?.requestedBy?.username || "-"}</p>

                <p className="font-medium">Customer:</p>
                <p>{flowInstanceData?.data?.customer?.Name || "-"}</p>

                <p className="font-medium">Overall Status:</p>
                <p>{flowInstanceData?.data?.overallStatus || "-"}</p>

                <p className="font-medium">Status Length:</p>
                <p>{flowData?.data?.status?.length || "-"}</p>

                <p className="font-medium">isRequestFinished:</p>
                <p>{String(flowInstanceData.data?.isRequestFinished) || "-"}</p>

                {/* Divider */}
                <div className="divider col-span-2 text-primary">
                  <Clock2 className="w-7 h-7" /> Absensi Clock-In
                </div>

                {/* Clock In */}
                <p className="font-medium">Waktu Clock-In:</p>
                <p>
                  {flowInstanceData.data?.timeClockIn
                    ? new Date(
                        flowInstanceData.data.timeClockIn
                      ).toLocaleString()
                    : "-"}
                </p>

                <p className="font-medium">Koordinat Clock-In:</p>
                <p>
                  {flowInstanceData.data?.coordsClockIn?.coordinates?.length ===
                  2
                    ? `${flowInstanceData.data.coordsClockIn.coordinates[0]}, ${flowInstanceData.data.coordsClockIn.coordinates[1]} (lng, lat)`
                    : "-"}
                </p>

                <p className="font-medium">Status Clock-In:</p>
                <p>{flowInstanceData.data?.statusClockIn || "-"}</p>

                <p className="font-medium">Catatan Clock-In:</p>
                <p>{flowInstanceData.data?.noteClockIn || "-"}</p>

                <p className="font-medium">Foto Clock-In:</p>
                <ZoomableImage
                  src={flowInstanceData.data?.faceClockIn}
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
                    ? new Date(
                        flowInstanceData.data.timeClockOut
                      ).toLocaleString()
                    : "-"}
                </p>

                <p className="font-medium">Koordinat Clock-Out:</p>
                <p>
                  {flowInstanceData.data?.coordsClockOut?.coordinates
                    ?.length === 2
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

          {/* PreviewFlow Component */}

          <PreviewFlow
            isOnlyPreview={false}
            onChange={setRequestData}
            jsonFlow={flowData?.data}
            isForRequest={true}
            key={"request-form"}
          />
          <div className="divider divide-white bg-white text-primary rounded-sm ">
            Isi Clock-Out
          </div>

          <ClockOut
            selectedCustomer={flowInstanceData?.data?.customer}
            setClockOutData={setClockOutData}
            clockOutData={clockOutData}
          />
        </div>
      </div>
    </div>
  );
}
