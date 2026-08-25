import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Clock,
  Plus,
  Trash2,
  Play,
  Pencil,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Mail,
  CalendarClock,
  FileSpreadsheet,
  Users,
  Info,
  Search,
  Calendar,
  CalendarDays,
  Repeat,
  Send,
  UserPlus,
} from "lucide-react";
import cronScheduleApi from "@/api/cronScheduleApi";
import flowApi from "@/api/flowApi";
import { getAllAccount } from "@/api/authApi";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";

// ─── Preset options ───────────────────────────────────────────────────────────
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  label: `${String(i).padStart(2, "0")}:00 WIB`,
  value: String(i),
}));

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ isActive, lastRunAt, lastErrorAt }) {
  if (!isActive) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full font-medium">
        <ToggleLeft size={13} /> Nonaktif
      </span>
    );
  }
  if (lastErrorAt && (!lastRunAt || new Date(lastErrorAt) > new Date(lastRunAt))) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-600 px-2.5 py-1 rounded-full font-medium border border-red-200">
        <AlertCircle size={13} /> Error
      </span>
    );
  }
  if (lastRunAt) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-full font-medium border border-emerald-200">
        <CheckCircle2 size={13} /> Aktif
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-medium border border-blue-200">
      <Clock size={13} /> Siap Berjalan
    </span>
  );
}

// Search user or add direct email
function UserSearchInput({ recipients, onChange }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = (val) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await getAllAccount({ username: val });
        const userArray = res?.data || (Array.isArray(res) ? res : []);
        setResults(userArray);
        setOpen(true);
      } catch (err) {
        console.error("User search error:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);
  };

  const add = (user) => {
    const email = user.email;
    if (!email) {
      toast.error(`User ${user.username} tidak memiliki email`);
      return;
    }
    if (recipients.some((r) => r.email.toLowerCase() === email.toLowerCase())) {
      toast.error("Email sudah ada di daftar penerima");
      return;
    }
    onChange([...recipients, { email, label: user.username }]);
    setSearch("");
    setResults([]);
    setOpen(false);
  };

  const handleAddDirectEmail = () => {
    const trimmed = search.trim();
    if (!trimmed) return;
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!isEmail) {
      toast.error("Format email tidak valid (contoh: nama@domain.com)");
      return;
    }
    if (recipients.some((r) => r.email.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("Email sudah ada di daftar penerima");
      return;
    }
    onChange([...recipients, { email: trimmed, label: "Email" }]);
    setSearch("");
    setResults([]);
    setOpen(false);
  };

  const remove = (email) =>
    onChange(recipients.filter((r) => r.email !== email));

  return (
    <div className="space-y-2" ref={wrapperRef}>
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            className="w-full border border-gray-300 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Cari username atau ketik email..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddDirectEmail();
              }
            }}
            onFocus={() => results.length > 0 && setOpen(true)}
          />
          {loading && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 loading loading-spinner loading-xs text-blue-500" />
          )}
        </div>
        {search.trim() && (
          <button
            type="button"
            onClick={handleAddDirectEmail}
            className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors border border-blue-200"
          >
            <UserPlus size={14} /> Tambah Email
          </button>
        )}
      </div>

      {/* Dropdown search results */}
      {open && results.length > 0 && (
        <div className="border border-gray-200 rounded-xl shadow-lg bg-white max-h-44 overflow-y-auto z-20 absolute w-full left-0 mt-1">
          {results.map((user) => {
            const already = recipients.some(
              (r) => r.email?.toLowerCase() === user.email?.toLowerCase()
            );
            return (
              <button
                key={user._id || user.username}
                type="button"
                disabled={already}
                onClick={() => add(user)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-blue-50 transition-colors text-left border-b border-gray-50 last:border-0 ${
                  already ? "opacity-40 cursor-not-allowed bg-gray-50" : ""
                }`}
              >
                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs shrink-0">
                  {(user.username || "?")[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-800 text-xs truncate">
                    {user.username}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {user.email || "Tidak ada email"}
                  </p>
                </div>
                {already && (
                  <span className="text-[11px] text-gray-400 font-medium">Sudah ada</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Recipient tags */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {recipients.map((r) => (
          <span
            key={r.email}
            className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full border border-blue-200"
          >
            <Mail size={12} className="text-blue-500" />
            {r.label && r.label !== "Email" && (
              <span className="font-semibold">{r.label}:</span>
            )}
            <span>{r.email}</span>
            <button
              type="button"
              onClick={() => remove(r.email)}
              className="hover:text-red-500 transition-colors ml-0.5"
            >
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

function FlowMultiSelect({ flowList, selected, onChange }) {
  return (
    <div className="space-y-1.5">
      {(flowList || []).map((flow) => {
        const checked = selected.includes(flow._id);
        return (
          <label
            key={flow._id}
            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
              checked
                ? "border-blue-500 bg-blue-50/60 text-blue-900 shadow-sm"
                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
            }`}
          >
            <input
              type="checkbox"
              className="w-4 h-4 rounded text-blue-600 accent-blue-500 cursor-pointer"
              checked={checked}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...selected, flow._id]
                    : selected.filter((id) => id !== flow._id)
                )
              }
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 leading-tight truncate">
                {flow.title}
              </p>
              {flow.desc && (
                <p className="text-xs text-gray-500 leading-tight mt-0.5 truncate">
                  {flow.desc}
                </p>
              )}
            </div>
          </label>
        );
      })}
    </div>
  );
}

// ─── Modal Form (Create / Edit) ───────────────────────────────────────────────

function ScheduleModal({ initial, flowList, onClose, onSave, isLoading }) {
  const isEdit = !!initial?._id;

  // Determine schedule type (weekly vs monthly)
  const isMonthlyInitial =
    initial?.collectDataFrom === "last_month" ||
    initial?.collectDataFrom === "monthly" ||
    initial?.collectDataFrom === "current month" ||
    initial?.cronExpression?.includes("1 * *");

  const [name, setName] = useState(initial?.name || "");
  const [scheduleType, setScheduleType] = useState(
    isMonthlyInitial ? "monthly" : "weekly"
  );

  // Parse initial hour in WIB
  const getInitialHourWib = () => {
    if (!initial?.cronExpression) return "7";
    const parts = initial.cronExpression.split(" ");
    if (parts.length >= 2 && !isNaN(parts[1])) {
      const hUtc = parseInt(parts[1], 10);
      return String((hUtc + 7) % 24);
    }
    return "7";
  };

  const [hourWib, setHourWib] = useState(getInitialHourWib());
  const [selectedFlowIds, setSelectedFlowIds] = useState(
    initial?.flowTemplateIds?.map((f) => f._id || f) || []
  );
  const [recipients, setRecipients] = useState(initial?.recipients || []);
  const [isActive, setIsActive] = useState(initial?.isActive !== false);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customCron, setCustomCron] = useState(initial?.cronExpression || "");
  const [customDesc, setCustomDesc] = useState(initial?.cronDescription || "");

  // Generate cron expression and description based on choices
  const getComputedSchedule = () => {
    const h = parseInt(hourWib, 10);
    const hUtc = (h - 7 + 24) % 24;
    const hourLabel =
      HOUR_OPTIONS.find((o) => parseInt(o.value, 10) === h)?.label ||
      `${String(h).padStart(2, "0")}:00 WIB`;

    if (scheduleType === "weekly") {
      return {
        cronExpression: `0 ${hUtc} * * 1`,
        cronDescription: `Setiap Senin jam ${hourLabel} (Data: 7 Hari Senin-Minggu)`,
        collectDataFrom: "last_week",
      };
    } else {
      return {
        cronExpression: `0 ${hUtc} 1 * *`,
        cronDescription: `Setiap Tanggal 1 jam ${hourLabel} (Data: 1 Bulan Lalu)`,
        collectDataFrom: "last_month",
      };
    }
  };

  const computed = getComputedSchedule();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Nama jadwal wajib diisi");
      return;
    }
    if (!selectedFlowIds.length) {
      toast.error("Pilih minimal 1 flow template");
      return;
    }
    if (!recipients.length) {
      toast.error("Tambahkan minimal 1 penerima email");
      return;
    }

    const finalCron = showAdvanced && customCron ? customCron : computed.cronExpression;
    const finalDesc = showAdvanced && customDesc ? customDesc : computed.cronDescription;

    onSave({
      name,
      flowTemplateIds: selectedFlowIds,
      recipients,
      cronExpression: finalCron,
      cronDescription: finalDesc,
      isActive,
      collectDataFrom: computed.collectDataFrom,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto border border-gray-100 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <CalendarClock size={22} className="text-blue-500" />
              {isEdit ? "Edit Jadwal Laporan" : "Buat Jadwal Laporan Baru"}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Laporan Excel akan otomatis dibuat & dikirim via email
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 flex-1">
          {/* Nama Jadwal */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              Nama Jadwal Laporan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all font-medium text-gray-800"
              placeholder="Contoh: Laporan Kunjungan Sales Mingguan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Flow Templates */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5 flex items-center gap-1.5">
              <FileSpreadsheet size={14} className="text-purple-500" /> Flow Template (Bisa Pilih Banyak) <span className="text-red-500">*</span>
            </label>
            <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-xl p-2 bg-gray-50/50">
              {flowList?.length ? (
                <FlowMultiSelect
                  flowList={flowList}
                  selected={selectedFlowIds}
                  onChange={setSelectedFlowIds}
                />
              ) : (
                <p className="text-sm text-gray-400 text-center py-6">
                  Tidak ada flow template tersedia
                </p>
              )}
            </div>
          </div>

          {/* Penerima Email */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5 flex items-center gap-1.5">
              <Users size={14} className="text-blue-500" /> Penerima Email Laporan <span className="text-red-500">*</span>
            </label>
            <UserSearchInput recipients={recipients} onChange={setRecipients} />
          </div>

          {/* Pengaturan Metode Jadwal & Filter Tanggal */}
          <div className="bg-gray-50 border border-gray-200/80 p-4 rounded-2xl space-y-4">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-600 flex items-center gap-2">
              <CalendarDays size={16} className="text-blue-600" />
              Pilih Metode Jadwal Pengiriman
            </label>

            {/* 2 Big Selection Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Option 1: Mingguan */}
              <div
                onClick={() => setScheduleType("weekly")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all relative ${
                  scheduleType === "weekly"
                    ? "border-blue-500 bg-white shadow-md ring-2 ring-blue-400/20"
                    : "border-gray-200 bg-white/60 hover:border-gray-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                    <Repeat size={12} /> Tiap Hari Senin
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      scheduleType === "weekly"
                        ? "border-blue-500 bg-blue-500"
                        : "border-gray-300"
                    }`}
                  >
                    {scheduleType === "weekly" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                </div>
                <h4 className="font-bold text-gray-800 text-sm">Jadwal Mingguan</h4>
                <p className="text-xs text-gray-500 mt-1 leading-snug">
                  Data 7 hari minggu lalu (Senin s/d Minggu).
                </p>
              </div>

              {/* Option 2: Bulanan */}
              <div
                onClick={() => setScheduleType("monthly")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all relative ${
                  scheduleType === "monthly"
                    ? "border-purple-500 bg-white shadow-md ring-2 ring-purple-400/20"
                    : "border-gray-200 bg-white/60 hover:border-gray-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                    <Calendar size={12} /> Tiap Tanggal 1
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      scheduleType === "monthly"
                        ? "border-purple-500 bg-purple-500"
                        : "border-gray-300"
                    }`}
                  >
                    {scheduleType === "monthly" && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                </div>
                <h4 className="font-bold text-gray-800 text-sm">Jadwal Bulanan</h4>
                <p className="text-xs text-gray-500 mt-1 leading-snug">
                  Data 1 bulan penuh pada bulan lalu.
                </p>
              </div>
            </div>

            {/* Jam Pengiriman WIB */}
            <div className="pt-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                Jam Pengiriman (WIB)
              </label>
              <div className="relative">
                <select
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all font-medium text-gray-800 cursor-pointer"
                  value={hourWib}
                  onChange={(e) => setHourWib(e.target.value)}
                >
                  {HOUR_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <Clock
                  size={15}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
              </div>
            </div>

            {/* Live summary message */}
            <div className="bg-blue-50/80 border border-blue-200/70 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold text-blue-700">
              <CheckCircle2 size={15} className="text-blue-500 shrink-0" />
              <span>{computed.cronDescription}</span>
            </div>

            {/* Advanced toggle */}
            <div className="pt-1 border-t border-gray-200/60">
              <button
                type="button"
                onClick={() => {
                  if (!showAdvanced) {
                    setCustomCron(computed.cronExpression);
                    setCustomDesc(computed.cronDescription);
                  }
                  setShowAdvanced(!showAdvanced);
                }}
                className="text-[11px] font-bold text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors uppercase tracking-wider"
              >
                {showAdvanced ? "Sembunyikan Advanced" : "Advanced (Kustom Cron)"}
              </button>

              {showAdvanced && (
                <div className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-400"
                    value={customCron}
                    onChange={(e) => setCustomCron(e.target.value)}
                    placeholder="Contoh: 0 0 * * 1"
                  />
                  <input
                    type="text"
                    className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400"
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    placeholder="Deskripsi kustom..."
                  />
                </div>
              )}
            </div>
          </div>

          {/* Toggle Aktif */}
          <div className="flex items-center justify-between p-3.5 bg-gray-50 border border-gray-200/60 rounded-xl">
            <div>
              <p className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Status Jadwal
              </p>
              <p className="text-xs text-gray-500">
                {isActive
                  ? "Jadwal aktif dan akan berjalan otomatis"
                  : "Jadwal dinonaktifkan sementara"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`transition-colors ${
                isActive ? "text-emerald-500" : "text-gray-400"
              }`}
            >
              {isActive ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
            </button>
          </div>

          {/* Form Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-sm hover:shadow transition-all disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {isLoading ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>{isEdit ? "Simpan Perubahan" : "Buat Jadwal"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Schedule Card ────────────────────────────────────────────────────────────

function ScheduleCard({
  schedule,
  onEdit,
  onDelete,
  onToggle,
  onTrigger,
  triggerLoading,
}) {
  const [expanded, setExpanded] = useState(false);
  const templates = schedule.flowTemplateIds || [];

  const isMonthly =
    schedule.collectDataFrom === "last_month" ||
    schedule.collectDataFrom === "monthly" ||
    schedule.collectDataFrom === "current month" ||
    schedule.cronExpression?.includes("1 * *");

  return (
    <div
      className={`bg-white rounded-2xl border shadow-xs transition-all hover:shadow-md ${
        schedule.isActive ? "border-gray-200" : "border-gray-200 opacity-60 bg-gray-50/40"
      }`}
    >
      {/* Card Header */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-md border flex items-center gap-1 ${
                  isMonthly
                    ? "bg-purple-50 text-purple-700 border-purple-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                }`}
              >
                {isMonthly ? <Calendar size={11} /> : <Repeat size={11} />}
                {isMonthly ? "Bulanan (Tgl 1)" : "Mingguan (Senin)"}
              </span>
              <h3 className="text-base font-bold text-gray-900 truncate">
                {schedule.name}
              </h3>
              <StatusBadge
                isActive={schedule.isActive}
                lastRunAt={schedule.lastRunAt}
                lastErrorAt={schedule.lastErrorAt}
              />
            </div>

            <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1 font-medium">
              <Clock size={13} className="text-gray-400" />
              <span>{schedule.cronDescription || schedule.cronExpression}</span>
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1 shrink-0 bg-gray-50 p-1 rounded-xl border border-gray-100">
            {/* Toggle Active */}
            <button
              onClick={() => onToggle(schedule)}
              title={schedule.isActive ? "Nonaktifkan" : "Aktifkan"}
              className={`p-2 rounded-lg transition-colors ${
                schedule.isActive
                  ? "text-emerald-600 hover:bg-emerald-50"
                  : "text-gray-400 hover:bg-gray-200"
              }`}
            >
              {schedule.isActive ? (
                <ToggleRight size={20} />
              ) : (
                <ToggleLeft size={20} />
              )}
            </button>

            {/* Trigger Now */}
            <button
              onClick={() => onTrigger(schedule)}
              disabled={triggerLoading === schedule._id}
              title="Kirim Laporan Sekarang (Manual Trigger)"
              className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-50 flex items-center gap-1"
            >
              {triggerLoading === schedule._id ? (
                <span className="loading loading-spinner loading-xs text-blue-600" />
              ) : (
                <Send size={16} />
              )}
            </button>

            {/* Edit */}
            <button
              onClick={() => onEdit(schedule)}
              title="Edit Jadwal"
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-200 hover:text-gray-800 transition-colors"
            >
              <Pencil size={16} />
            </button>

            {/* Delete */}
            <button
              onClick={() => onDelete(schedule)}
              title="Hapus Jadwal"
              className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Quick summary tags */}
        <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
          <span className="bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg border border-purple-100 font-medium flex items-center gap-1.5">
            <FileSpreadsheet size={12} /> {templates.length} Flow Template
          </span>
          <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-100 font-medium flex items-center gap-1.5">
            <Mail size={12} /> {schedule.recipients?.length || 0} Penerima Email
          </span>
          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg border border-gray-200 font-mono text-[11px]">
            {schedule.cronExpression}
          </span>
        </div>

        {/* Expand detail button */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 text-xs font-semibold text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors"
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {expanded ? "Sembunyikan Detail" : "Lihat Detail Template & Penerima"}
        </button>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="border-t border-gray-100 p-5 space-y-4 bg-gray-50/70 rounded-b-2xl">
          {/* Flow Templates List */}
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
              Flow Templates Terhubung
            </p>
            <div className="space-y-1.5">
              {templates.map((t) => (
                <div
                  key={t._id || t}
                  className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-800"
                >
                  <FileSpreadsheet size={14} className="text-purple-500 shrink-0" />
                  <span className="font-semibold">{t.title || String(t._id || t)}</span>
                  {t.desc && (
                    <span className="text-gray-400 truncate">— {t.desc}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recipients List */}
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
              Daftar Penerima Email
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(schedule.recipients || []).map((r, i) => (
                <span
                  key={i}
                  className="bg-white border border-gray-200 text-xs px-2.5 py-1 rounded-full text-gray-700 flex items-center gap-1.5 shadow-2xs"
                >
                  <Mail size={11} className="text-blue-500" />
                  {r.label ? <span className="font-semibold">{r.label}:</span> : null}
                  <span>{r.email}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Last Run & Error Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-gray-200/60">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Terakhir Berhasil Jalan
              </p>
              <p className="text-xs font-semibold text-gray-700 mt-0.5">
                {schedule.lastRunAt
                  ? new Date(schedule.lastRunAt).toLocaleString("id-ID", {
                      dateStyle: "full",
                      timeStyle: "short",
                    })
                  : "Belum pernah dijalankan"}
              </p>
            </div>
            {schedule.lastErrorMessage && (
              <div>
                <p className="text-[11px] font-bold text-red-500 uppercase tracking-wider">
                  Catatan Status Terakhir
                </p>
                <p className="text-xs text-red-600 mt-0.5 font-medium line-clamp-2 bg-red-50 p-2 rounded-lg border border-red-100">
                  {schedule.lastErrorMessage}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page Component ──────────────────────────────────────────────────────

export default function CronSchedulePage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [triggerLoading, setTriggerLoading] = useState(null);

  const { data: schedulesData, isLoading } = useQuery({
    queryKey: ["cron-schedules"],
    queryFn: cronScheduleApi.getAll,
  });

  const { data: flowsData } = useQuery({
    queryKey: ["flows-for-cron"],
    queryFn: () => flowApi.getAllFlowNameAndDescForRequest(""),
    staleTime: 5 * 60 * 1000,
  });

  const schedules = schedulesData?.data || [];
  const flowList = flowsData?.data || [];

  const { mutateAsync: createSchedule, isPending: creating } = useMutation({
    mutationFn: cronScheduleApi.create,
    onSuccess: () => {
      toast.success("Jadwal laporan berhasil dibuat!");
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
      setShowModal(false);
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal membuat jadwal"),
  });

  const { mutateAsync: updateSchedule, isPending: updating } = useMutation({
    mutationFn: ({ id, body }) => cronScheduleApi.update(id, body),
    onSuccess: () => {
      toast.success("Jadwal laporan berhasil diperbarui!");
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
      setShowModal(false);
      setEditTarget(null);
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal mengupdate jadwal"),
  });

  const { mutateAsync: deleteSchedule } = useMutation({
    mutationFn: cronScheduleApi.remove,
    onSuccess: () => {
      toast.success("Jadwal laporan berhasil dihapus");
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal menghapus jadwal"),
  });

  const handleSave = (body) => {
    if (editTarget) {
      updateSchedule({ id: editTarget._id, body });
    } else {
      createSchedule(body);
    }
  };

  const handleEdit = (schedule) => {
    setEditTarget(schedule);
    setShowModal(true);
  };

  const handleDelete = async (schedule) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus jadwal "${schedule.name}"?`)) return;
    await deleteSchedule(schedule._id);
  };

  const handleToggle = async (schedule) => {
    await updateSchedule({
      id: schedule._id,
      body: {
        name: schedule.name,
        flowTemplateIds: schedule.flowTemplateIds?.map((f) => f._id || f),
        recipients: schedule.recipients,
        collectDataFrom: schedule.collectDataFrom,
        cronExpression: schedule.cronExpression,
        cronDescription: schedule.cronDescription,
        isActive: !schedule.isActive,
      },
    });
  };

  const handleTrigger = async (schedule) => {
    setTriggerLoading(schedule._id);
    try {
      const res = await cronScheduleApi.trigger(schedule._id);
      if (res.success) {
        toast.success(res.message || "Berhasil memicu pengiriman laporan!");
      } else {
        toast.error(res.message || "Gagal memicu pengiriman");
      }
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Gagal trigger pengiriman");
    } finally {
      setTriggerLoading(null);
    }
  };

  return (
    <PengelolaSideBarMenu>
      <div className="min-h-screen bg-gray-50 -m-6">
        {/* Header Hero */}
        <div className="bg-white border-b border-gray-200 px-6 py-6 shadow-2xs">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2.5">
                <CalendarClock size={28} className="text-blue-500" />
                Otomatisasi Laporan Email (Cron Schedule)
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Kirim laporan Excel otomatis secara berkala ke email tim/pimpinan
              </p>
            </div>
            <button
              onClick={() => {
                setEditTarget(null);
                setShowModal(true);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all hover:shadow-md active:scale-95 cursor-pointer"
            >
              <Plus size={18} /> Tambah Jadwal Baru
            </button>
          </div>
        </div>

        {/* Info Banner: 2 Metode Pengiriman */}
        <div className="max-w-4xl mx-auto px-6 pt-6">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200/80 rounded-2xl p-4 flex gap-3.5 shadow-2xs">
            <Info size={20} className="text-blue-600 shrink-0 mt-0.5" />
            <div className="text-sm text-gray-700 space-y-1.5">
              <p className="font-bold text-gray-900">
                Sistem Pengiriman Laporan Terbagi Menjadi 2 Metode Simpel:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-white/80 p-2.5 rounded-xl border border-blue-100 flex items-start gap-2">
                  <Repeat size={14} className="text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-blue-900">1. Mingguan (Tiap Senin):</span>
                    <p className="text-gray-600 mt-0.5">
                      Otomatis memfilter & menyajikan data <strong>7 hari minggu lalu</strong> (Senin s/d Minggu).
                    </p>
                  </div>
                </div>

                <div className="bg-white/80 p-2.5 rounded-xl border border-purple-100 flex items-start gap-2">
                  <Calendar size={14} className="text-purple-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-purple-900">2. Bulanan (Tiap Tanggal 1):</span>
                    <p className="text-gray-600 mt-0.5">
                      Otomatis memfilter & menyajikan data <strong>1 bulan penuh bulan lalu</strong> (Tanggal 1 s/d Akhir Bulan).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Schedule List */}
        <div className="max-w-4xl mx-auto px-6 py-6 space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <span className="loading loading-ring loading-lg text-blue-500" />
            </div>
          ) : schedules.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 text-center py-16 px-4 shadow-2xs">
              <CalendarClock size={48} className="mx-auto mb-3 text-gray-300" />
              <h3 className="text-base font-bold text-gray-700">Belum Ada Jadwal Pengiriman</h3>
              <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                Klik tombol "Tambah Jadwal Baru" di atas untuk membuat pengiriman laporan mingguan atau bulanan otomatis.
              </p>
            </div>
          ) : (
            schedules.map((s) => (
              <ScheduleCard
                key={s._id}
                schedule={s}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onToggle={handleToggle}
                onTrigger={handleTrigger}
                triggerLoading={triggerLoading}
              />
            ))
          )}
        </div>

        {/* Modal Create / Edit */}
        {showModal && (
          <ScheduleModal
            initial={editTarget}
            flowList={flowList}
            onClose={() => {
              setShowModal(false);
              setEditTarget(null);
            }}
            onSave={handleSave}
            isLoading={creating || updating}
          />
        )}
      </div>
    </PengelolaSideBarMenu>
  );
}
