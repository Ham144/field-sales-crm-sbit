import mongoose from "mongoose";
import { userSchema } from "./FlowInstance.model.js";

//depracated, departement tidak diperlukan lagi
const departmentSchema = new mongoose.Schema({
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

const Department = mongoose.model("Department", departmentSchema);
export default Department;
