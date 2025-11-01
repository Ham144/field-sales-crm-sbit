import { IconReload } from "@tabler/icons-react";
import { DeleteIcon } from "lucide-react";
import React, { useEffect } from "react";
import { Toaster } from "sonner";

const BulkPaste = ({
  isPendingSubmitingData,
  handleSubmitData,
  setParsed,
  parsed,
  isFirstRowInclude,
  setIsFirstRowInclude,
  mapping,
  setMapping,
  infos,
}) => {
  const [raw, setRaw] = React.useState("");

  function parsingNow() {
    if (!raw) return;
    raw.split("\n").map((row) => row.split("\t"));
    setParsed(raw.split("\n").map((row) => row.split("\t")));
  }

  useEffect(() => {
    if (raw?.length) {
      parsingNow();
    }
  }, [raw]);

  return (
    <dialog id="bulk_paste" className="modal">
      <Toaster />
      <div className="modal-box max-w-4xl p-6">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">
            Bulk Import Data
          </h3>
          <p className="text-gray-600">
            Import data customer secara massal dari spreadsheet
          </p>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="font-medium text-blue-800 mb-1">Cara Penggunaan:</p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Copy data dari spreadsheet (Excel/Google Sheets)</li>
                <li>
                  • Paste ke textarea di bawah (deteksi tab sebagai pemisah
                  kolom)
                </li>
                <li>• Map kolom dengan dropdown yang tersedia</li>
                {infos?.length > 0 && infos?.map((info) => <li>• {info}</li>)}
              </ul>
            </div>
          </div>
        </div>

        {/* Textarea Input */}
        <div className="mb-6">
          <div className="flex justify-between">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Paste Data CSV/TSV
            </label>
            <button
              type="button"
              className="p-1 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-full"
              onClick={() => {
                setParsed([]);
                setRaw("");
              }}
            >
              <DeleteIcon />
            </button>
          </div>

          <textarea
            className="w-full h-32 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm placeholder-gray-400 resize-none"
            value={raw}
            placeholder={`Contoh format:
      xxxx  xxxxx  xxxxx  xxxxx
      xxxx  xxxxx  xxxxx  xxxxx
      xxxx  xxxxx  xxxxx  xxxxx
      xxxx  xxxxx  xxxxx  xxxxx
      xxxx  xxxxx  xxxxx  xxxxx
      xxx  xxxxx  xxxxx  xxxxx`}
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (!raw) {
                setParsed([]);
                return;
              }
              // parsing paste (TSV)
              setRaw(raw);
            }}
          ></textarea>
          <button
            className="
            mt-2 text-sm font-medium text-blue-600 hover:bg-slate-50 radio-md w-full py-2"
            onClick={parsingNow}
          >
            Reparse
          </button>
        </div>

        {/* Column Mapping */}
        {parsed && parsed.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-5 mb-6">
            <h4 className="font-semibold text-gray-800 mb-4">Pemetaan Kolom</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.keys(mapping).map((key) => (
                <div key={key} className="form-control">
                  <label className="label">
                    <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      {key}
                    </span>
                  </label>
                  <select
                    className="select select-bordered w-full bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                    value={mapping[key] || ""}
                    onChange={(e) =>
                      setMapping((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                  >
                    <option value="">-- Pilih kolom --</option>
                    {parsed[0].map((header, index) => (
                      <option key={index} value={index}>
                        {header || `Kolom ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Options */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              onChange={() => setIsFirstRowInclude((prev) => !prev)}
              type="checkbox"
              checked={isFirstRowInclude}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <div>
              <span className="font-medium text-gray-800">
                Abaikan baris pertama
              </span>
              <p className="text-sm text-gray-600 mt-1">
                Centang jika baris pertama berisi header kolom
              </p>
            </div>
          </label>
        </div>

        {/* Preview Table */}
        {parsed && parsed.length > 1 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-gray-800">Preview Data</h4>
              <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                {parsed.slice(isFirstRowInclude ? 1 : 0).length} records
              </span>
            </div>
            <div className="overflow-x-auto border border-gray-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {Object.keys(mapping).map((key) => (
                      <th className="px-4 py-3 text-left font-semibold text-gray-700 border-b">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {parsed.slice(isFirstRowInclude ? 1 : 0).map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      {Object.keys(mapping).map((key, _) => (
                        <td className="px-4 py-2 border-b">
                          {row[mapping[key]]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-end pt-4 border-t border-gray-200">
          <button
            onClick={() => {
              setParsed([]);
              document.getElementById("bulk_paste").close();
            }}
            type="button"
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
          >
            Batal
          </button>
          <button
            disabled={isPendingSubmitingData || !parsed || parsed.length === 0}
            onClick={handleSubmitData}
            type="button"
            className={`px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2 ${
              isPendingSubmitingData || !parsed || parsed.length === 0
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 text-white"
            }`}
          >
            {isPendingSubmitingData ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Memproses...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
                Upload Data
              </>
            )}
          </button>
        </div>
      </div>

      {/* Modal Backdrop */}
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  );
};

export default BulkPaste;
