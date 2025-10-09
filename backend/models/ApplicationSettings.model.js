/*
/Schema ini untuk menyimpan pengaturan preferensi user terkait, bisa ditentukan oleh
/
*/

import mongoose from "mongoose";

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
  SMDManagement: [
    {
      email: String,
      username: String,
    },
  ],
});

const ApplicationSettings = mongoose.model(
  "ApplicationSettings",
  applicationSettingsSchema
);
export default ApplicationSettings;
