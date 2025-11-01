import mongoose from "mongoose";

const IndividuTargetSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    org: {
      //_id only
      type: String,
      required: true,
    },
    expiredAt: {
      type: Date,
      required: true,
    },
    mode: {
      type: String,
      enum: ["byProductQuantity", "byVisitQuantity"],
      required: true,
      default: "byVisitQuantity",
    },
    interval: {
      type: String,
      enum: ["day", "week", "month", "year", "forever"],
      required: true,
      default: "day",
    },
    targetNumber: {
      type: Number,
      required: true,
      default: 6,
    },
  },
  { timestamps: true }
);

const IndividuTarget = mongoose.model("IndividuTarget", IndividuTargetSchema);
export default IndividuTarget;
