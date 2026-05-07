import { getAllAccount } from "@/api/authApi";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import ModalCreateSourceData from "./ModalCreateSourceData";
import InputItem from "./InputItem";
import {
  AlignLeft,
  Heading,
  Info,
  Trash,
  ArrowUpFromLine,
  ArrowDownFromLine,
  Globe,
  Building,
  BookHeart,
  Search,
  Copy,
  Handshake,
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useEditor } from "../store";
import vendorApi from "@/api/vendorApi";

export default function FlowEditing() {
  const { setCurrentEditingInputID, flow, setFlow } = useEditor();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: userList } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await getAllAccount();
      return res;
    },
  });

  const { data: vendors } = useQuery({
    queryKey: ["vendors", flow.mode],
    queryFn: vendorApi.getAllvendor,
    enabled: flow.mode == "vendor",
  });

  const handleAddStatus = () => {
    const newStatus = {
      title: "",
      desc: "",
      authorized: [],
      requirements: [],
      isPrivateAuthorized: false,
      privateAuthorizedUser: [],
      uuid: uuidv4(),
    };
    setFlow((prev) => ({ ...prev, status: [...prev?.status, newStatus] }));
  };

  const handleStatusChange = (index, field, value) => {
    const newStatusList = [...flow.status];
    newStatusList[index][field] = value;
    setFlow({ ...flow, status: newStatusList });
  };

  const handleAddRequirement = (statusIndex) => {
    const newRequirement = {
      _id: uuidv4(),
      title: "",
      help: "",
      tipe: "text",
      sourceData: null,
      isNullable: false,
      uuid: uuidv4(),
    };
    const newStatusList = [...flow.status];
    newStatusList[statusIndex]?.requirements.push(newRequirement);
    setFlow({ ...flow, status: newStatusList });
  };

  const handleAddAuthorizedUser = (statusIndex, userId) => {
    setFlow((prev) => {
      const updatedStatus = prev.status?.map((stat, i) => {
        if (i !== statusIndex) return stat;

        // Tambahkan userId ke array authorized jika belum ada
        const updatedAuthorized = stat.authorized.includes(userId)
          ? stat.authorized
          : [...stat.authorized, userId];

        return {
          ...stat,
          authorized: updatedAuthorized,
          authorizedSearch: "",
        };
      });

      return { ...prev, status: updatedStatus };
    });
  };

  const handleRemoveAuthorizedUser = (statusIndex, userId) => {
    const newStatusList = [...flow.status];
    newStatusList[statusIndex].authorized = newStatusList[
      statusIndex
    ].authorized.filter((id) => id !== userId);
    setFlow({ ...flow, status: newStatusList });
  };

  function updateInputRequest(index, newInput) {
    if (newInput.tipe == "helper") {
      newInput.isNullable = true;
    }
    setFlow((prevFlow) => {
      const updatedRequests = [...prevFlow.request];
      updatedRequests[index] = newInput;
      return {
        ...prevFlow,
        request: updatedRequests,
      };
    });
  }

  function addNewInputRequest() {
    setFlow((prevFlow) => ({
      ...prevFlow,
      request: [
        ...prevFlow?.request,
        {
          _id: uuidv4(),
          title: "",
          tipe: "text",
          sourceData: null,
          isNullable: false,
        },
      ],
    }));
  }

  const updateRequirement = (statusIndex, reqIndex, newReq) => {
    if (newReq.tipe == "helper") {
      newReq.isNullable = true;
    }
    setFlow((prev) => {
      const updatedStatuses = [...prev.status];
      const updatedReqs = [...updatedStatuses[statusIndex]?.requirements];
      updatedReqs[reqIndex] = newReq;
      updatedStatuses[statusIndex] = {
        ...updatedStatuses[statusIndex],
        requirements: updatedReqs,
      };
      return { ...prev, status: updatedStatuses };
    });
  };

  const handleMoveStatusUp = (itsCurrentIndex) => {
    if (itsCurrentIndex <= 0) return; // Tidak bisa pindah ke atas jika sudah di atas

    const tempStatusArr = [...flow.status];
    const temp = tempStatusArr[itsCurrentIndex];

    tempStatusArr[itsCurrentIndex] = tempStatusArr[itsCurrentIndex - 1];
    tempStatusArr[itsCurrentIndex - 1] = temp;

    setFlow({ ...flow, status: tempStatusArr });
  };

  const handleMoveStatusDown = (itsCurrentIndex) => {
    if (itsCurrentIndex >= flow.status.length - 1) return; // Tidak bisa pindah ke bawah jika sudah di bawah

    const tempStatusArr = [...flow.status];
    const temp = tempStatusArr[itsCurrentIndex];
    tempStatusArr[itsCurrentIndex] = tempStatusArr[itsCurrentIndex + 1];
    tempStatusArr[itsCurrentIndex + 1] = temp;
    setFlow({ ...flow, status: tempStatusArr });
  };

  const handleMoveRequest = (itsCurrentIndex, direction) => {
    const directionToNum = direction === "UP" ? -1 : 1;
    const newIndex = itsCurrentIndex + directionToNum;

    // Cegah keluar batas array
    if (newIndex < 0 || newIndex >= flow.request.length) return;

    const requestArr = [...flow.request];
    [requestArr[itsCurrentIndex], requestArr[newIndex]] = [
      requestArr[newIndex],
      requestArr[itsCurrentIndex],
    ];

    setFlow({ ...flow, request: requestArr });
  };

  const handleDuplicateStatus = (idx) => {
    const newStatusList = [...flow.status];

    const requirementCopy = newStatusList[idx].requirements?.map((req) => ({
      ...req,
      _id: uuidv4(),
    }));

    const newStatus = {
      _id: uuidv4(),
      title: newStatusList[idx].title,
      desc: newStatusList[idx].desc,
      authorized: newStatusList[idx].authorized,
      requirements: requirementCopy,
    };
    newStatusList.splice(idx + 1, 0, newStatus);
    setFlow({ ...flow, status: newStatusList });
  };

  useEffect(() => {
    function init() {
      setFlow();
      const temporaryFlow = JSON.parse(localStorage.getItem("temporaryFlow"));
      if (temporaryFlow && typeof temporaryFlow === "object") {
        // Normalisasi allowedSpecificUserToRequest ke array string ID
        if (temporaryFlow.allowedSpecificUserToRequest?.length > 0) {
          temporaryFlow.allowedSpecificUserToRequest =
            temporaryFlow.allowedSpecificUserToRequest.map((item) => {
              // Jika item adalah objek, ambil _id-nya
              if (typeof item === "object" && item._id) {
                return item._id.toString();
              }
              // Jika sudah string, kembalikan langsung
              return item.toString();
            });
        }
        setFlow(temporaryFlow);
      }
    }
    init();
  }, []);

  return (
    <div className="space-y-6 flex flex-col overflow-y-auto w-full h-[95vh]  pr-2 overflow-x-hidden">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 space-y-5 transition-all duration-300">
        {/* Bagian Header / Divider yang Dipercantik */}
        <div
          id="properti"
          className="flex items-center justify-center gap-3 text-lg font-semibold text-gray-700 dark:text-gray-300 relative"
        >
          <span className="absolute left-0 right-0 h-px bg-gray-200 dark:bg-gray-700 z-0"></span>
          <span className="bg-white dark:bg-gray-800 px-4 z-10 flex items-center gap-2">
            <Info size={20} className="text-blue-500" /> Properti Alur
          </span>
        </div>

        <div className="space-y-4 w-full">
          <div className="form-control w-full">
            <label htmlFor="flow-title" className="label">
              <span className="label-text text-gray-700 dark:text-gray-300 font-medium flex items-center gap-2">
                <Heading size={18} /> Judul Alur
              </span>
            </label>
            <input
              id="flow-title"
              className="input input-bordered w-full bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              placeholder="misal: Alur Persetujuan Dokumen, Proses Onboarding Karyawan Baru"
              value={flow?.title || ""}
              onChange={(e) => setFlow({ ...flow, title: e.target.value })}
            />
          </div>

          {/* Textarea Deskripsi Alur */}
          <div className="form-control w-full">
            <label htmlFor="flow-description" className="label">
              <span className="label-text text-gray-700 dark:text-gray-300 font-medium flex items-center gap-2">
                <AlignLeft size={18} /> Deskripsi Alur
              </span>
            </label>
            <textarea
              id="flow-description"
              className="textarea textarea-bordered w-full bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 min-h-[90px] resize-y"
              placeholder="Jelaskan tujuan alur ini secara singkat, misal: Alur ini digunakan untuk persetujuan dokumen-dokumen penting sebelum diarsipkan."
              value={flow?.desc || ""}
              onChange={(e) => setFlow({ ...flow, desc: e.target.value })}
              rows="3" // Default rows for better initial height
            />
          </div>

          <div className="space-y-6">
            {/* Mode Selection */}
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  setFlow({
                    ...flow,
                    isAllowanceModeRequest: false,
                    allower: [],
                    allowedSpecificUserToRequest: [],
                    mode: "public",
                  });
                }}
                className={`btn rounded hover:bg-orange-200  ${
                  flow.mode === "public" ? "btn-primary" : ""
                }`}
              >
                <Globe />
                Public Mode
              </button>
              <button
                onClick={() => {
                  setFlow({
                    ...flow,
                    isAllowanceModeRequest: true,
                    allowedSpecificUserToRequest: [],
                    mode: "vendor",
                  });
                }}
                className={`btn text-wrap rounded hover:bg-orange-200  ${
                  flow.mode === "vendor" ? "btn-primary" : ""
                }`}
              >
                <Building />
                Vendor Lock
              </button>
              <button
                onClick={() => {
                  setFlow({
                    ...flow,
                    isAllowanceModeRequest: true,
                    mode: "private",
                  });
                }}
                className={`btn rounded hover:bg-orange-200  ${
                  flow.mode === "private" ? "btn-primary" : ""
                }`}
              >
                <BookHeart />
                Private Mode
              </button>
            </div>

            {/* Private Mode Content */}
            {flow.mode === "private" && (
              <div className="card bg-base-100 shadow-sm">
                <div className="card-body">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold text-lg">
                        Select Specific Users
                      </span>
                    </label>
                    <div className="alert alert-info mb-4">
                      <div>
                        <BookHeart />
                        <span>
                          In private mode, only selected users can view and
                          initiate requests.
                        </span>
                      </div>
                    </div>

                    <div className="relative mb-4">
                      <input
                        type="text"
                        placeholder="Search users..."
                        className="input input-bordered w-full pl-10"
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <div className="max-h-64 overflow-y-auto">
                        {userList?.data
                          ?.filter((user) =>
                            user.username
                              .toLowerCase()
                              .includes(searchTerm.toLowerCase())
                          )
                          ?.map((user, i) => (
                            <label
                              key={i}
                              className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors border-b last:border-b-0"
                            >
                              <div className="flex items-center space-x-3">
                                <div className="avatar placeholder">
                                  <div className="bg-neutral-focus text-neutral-content rounded-full w-8">
                                    <span className="text-xs">
                                      {user.username.charAt(0).toUpperCase()}
                                    </span>
                                  </div>
                                </div>
                                <span className="font-medium">
                                  {user.username}
                                </span>
                              </div>
                              <input
                                type="checkbox"
                                key={user._id}
                                checked={
                                  Array.isArray(
                                    flow?.allowedSpecificUserToRequest
                                  ) &&
                                  flow.allowedSpecificUserToRequest.some(
                                    (item) =>
                                      (typeof item === "object" &&
                                        item?._id?.toString() ===
                                          user._id?.toString()) ||
                                      item?.toString() === user._id?.toString()
                                  )
                                }
                                onChange={() => {
                                  setFlow((prevFlow) => {
                                    const userId = user._id.toString();
                                    const currentList =
                                      prevFlow?.allowedSpecificUserToRequest ||
                                      [];

                                    // Normalisasi array ke string ID untuk perbandingan
                                    const normalizedList = currentList.map(
                                      (item) =>
                                        typeof item === "object" && item?._id
                                          ? item._id.toString()
                                          : item?.toString()
                                    );

                                    const isIncluded =
                                      normalizedList.includes(userId);

                                    return {
                                      ...prevFlow,
                                      allowedSpecificUserToRequest: isIncluded
                                        ? normalizedList.filter(
                                            (id) => id !== userId
                                          )
                                        : [...normalizedList, userId],
                                    };
                                  });
                                }}
                                className="checkbox checkbox-primary"
                              />
                            </label>
                          ))}
                        {userList?.data?.length === 0 && (
                          <div className="text-center p-4 text-gray-500">
                            No users available
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Vendor Mode Content */}
            {flow.mode === "vendor" && (
              <div className="card bg-base-100 shadow-sm">
                <div className="card-body">
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold text-lg">
                        Select vendors
                      </span>
                    </label>
                    <div className="alert alert-info mb-4">
                      <Handshake />
                      <span>
                        Dalam mode vendor, hanya pengguna dari vendor yang
                        dipilih dapat melakukan permintaan.
                      </span>
                    </div>

                    <div className="relative mb-4">
                      <input
                        type="text"
                        placeholder="Cari vendor..."
                        className="input input-bordered w-full pl-10"
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <div className="max-h-64 overflow-y-auto">
                        {vendors
                          ?.filter((dept) =>
                            dept.name
                              .toLowerCase()
                              .includes(searchTerm.toLowerCase())
                          )
                          ?.map((dept) => (
                            <label
                              key={dept._id}
                              className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors border-b last:border-b-0"
                            >
                              <div className="flex items-center space-x-3">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-5 w-5 text-gray-500"
                                  viewBox="0 0 20 20"
                                  fill="currentColor"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                                <span className="font-medium">{dept.name}</span>
                              </div>
                              <input
                                type="checkbox"
                                checked={
                                  Array.isArray(flow.allowedVendorToRequest) &&
                                  flow.allowedVendorToRequest.includes(
                                    dept._id.toString()
                                  )
                                }
                                onChange={() => {
                                  setFlow((prevFlow) => {
                                    const currentVendors = Array.isArray(
                                      prevFlow.allowedVendorToRequest
                                    )
                                      ? prevFlow.allowedVendorToRequest
                                      : [];
                                    const isSelected = currentVendors.includes(
                                      dept._id.toString()
                                    );

                                    return {
                                      ...prevFlow,
                                      allowedVendorToRequest: isSelected
                                        ? currentVendors.filter(
                                            (id) => id !== dept._id.toString()
                                          )
                                        : [
                                            ...currentVendors,
                                            dept._id.toString(),
                                          ],
                                    };
                                  });
                                }}
                                className="checkbox checkbox-primary"
                              />
                            </label>
                          ))}
                        {vendors?.data?.length === 0 && (
                          <div className="text-center p-4 text-gray-500">
                            No vendors available
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="form-control">
            <label className="cursor-pointer flex flex-col lg:flex-row lg:items-start gap-4 p-6 bg-gradient-to-br from-white to-purple-50 rounded-2xl border border-purple-100 hover:border-purple-200 transition-all duration-300 shadow-sm hover:shadow-md">
              {/* Checkbox Section */}
              <div className="flex items-center justify-center lg:justify-start">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={flow?.noApprovalNeeded}
                    className="w-6 h-6 text-purple-600 bg-white border-2 border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-white transition-all duration-200 cursor-pointer checked:border-purple-600"
                    onChange={() => {
                      setFlow((prevFlow) => ({
                        ...prevFlow,
                        noApprovalNeeded: !prevFlow.noApprovalNeeded,
                      }));
                    }} // Add your handler here
                  />
                </div>
              </div>

              {/* Content Section */}
              <div className="flex-1 text-center lg:text-left">
                <div className="flex items-center justify-center lg:justify-start gap-2 mb-2">
                  <span className="text-lg font-semibold text-purple-900">
                    Auto Completion
                  </span>
                  <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full border border-purple-200">
                    noApprovalNeeded
                  </span>
                </div>
                <p className="text-purple-700/80 leading-relaxed">
                  Jika diaktifkan, hasil request{" "}
                  <span className="font-medium text-purple-900">
                    overallStatus
                  </span>{" "}
                  untuk flow ini akan otomatis{" "}
                  <span className="font-medium text-purple-900">completed</span>{" "}
                  tanpa memerlukan approval tambahan
                </p>
              </div>

              {/* Status Indicator */}
              <div className="flex justify-center lg:justify-end">
                <div className="inline-flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-green-700">
                    Aktif
                  </span>
                </div>
              </div>
            </label>
          </div>
          <div className="form-control">
            <label className="cursor-pointer flex flex-col lg:flex-row lg:items-start gap-4 p-6 bg-gradient-to-br from-white to-blue-50 rounded-2xl border border-blue-100 hover:border-blue-200 transition-all duration-300 shadow-sm hover:shadow-md">
              {/* Checkbox Section */}
              <div className="flex items-center justify-center lg:justify-start">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={flow?.isClockOutRequired !== false} // default to true if undefined
                    className="w-6 h-6 text-blue-600 bg-white border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white transition-all duration-200 cursor-pointer checked:border-blue-600"
                    onChange={() => {
                      setFlow((prevFlow) => ({
                        ...prevFlow,
                        isClockOutRequired:
                          prevFlow.isClockOutRequired === false ? true : false,
                      }));
                    }}
                  />
                </div>
              </div>

              {/* Content Section */}
              <div className="flex-1 text-center lg:text-left">
                <div className="flex items-center justify-center lg:justify-start gap-2 mb-2">
                  <span className="text-lg font-semibold text-blue-900">
                    Clock Out Required
                  </span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full border border-blue-200">
                    isClockOutRequired
                  </span>
                </div>
                <p className="text-blue-700/80 leading-relaxed">
                  Jika diaktifkan, user{" "}
                  <span className="font-medium text-blue-900">wajib</span> melakukan
                  Clock Out (Ambil Foto & Lokasi) sebelum dapat menyelesaikan e-form ini.
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="divider text-primary-content">Flow Request</div>
      {/* REQUEST */}
      <div className="flex flex-col gap-3 ">
        {flow.request?.map((input, requestIdx) => (
          <div
            id={input._id}
            onClick={() => setCurrentEditingInputID(input._id)}
          >
            <InputItem
              key={input._id}
              index={requestIdx}
              input={input}
              onChange={(newInput) => {
                updateInputRequest(requestIdx, newInput);
              }}
              setSourceData={() => {}}
              deleteInput={() => {
                setFlow((prevFlow) => {
                  if (!prevFlow.request) return prevFlow;
                  const updatedRequests = [...prevFlow.request];
                  updatedRequests.splice(requestIdx, 1);
                  return {
                    ...prevFlow,
                    request: updatedRequests,
                  };
                });
              }}
              handleMoveRequest={handleMoveRequest}
              isForRequest={true}
              onFocusPreviousStatus={() => {}}
            />
          </div>
        ))}
      </div>
      <button
        onClick={addNewInputRequest}
        className="btn rounded-lg btn-sm mx-auto w-full  my-3"
      >
        + Tambah Input
      </button>
      <div className="divider text-primary-content">Flow Status</div>
      <div className="flex flex-col gap-2 p-6 bg-gradient-to-r bg-indigo-300 rounded-md unded-lg">
        {flow.status?.map((stat, i) => (
          <div
            id={stat?._id}
            key={stat?._id || i}
            className="border  p-4 mb-4 glass rounded-lg"
          >
            <div className="flex justify-between">
              <h2 className="font-bold">{stat.title || `Status #${i + 1}`}</h2>
              <div className="flex gap-2">
                {/* Delete Button */}
                <button
                  onClick={() => {
                    const isConfirm = window.confirm(
                      "Are You Sure To Delete This Process?"
                    );
                    if (isConfirm) {
                      setFlow((prev) => {
                        const updatedStatuses = [...prev.status];
                        updatedStatuses.splice(i, 1);
                        return { ...prev, status: updatedStatuses };
                      });
                    }
                  }}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors hover:text-red-700"
                  title="Delete process"
                >
                  <Trash className="w-5 h-5" />
                </button>

                {/* Move Down Button - Fixed */}
                <button
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors hover:text-blue-600"
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent event bubbling
                    handleMoveStatusDown(i);
                  }}
                  title="Move down"
                >
                  <ArrowDownFromLine className="w-5 h-5" />
                </button>

                {/* Move Up Button - Fixed */}
                <button
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors hover:text-blue-600"
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent event bubbling
                    handleMoveStatusUp(i);
                  }}
                  title="Move up"
                >
                  <ArrowUpFromLine className="w-5 h-5" />
                </button>

                {/* Duplicate Button */}
                <button
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors hover:text-green-600"
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent event bubbling
                    handleDuplicateStatus(i);
                  }}
                  title="Duplicate"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
            </div>
            <input
              className="border p-2 w-full mt-2 rounded-lg"
              placeholder="Nama status"
              value={stat.title}
              onChange={(e) => handleStatusChange(i, "title", e.target.value)}
            />
            <textarea
              className="border p-2 w-full mt-2 rounded"
              placeholder="Penjelasan status"
              value={stat.desc}
              onChange={(e) => handleStatusChange(i, "desc", e.target.value)}
            />

            {/* Authorized User */}
            <div className="mt-4 relative">
              <input
                type="text"
                placeholder="Siapa yang mengerjakan proses ini?"
                className="border rounded p-2 w-full mb-2"
                value={stat.authorizedSearch || ""}
                onChange={(e) =>
                  handleStatusChange(i, "authorizedSearch", e.target.value)
                }
              />
              {stat.authorizedSearch && (
                <div className="absolute z-50 bg-white shadow rounded w-full max-h-60 overflow-y-auto">
                  {userList?.data
                    ?.filter(
                      (user) =>
                        user.username
                          ?.toLowerCase()
                          .includes(stat.authorizedSearch.toLowerCase()) &&
                        !stat.authorized.includes(user._id)
                    )
                    .slice(0, 5)
                    ?.map((user) => (
                      <div
                        key={user._id}
                        className="cursor-pointer p-2 hover:bg-gray-200 rounded"
                        onClick={() => handleAddAuthorizedUser(i, user._id)}
                      >
                        <span className="font-medium">{user.username}</span>
                        <span className="text-xs text-gray-500 ml-2">
                          ({user._id})
                        </span>
                      </div>
                    ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                {stat.authorized?.map((userId) => {
                  const user = userList?.data?.find(
                    (u) => u._id === userId || userId._id === u._id
                  );
                  return (
                    <div
                      key={userId}
                      className="bg-blue-100 text-blue-800 px-2 py-1 rounded flex items-center gap-1"
                    >
                      <span>{user?.username || "Unknown"}</span>
                      <button
                        onClick={() => handleRemoveAuthorizedUser(i, userId)}
                        className="ml-1 text-red-500 hover:text-red-700"
                      >
                        &times;
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Requirement input */}
            <div className="space-y-4 mt-4 overflow-x-hidden">
              {stat?.requirements?.map((inputReq, inputIdx) => (
                <div
                  key={inputReq?._id}
                  id={inputReq?._id}
                  onClick={() => setCurrentEditingInputID(inputReq._id)}
                  className="bg-gray-100 p-4 rounded-xl shadow-sm border"
                >
                  {/* InputItemRequirement tunggal */}
                  <InputItem
                    index={inputIdx}
                    input={inputReq}
                    onChange={(newInput) =>
                      updateRequirement(i, inputIdx, newInput)
                    }
                    deleteInput={() => {
                      setFlow((prevFlow) => {
                        const updatedStatus = [...prevFlow.status];
                        const updatedRequirements = [
                          ...updatedStatus[i].requirements,
                        ];

                        updatedRequirements.splice(inputIdx, 1);
                        updatedStatus[i] = {
                          ...updatedStatus[i],
                          requirements: updatedRequirements,
                        };

                        return {
                          ...prevFlow,
                          status: updatedStatus,
                        };
                      });
                    }}
                    isForRequest={false}
                    handleMoveRequest={handleMoveRequest}
                    statusIndex={i} // Kirim index status yang sedang aktif
                  />
                </div>
              ))}
            </div>

            <button
              className="mt-4 bg-green-500 text-white px-3 py-1 rounded"
              onClick={() => handleAddRequirement(i)}
            >
              + Add Requirement
            </button>
          </div>
        ))}

        <button
          className="hover:bg-blue-600 text-white px-4 py-2 rounded"
          disabled={flow?.noApprovalNeeded == true}
          onClick={handleAddStatus}
        >
          + Add Status {JSON.stringify(flow.noApprovalNeeded)}
        </button>
      </div>
      <ModalCreateSourceData />
    </div>
  );
}
