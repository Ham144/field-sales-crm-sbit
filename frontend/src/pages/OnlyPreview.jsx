import flowInstanceApi from "@/api/flowInstanceApi";
import PreviewFlow from "@/components/PreviewFlow";
import { useResponseCollector } from "@/store";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Save, Trash, ChevronUp, ChevronDown } from "lucide-react";
import InformasiSistem from "@/components/InformasiSistem";

export default function OnlyPreview() {
  const { instanceId } = useParams();

  const {
    setRequestData,
    setFullRequestData,
    setOveralStatus,
    setInstanceTitle,
    setStatuses,
    setCurrentStatusIndex,
    statuses,
    currentStatusIndex,
  } = useResponseCollector();

  const {
    data: flowInstanceData,
    isLoading: isIsntanceAndTempalteLoading,
    isError: isFlowError,
  } = useQuery({
    queryKey: ["instance", instanceId],
    queryFn: () => flowInstanceApi.getFlowInstanceById(instanceId),
    enabled: !!instanceId,
  });
  useEffect(() => {
    if (flowInstanceData?.data?.requestData) {
      setFullRequestData(flowInstanceData.data.requestData);
      setOveralStatus(flowInstanceData.data.overallStatus);
      setInstanceTitle(flowInstanceData.data.instanceTitle);
      setStatuses(
        flowInstanceData.data.statuses.map((status, index) => ({
          ...status,
          ...flowInstanceData?.data.flowTemplate?.status[index],
        }))
      );
      setCurrentStatusIndex(flowInstanceData.data.currentStatusIndex);
    }
  }, [flowInstanceData?.data?.requestData, setRequestData]);

  let flowTemplate = flowInstanceData?.data.flowTemplate;

  const [openSystemInfo, setOpenSystemInfo] = useState(true);
  if (isIsntanceAndTempalteLoading) {
    return (
      <div className="min-h-screen mx-auto flex justify-center items-center ">
        <span className="loading loading-ring loading-lg"></span>
      </div>
    );
  }

  if (isFlowError) {
    return (
      <div className="text-center py-10 text-red-500">
        Terjadi kesalahan saat memuat data.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900">
      {/* HEADER (Selalu Tampak) */}
      <div className="sticky top-0 z-20 bg-white dark:bg-gray-800 p-2 sm:p-3 shadow-md border-b border-gray-200 dark:border-gray-700 backdrop-blur-md bg-opacity-50 dark:bg-opacity-50 rounded-md">
        <h2>Preview Only Mode (Read Only)</h2>
      </div>

      {/* Konten Utama yang Bisa di-Scroll */}
      <div className="flex-1  overflow-y-auto px-2 pb-36 pt-2 custom-scrollbar">
        {" "}
        {/* Added custom-scrollbar class */}
        <div className="mx-auto max-w-4xl space-y-4">
          {/* Informasi Sistem */}
          <InformasiSistem
            flowInstanceData={flowInstanceData}
            key={"previewOnly"}
            flowData={flowTemplate}
          />

          {/* PreviewFlow only */}
          <div className="">
            <PreviewFlow
              isForApproval={false}
              isForRequest={false}
              isOnlyPreview={true}
              jsonFlow={flowTemplate}
              baseProps={{ disabled: true }}
              key={"only-preview"}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
