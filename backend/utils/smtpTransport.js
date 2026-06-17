import nodemailer from "nodemailer";
import { getMidcsiBaseUrl } from "./organizationService.js";

export function assertSmtpConfig(org, orgId = "") {
  const missing = [];
  if (!org?.EMAIL_HOST) missing.push("EMAIL_HOST");
  if (!org?.EMAIL_USER) missing.push("EMAIL_USER");
  if (!org?.EMAIL_PASS) missing.push("EMAIL_PASS");

  if (missing.length) {
    const resolvedId = orgId || org?._id || "?";
    const received = Object.keys(org || {}).filter((k) => k.startsWith("EMAIL_"));
    const midcsiBase = getMidcsiBaseUrl() || "belum diset";

    throw new Error(
      `Konfigurasi SMTP tidak lengkap (${missing.join(", ")}) untuk org ${resolvedId}. ` +
        `MIDCSI mengembalikan: [${received.join(", ") || "tidak ada field EMAIL"}]. ` +
        `Cek collection orgs di database MIDCSI (${midcsiBase}), bukan database s-bit/SNB.`
    );
  }
}

export function createOrgTransporter(org, orgId = "") {
  assertSmtpConfig(org, orgId);

  return nodemailer.createTransport({
    host: org.EMAIL_HOST,
    port: org.EMAIL_PORT,
    secure: org.EMAIL_SECURE,
    auth: {
      user: org.EMAIL_USER,
      pass: org.EMAIL_PASS,
    },
    tls: { rejectUnauthorized: false },
    connectionTimeout: 10000,
    family: 4,
  });
}
