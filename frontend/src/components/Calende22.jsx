import { useState } from "react";
import { CalendarDays } from "lucide-react"; // optional icon

export default function Calendar22({ date, setDate, label }) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-primary-content">
        {label}
      </label>

      <div className="relative">
        <button
          type="button"
          onClick={() => setShowPicker(!showPicker)}
          className="w-full flex items-center justify-between rounded-xl border border-gray-300 bg-white px-3 py-2 text-left shadow-sm hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <span className="text-gray-900">
            {date ? new Date(date).toLocaleDateString() : "Select a date"}
          </span>
          <CalendarDays className="h-5 w-5 text-gray-500" />
        </button>

        {showPicker && (
          <input
            type="date"
            value={date ? new Date(date).toISOString().split("T")[0] : ""}
            onChange={(e) => {
              setDate(e.target.value);
              setShowPicker(false);
            }}
            className="absolute top-0 left-0 opacity-0 w-full h-full cursor-pointer"
          />
        )}
      </div>
    </div>
  );
}
