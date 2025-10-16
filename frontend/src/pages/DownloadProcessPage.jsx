import React, { useState } from "react";
import { DatePicker, Button } from "antd";
import "antd/dist/reset.css"; // import global once di app kamu
import { useMutation, useQuery } from "@tanstack/react-query";
import flowInstanceApi from "@/api/flowInstanceApi";
import { toast } from "sonner";
import flowApi from "@/api/flowApi";

const DownloadProcessPage = () => {
  const [month, setMonth] = useState(null); // dayjs object atau null
  const [simpleMode, setSimpleMode] = useState(true); //false

  const [selectedFlowTemplateId, setSelectedFlowTemplateId] = useState(null);

  const { data: flowDataList } = useQuery({
    queryKey: ["flows"],
    queryFn: async () => await flowApi.getAllFlowNameAndDescForRequest(),
    enabled: !!simpleMode,
  });

  const { mutateAsync: handleDownloadSimpleMode } = useMutation({
    mutationKey: ["download"],
    mutationFn: async () =>
      await flowInstanceApi.downloadFlowInstanceByMonth(
        month.format("YYYY-MM")
      ),
    onSuccess: (res) => {
      toast.success(res.response.data.message || "Berhasil mengunduh");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "Gagal mengunduh");
    },
  });

  const { mutateAsync: handleDownloadDetailMode } = useMutation({
    mutationKey: ["download"],
    mutationFn: async () =>
      await flowInstanceApi.downloadFlowInstanceDetail({
        flowTemplateId: selectedFlowTemplateId,
        month: month.format("YYYY-MM"),
      }),
    onSuccess: (res) => {
      toast.success(res?.response?.data?.message || "Berhasil mengunduh");
      toast.success("Berhasil mengunduh");
    },
    onError: (res) => {
      console.log(res);
      if (res.status === 421) {
        toast.error("Tidak ada data dengan konfigurasi ini");
        return;
      }
      //tidak bisa diambil message nya karena returntype blob
      toast.error("Gagal mengunduh penyebab tidak diketahui");
    },
  });

  const { mutateAsync: handleDownloadDetailModeTableColumn } = useMutation({
    mutationKey: ["download"],
    mutationFn: async () =>
      await flowInstanceApi.downloadFlowInstanceDetailTableColum({
        flowTemplateId: selectedFlowTemplateId,
        month: month.format("YYYY-MM"),
      }),
    onSuccess: (res) => {
      toast.success(res?.response?.data?.message || "Berhasil mengunduh");
      toast.success("Berhasil mengunduh");
    },
    onError: (res) => {
      console.log(res);
      if (res.status === 421) {
        toast.error("Tidak ada data dengan konfigurasi ini");
        return;
      }
      //tidak bisa diambil message nya karena returntype blob
      toast.error("Gagal mengunduh penyebab tidak diketahui");
    },
  });

  const onChange = (value, dateString) => {
    // value = dayjs object (atau null), dateString = formatted string
    setMonth(value);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-1">
              Download History
            </h2>
            <p className="text-gray-600 text-sm">Export data dan laporan</p>
          </div>

          {/* Filters */}
          <div className="space-y-4 mb-6">
            <DatePicker
              picker="month"
              onChange={onChange}
              value={month}
              allowClear
              placeholder="Pilih Bulan"
              className="w-full h-10"
            />

            <select
              className="w-full h-10 border border-gray-300 rounded-lg px-3 bg-white"
              value={selectedFlowTemplateId}
              onChange={(e) => setSelectedFlowTemplateId(e.target.value)}
            >
              <option value="">Pilih Flow Template</option>
              {flowDataList?.data?.map((flow) => (
                <option key={flow._id} value={flow._id}>
                  {flow.title}
                </option>
              ))}
            </select>
          </div>

          {/* Download Options */}
          <div className="space-y-2">
            <button
              onClick={handleDownloadSimpleMode}
              className="w-full bg-blue-500 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-blue-600 transition-colors"
            >
              Download Simple
            </button>

            <button
              disabled={!selectedFlowTemplateId}
              onClick={handleDownloadDetailMode}
              className={`w-full py-2.5 px-4 rounded-lg font-medium transition-colors ${
                !selectedFlowTemplateId
                  ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                  : "bg-green-500 text-white hover:bg-green-600"
              }`}
            >
              Download Detail (Merge)
            </button>

            <button
              disabled={!selectedFlowTemplateId}
              onClick={handleDownloadDetailModeTableColumn}
              className={`w-full py-2.5 px-4 rounded-lg font-medium transition-colors ${
                !selectedFlowTemplateId
                  ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                  : "bg-purple-500 text-white hover:bg-purple-600"
              }`}
            >
              Download Detail (Table)
            </button>
          </div>

          {/* Selection Info */}
          {month && (
            <div className="mt-4 p-3 bg-gray-100 rounded-lg">
              <p className="text-sm text-gray-700 text-center">
                Selected:{" "}
                <span className="font-semibold">
                  {month.format("MMM YYYY")}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DownloadProcessPage;
