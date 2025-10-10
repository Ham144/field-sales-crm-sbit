import cron from "node-cron";
//testing
import { connectDB } from "../utils/connectDB.js";
import "dotenv/config";
import phoneFormating from "../utils/phoneFormating.js";


// Cron job untuk mengirim summary harian setiap jam 18:00
cron.schedule("0 18 * * *", async () => {
  try {
    await connectDB();
    const csvContent = await generateSMDSummaryCSV();

    // Kirim ke owner/manager (sesuaikan dengan nomor yang diinginkan)
    const ownerPhone = "6281234567890"; // Ganti dengan nomor owner yang sebenarnya
    await sendCSVToWhatsApp(csvContent, ownerPhone);

    console.log("Summary CSV berhasil dikirim ke WhatsApp");
  } catch (error) {
    console.error("Error sending summary CSV:", error);
  }
});

// Fungsi untuk testing manual
const sendSummaryNow = async () => {
  try {
    await connectDB();
    const csvContent = await generateSMDSummaryCSV();

    // Kirim ke nomor yang diinginkan untuk testing
    const testPhone = "083854026650"; // Ganti dengan nomor testing
    const success = await sendCSVToWhatsApp(
      csvContent,
      phoneFormating(testPhone)
    );

    if (success) {
      console.log("✅ Summary CSV berhasil dikirim ke WhatsApp");
    } else {
      console.log("❌ Gagal mengirim summary CSV");
    }

    return success;
  } catch (error) {
    console.error("Error in sendSummaryNow:", error);
    return false;
  }
};

// Export functions untuk digunakan di tempat lain
export { sendSummaryNow };
