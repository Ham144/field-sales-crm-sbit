import { Check, CheckCircle2Icon } from "lucide-react";
import { useNavigate } from "react-router";

const MyCustomerCard = ({ customer, onClick }) => {
  const progress = Math.min(
    (customer.visitCount / customer.targetNumber) * 100,
    100
  );

  const navigate = useNavigate();

  return (
    <div
      onClick={onClick}
      className="flex hover:cursor-pointer items-center justify-between p-2 bg-white border-b border-gray-100 hover:bg-gray-50 transition-colors"
    >
      <div
        onClick={() => navigate(`/book-visit?myCustomerId=${customer._id}`)}
        className="flex items-center gap-3 flex-1 min-w-0"
      >
        {/* Progress Circle Mini */}
        <div className="relative w-6 h-6 flex-shrink-0">
          <svg className="w-6 h-6 transform -rotate-90" viewBox="0 0 24 24">
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="#E5E7EB"
              strokeWidth="2"
              fill="none"
            />
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke={progress >= 100 ? "#10B981" : "#3B82F6"}
              strokeWidth="2"
              fill="none"
              strokeDasharray={`${progress} 100`}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold">
            {customer.visitCount}
          </span>
        </div>

        {/* Customer Info */}
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 text-sm truncate">
            {customer.Name}
          </h4>
          <p className="text-xs text-gray-500">
            {customer.visitBook ? (
              <span className="flex items-center gap-1">
                <CheckCircle2Icon />
                terjadwal
              </span>
            ) : (
              <span>belum di jadwal</span>
            )}
          </p>
        </div>
      </div>

      {/* Visit Count */}
      <span className="text-xs font-medium text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded flex-shrink-0">
        {customer.visitCount}/{customer.targetNumber}
      </span>
    </div>
  );
};

export default MyCustomerCard;
