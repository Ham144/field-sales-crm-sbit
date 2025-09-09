import React, { useState } from "react";
import { renderHelpText } from "./PreviewFlow";
import {
  ClockArrowDownIcon,
  ClockArrowUpIcon,
  QrCode,
  ScanQrCode,
  Search,
  User,
  WarehouseIcon,
} from "lucide-react";
import ModalClockIn from "./ModalClockIn";
import { useResponseCollector } from "@/store";
import toast from "react-hot-toast";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";

//format menyimpan : {
//customer
//coordsClockIn
//coordsClockOut
//timeClockIn
//timeClockOut
//faceClockIn
//faceClockOut
//
//noteClockIn
//noteClockOut
//}
const ClockInClockOut = ({
  input,
  baseProps,
  isRequirementInput,
  inputRefs,
  isOnlyPreview,
}) => {
  const {
    requestData,
    setRequestData,
    currentStatusIndex,
    statuses,
    setRequirement,
  } = useResponseCollector();

  console.log(requestData);

  const [selectedFile, setSelectedFile] = useState(null);

  //filter state
  const [searchKey, setSearchKey] = useState("");

  const { data: customerList, isPending: isPendingCustomerList } = useQuery({
    queryKey: ["customers", searchKey],
    queryFn: async () => {
      const query = new URLSearchParams();
      query.append("searchKey", searchKey);
      query.append("skip", 0);
      query.append("limit", 5);

      const res = await axiosInstance.get("/api/customer/list", {
        params: query,
      });
      return res.data;
    },
    enabled: !!searchKey,
  });

  const checkIsCustomerSelected = (input) => {
    if (isRequirementInput) {
      return statuses[currentStatusIndex]?.requirementsData[input._id]
        ?.customer;
    } else {
      return requestData[input._id]?.customer;
    }
  };

  const checkIsCoordsClockInFilled = (input) => {
    if (isRequirementInput) {
      return statuses[currentStatusIndex]?.requirementsData[input._id]
        ?.coordsClockIn;
    } else {
      return requestData[input._id]?.coordsClockIn;
    }
  };

  const checkIsCoordsClockOutFilled = (input) => {
    if (isRequirementInput) {
      return statuses[currentStatusIndex]?.requirementsData[input._id]
        ?.coordsClockOut;
    } else {
      return requestData[input._id]?.coordsClockOut;
    }
  };

  return (
    <div
      ref={(el) => (inputRefs.current[input._id] = el)}
      id={input._id}
      className="space-y-2"
    >
      {renderHelpText(input)}
      <div className="flex flex-col gap-6 p-6 bg-gradient-to-br from-slate-50 to-blue-50 rounded-2xl shadow-lg max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* QR Code Scanner Section */}
          <div className="bg-white p-6 rounded-xl shadow-md border border-blue-100 transition-all duration-300 hover:shadow-lg">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-blue-100 rounded-lg">
                <QrCode className="text-blue-600" size={24} />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Scan QR Code
              </h3>
            </div>

            <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-blue-200 rounded-lg bg-blue-50 cursor-pointer transition-all hover:bg-blue-100">
              <div className="relative w-48 h-48 bg-black rounded-lg overflow-hidden mb-4">
                {/* Simulasi kamera scanning */}
                <div className="absolute inset-0 bg-blue-900 opacity-20"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-40 h-40 border-2 border-blue-400 border-dashed rounded"></div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-ping w-32 h-1 bg-blue-400 absolute"></div>
                </div>
                <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-blue-400"></div>
                <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-blue-400"></div>
                <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-blue-400"></div>
                <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-blue-400"></div>
              </div>

              <p className="text-blue-600 font-medium text-center">
                Arahkan kamera ke QR Code
              </p>
              <p className="text-sm text-gray-500 mt-2 text-center">
                Pindai kode QR secara langsung dari perangkat Anda
              </p>

              <button className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg flex items-center gap-2 hover:bg-blue-600 transition-colors">
                <QrCode size={18} />
                Buka Kamera
              </button>
            </div>
          </div>

          {/* Manual Search Section */}
          <div className="bg-white p-6 rounded-xl shadow-md border border-purple-100 transition-all duration-300 hover:shadow-lg">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Search className="text-purple-600" size={24} />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Cari Manual
              </h3>
            </div>

            <div className="relative mb-4">
              <Search
                className="absolute left-3 top-3.5 text-gray-400"
                size={20}
              />
              <input
                type="text"
                onChange={(e) => setSearchKey(e.target.value)}
                value={searchKey}
                placeholder="Cari berdasarkan nama, email, atau telepon"
                className="pl-10 pr-4 py-3 w-full border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-300 focus:border-purple-400 transition-colors"
              />
            </div>

            {/* Results Section */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              {isPendingCustomerList ? (
                <div className="flex flex-col items-center justify-center p-10">
                  Cari Customer
                </div>
              ) : customerList?.data && customerList.data.length > 0 ? (
                <div className="p-5">
                  <div className="grid gap-3">
                    {customerList.data.map((customer) => (
                      <div
                        key={customer._id}
                        className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-blue-50 transition-colors cursor-pointer"
                        onClick={() => {
                          if (isRequirementInput) {
                            const updateRequirement = {
                              ...(statuses[currentStatusIndex].requirementsData[
                                input._id
                              ] || {}),
                              customer: { ...customer },
                            };
                            setRequirement(
                              currentStatusIndex,
                              input._id,
                              updateRequirement
                            );
                          } else {
                            const updateInput = {
                              ...(requestData[input._id] || {}), // aman kalau belum ada
                              customer: { ...customer },
                            };
                            setRequestData(input._id, updateInput);
                          }

                          setSearchKey("");
                        }}
                      >
                        <div className="flex items-center">
                          <div className="mr-4 bg-blue-100 p-3 rounded-full">
                            <WarehouseIcon
                              className="text-blue-600"
                              size={20}
                            />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-light text-gray-900">
                              {customer.Name}
                            </h4>
                          </div>
                        </div>
                        <span>{customer.No}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : searchKey ? (
                <div className="flex flex-col items-center justify-center p-10 text-gray-500">
                  <Search size={48} className="opacity-30 mb-3" />
                  <p>Tidak ada hasil untuk "{searchKey}"</p>
                  <p className="text-sm mt-2">
                    Coba dengan kata kunci yang berbeda
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-10 text-gray-400">
                  <div className="bg-blue-50 p-4 rounded-full mb-4">
                    <Search size={36} className="text-blue-300" />
                  </div>
                  <p>Gunakan pemindaian QR atau kolom pencarian</p>
                  <p className="text-sm mt-2">Untuk menemukan data customer</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Preview Selected Customer */}
      {(isRequirementInput
        ? statuses[currentStatusIndex]?.requirementsData[input._id]?.customer
        : requestData[input._id]?.customer) && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-xl shadow-md border border-blue-200 mt-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-blue-600"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-800">
              Preview Customer
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-blue-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span className="text-sm font-medium text-gray-500">
                  Customer No
                </span>
              </div>
              <p className="text-lg font-semibold text-blue-700">
                {isRequirementInput
                  ? statuses[currentStatusIndex]?.requirementsData[input._id]
                      ?.customer?.No || "N/A"
                  : requestData[input._id]?.customer?.No || "N/A"}
              </p>
            </div>

            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-blue-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span className="text-sm font-medium text-gray-500">
                  Customer Name
                </span>
              </div>
              <p className="text-lg font-semibold text-blue-700">
                {isRequirementInput
                  ? statuses[currentStatusIndex]?.requirementsData[input._id]
                      ?.customer?.Name || "N/A"
                  : requestData[input._id]?.customer?.Name || "N/A"}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="form-control">
          <label className="label">
            <span className="label-text">Jam Masuk</span>
          </label>
          <button
            {...baseProps}
            className="btn btn-primary  text-primary-content gap-2"
            onClick={() => {
              if (!checkIsCustomerSelected(input)) {
                return toast.error(
                  "Customer Diperlukan untuk refrensi koordinat"
                );
              } else {
                if (checkIsCoordsClockInFilled(input)) {
                  const confirm = window.confirm(
                    "Anda telah melakukan clock-in, clock in ulang dengan waktu baru? "
                  );
                  if (confirm) {
                    document.getElementById("modalClockIn").showModal();
                  }
                } else {
                  document.getElementById("modalClockIn").showModal();
                }
              }
            }}
          >
            <ClockArrowUpIcon />
            Clock-In
          </button>
        </div>
        <div className="form-control">
          <label className="label">
            <span className="label-text">Jam Keluar</span>
          </label>
          <button
            {...baseProps}
            className="btn btn-primary  text-primary-content"
            onClick={() => {
              if (checkIsCoordsClockOutFilled(input)) {
                const confirm = window.confirm(
                  "Anda telah melakukan clock-out, clock out ulang dengan waktu baru? "
                );
                if (confirm) {
                  document.getElementById("modalClockOut").showModal();
                }
              } else {
                document.getElementById("modalClockOut").showModal();
              }
            }}
          >
            <ClockArrowDownIcon />
            Clock-Out
          </button>
        </div>
      </div>
      <ModalClockIn
        key={"modalClockIn"}
        baseProps={baseProps}
        input={input}
        isRequirementInput={isRequirementInput}
      />
    </div>
  );
};

export default ClockInClockOut;
