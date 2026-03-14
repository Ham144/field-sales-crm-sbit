/*
/Schema ini untuk menyimpan pengaturan preferensi user terkait, bisa ditentukan oleh 
/
*/

import mongoose from "mongoose";
import { userSchema } from "./FlowInstance.model.js";

//application setting ini satu per organisasi
const applicationSettingsSchema = new mongoose.Schema({
  org: {
    //_id only
    type: String,
    required: true,
    unique: true,
  },
  //config pencegahan pengunjungan toko sama default
  days: {
    type: Number,
    required: true,
    default: 28,
  },
  //config pencegahan pengunjungan toko sama lebih spesifik
  //jika tidak nemu nama disini maka fallback ke field days
  specificUserIntervalDays: [
    {
      username: {
        type: String,
        required: true
      },
      days: {
        type: Number,
        required: true,
        default: 60,
      },
    }
  ],
  SMDManagement: [userSchema],
  isCustomerAroundSectionShow: {
    type: Boolean,
    required: true,
    default: true,
  },
  whitelistCustomer: [
    //customer yang bisa dikunjungi berkali kali tanpa aturan
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
    },
  ],
});

const ApplicationSettings = mongoose.model(
  "ApplicationSettings",
  applicationSettingsSchema
);
export default ApplicationSettings;
