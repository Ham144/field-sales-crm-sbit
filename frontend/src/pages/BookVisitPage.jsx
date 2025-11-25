import myCustomerApi from "@/api/myCustomerApi";
import { CustomerVisitBookApi } from "@/api/CustomerVisitBook.api";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [params] = useSearchParams();
  const [myCustomerId, setMyCustomerId] = useState(params.get("myCustomerId"));

  const { data: customers, isPending: loading } = useQuery({
    queryKey: ["my-customers", myCustomerId],
    queryFn: async () => {
      const res = await myCustomerApi.getMyCustomer();
      return res.data;
    },
    refetchOnReconnect: true,
  });

  const filteredCustomers = useMemo(() => {
    if (!customers) return [];
    const normalizedSearch = searchTerm.trim().toLowerCase();
    if (!normalizedSearch) return customers;
    return customers.filter((customer) => {
      const nameMatch = customer.Name?.toLowerCase().includes(normalizedSearch);
      const highlightMatch = customer.highlight
        ?.toLowerCase()
        .includes(normalizedSearch);
      return nameMatch || highlightMatch;
    });
  }, [customers, searchTerm]);

  const { data: bookedVisits, refetch: refetchdata } = useQuery({
    queryKey: [
      "show-customer-booked",
      myCustomerId,
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
    ],
    queryFn: async () => {
      const res = await CustomerVisitBookApi.showCustomer(
        myCustomerId,
        currentDate.getFullYear(),
        currentDate.getMonth() + 1
      );
      return res.data;
    },
    enabled: Boolean(myCustomerId),
  });

  // Book visit mutation
  const bookVisitMutation = useMutation({
    mutationFn: async ({ customerId, visitDate }) => {
      const res = await CustomerVisitBookApi.bookToggle({
        customerId,
        visitDate,
      });
      return res.data;
    },
    onError: (error) => {
      console.error("Booking error:", error);
      toast.error(error.response?.data?.message);
    },
  });

  // Get days in month
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  // Get first day of month (0 = Sunday, 1 = Monday, etc.)
  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  // Format date to YYYY-MM-DD
  const formatDate = (year, month, day) => {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;
  };

  // Check if day is fully booked (3 or more visits)
  const isBooked = (day) => {
    const dateStr = formatDate(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    const count = bookedVisits?.visitCounts?.[dateStr] || 0;
    return count >= 3;
  };

  // Check if day is in the past
  const isPast = (day) => {
    const today = new Date();
    const checkDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    return (
      checkDate <
      new Date(today.getFullYear(), today.getMonth(), today.getDate())
    );
  };

  // Check if day is selected
  const isSelected = (day) => {
    if (!selectedDate) return false;
    return (
      selectedDate.getFullYear() === currentDate.getFullYear() &&
      selectedDate.getMonth() === currentDate.getMonth() &&
      selectedDate.getDate() === day
    );
  };

  // Check if day is already booked by this customer
  const isBookedByCustomer = (day) => {
    if (!bookedVisits || !bookedVisits.bookedDates) return false;

    // Use local Y-M-D string to match backend ISO date keys (UTC day)
    const dateStr = formatDate(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );

    // Direct string comparison only to avoid timezone shifts
    return bookedVisits.bookedDates.includes(dateStr);
  };

  // Handle day click
  const handleDayClick = (day) => {
    if (isPast(day) && !isBookedByCustomer(day)) {
      toast.info("Cannot book a past date");
      return;
    }

    if (isBooked(day)) {
      toast.info("This day is fully booked (maximum 3 customers per day)");
      return;
    }

    if (!myCustomerId) {
      toast.info("Please select a customer first");
      return;
    }

    const newDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    setSelectedDate(newDate);
    const dateStr = formatDate(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );

    // Check if already booked before mutation
    const isAlreadyBooked = isBookedByCustomer(day);

    // Toggle booking for this date
    bookVisitMutation.mutate(
      {
        customerId: myCustomerId,
        visitDate: dateStr,
      },
      {
        onSuccess: (data) => {
          // Force refetch to update UI
          refetchdata().then(() => {
            // After refetch, show appropriate message
            if (isAlreadyBooked) {
              toast.success("Visit booking removed");
            } else {
              toast.success("Visit booking added");
            }
          });
        },
      }
    );

    // Show immediate feedback
    if (isAlreadyBooked) {
      toast.info("Removing booking...");
    } else {
      toast.info("Adding booking...");
    }
  };

  // Navigate to previous month
  const handlePreviousMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1)
    );
    setSelectedDate(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1)
    );
    setSelectedDate(null);
  };

  // Generate calendar days
  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const calendarDays = [];

  // Add empty cells for days before month starts
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }

  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  useEffect(() => {
    setMyCustomerId(params.get("myCustomerId"));
  }, [params.get("myCustomerId")]);

  return (
    <div className="flex h-screen backdrop">
      {/* Sidebar - hidden on mobile, visible on md+ */}
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden transition-opacity ${
          sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setSidebarOpen(false)}
      />
      <div
        className={`fixed left-0 top-0 h-full w-64 z-50 md:relative md:z-auto md:translate-x-0 transition-transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <aside className="w-64 bg-white border-r border-gray-200 shadow-sm flex flex-col h-full">
          {/* Header */}
          <div className="p-4 md:p-6 border-b border-gray-200">
            <h1 className="text-lg md:text-xl font-bold text-gray-900">
              Customers
            </h1>
            <p className="text-xs md:text-sm text-gray-500 mt-1">
              Select a customer to book a visit
            </p>
          </div>

          {/* Customer List */}
          <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 ">
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-16 bg-gray-100 rounded-lg animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div>
                  <label className="text-xs font-semibold text-gray-600 block mb-1 uppercase tracking-wide">
                    Search
                  </label>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search customer name"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {filteredCustomers?.length > 0 ? (
                  filteredCustomers?.map((customer) => (
                    <button
                      key={customer._id}
                      onClick={() => {
                        setMyCustomerId(customer._id);
                      }}
                      className={`w-full text-left p-3 md:p-4 rounded-lg transition-all ${
                        myCustomerId === customer._id
                          ? "bg-blue-50 border-2 border-blue-500 shadow-md"
                          : "bg-gray-50 border-2 border-transparent hover:bg-gray-100"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm md:text-base text-gray-900 truncate">
                            {customer.Name}
                          </div>
                          <div className="text-xs md:text-sm text-gray-500 truncate">
                            {customer.highlight}
                          </div>
                        </div>
                        <div className="relative ml-3 flex-shrink-0">
                          <svg
                            className="w-12 h-12 transform -rotate-90"
                            viewBox="0 0 36 36"
                          >
                            <path
                              className="text-gray-200"
                              stroke="currentColor"
                              strokeWidth="3"
                              fill="none"
                              d="M18 2.084
                          a 15.915 15.915 0 0 1 0 31.83
                          a 15.915 15.915 0 0 1 0 -31.83"
                            />
                            <path
                              className="text-blue-500"
                              stroke="currentColor"
                              strokeWidth="3"
                              strokeDasharray={`${Math.min(
                                (customer.visitCount /
                                  (customer.targetNumber || 1)) *
                                  100,
                                100
                              )}, 100`}
                              strokeLinecap="round"
                              fill="none"
                              d="M18 2.084
                          a 15.915 15.915 0 0 1 0 31.83
                          a 15.915 15.915 0 0 1 0 -31.83"
                            />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold text-gray-700">
                              {customer.visitCount}/{customer.targetNumber}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-xs md:text-sm text-gray-500 text-center py-8 border border-dashed border-gray-200 rounded-lg">
                    {searchTerm
                      ? "No customers match your search"
                      : "No customers available"}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-3 md:p-4 border-t border-gray-200 bg-gray-50">
            <p className="text-xs text-gray-500 text-center">
              {filteredCustomers.length} customer
              {filteredCustomers.length !== 1 ? "s" : ""} shown
            </p>
          </div>
        </aside>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto flex flex-col ">
        <div className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">Book Visit</h1>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg
              className="w-6 h-6 text-gray-900"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
        {myCustomerId && (
          <div className="flex-1 overflow-auto p-4 md:p-8 pb-20">
            <div className="max-w-4xl mx-auto">
              {/* Header */}
              <div className="mb-6 md:mb-8">
                <h2 className="text-2xl md:text-3xl font-bold text-primary-content">
                  {customers?.find((c) => c._id === myCustomerId)?.Name}
                </h2>
                <p className="text-sm md:text-base text-gray-600 mt-2">
                  Select an available date for your visit
                </p>
              </div>

              {loading ? (
                <div className="bg-white rounded-lg shadow p-6 md:p-8 text-center">
                  <div className="inline-block animate-spin">
                    <div className="h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
                  </div>
                  <p className="mt-4 text-gray-600">
                    Loading available dates...
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-lg p-4 md:p-8">
                  {/* Month Navigation */}
                  <div className="flex items-center justify-between mb-6 md:mb-8 gap-2 md:gap-4">
                    <button
                      onClick={handlePreviousMonth}
                      className="px-3 md:px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors text-sm md:text-base"
                    >
                      ← Prev
                    </button>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-900 text-center flex-1">
                      {currentDate.toLocaleString("default", {
                        month: "long",
                        year: "numeric",
                      })}
                    </h3>
                    <button
                      onClick={handleNextMonth}
                      className="px-3 md:px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors text-sm md:text-base"
                    >
                      Next →
                    </button>
                  </div>

                  {/* Weekday Headers */}
                  <div className="grid grid-cols-7 gap-1 md:gap-2 mb-3 md:mb-4">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]?.map(
                      (day) => (
                        <div
                          key={day}
                          className="text-center font-semibold text-gray-600 py-2 text-xs md:text-sm"
                        >
                          {day}
                        </div>
                      )
                    )}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1 md:gap-2">
                    {calendarDays?.map((day, index) => {
                      if (day === null) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="aspect-square"
                          />
                        );
                      }

                      const dayIsPast = isPast(day);
                      const dayIsBooked = isBooked(day);
                      const dayIsBookedByCustomer = isBookedByCustomer(day);
                      const dayIsSelected = isSelected(day);
                      const dayIsAvailable = !dayIsPast && !dayIsBooked;

                      const dateStr = formatDate(
                        currentDate.getFullYear(),
                        currentDate.getMonth(),
                        day
                      );

                      let dayClasses =
                        "aspect-square rounded-lg font-semibold text-xs md:text-sm transition-all flex items-center justify-center relative ";

                      if (dayIsBookedByCustomer) {
                        dayClasses +=
                          "bg-blue-600 text-white shadow-lg scale-105 cursor-pointer hover:bg-blue-700";
                      } else if (dayIsPast) {
                        dayClasses +=
                          "bg-gray-300 text-gray-500 cursor-not-allowed opacity-60";
                      } else if (dayIsBooked) {
                        dayClasses +=
                          "bg-red-300 text-red-800 cursor-not-allowed";
                      } else if (dayIsAvailable) {
                        dayClasses +=
                          "bg-green-500 text-white cursor-pointer hover:bg-green-600 shadow-md hover:shadow-lg hover:scale-105";
                      }

                      // Get visit count for this day (direct lookup)
                      const visitCount =
                        bookedVisits?.visitCounts?.[dateStr] || 0;

                      return (
                        <button
                          key={day}
                          onClick={() => handleDayClick(day)}
                          disabled={dayIsBooked}
                          className={dayClasses}
                        >
                          <span>{day}</span>
                          {visitCount > 0 && (
                            <span className="absolute top-0.5 right-0.5 text-[8px] bg-white text-gray-800 rounded-full w-4 h-4 flex items-center justify-center font-bold shadow-sm">
                              {visitCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className="mt-6 md:mt-8 pt-4 md:pt-6 border-t border-gray-200">
                    <p className="text-xs md:text-sm font-semibold text-gray-700 mb-3">
                      Legend:
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-4 md:w-6 h-4 md:h-6 bg-green-500 rounded" />
                        <span className="text-xs md:text-sm text-gray-600">
                          Available
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 md:w-6 h-4 md:h-6 bg-blue-600 rounded" />
                        <span className="text-xs md:text-sm text-gray-600">
                          Booked by you
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 md:w-6 h-4 md:h-6 bg-red-300 rounded" />
                        <span className="text-xs md:text-sm text-gray-600">
                          Fully booked (≥3)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 md:w-6 h-4 md:h-6 bg-gray-300 rounded" />
                        <span className="text-xs md:text-sm text-gray-600">
                          Past date
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">
                      <span className="font-semibold">Note:</span> Numbers on
                      calendar days show current booking count. Maximum 3
                      bookings per day.
                    </p>
                  </div>

                  {/* Selected Date Display */}
                  {selectedDate && (
                    <div className="mt-4 md:mt-6 p-3 md:p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                      <p className="text-xs md:text-sm text-gray-600">
                        Selected Date:
                      </p>
                      <p className="text-base md:text-lg font-bold text-blue-600 mt-1">
                        {selectedDate.toLocaleDateString("en-US", {
                          weekday: "short",
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
