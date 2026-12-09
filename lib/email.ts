import { mkdir, writeFile } from "fs/promises";
import path from "path";
import nodemailer from "nodemailer";

export type Mail = {
  to: string;
  subject: string;
  text: string;
};

function safeHeader(value: string) {
  return value.replace(/[\r\n]/g, " ").slice(0, 200);
}

export async function sendMail(mail: Mail) {
  const to = safeHeader(mail.to);
  const subject = safeHeader(mail.subject);
  const host = process.env.SMTP_HOST;
  if (host) {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || "" }
        : undefined,
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text: mail.text,
    });
    return { delivered: true as const };
  }

  const dir = path.join(process.cwd(), "data", "outbox");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${subject.slice(0, 24).replace(/[^\w]+/g, "-")}.txt`);
  await writeFile(file, `To: ${to}\nSubject: ${subject}\n\n${mail.text}\n`, "utf8");
  return { delivered: false as const, file };
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
