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

    // Resize/compress pakai sharp
    await sharp(inputPath)
      .jpeg({ quality: 70 }) // kompres ke 70%
      .toFile(outputPath);

    //  hapus file asli supaya hemat storage
    fs.unlinkSync(inputPath);

    // const url = `${req.protocol}://${req.get("host")}/${outputPath}`;
    const url = `${
      process.env.BASE_URL == "production"
        ? process.env.FRONTEND_BASE_URL_PROD
        : process.env.FRONTEND_BASE_URL_DEV
    }/${outputPath}`;

    res.json({ url });
  } catch (err) {
    console.error(err);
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
  const outputPath = url.split("/").pop();
  const filePath = `uploads/${outputPath}`;
  await fs.unlinkSync(filePath, (err) => {
    if (err) {
      console.log("gagal membatalkan gambar ");
    } else {
      console.log("file deleted succes");
    }
  });
  console.log("file deleted succes");
};

export default router;
