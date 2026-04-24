import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router-dom";
import { useCoordinate, useResponseCollector, useUploadPhoto } from "@/store";
import flowInstanceApi from "@/api/flowInstanceApi";
import flowApi from "@/api/flowApi";
import PreviewFlow from "@/components/PreviewFlow";
import { toast } from "sonner";
import { CheckCheck, CheckCircle, Save } from "lucide-react";
import { useEffect, useState } from "react";
import ClockOut from "@/components/ClockOut";
import FileApi from "@/api/fileApi";
import InformasiSistem from "@/components/InformasiSistem";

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
    setSelectedAuthorized,
    setFullRequestData,
    setInstanceTitle,
    setCustomer,
  } = useResponseCollector();

  const { url } = useUploadPhoto();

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
  const instanceId = searchParams.get("instance");
  const [clockOutData, setClockOutData] = useState({
    timeClockOut: null, //done
    faceClockOut: "", //
    noteClockOut: "", //done
    coordsClockOut: null, //done
    isInside: false, //done
  });

  //instance: jika continue
  const { data: flowInstanceData } = useQuery({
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

  const [sendingEmail, setSendingEmail] = useState(false);

  //main
  const { mutateAsync: handleSubmitContinueRequest, isPending } = useMutation({
    mutationKey: ["flowInstance", id],
    mutationFn: async ({ forceFinished }) => {
      // Validasi frontend: cegah kirim tanpa foto wajah
      if (forceFinished && !url) {
        throw new Error(
          "Face Clock In tidak ditemukan, silahkan clock in lagi"
        );
      }
      if (clockOutData?.faceClockOut && !url) {
        throw new Error(
          "Face Clock In tidak ditemukan, tidak bisa menyelesaikan request tanpa foto Clock In"
        );
      }

      setSendingEmail(true);
      let uploadRes;
      if (clockOutData?.faceClockOut) {
        try {
          // Upload foto wajah clock out
          const formData = new FormData();
          formData.append("file", clockOutData.faceClockOut);
          formData.append("tipe", "faceClockOut");

          uploadRes = await FileApi.uploadImage(formData);
        } catch (error) {
          console.log("upload failed");
        }
      }

      //masukkan data clockout terbaru ke clouckout
      clockOutData.coordsClockOut = {
        type: "Point",
        coordinates: [userPos[1], userPos[0]], // [lat, lng] -> [lng, lat] untuk GeoJSON
      };
      clockOutData.faceClockOut = uploadRes?.url || clockOutData.faceClockOut;
      clockOutData.isInside = isInside;
      clockOutData.timeClockOut = new Date().toISOString();

      const res = await flowInstanceApi.editRequestFlowInstance({
        instanceId,
        instanceTitle,
        overallStatus,
        requestData,
        clockOutData,
        faceClockIn: url,
        forceFinished,
      });
      return res;
    },
    onSuccess: (res) => {
      //kembali instance Id
      setTimeout(() => {
        window.location.href =
          "/process?isMyRequestOnly=true&overallStatus=all";
        resetRequestData();
      }, 500);
      setSelectedAuthorized([]);
    },
    onError: (err) => {
      setSendingEmail(false);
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

    if (flowInstanceData?.data?.customer) {
      setCustomer(flowInstanceData?.data?.customer);
    }
    if (flowInstanceData?.data?.requestData) {
      console.log("a");
      setFullRequestData(flowInstanceData.data.requestData);
      setOveralStatus(flowInstanceData.data.overallStatus);
      setInstanceTitle(flowInstanceData.data.instanceTitle);
    }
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
    <div className="flex flex-col relative mx-auto max-w-4xl max-h-screen ">
      <div className="flex z-50 sticky top-3  flex-wrap items-center justify-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-b-xl shadow-md border-t border-gray-200 dark:border-gray-700">
        {/* Save/Update Button */}
        {!sendingEmail && (
          <>
            <button
              disabled={sendingEmail || isPending}
              onClick={async () => {
                if (isPending || sendingEmail) return;
                await handleSubmitContinueRequest({ forceFinished: false });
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
              {sendingEmail ? "Sedang Memeriksa.." : "Simpan"}
            </button>
            {/* simpan dan selesai */}
            <button
              disabled={sendingEmail}
              onClick={async () => {
                await handleSubmitContinueRequest({ forceFinished: true });
              }}
              className="rounded-sm flex-1 min-w-[150px] sm:min-w-[180px] px-6 py-3
        bg-indigo-500 hover:bg-indigo-600 text-white font-semibold 
        shadow-md transition-all duration-300 ease-in-out
        flex items-center justify-center gap-2
        focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
              aria-label="Clear all input fields"
            >
              {sendingEmail ? (
                <span className="loading loading-ring loading-lg"></span>
              ) : (
                <CheckCheck className="w-5 h-5" />
              )}
              {sendingEmail || isPending
                ? "Sedang Memeriksa.."
                : "Simpan Dan Selesai"}
            </button>
          </>
        )}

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
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="flex-1  overflow-y-auto px-2 pb-36 pt-2 custom-scrollbar">
        {/* Added custom-scrollbar class */}
        <div className="mx-auto max-w-4xl space-y-4">
          <InformasiSistem
            flowInstanceData={flowInstanceData}
            key={"InformasiSistemStartCreatePage"}
          />
          {/* PreviewFlow Component */}

          <PreviewFlow
            isOnlyPreview={false}
            onChange={setRequestData}
            jsonFlow={flowData?.data}
            isForRequest={true}
            key={"request-form"}
          />
          <div className="divider divide-white bg-white text-primary rounded-sm p-4 font-bold">
            Clock-out (Tidak Wajib Diisi)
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
