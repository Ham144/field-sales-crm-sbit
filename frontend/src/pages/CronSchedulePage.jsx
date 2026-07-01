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
} from "lucide-react";
import cronScheduleApi from "@/api/cronScheduleApi";
import flowApi from "@/api/flowApi";
import { getAllAccount } from "@/api/authApi";
import PengelolaSideBarMenu from "@/components/PengelolasSideBarMenu";
import { collectDataFromForCron } from "@/api/constant";

// ─── Preset cron options ──────────────────────────────────────────────────────
const DAY_OPTIONS = [
  { label: "Senin", value: "1" },
  { label: "Selasa", value: "2" },
  { label: "Rabu", value: "3" },
  { label: "Kamis", value: "4" },
  { label: "Jumat", value: "5" },
  { label: "Sabtu", value: "6" },
  { label: "Minggu", value: "0" },
];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => ({
  label: `${String(i).padStart(2, "0")}:00 WIB`,
  value: String(i),
}));

const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ isActive, lastRunAt, lastErrorAt }) {
  if (!isActive) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
        <ToggleLeft size={13} /> Nonaktif
      </span>
    );
  }
  if (lastErrorAt && (!lastRunAt || lastErrorAt > lastRunAt)) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">
        <AlertCircle size={13} /> Error
      </span>
    );
  }
  if (lastRunAt) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full font-medium">
        <CheckCircle2 size={13} /> Aktif
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
      <Clock size={13} /> Belum pernah jalan
    </span>
  );
}

// Cari user dari /so/api/auth/getAllAccount dengan debounce
function UserSearchInput({ recipients, onChange }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  // Tutup dropdown jika klik di luar
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target))
        setOpen(false);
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
        // getAllAccount di authApi membungkus argumennya dalam params: { searchKey }
        // Jadi passing { username: val } akan menghasilkan ?searchKey[username]=val
        const res = await getAllAccount({ username: val });

        // SO return bisa [{...}] atau { data: [{...}] }
        const userArray = res?.data || (Array.isArray(res) ? res : []);
        setResults(userArray);
        setOpen(true);
      } catch (err) {
        console.error("User search error:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 450);
  };

  const add = (user) => {
    const email = user.email;
    if (!email) {
      toast.error(`User ${user.username} tidak punya email`);
      return;
    }
    if (recipients.some((r) => r.email === email)) {
      toast.error("Sudah ada");
      return;
    }
    onChange([...recipients, { email, label: user.username }]);
    setSearch("");
    setResults([]);
    setOpen(false);
  };

  const remove = (email) =>
    onChange(recipients.filter((r) => r.email !== email));

  return (
    <div className="space-y-2" ref={wrapperRef}>
      {/* Search input */}
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Cari username..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 loading loading-spinner loading-xs text-blue-400" />
        )}
      </div>

      {/* Dropdown hasil */}
      {open && results.length > 0 && (
        <div className="border border-gray-200 rounded-lg shadow-lg bg-white max-h-44 overflow-y-auto z-10 relative">
          {results.map((user) => {
            const already = recipients.some((r) => r.email === user.email);
            return (
              <button
                key={user._id || user.username}
                type="button"
                disabled={already}
                onClick={() => add(user)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-blue-50 transition-colors text-left ${
                  already ? "opacity-40 cursor-not-allowed" : ""
                }`}
              >
                <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold shrink-0">
                  {(user.username || "?")[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate">{user.username}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {user.email || "Tidak ada email"}
                  </p>
                </div>
                {already && (
                  <span className="ml-auto text-xs text-gray-400">Sudah</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Chips penerima terpilih */}
      <div className="flex flex-wrap gap-1.5">
        {recipients.map((r) => (
          <span
            key={r.email}
            className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full border border-blue-200"
          >
            <Mail size={11} />
            {r.label && <span className="font-medium">{r.label}:</span>}
            {r.email}
            <button
              type="button"
              onClick={() => remove(r.email)}
              className="hover:text-red-500 transition-colors"
            >
              <X size={11} />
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
            className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
              checked
                ? "border-blue-400 bg-blue-50 text-blue-800"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <input
              type="checkbox"
              className="accent-blue-500"
              checked={checked}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...selected, flow._id]
                    : selected.filter((id) => id !== flow._id),
                )
              }
            />
            <div>
              <p className="text-sm font-medium leading-tight">{flow.title}</p>
              {flow.desc && (
                <p className="text-xs text-gray-500 leading-tight">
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

function SimpleWeeklyPicker({ value, onChange }) {
  // Cron: "0 {hour_utc} * * {day}"
  // Kita asumsikan server UTC, jadi WIB (GMT+7) dikurangi 7 jam
  const parseCron = (cron) => {
    const parts = cron.split(" ");
    if (parts.length < 5) return { day: "1", hour: "0" };
    const hourUtc = parseInt(parts[1]);
    const dayUtc = parseInt(parts[4]);

    // UTC to WIB
    let hourWib = hourUtc + 7;
    let dayWib = dayUtc;

    if (hourWib >= 24) {
      hourWib -= 24;
      dayWib = (dayUtc + 1) % 7;
    }
    return { day: String(dayWib), hour: String(hourWib) };
  };

  const { day, hour } = parseCron(value || "0 0 * * 1");

  const update = (newDay, newHour) => {
    const d = parseInt(newDay ?? day);
    const h = parseInt(newHour ?? hour);

    // WIB to UTC
    let hUtc = h - 7;
    let dUtc = d;

    if (hUtc < 0) {
      hUtc += 24;
      dUtc = (d - 1 + 7) % 7;
    }

    const cron = `0 ${hUtc} * * ${dUtc}`;
    const dayLabel = DAY_OPTIONS.find((o) => parseInt(o.value) === d)?.label;
    const hourLabel = HOUR_OPTIONS.find((o) => parseInt(o.value) === h)?.label;
    onChange(cron, `Setiap ${dayLabel} jam ${hourLabel}`);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider ml-1">
            Hari Pengiriman
          </label>
          <div className="relative">
            <select
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400/20 focus:border-blue-400 transition-all cursor-pointer"
              value={day}
              onChange={(e) => update(e.target.value, null)}
            >
              {DAY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider ml-1">
            Waktu (WIB)
          </label>
          <div className="relative">
            <select
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400/20 focus:border-blue-400 transition-all cursor-pointer"
              value={hour}
              onChange={(e) => update(null, e.target.value)}
            >
              {HOUR_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <Clock
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Modal Form (create / edit) ───────────────────────────────────────────────

function ScheduleModal({ initial, flowList, onClose, onSave, isLoading }) {
  const isEdit = !!initial?._id;

  const [name, setName] = useState(initial?.name || "");
  const [collectDataFrom, setCollectDataFrom] = useState(
    initial?.collectDataFrom || "current month",
  );
  const [selectedFlowIds, setSelectedFlowIds] = useState(
    initial?.flowTemplateIds?.map((f) => f._id || f) || [],
  );
  const [recipients, setRecipients] = useState(initial?.recipients || []);
  const [cronExpression, setCronExpression] = useState(
    initial?.cronExpression || "0 0 * * 1",
  );
  const [cronDescription, setCronDescription] = useState(
    initial?.cronDescription || "Setiap Senin jam 07:00 WIB",
  );
  const [isActive, setIsActive] = useState(initial?.isActive !== false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Nama jadwal wajib diisi");
      return;
    }
    if (!collectDataFrom) {
      toast.error("Pilih periode data yang diambil");
      return;
    }
    if (!selectedFlowIds.length) {
      toast.error("Pilih minimal 1 flow template");
      return;
    }
    if (!recipients.length) {
      toast.error("Tambahkan minimal 1 penerima");
      return;
    }
    if (!cronExpression) {
      toast.error("Pilih jadwal pengiriman");
      return;
    }
    onSave({
      name,
      flowTemplateIds: selectedFlowIds,
      recipients,
      cronExpression,
      cronDescription,
      isActive,
      collectDataFrom,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <CalendarClock size={20} className="text-blue-500" />
            {isEdit ? "Edit Jadwal" : "Jadwal Baru"}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Nama */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Nama Jadwal
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Contoh: Laporan Mingguan Tim Sales"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Flow Templates */}
          <div>
            <label className="text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <FileSpreadsheet size={14} /> Flow Template (bisa multi)
            </label>
            <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-1">
              {flowList?.length ? (
                <FlowMultiSelect
                  flowList={flowList}
                  selected={selectedFlowIds}
                  onChange={setSelectedFlowIds}
                />
              ) : (
                <p className="text-sm text-gray-400 text-center py-4">
                  Tidak ada flow template
                </p>
              )}
            </div>
          </div>

          {/* Penerima */}
          <div>
            <label className="text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <Users size={14} /> Penerima Email
            </label>
            <UserSearchInput recipients={recipients} onChange={setRecipients} />
          </div>

          {/* Interval Pengiriman */}
          <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
            <label className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                <CalendarClock size={14} />
              </div>
              Interval Pengiriman
            </label>

            <SimpleWeeklyPicker
              value={cronExpression}
              onChange={(expr, desc) => {
                setCronExpression(expr);
                setCronDescription(desc);
              }}
            />

            <div className="mt-4 pt-3 border-t border-gray-200/60">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-[11px] font-bold text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors uppercase tracking-wider"
              >
                {showAdvanced ? "Sembunyikan" : "Advanced (Cron Format)"}
              </button>

              {showAdvanced && (
                <div className="mt-2 space-y-2 animate-in fade-in slide-in-from-top-1">
                  <input
                    type="text"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                    value={cronExpression}
                    onChange={(e) => setCronExpression(e.target.value)}
                    placeholder="e.g. 0 0 * * 1"
                  />
                  <input
                    type="text"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                    value={cronDescription}
                    onChange={(e) => setCronDescription(e.target.value)}
                    placeholder="Deskripsi jadwal..."
                  />
                </div>
              )}
            </div>

            {cronDescription && !showAdvanced && (
              <p className="text-[11px] font-medium text-blue-600 mt-3 flex items-center gap-1.5 bg-blue-50/50 px-2 py-1 rounded-md w-fit">
                <CheckCircle2 size={12} /> {cronDescription}
              </p>
            )}
          </div>

          {/* Collect Data From */}
          <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
            <label className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                <CalendarClock size={14} />
              </div>
              periode data yang diambil
            </label>

            <select
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400/20 focus:border-blue-400 transition-all cursor-pointer"
              value={collectDataFrom}
              onChange={(e) => setCollectDataFrom(e.target.value)}
            >
              {collectDataFromForCron.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          {/* Toggle aktif */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-700">
              Aktifkan Jadwal
            </span>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`transition-colors ${isActive ? "text-emerald-500" : "text-gray-400"}`}
            >
              {isActive ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {isLoading
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Buat Jadwal"}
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

  return (
    <div
      className={`bg-white rounded-xl border shadow-sm transition-all ${
        schedule.isActive ? "border-gray-200" : "border-gray-200 opacity-70"
      }`}
    >
      {/* Card header */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-gray-800 truncate">
                {schedule.name}
              </h3>
              <StatusBadge
                isActive={schedule.isActive}
                lastRunAt={schedule.lastRunAt}
                lastErrorAt={schedule.lastErrorAt}
              />
            </div>
            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
              <Clock size={11} />{" "}
              {schedule.cronDescription || schedule.cronExpression}
              {schedule.collectDataFrom && (
                <>
                  <span className="text-xs text-gray-500">
                    collect data from:{" "}
                  </span>
                  <span className="text-xs text-gray-500">
                    {schedule.collectDataFrom}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Toggle */}
            <button
              onClick={() => onToggle(schedule)}
              title={schedule.isActive ? "Nonaktifkan" : "Aktifkan"}
              className={`p-1.5 rounded-lg transition-colors ${
                schedule.isActive
                  ? "text-emerald-500 hover:bg-emerald-50"
                  : "text-gray-400 hover:bg-gray-100"
              }`}
            >
              {schedule.isActive ? (
                <ToggleRight size={20} />
              ) : (
                <ToggleLeft size={20} />
              )}
            </button>

            {/* Trigger */}
            <button
              onClick={() => onTrigger(schedule)}
              disabled={triggerLoading === schedule._id}
              title="Kirim sekarang"
              className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition-colors disabled:opacity-50"
            >
              {triggerLoading === schedule._id ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Play size={16} />
              )}
            </button>

            {/* Edit */}
            <button
              onClick={() => onEdit(schedule)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"
            >
              <Pencil size={16} />
            </button>

            {/* Delete */}
            <button
              onClick={() => onDelete(schedule)}
              className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Summary chips */}
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
          <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-100 flex items-center gap-1">
            <FileSpreadsheet size={10} /> {templates.length} template
          </span>
          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100 flex items-center gap-1">
            <Mail size={10} /> {schedule.recipients?.length || 0} penerima
          </span>
          <span className="bg-gray-50 text-gray-600 px-2 py-0.5 rounded-full border border-gray-200 font-mono">
            {schedule.cronExpression}
          </span>
        </div>

        {/* Expand button */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors"
        >
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          {expanded ? "Sembunyikan detail" : "Lihat detail"}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-100 p-4 space-y-3 bg-gray-50 rounded-b-xl">
          {/* Templates */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
              Flow Templates
            </p>
            <div className="space-y-1">
              {templates.map((t) => (
                <div
                  key={t._id || t}
                  className="flex items-center gap-2 text-sm"
                >
                  <FileSpreadsheet
                    size={13}
                    className="text-purple-400 shrink-0"
                  />
                  <span className="font-medium">
                    {t.title || String(t._id || t)}
                  </span>
                  {t.desc && (
                    <span className="text-gray-400 truncate text-xs">
                      — {t.desc}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recipients */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">
              Penerima
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(schedule.recipients || []).map((r, i) => (
                <span
                  key={i}
                  className="bg-white border border-gray-200 text-xs px-2 py-0.5 rounded-full text-gray-700 flex items-center gap-1"
                >
                  <Mail size={10} className="text-blue-400" />
                  {r.label ? (
                    <span className="font-medium">{r.label}:</span>
                  ) : null}
                  {r.email}
                </span>
              ))}
            </div>
          </div>

          {/* Last run info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Terakhir Jalan
              </p>
              <p className="text-sm text-gray-700 mt-0.5">
                {schedule.lastRunAt
                  ? new Date(schedule.lastRunAt).toLocaleString("id-ID")
                  : "—"}
              </p>
            </div>
            {schedule.lastErrorMessage && (
              <div>
                <p className="text-xs font-semibold text-red-400 uppercase tracking-wide">
                  Error Terakhir
                </p>
                <p className="text-xs text-red-600 mt-0.5 line-clamp-2">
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

// ─── Main Page ────────────────────────────────────────────────────────────────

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
      toast.success("Jadwal berhasil dibuat!");
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
      setShowModal(false);
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal membuat jadwal"),
  });

  const { mutateAsync: updateSchedule, isPending: updating } = useMutation({
    mutationFn: ({ id, body }) => cronScheduleApi.update(id, body),
    onSuccess: () => {
      toast.success("Jadwal berhasil diupdate!");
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
      toast.success("Jadwal dihapus");
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
    },
    onError: (err) =>
      toast.error(err?.response?.data?.message || "Gagal menghapus"),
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
    if (!window.confirm(`Hapus jadwal "${schedule.name}"?`)) return;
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
        toast.success(res.message || "Berhasil dikirim!");
      } else {
        toast.error(res.message || "Gagal mengirim");
      }
      qc.invalidateQueries({ queryKey: ["cron-schedules"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Gagal trigger");
    } finally {
      setTriggerLoading(null);
    }
  };

  return (
    <PengelolaSideBarMenu>
      <div className="min-h-screen bg-gray-50 -m-6">
        {/* Hero header */}
        <div className="bg-white border-b border-gray-200 px-6 py-6">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <CalendarClock size={24} className="text-blue-500" />
                Auto Kirim Laporan
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Atur jadwal pengiriman laporan Excel mingguan ke email otomatis
              </p>
            </div>
            <button
              onClick={() => {
                setEditTarget(null);
                setShowModal(true);
              }}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all hover:shadow-md active:scale-95"
            >
              <Plus size={17} /> Tambah Jadwal
            </button>
          </div>
        </div>

        {/* Info banner */}
        <div className="max-w-3xl mx-auto px-6 pt-5">
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3 text-sm">
            <Info size={18} className="text-blue-500 shrink-0 mt-0.5" />
            <div className="text-blue-700">
              <strong>Cara kerja:</strong> Setiap jadwal akan otomatis generate
              file Excel dari flow template yang dipilih, mengambil data sejak{" "}
              <strong>cron terakhir</strong> (maks. interval jadwal, mis. 7 hari
              untuk jadwal mingguan), lalu dikirim via email SMTP ke semua
              penerima. Format file sama persis dengan{" "}
              <em>Download Detail (Table Column)</em>.
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-3xl mx-auto px-6 py-5 space-y-3">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <span className="loading loading-ring loading-lg text-blue-400" />
            </div>
          ) : schedules.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <CalendarClock size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium">Belum ada jadwal</p>
              <p className="text-sm mt-1">
                Klik "Tambah Jadwal" untuk membuat jadwal pengiriman pertama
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

        {/* Modal */}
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
