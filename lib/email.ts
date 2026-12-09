import { mkdir, writeFile } from "fs/promises";
import path from "path";
import nodemailer from "nodemailer";

export type Mail = {
  to: string;
  subject: string;
  text: string;
  /** Where the recipient's reply should go, e.g. the studio's own address. */
  replyTo?: string;
};

function safeHeader(value: string) {
  return value.replace(/[\r\n]/g, " ").slice(0, 200);
}

export async function sendMail(mail: Mail) {
  const to = safeHeader(mail.to);
  const subject = safeHeader(mail.subject);
  const replyTo = mail.replyTo ? safeHeader(mail.replyTo) : undefined;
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
      replyTo,
    });
    return { delivered: true as const };
  }

  const dir = path.join(process.cwd(), "data", "outbox");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${subject.slice(0, 24).replace(/[^\w]+/g, "-")}.txt`);
  const headers = `To: ${to}\n${replyTo ? `Reply-To: ${replyTo}\n` : ""}Subject: ${subject}`;
  await writeFile(file, `${headers}\n\n${mail.text}\n`, "utf8");
  return { delivered: false as const, file };
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
