import axiosInstance from "@/api/axiosInstance";
import CustomerApi from "@/api/CustomerApi";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

const PrinterDialog = ({ selectedCustomer }) => {
  const [ip, setIp] = useState("");
  const [port, setPort] = useState("");
  const [printerModel, setPrinterModel] = useState("");
  const [isLoadingPrinting, setIsLoadingPrinting] = useState(false);

  async function handlePrint() {
    setIsLoadingPrinting(true);
    const res = await CustomerApi.printEscPos(
      {
        No: selectedCustomer?.No,
        ip,
        port,
        printerModel,
      }
    )
    console.log(res)
    setIsLoadingPrinting(false);
    if (res.status !== 200) {
      return toast.error("Print gagal");
    }
    toast.success("Berhasil mengirim data");
  }

  function handleSaveSetting() {
    localStorage.setItem(
      "printer_setting",
      JSON.stringify({ ip, port, printerModel })
    );
  }

  //simpan data printer ini di localstorage dan ambil dengan useEffect nanti
  useEffect(() => {
    const printerSetting = localStorage.getItem("printer_setting");
    if (printerSetting) {
      const { ip, port, printerModel } = JSON.parse(printerSetting);
      setIp(ip);
      setPort(port);
      setPrinterModel(printerModel);
    }
  }, []);

  return (
    <dialog id="printer_dialog" className="modal">
      <div className="modal-box">
        <h3 className="font-bold text-lg">
          Diperlukan mengisi printer_dialog untuk ini!
        </h3>
        <div className="flex flex-col gap-y-2">
          <label>
            <span className="text-sm font-bold">IP Printer</span>
            <input
              type="text"
              placeholder="IP Printer"
              className="input w-full"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
            />
          </label>
          <label>
            <span className="text-sm font-bold">PORT Printer</span>
            <input
              type="text"
              placeholder="9100"
              className="input w-full"
              value={port}
              onChange={(e) => setPort(e.target.value)}
            />
          </label>
          <label>
            <span className="text-sm font-bold">Model Printer</span>
            <select
              onChange={(e) => setPrinterModel(e.target.value)}
              value={printerModel}
              className="select w-full max-w-xs"
            >
              <option value="">Pick your Vendor</option>
              <option value="DARUMA">DARUMA</option>
              <option value="EPSON">EPSON</option>
              <option value="STAR">STAR</option>
              <option value="TANCA">TANCA</option>
              <option value="Other">Other</option>
            </select>
          </label>
        </div>

        <div className="modal-action">
          <form method="dialog" className="gap-x-2 grid grid-cols-3">
            <button className="btn" type="button" onClick={handleSaveSetting}>
              Simpan Setting
            </button>{" "}
            <button
              className={`btn ${
                isLoadingPrinting && "loading loading-balls loading-sm mx-auto"
              }`}
              type="button"
              onClick={handlePrint}
            >
              Print
            </button>
            <button className="btn">Tutup Dialog</button>
          </form>
        </div>
      </div>
    </dialog>
  );
};

export default PrinterDialog;
