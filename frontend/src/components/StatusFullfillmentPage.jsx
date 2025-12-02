import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Trash,
  History,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import PreviewFlow from "./PreviewFlow";
import { useResponseCollector, useUserInfo } from "@/store";
import flowInstanceApi from "@/api/flowInstanceApi";
import { toast } from "sonner";
import ApprovalButton from "./ApprovalButton";
import InformasiSistem from "./InformasiSistem";
import LoadingLebay from "./LoadingLebay";

export default function StatusFullfillmentPage() {
  const navigate = useNavigate();

  const { instanceId } = useParams();

  const prevButtonRef = useRef();
  const nextButtonRef = useRef();
  const [params] = useSearchParams();
  const [selectedFlowInstances, setSelectedFlowInstances] = useState(
    params.get("toReview")?.split(",")
  );

  const {
    setRequestData,
    setFullRequestData,
    setOveralStatus,
    setInstanceTitle,
    setStatuses,
    setCurrentStatusIndex,
    statuses,
    currentStatusIndex,
    selectedAuthorized,
  } = useResponseCollector();
  const { userInfo } = useUserInfo();

  const [baseProps, setBaseProps] = useState({
    disabled: true,
  });

  const queryClient = useQueryClient();
  const {
    data: flowInstanceData,
    isLoading: isIsntanceAndTempalteLoading,
    isError: isFlowError,
    refetch: refetchFlowInstance,
  } = useQuery({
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

  const {
    mutateAsync: handleSubmitStatus,
    isPending: isLoadinghandleSubmitStatus,
  } = useMutation({
    mutationKey: ["flowInstance", "status", "fullfillment"],
    mutationFn: async () =>
      flowInstanceApi.submitStatusFulfillment(
        instanceId,
        statuses[currentStatusIndex],
        [selectedAuthorized]
      ),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["instance", instanceId] });
      toast.success(res?.response?.data?.message || "Status berhasil disimpan");
      queryClient.invalidateQueries(["instance", instanceId]);
      refetchFlowInstance();
    },
    onError: (er) => {
      toast.error(er?.response?.data?.message);
    },
  });

  const onPrevReview = () => {
    if (selectedFlowInstances?.length < 1) {
      toast("tidak ada sebelumnya");
    }
    const getCurrentInstanceIdIdx = selectedFlowInstances.findIndex(
      (id) => id === instanceId
    );

    console.log(getCurrentInstanceIdIdx);
    if (getCurrentInstanceIdIdx == 0) {
      return toast("ini adalah index pertama");
    }
    if (getCurrentInstanceIdIdx > 0) {
      const prevInstanceId = selectedFlowInstances[getCurrentInstanceIdIdx - 1];
      navigate(
        `/status/fulfillment/${prevInstanceId}?toReview=${selectedFlowInstances}`
      );
    }
  };

  const onNextReview = () => {
    if (selectedFlowInstances?.length < 1) {
      toast("tidak ada selanjutnya");
    }
    const getCurrentInstanceIdIdx = selectedFlowInstances.findIndex(
      (id) => id === instanceId
    );
    console.log(getCurrentInstanceIdIdx);

    if (getCurrentInstanceIdIdx > selectedFlowInstances.length - 2) {
      toast("ini adalah index terakhir");
    }

    if (getCurrentInstanceIdIdx < selectedFlowInstances.length - 1) {
      const nextInstanceId = selectedFlowInstances[getCurrentInstanceIdIdx + 1];
      navigate(
        `/status/fulfillment/${nextInstanceId}?toReview=${selectedFlowInstances}`
      );
    }
  };

  useEffect(() => {
    if (flowInstanceData?.data?.requestData) {
      setFullRequestData(flowInstanceData.data.requestData);
      setOveralStatus(flowInstanceData.data.overallStatus);
      setInstanceTitle(flowInstanceData.data.instanceTitle);
      setStatuses(
        flowInstanceData.data?.statuses?.map((status, index) => ({
          ...status,
          ...flowInstanceData?.data.flowTemplate?.status[index],
        }))
      );
      setCurrentStatusIndex(flowInstanceData.data.currentStatusIndex);

      if (
        flowInstanceData?.data?.flowTemplate?.status[currentStatusIndex]
          ?.authorized
      ) {
        const isMyTurn = flowInstanceData?.data?.flowTemplate?.status[
          currentStatusIndex
        ].authorized.findIndex((current) => current?._id === userInfo?._id);
        setTimeout(() => {
          if (isMyTurn === -1 && instanceId) {
            toast.error(
              "Status ini telah berlalu, mungkin tahap telah didelegasikan kepada orang lain"
            );
            setTimeout(() => {
              navigate(`/status/isOnlyPreview/${instanceId}`);
            }, 300);
          }
        }, 0);
      }
    }
  }, [
    flowInstanceData?.data?.requestData,
    setRequestData,
    flowInstanceData?.data?.flowTemplate?.status[currentStatusIndex]
      ?.authorized,
  ]);

  let flowTemplate = flowInstanceData?.data.flowTemplate;

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "ArrowRight" && nextButtonRef.current) {
        nextButtonRef.current.click();
      }
      if (e.key === "ArrowLeft" && prevButtonRef.current) {
        prevButtonRef.current.click();
      }
    }

    if (selectedFlowInstances?.length > 1) {
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedFlowInstances]); // <-- penting!

  if (isIsntanceAndTempalteLoading) {
    return <LoadingLebay />;
  }

  if (isFlowError) {
    return (
      <div className="text-center py-10 text-red-500">
        Terjadi kesalahan saat memuat data.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen backdrop ">
      {/* Navigasi kanan kiri */}

      {selectedFlowInstances?.length > 1 && (
        <>
          {/* Previous Button */}
          <div className="group inline-block fixed left-0 bottom-96 z-10">
            {/* BUTTON */}
            <button
              ref={prevButtonRef}
              onClick={onPrevReview}
              className="flex items-center gap-3 md:w-44 p-3 rounded-xl
                 bg-blue-600 text-white shadow-md
                 hover:bg-blue-700 active:scale-95 transition-all
                 max-md:right-[-20px]  justify-end"
              title="Next"
            >
              <span className="max-md:hidden flex-wrap">Sebelumnya</span>
              <ArrowLeft className="inline ml-1" />
            </button>

            {/* TOOLTIP */}
            <div
              className="absolute right-0 top-full mt-2 w-max
                 opacity-0 group-hover:opacity-100
                 pointer-events-none
                 bg-gray-800 text-white text-xs
                 py-2 px-3 rounded-lg shadow-xl
                 transition-opacity duration-300"
            >
              Anda bisa menggunakan tombol panah kiri juga ←
            </div>
          </div>

          {/* Next Button */}
          <div className="group inline-block fixed right-0 bottom-96 z-10">
            {/* BUTTON */}
            <button
              ref={nextButtonRef}
              onClick={onNextReview}
              className="flex items-center gap-3 md:w-44 p-3 rounded-xl
                 bg-blue-600 text-white shadow-md
                 hover:bg-blue-700 active:scale-95 transition-all
                 max-md:right-[-20px]"
              title="Next"
            >
              <ArrowRight className="inline ml-1" />
              <span className="max-md:hidden flex-wrap">Selanjutnya</span>
            </button>

            {/* TOOLTIP */}
            <div
              className="absolute right-0 top-full mt-2 w-max
                 opacity-0 group-hover:opacity-100
                 pointer-events-none
                 bg-gray-800 text-white text-xs
                 py-2 px-3 rounded-lg shadow-xl
                 transition-opacity duration-300"
            >
              Anda bisa menggunakan tombol panah kanan juga →
            </div>
          </div>
        </>
      )}

      {/* Konten Utama yang Bisa di-Scroll */}
      <div className="flex-1  overflow-y-auto px-2 pb-44 pt-2 custom-scrollbar">
        {/* Added custom-scrollbar class */}
        <div className="mx-auto max-w-4xl space-y-4">
          {/* Informasi SIstem */}
          <InformasiSistem
            flowInstanceData={flowInstanceData}
            key={"statusFullfilmentPage"}
            flowData={flowTemplate}
          />

          {/* PreviewFlow Component */}
          <div className="">
            <PreviewFlow
              isForApproval={true}
              isForRequest={false}
              isOnlyPreview={false}
              jsonFlow={flowTemplate}
              refetchFlowInstance={refetchFlowInstance}
              baseProps={baseProps}
              setBaseProps={setBaseProps}
              key={"approval"}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      {flowInstanceData?.data.overallStatus !== "completed" && (
        <div className="w-full">
          <ApprovalButton
            isLoading
            handleSubmitStatus={handleSubmitStatus}
            isOnlyPreview={false}
            isLoadinghandleSubmitStatus={isLoadinghandleSubmitStatus}
            baseProps={baseProps}
            key={"approval-button"}
          />
        </div>
      )}
    </div>
  );
}
