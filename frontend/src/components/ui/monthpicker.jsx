import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  [
    { number: 0, name: "Jan" },
    { number: 1, name: "Feb" },
    { number: 2, name: "Mar" },
    { number: 3, name: "Apr" },
  ],
  [
    { number: 4, name: "May" },
    { number: 5, name: "Jun" },
    { number: 6, name: "Jul" },
    { number: 7, name: "Aug" },
  ],
  [
    { number: 8, name: "Sep" },
    { number: 9, name: "Oct" },
    { number: 10, name: "Nov" },
    { number: 11, name: "Dec" },
  ],
];

export default function MonthPicker({
  onMonthSelect,
  selectedMonth,
  minDate,
  maxDate,
  disabledDates = [],
}) {
  const [menuYear, setMenuYear] = useState(
    selectedMonth?.getFullYear() ?? new Date().getFullYear()
  );

  const disabledDatesMapped = disabledDates?.map((d) => ({
    year: d.getFullYear(),
    month: d.getMonth(),
  }));

  return (
    <div className="min-w-[240px] w-[280px] p-3 rounded-lg bg-white shadow-lg border border-gray-200">
      {/* Header Tahun */}
      <div className="flex justify-center items-center relative py-1 mb-2">
        <button
          onClick={() => setMenuYear(menuYear - 1)}
          className="absolute left-1 p-1 rounded hover:bg-gray-100"
        >
          <ChevronLeft className="h-4 w-4 text-gray-600" />
        </button>

        <div className="text-sm font-medium text-gray-800">{menuYear}</div>

        <button
          onClick={() => setMenuYear(menuYear + 1)}
          className="absolute right-1 p-1 rounded hover:bg-gray-100"
        >
          <ChevronRight className="h-4 w-4 text-gray-600" />
        </button>
      </div>

      {/* Grid Bulan */}
      <table className="w-full">
        <tbody>
          {MONTHS.map((row, i) => (
            <tr key={i} className="flex w-full">
              {row.map((m) => {
                const isSelected =
                  selectedMonth &&
                  selectedMonth.getMonth() === m.number &&
                  selectedMonth.getFullYear() === menuYear;

                const isDisabled =
                  (maxDate &&
                    (menuYear > maxDate.getFullYear() ||
                      (menuYear === maxDate.getFullYear() &&
                        m.number > maxDate.getMonth()))) ||
                  (minDate &&
                    (menuYear < minDate.getFullYear() ||
                      (menuYear === minDate.getFullYear() &&
                        m.number < minDate.getMonth()))) ||
                  (disabledDatesMapped?.some(
                    (d) => d.year === menuYear && d.month === m.number
                  ));

                return (
                  <td key={m.number} className="w-1/4 p-1">
                    <button
                      disabled={isDisabled}
                      onClick={() =>
                        onMonthSelect &&
                        onMonthSelect(new Date(menuYear, m.number, 1))
                      }
                      className={`w-full py-2 rounded-md text-sm transition-colors
                        ${
                          isSelected
                            ? "bg-indigo-600 text-white"
                            : "hover:bg-indigo-100 text-gray-700"
                        }
                        ${isDisabled ? "opacity-40 cursor-not-allowed" : ""}
                      `}
                    >
                      {m.name}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
