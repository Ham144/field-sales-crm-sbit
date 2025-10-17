import mongoose, { Schema } from "mongoose";

//ini dipasangkan perindividu. untuk menentukan customer mana saja yang perlu didatangi individu dalam periode tertentu
const myCustomerSchema = new Schema(
  {
    highlight: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    interval: {
      type: String,
      enum: ["day", "week", "month", "year", "forever"],
      required: true,
      default: "day",
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now(),
    },
    expiredAt: {
      type: Date,
      required: true,
    },
    target: [
      {
        customer: {
          type: String, // Customer number (No field from Customer model)
          required: true,
        },
        targetNumber: {
          type: Number,
          required: true,
        },
      },
    ],
    org: {
      //_id only
      type: String,
      required: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields
  }
);

const MyCustomer = new mongoose.model("MyCustomer", myCustomerSchema);
export default MyCustomer;
