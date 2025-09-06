import React from "react";
import { renderHelpText } from "./PreviewFlow";
import { ClockArrowDownIcon, ClockArrowUpIcon } from "lucide-react";
import ModalClockIn from "./ModalClockIn";

const ClockInClockOut = ({
  input,
  baseProps,
  isRequirementInput,
  inputRefs,
  isOnlyPreview,
}) => {
  return (
    <div
      ref={(el) => (inputRefs.current[input._id] = el)}
      id={input._id}
      className="space-y-2"
    >
      {renderHelpText(input)}
      <div className="grid grid-cols-2 gap-2">
        <div className="form-control">
          <label className="label">
            <span className="label-text">Jam Masuk</span>
          </label>
          <button
            {...baseProps}
            className="btn btn-primary  text-primary-content gap-2"
            onClick={() => {
              document.getElementById("modalClockIn").showModal();
            }}
          >
            <ClockArrowUpIcon />
            Clock-In
          </button>
        </div>
        <div className="form-control">
          <label className="label">
            <span className="label-text">Jam Keluar</span>
          </label>
          <button
            {...baseProps}
            className="btn btn-primary  text-primary-content"
          >
            <ClockArrowDownIcon />
            Clock-Out
          </button>
        </div>
      </div>
      <ModalClockIn key={"modalClockIn"} baseProps={baseProps} input={input} />
    </div>
  );
};

export default ClockInClockOut;
