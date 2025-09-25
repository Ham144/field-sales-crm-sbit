import OverdueApi from "@/api/OverdueApi";
import OverdueSideBarMenu from "@/components/OverdueSideBarMenu";
import MonthPicker from "@/components/ui/monthpicker";
import { useMutation, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

const OverdueDownloader = () => {
  const [selectedMonth, setSelectedMonth] = useState();
  const [includeCustomerDetail, setIncludeCustomerDetail] = useState(true);
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  // Get available months
  const { data: availableMonths, isLoading: isLoadingMonths } = useQuery({
    queryKey: ["availableMonths"],
    queryFn: async () => {
      const response = await OverdueApi.getAvailableMonths();
      return response.data;
    },
  });

  // Auto-select bulan terbaru yang tersedia data
  useEffect(() => {
    if (
      availableMonths?.data &&
      availableMonths.data.length > 0 &&
      !selectedMonth
    ) {
      const latestMonth = availableMonths.data[0];
      const monthDate = new Date(latestMonth.year, latestMonth.month - 1);
      setSelectedMonth(monthDate);
    }
  }, [availableMonths, selectedMonth]);

  const { mutateAsync: handleDownloadByMonth, isPending: isDownloading } =
    useMutation({
      mutationKey: ["downloadOverdue"],
      mutationFn: async () =>
        await OverdueApi.downloadCsv({
          selectedMonth,
          includeCustomerDetail,
        }),
      onSuccess: (data) => {
        const url = window.URL.createObjectURL(new Blob([data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "overdue.csv");
        document.body.appendChild(link);
        link.click();
        toast.success("Download berhasil!");
      },
      onError: (err) => {
        toast.error(err?.response?.data?.message || "Gagal download data");
      },
    });

  return (
    <OverdueSideBarMenu>
      <div className="max-w-7xl mx-auto p-6 space-y-6 flex flex-col">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between gap-4 items-center">
          <h2 className="text-3xl font-bold text-primary-content">
            Overdue Downloader
          </h2>
        </div>

        {/* Info bulan yang tersedia */}
        {availableMonths && (
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-blue-800 mb-2">
              Bulan yang tersedia data:
            </h3>
            <div className="flex flex-wrap gap-2">
              {availableMonths.data?.map((month, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                >
                  {month.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Warning jika bulan yang dipilih tidak ada data */}
        {selectedMonth && availableMonths && (
          <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
            <p className="text-yellow-800">
              <strong>Note:</strong> (Cara mendownload) jika ingin mendownload
              (Bulan yang tersedia data) pada bulan 7 maka pilih bulan 8.
            </p>
          </div>
        )}

        <div className="flex max-md:flex-col gap-4 items-center">
          {/* Month Picker custom */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMonthPicker(!showMonthPicker)}
              className="w-72 flex items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-2 text-left shadow-sm hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <span className="flex items-center gap-2 text-gray-800">
                <CalendarIcon className="h-5 w-5 text-gray-500" />
                {selectedMonth ? (
                  format(selectedMonth, "MMM yyyy")
                ) : (
                  <span className="text-gray-400">Pilih bulan</span>
                )}
              </span>
            </button>
            {showMonthPicker && (
              <div className="absolute mt-2 z-20 bg-white shadow-lg rounded-xl border border-gray-200">
                <MonthPicker
                  onMonthSelect={setSelectedMonth}
                  selectedMonth={selectedMonth}
                />
              </div>
            )}
          </div>

          {/* Checkbox include customer detail */}
          <div className="flex items-center gap-2 p-3 border-2 border-dashed border-blue-300 rounded-lg">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                onChange={() =>
                  setIncludeCustomerDetail(!includeCustomerDetail)
                }
                checked={includeCustomerDetail}
                type="checkbox"
                className="checkbox checkbox-primary"
              />
              <span className="text-blue-600 font-medium">
                Include Customer Detail
              </span>
            </label>
          </div>
        </div>

        {/* Download button */}
        <button
          disabled={isDownloading || !selectedMonth}
          onClick={handleDownloadByMonth}
          className="btn bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-6 py-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isDownloading ? "Downloading..." : "Start Collect and Download"}
        </button>
      </div>
    </OverdueSideBarMenu>
  );
};

export default OverdueDownloader;
