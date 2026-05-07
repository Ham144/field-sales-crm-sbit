import React, { useState } from "react";
import { Star } from "lucide-react";
import { renderHelpText } from "./PreviewFlow";
import { useResponseCollector } from "@/store";

const StarInput = ({
  input,
  isOnlyPreview,
  inputRefs,
  baseProps,
  statusIndex,
  isRequirementInput,
}) => {
  const {
    setRequestData,
    setRequirement,
    requestData,
    statuses,
    currentStatusIndex,
  } = useResponseCollector();

  const [hover, setHover] = useState(0);

  const value = isRequirementInput
    ? Number((statuses[statusIndex]?.requirementsData || {})[input._id]) || 0
    : Number(requestData[input._id]) || 0;

  const handleClick = (rating) => {
    if (baseProps?.disabled) return;
    if (isRequirementInput) {
      setRequirement(currentStatusIndex, input._id, rating);
    } else {
      setRequestData(input._id, rating);
    }
  };

  return (
    <div
      ref={(el) => (inputRefs.current[input._id] = el)}
      id={input._id}
      className="space-y-2 p-1"
    >
      {renderHelpText(input)}
      <div className="flex flex-wrap items-center gap-1 sm:gap-2">
        {[...Array(10)].map((_, index) => {
          const ratingValue = index + 1;
          return (
            <button
              key={ratingValue}
              type="button"
              disabled={baseProps?.disabled}
              className={`focus:outline-none transition-all duration-200 ${
                baseProps?.disabled 
                  ? "cursor-default" 
                  : "cursor-pointer hover:scale-125 active:scale-95"
              }`}
              onClick={() => handleClick(ratingValue)}
              onMouseEnter={() => !baseProps?.disabled && setHover(ratingValue)}
              onMouseLeave={() => !baseProps?.disabled && setHover(0)}
              aria-label={`Rate ${ratingValue} out of 10`}
            >
              <Star
                size={28}
                className={`${
                  ratingValue <= (hover || value)
                    ? "fill-yellow-400 text-yellow-500"
                    : "text-gray-300 dark:text-gray-600"
                } transition-colors duration-200`}
              />
            </button>
          );
        })}
        {value > 0 && (
          <div className="ml-2 px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded-full text-sm font-bold border border-yellow-200 dark:border-yellow-800">
            {value} / 10
          </div>
        )}
      </div>
    </div>
  );
};

export default StarInput;
