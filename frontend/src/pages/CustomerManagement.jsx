import axiosInstance from "@/api/axiosInstance";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ScanQrCode, Search } from "lucide-react";
import React, { useState } from "react";
import { Toaster, toast } from "sonner";
import Pagination from "../components/Pagination";
import CustomerApi from "@/api/CustomerApi";
import ModalConfirmation from "@/components/ModalConfirmation";
import { useNavigate } from "react-router";
import PrinterDialog from "@/components/PrinterDialog";
import axios from "axios";

//setup coordinate
const CustomerManagement = () => {
  const [parsed, setParsed] = useState([]);

  const [mapping, setMapping] = useState({
    no: "",
    name: "",
    lat: "",
    lng: "",
  });

  //print masal
  const [selectedMultiCustomer, setSelectedMultiCustomer] = useState([]);
  const [printerConfig, setPrinterConfig] = useState({
    ip: "",
    port: "",
    printerModel: "",
  });

  const { mutateAsync: handlePrintTSPL, isPending: isLoadingPrintTSPL } =
    useMutation({
      mutationKey: ["customers", "print"],
      mutationFn: async () => {
        const res = await CustomerApi.printTSPL({
          Nos: selectedMultiCustomer,
          ip: printerConfig.ip,
          port: printerConfig.port,
        });
        return res.data;
      },
      onSuccess: (data) => {
        // document.getElementById("print-tspl").close();
        toast.success(data?.message || "Print TSPL Berhasil");
      },
      onError: (err) => {
        console.log(err);
        toast.error(err?.response?.data?.message || "Print TSPL Gagal");
      },
    });

  const { mutateAsync: handlePrintMasal, isPending: isLoadingPrintMasal } =
    useMutation({
      mutationKey: ["customers", "print"],
      mutationFn: async () => {
        const res = await CustomerApi.printMasalEscPos({
          Nos: selectedMultiCustomer,
          ip: printerConfig.ip,
          port: printerConfig.port,
          printerModel: printerConfig.printerModel,
        });
        return res.data;
      },
      onSuccess: (data) => {
        document.getElementById("bulk_printer_dialog").close();
        toast.success(data?.message || "Print masal Berhasil");
      },
      onError: (err) => {
        toast.error(err?.response?.data?.message || "Print masal Gagal");
      },
    });

  const [isFirstRowInclude, setIsFirstRowInclude] = useState(true);

  const [searchKey, setSearchKey] = useState("");
  //pagination
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  let skip = (page - 1) * limit;

  const [selectedCustomer, setSelectedCustomer] = useState();
  const { data: qrData } = useQuery({
    queryKey: ["customerQR", selectedCustomer?._id],
    queryFn: async () => {
      if (!selectedCustomer?.No) return null;
      return await CustomerApi.getCustomerQR(selectedCustomer.No);
    },
    enabled: !!selectedCustomer?.No,
  });

  const navigate = useNavigate();

  const { data: customerList, isPending: isPendingCustomerList } = useQuery({
    queryKey: ["customers", searchKey, page, limit],
    queryFn: async () => {
      const query = new URLSearchParams();
      query.append("searchKey", searchKey);
      query.append("skip", skip);
      query.append("limit", limit);

      const res = await axiosInstance.get("/api/customer/list", {
        params: query,
      });
      return res.data;
    },
  });

  const { mutateAsync: handleAddCustomer, isPending: isPendingAddingCustomer } =
    useMutation({
      mutationKey: ["customers", "upload"],
      mutationFn: async (data) => {
        const res = await axiosInstance.post(
          "/api/customer/create",
          parsed.slice(isFirstRowInclude ? 1 : 0).map((item) => ({
            no: item[mapping.no],
            name: item[mapping.name],
            location: {
              type: "Point",
              coordinates: [item[mapping.lng], item[mapping.lat]],
            },
          }))
        );
        return res;
      },
      onSuccess: (res) => {
        toast.success(
          res?.response?.data?.message ?? "Customer added successfully!"
        );
        document.getElementById("modal_customer_paste").close();
        setParsed([]);
        setMapping({
          no: "",
          name: "",
          lat: "",
          lng: "",
        });
      },
      onError: (err) => {
        toast.error(err?.response?.data?.message || "Terjadi kesalahan");
      },
    });

  return (
    <PengelolaSideBarMenu>
      <div className="w-full  flex flex-col  mx-auto container  min-h-screen">
        <div className="flex  justify-between items-center mb-2">
          <h1 className="text-3xl font-light ">Customer Managegement</h1>

          <div className="flex gap-2 max-md:flex-col w-[700px]">
            <button
              onClick={async () => {
                const res = await axios.get(
                  "http://192.168.21.193:9100/api/tsc-200/calibrate"
                );
                if (res.status > 299) {
                  return toast.error(
                    res?.data?.message || "Gagal calibrate printer"
                  );
                }
                toast.success("Printer Calibrated");
              }}
              className="btn btn-warning"
            >
              Calibrate Printer
            </button>
            <button
              disabled={
                isLoadingPrintMasal || selectedMultiCustomer.length === 0
              }
              onClick={() => {
                if (selectedMultiCustomer.length === 0) {
                  toast.error("Pilih customer terlebih dahulu");
                  return;
                }
                document.getElementById("bulk_printer_dialog").showModal();
              }}
              className="btn"
            >
              Print QR code masal
            </button>
            <label className="relative w-full max-w-lg">
              <Search className="absolute right-2 top-3" />
              <input
                type="text"
                placeholder="Cari Customer.."
                className="input w-full "
                onChange={(e) => setSearchKey(e.target.value)}
                value={searchKey}
              />
            </label>

            <button
              onClick={() => {
                document.getElementById("modal_customer_paste").showModal();
                setParsed([]);
              }}
              className="btn btn-primary"
            >
              Add Customer
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-center ">
          <div className="overflow-x-auto text-primary-content gap-y-3 flex flex-col">
            <table className="table backdrop">
              {/* head */}
              <thead>
                <tr className="text-primary-content">
                  <th>No</th>
                  <th>Nama Customer</th>
                  <th>Long</th>
                  <th>Latt</th>
                  <th className="text-center items-center gap-x-2 flex">
                    Select{" "}
                    <input
                      type="checkbox"
                      checked={
                        selectedMultiCustomer.length ===
                        customerList?.data?.length
                      }
                      className="checkbox"
                      onChange={(e) => {
                        if (
                          selectedMultiCustomer.length ===
                          customerList?.data?.length
                        ) {
                          setSelectedMultiCustomer([]);
                        } else {
                          setSelectedMultiCustomer(
                            customerList?.data.map((item) => item.No)
                          );
                        }
                      }}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* main */}
                {isPendingCustomerList ? (
                  <tr>
                    <td colSpan={4} className="text-center">
                      <span className="loading loading-ring loading-lg"></span>
                    </td>
                  </tr>
                ) : (
                  customerList?.data?.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center">
                        Tidak ada data
                      </td>
                    </tr>
                  )
                )}
                {customerList?.data.map((item, index) => (
                  <tr
                    key={item._id}
                    className="hover:bg-primary-content cursor-pointer hover:text-primary"
                    onClick={() => {
                      document
                        .getElementById("Customer-Option-Menus")
                        .showModal();
                      setSelectedCustomer(item);
                    }}
                  >
                    <th>{item.No}</th>
                    <td>{item.Name}</td>
                    <td>{item.location?.coordinates[0]}</td>
                    <td>{item.location?.coordinates[1]}</td>
                    <td className="w-8 hover:bg-red-200">
                      <input
                        type="checkbox"
                        className="checkbox"
                        checked={selectedMultiCustomer.includes(item?.No)}
                        onClick={(e) => e.stopPropagation()} // ⬅️ cegah klik row
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedMultiCustomer([
                              ...selectedMultiCustomer,
                              item.No,
                            ]);
                          } else {
                            setSelectedMultiCustomer(
                              selectedMultiCustomer.filter(
                                (cNo) => cNo !== item.No
                              )
                            );
                          }
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              currentPage={page}
              totalPages={customerList?.total / limit}
              onPageChange={(p) => setPage(p)}
            />
          </div>
        </div>
        <dialog id="modal_customer_paste" className="modal">
          <Toaster />
          <div className="modal-box max-w-4xl">
            <div className="flex justify-between gap-2">
              <div className="flex flex-col gap-2">
                <h3 className="font-bold text-lg mb-2">Paste Data csv anda</h3>

                <p className="text-sm text-gray-500 mb-4">
                  Copy dari spreadsheet lalu paste ke sini (mendeteksi tab
                  sebagai pemisah kolom).
                </p>
              </div>

              <div className="modal-action">
                <form method="dialog " className="flex gap-4">
                  <button
                    onClick={() => {
                      setParsed([]);
                      document.getElementById("modal_customer_paste").close();
                    }}
                    type="button"
                    className="btn"
                  >
                    Batal
                  </button>
                  <button
                    disabled={isPendingAddingCustomer}
                    onClick={handleAddCustomer}
                    type="button"
                    className="btn btn-primary"
                  >
                    Upload
                  </button>
                </form>
              </div>
            </div>
            {/* Textarea */}
            <textarea
              className="textarea textarea-bordered w-full h-32 font-mono text-sm"
              placeholder="Contoh:
1    John Doe    -6.2000    106.8166
2    Anna Lee    -7.2504    112.7688"
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  setParsed([]);
                  return;
                }

                // parsing paste (TSV)
                const rows = raw.split("\n").map((row) => row.split("\t"));
                setParsed(rows);
              }}
            ></textarea>

            {parsed.length > 0 && (
              <div className="grid grid-cols-2 gap-4 mt-4">
                {["no", "name", "lat", "lng"].map((field) => (
                  <div key={field} className="form-control">
                    <label className="label capitalize">{field}</label>
                    <select
                      className="select select-bordered"
                      value={mapping[field] || ""}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field]: e.target.value,
                        }))
                      }
                    >
                      <option value="">-- pilih kolom --</option>
                      {parsed[0].map((h, i) => (
                        <option key={i} value={i}>
                          {h || `Kolom ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col justify-center py-3">
              <label className="flex items-center px-3 gap-x-3">
                <input
                  onChange={() => setIsFirstRowInclude((prev) => !prev)}
                  type="checkbox"
                  checked={isFirstRowInclude}
                  className="checkbox"
                />
                <span className="label-text">Hilangkan Baris Pertama</span>
              </label>
            </div>

            {/* Preview Table */}
            {parsed.length > 1 && (
              <div className="overflow-x-auto mt-4">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Name</th>
                      <th>Longitude</th>
                      <th>Latitude</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.slice(isFirstRowInclude ? 1 : 0).map((row, idx) => (
                      <tr key={idx}>
                        <td>{row[mapping.no]}</td>
                        <td>{row[mapping.name]}</td>
                        <td>{row[mapping.lng]}</td>
                        <td>{row[mapping.lat]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </dialog>
      </div>
      <dialog id="modal_show_qr" className="modal">
        <div className="modal-box">
          {/* header */}
          <div className=" flex items-center justify-between px-2">
            <h3 className="font-bold text-lg">Berikut QR customer terkait</h3>
            <ScanQrCode />

            {/* main content */}
          </div>
          <div className="py-4">
            {qrData?.data?.qrImageUrl ? (
              <img
                src={qrData.data.qrImageUrl}
                alt="Customer QR"
                className="mx-auto"
              />
            ) : (
              <div className="text-center text-sm opacity-70">
                Generating QR...
              </div>
            )}
            <div className="text-center mt-2 text-xs break-all">
              {qrData?.data?.payload}
            </div>
          </div>

          <div className="modal-action">
            <form method="dialog">
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  document.getElementById("modal_show_qr").close();
                }}
                className="btn"
              >
                Tutup QR show
              </button>
            </form>
          </div>
        </div>
      </dialog>
      <dialog id="Customer-Option-Menus" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">Customer Option Menus</h3>
          <div className="flex flex-col gap-2">
            <button
              className="btn w-full"
              onClick={() =>
                navigate(`/customer-detail/${selectedCustomer?.No}`)
              }
            >
              Lihat Customer Detail
            </button>
            <button
              className="btn w-full"
              onClick={() => {
                document.getElementById("modal_show_qr").showModal();
              }}
            >
              Tampilkan Customer QR
            </button>
            <button
              onClick={() => {
                document.getElementById("printer_dialog").showModal();
              }}
              className="btn"
            >
              Print Customer QR (Esc/Pos)
            </button>{" "}
            <button
              className="btn w-full"
              onClick={() => {
                document.getElementById("modal_customer_paste").showModal();
                document.getElementById("Customer-Option-Menus").close();
              }}
            >
              Edit Customer
            </button>
            <button
              className="btn w-full"
              onClick={() => {
                document.getElementById("modal_confirmation").showModal();
              }}
            >
              Hapus Customer
            </button>
          </div>
          <div className="modal-action">
            <form method="dialog">
              <button className="btn">Tutup Customer Option</button>
            </form>
          </div>
        </div>
      </dialog>
      <ModalConfirmation
        message="Apakah anda yakin untuk menghapus customer ini?"
        onCancel={() => {
          document.getElementById("Customer-Option-Menus").close();
          document.getElementById("modal_confirmation").close();
        }}
        onConfirm={() => {
          toast.error("Fitur belum tersedia");
        }}
        title="Hapus Customer"
        key="modal_confirmation"
      />
      <PrinterDialog
        key={"printer_dialog"}
        selectedCustomer={selectedCustomer}
      />

      {/* Bulk Printer Configuration Dialog for ESC/POS */}
      <dialog id="bulk_printer_dialog" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">
            Konfigurasi Printer ESC/POS
          </h3>
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">IP Address Printer</span>
            </label>
            <input
              type="text"
              placeholder="192.168.21.160"
              className="input input-bordered"
              value={printerConfig.ip}
              onChange={(e) =>
                setPrinterConfig((prev) => ({ ...prev, ip: e.target.value }))
              }
            />
          </div>

          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">Port</span>
            </label>
            <input
              type="text"
              placeholder="9100"
              className="input input-bordered"
              value={printerConfig.port}
              onChange={(e) =>
                setPrinterConfig((prev) => ({ ...prev, port: e.target.value }))
              }
            />
          </div>

          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">Model Printer</span>
            </label>
            <select
              className="select select-bordered"
              value={printerConfig.printerModel}
              onChange={(e) =>
                setPrinterConfig((prev) => ({
                  ...prev,
                  printerModel: e.target.value,
                }))
              }
            >
              <option value="">-- Pilih Model Printer --</option>
              <option value="EPSON">EPSON</option>
              <option value="STAR">STAR</option>
              <option value="DARUMA">DARUMA</option>
              <option value="TANCA">TANCA</option>
            </select>
          </div>

          <div className="mb-4">
            <p className="text-sm text-gray-600">
              Akan mencetak QR untuk {selectedMultiCustomer.length} customer
              yang dipilih
            </p>
          </div>

          <div className="modal-action">
            <Toaster position="top-center" />
            <form method="dialog" className="flex gap-2">
              <button className="btn">Batal</button>
              <button
                className="btn btn-primary"
                type="button"
                disabled={
                  !printerConfig.ip ||
                  !printerConfig.port ||
                  !printerConfig.printerModel ||
                  isLoadingPrintMasal
                }
                onClick={() => {
                  handlePrintMasal();
                }}
              >
                {isLoadingPrintMasal ? "Mencetak..." : "Cetak QR"}
              </button>
            </form>
          </div>
        </div>
      </dialog>

      {/* Printer Configuration Dialog for TSPL */}
      {/* <dialog id="printer_config_dialog" className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Konfigurasi Printer TSPL</h3>
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">IP Address Printer</span>
            </label>

            <input
              type="text"
              placeholder="192.168.1.100"
              className="input input-bordered"
              value={printerConfig.ip}
              onChange={(e) =>
                setPrinterConfig((prev) => ({ ...prev, ip: e.target.value }))
              }
            />
          </div>

          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">Port</span>
            </label>
            <input
              type="number"
              placeholder="9100"
              className="input input-bordered"
              value={printerConfig.port}
              onChange={(e) =>
                setPrinterConfig((prev) => ({ ...prev, port: e.target.value }))
              }
            />
          </div>

          <div className="mb-4">
            <p className="text-sm text-gray-600">
              Akan mencetak QR untuk {selectedMultiCustomer.length} customer
              yang dipilih
            </p>
          </div>

          <div className="modal-action">
            <Toaster position="top-center" />
            <form method="dialog" className="flex gap-2">
              <button className="btn">Batal</button>
              <button
                className="btn btn-primary"
                type="button"
                disabled={
                  !printerConfig.ip || !printerConfig.port || isLoadingPrintTSPL
                }
                onClick={() => {
                  handlePrintTSPL();
                }}
              >
                {isLoadingPrintTSPL ? "Mencetak..." : "Cetak QR"}
              </button>
            </form>
          </div>
        </div>
      </dialog> */}
    </PengelolaSideBarMenu>
  );
};

export default CustomerManagement;
