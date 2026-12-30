import nodemailer from "nodemailer";

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  reason?: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  const port = Number(process.env.SMTP_PORT || "587");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendBookingConfirmationEmail(params: {
  to: string;
  customerName: string;
  referenceNumber: string;
  serviceLabel: string;
  vrm: string;
  preferredDate: string;
  preferredTimeWindow: string;
}): Promise<EmailSendResult> {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      configured: false,
      reason: "SMTP provider credentials are not configured.",
    };
  }

  const from =
    process.env.SMTP_FROM ||
    `"MOT Central & Repairs" <${process.env.SMTP_USER}>`;

  try {
    await transporter.sendMail({
      from,
      to: params.to,
      subject: `Appointment Request Received [${params.referenceNumber}] — MOT Central & Repairs`,
      text: [
        `Hello ${params.customerName},`,
        "",
        "Thank you. Your appointment request has been received by MOT Central & Repairs.",
        "",
        `Reference: ${params.referenceNumber}`,
        `Status: Pending Confirmation (preferred slot request)`,
        `Service Requested: ${params.serviceLabel}`,
        `Vehicle Registration: ${params.vrm}`,
        `Preferred Date: ${params.preferredDate}`,
        `Preferred Time Window: ${params.preferredTimeWindow}`,
        "",
        "Please note: this request is pending confirmation from our workshop team and is not yet a confirmed booking until we contact you.",
        "",
        "MOT Central & Repairs",
      ].join("\n"),
    });

    if (process.env.WORKSHOP_NOTIFICATION_EMAIL) {
      await transporter.sendMail({
        from,
        to: process.env.WORKSHOP_NOTIFICATION_EMAIL,
        subject: `New Appointment Request [${params.referenceNumber}] — ${params.vrm}`,
        text: `New request ${params.referenceNumber} for ${params.serviceLabel} (${params.vrm}) on ${params.preferredDate} (${params.preferredTimeWindow}). Check the Admin Dashboard for details.`,
      });
    }

    return { sent: true, configured: true };
  } catch {
    return {
      sent: false,
      configured: true,
      reason: "SMTP delivery failed.",
    };
  }
}

export async function sendContactNotificationEmail(params: {
  referenceNumber: string;
  subject: string;
  senderName: string;
}): Promise<EmailSendResult> {
  const transporter = getTransporter();
  if (!transporter || !process.env.WORKSHOP_NOTIFICATION_EMAIL) {
    return {
      sent: false,
      configured: isSmtpConfigured(),
      reason: "Workshop notification SMTP recipient not configured.",
    };
  }

  try {
    await transporter.sendMail({
      from:
        process.env.SMTP_FROM ||
        `"MOT Central & Repairs" <${process.env.SMTP_USER}>`,
      to: process.env.WORKSHOP_NOTIFICATION_EMAIL,
      subject: `Website Contact Enquiry [${params.referenceNumber}] — ${params.subject}`,
      text: `New enquiry ${params.referenceNumber} received from ${params.senderName}. Log into the Admin Dashboard to review and respond.`,
    });
    return { sent: true, configured: true };
  } catch {
    return {
      sent: false,
      configured: true,
      reason: "SMTP notification failed.",
    };
  }
}
