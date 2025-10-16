/*
/Schema ini untuk menyimpan pengaturan preferensi user terkait, bisa ditentukan oleh 
/
*/

import mongoose from "mongoose";
import { userSchema } from "./FlowInstance.model.js";

const applicationSettingsSchema = new mongoose.Schema({
  org: {
    //_id only
    type: String,
    required: true,
    unique: true,
  },
  //config pencegahan pengunjungan toko sama
  days: {
    type: Number,
    required: true,
    default: 28,
  },
  SMDManagement: [userSchema],
  isCustomerAroundSectionShow: {
    type: Boolean,
    required: true,
    default: true,
  },
});

const ApplicationSettings = mongoose.model(
  "ApplicationSettings",
  applicationSettingsSchema
);
export default ApplicationSettings;
