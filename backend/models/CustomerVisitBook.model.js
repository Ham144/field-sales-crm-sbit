import mongoose from "mongoose";

const customerVisitBookSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: "Customer",
  },
  visitDate: {
    type: Date,
    required: true,
  },
  username: {
    type: String,
    required: true,
  },
  isVisited: {
    type: Boolean,
    required: true,
    default: false,
  },
});

const CustomerVisitBook = mongoose.model(
  "CustomerVisitBook",
  customerVisitBookSchema
);
export default CustomerVisitBook;
