import { createCanvas, loadImage } from "canvas";

async function bingkaiQR(payload, customerInfo) {
  const encoded = encodeURIComponent(payload);
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encoded}`;

  const qrImg = await loadImage(qrImageUrl);

  // Canvas lebih besar untuk bingkai
  const canvas = createCanvas(500, 650);
  const ctx = canvas.getContext("2d");

  // === Background gradient cantik ===
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#f0f4ff");
  gradient.addColorStop(1, "#ffffff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // === Judul atas ===
  ctx.fillStyle = "#1a1a1a";
  ctx.font = "bold 36px Arial";
  ctx.textAlign = "center";
  ctx.fillText("CSI Encrypted QR", canvas.width / 2, 60);

  // === Bingkai luar (rounded rectangle) ===
  const borderX = 70;
  const borderY = 100;
  const borderSize = 360;
  const borderRadius = 30;

  ctx.fillStyle = "#0ea5e9"; // biru brand
  ctx.beginPath();
  ctx.moveTo(borderX + borderRadius, borderY);
  ctx.lineTo(borderX + borderSize - borderRadius, borderY);
  ctx.quadraticCurveTo(
    borderX + borderSize,
    borderY,
    borderX + borderSize,
    borderY + borderRadius
  );
  ctx.lineTo(borderX + borderSize, borderY + borderSize - borderRadius);
  ctx.quadraticCurveTo(
    borderX + borderSize,
    borderY + borderSize,
    borderX + borderSize - borderRadius,
    borderY + borderSize
  );
  ctx.lineTo(borderX + borderRadius, borderY + borderSize);
  ctx.quadraticCurveTo(
    borderX,
    borderY + borderSize,
    borderX,
    borderY + borderSize - borderRadius
  );
  ctx.lineTo(borderX, borderY + borderRadius);
  ctx.quadraticCurveTo(borderX, borderY, borderX + borderRadius, borderY);
  ctx.closePath();
  ctx.fill();

  // === QR code di tengah bingkai ===
  const qrX = borderX + 20;
  const qrY = borderY + 20;
  const qrSize = borderSize - 40;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX, qrY, qrSize, qrSize); // padding putih
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // === Nama customer/toko ===
  ctx.fillStyle = "#111111";
  ctx.font = "bold 28px Arial";
  ctx.fillText(customerInfo.Name || "Nama Toko", canvas.width / 2, 520);

  // === Branding kecil ===
  ctx.fillStyle = "#666666";
  ctx.font = "18px Arial";
  ctx.fillText("Powered by Catur Sukses Internasional", canvas.width / 2, 580);

  return canvas.toBuffer("image/png");
}

export default bingkaiQR;
