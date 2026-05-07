import { Router } from "express";
import multer from "multer";
import fs from "fs";
import sharp from "sharp";

const router = Router();

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    const name = Date.now() + "-" + file.originalname.replace(/\s/g, "_");
    cb(null, name);
  },
});

const upload = multer({ storage });

router.post("/upload/img", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const inputPath = req.file.path;
    const outputPath = `uploads/compressed-${req.file.filename}`;
    await sharp(inputPath).jpeg({ quality: 70 }).toFile(outputPath);
    fs.unlinkSync(inputPath);

    // Database simpan: "uploads/compressed-123.jpg"
    res.json({
      url: outputPath,
    });
  } catch (err) {
    console.error("Image processing error:", err);
    res.status(500).json({ message: "Image processing failed" });
  }
});

router.delete("/upload/cancel", async (req, res) => {
  const { url } = req.query;

  try {
    await cancelUpload(url);
    res.json({ message: "Image deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Image deletion failed" });
  }
});

export const cancelUpload = async (url) => {
  if (!url) return;
  const outputPath = url.split("/").pop();
  const filePath = `uploads/${outputPath}`;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log("file deleted succes");
    }
  } catch (err) {
    console.log("gagal membatalkan gambar ", err);
  }
};

export default router;
