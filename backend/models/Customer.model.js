import mongoose from "mongoose";

const customerWithCoordinatesSchema = new mongoose.Schema(
  {
    No: String, //penghubung ke api customer midcsi
    coordinates: {
      type: "Point",
      coordinates: [Number, Number], //longtitude, lattitude
    },
  },
  { timestamps: true }
);

customerSchema.index({ No: 1 }, { unique: true });
db.users.createIndex({ location: "2dsphere" });

const customerWithCoordinates = mongoose.model(
  "Customer",
  customerWithCoordinatesSchema
);
export default customerWithCoordinates;
