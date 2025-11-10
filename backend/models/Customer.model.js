import mongoose from "mongoose";

const customerWithCoordinatesSchema = new mongoose.Schema(
  {
    No: String, // penghubung ke api customer midcsi
    Name: String,
    recomendations: [
      //last 90 days
      {
        No: String,
        Brand: String,
        Description: String,
        PreviousQuantity: Number,
        UpdatedAt: Date,
      },
    ], //No product
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
      },
      coordinates: {
        type: [Number], // [long, latt]
        required: true, //note: di FE (leaflet, chrome, google semua pake [latt,long] cuma di mongodb [long, latt] )
      },
      requestCoordinate: {
        type: Boolean,
        default: false,
      },
    },
    kondisiToko: {
      type: [String],
      default: "normal",
    },
    galleries: [{ title: String, url: String }],
  },
  { timestamps: true }
);

customerWithCoordinatesSchema.index({ No: 1 }, { unique: true });
customerWithCoordinatesSchema.index({ location: "2dsphere" });

const customerWithCoordinates = mongoose.model(
  "Customer",
  customerWithCoordinatesSchema
);
export default customerWithCoordinates;
