import mongoose from "mongoose";
import { userSchema } from "./FlowInstance.model.js";

//departement tidak diperlukan lagi diganti jadi vendor
const vendorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  org: {
    //_id only
    type: String,
    required: true,
  },
  members: [userSchema],
});

const Vendor = mongoose.model("Vendor", vendorSchema);
export default Vendor;
