import mongoose from "mongoose";

const downloadProcessSchema = new mongoose.Schema({
  filePath: String,
  month: String,
  org: {
    //_id only
    type: String,
    required: true,
  },
});

const DownloadedProcess = mongoose.model(
  "DownloadedProcess",
  downloadProcessSchema
);
export default DownloadedProcess;
