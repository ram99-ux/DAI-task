import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporterPromise = null;

/**
 * Section 2.5: OTP delivery without a paid service.
 *
 * This project uses Ethereal Email, a free fake SMTP service. On the first
 * outgoing message a throwaway inbox is created automatically - there is no
 * signup and no credentials to configure - and every message logs a preview
 * URL where the email, including the OTP, can be read in a browser.
 *
 * Setting SMTP_HOST in .env overrides this and uses that server instead
 * (Mailtrap or a Gmail app password both work unchanged). If Ethereal cannot
 * be reached and we are not in production, the OTP is printed to the server
 * console so the flow stays testable offline.
 */
const createTransporter = async () => {
  if (env.mail.host) {
    console.info(`[mail] using SMTP host ${env.mail.host}:${env.mail.port}`);
    return nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
    });
  }

  const account = await nodemailer.createTestAccount();
  console.info(
    [
      '',
      '──────────────────────────────────────────────────────────',
      '  Ethereal test inbox created (section 2.5)',
      `  User : ${account.user}`,
      `  Pass : ${account.pass}`,
      '  Read sent mail at https://ethereal.email/login',
      '  A preview link is also logged for every message below.',
      '──────────────────────────────────────────────────────────',
      '',
    ].join('\n'),
  );

  return nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: { user: account.user, pass: account.pass },
  });
};

const getTransporter = () => {
  transporterPromise ??= createTransporter();
  return transporterPromise;
};

const logToConsole = (to, subject, code, reason) => {
  console.info(
    [
      '',
      '──────────────────────────────────────────────',
      `  ${reason} - OTP logged to the console`,
      `  To      : ${to}`,
      `  Subject : ${subject}`,
      `  OTP     : ${code}`,
      `  Expires : ${env.otp.expiresMinutes} minutes`,
      '──────────────────────────────────────────────',
      '',
    ].join('\n'),
  );
};

const sendMail = async ({ to, subject, text, html, code }) => {
  let transporter;
  try {
    transporter = await getTransporter();
  } catch (error) {
    transporterPromise = null;
    if (env.isProduction) throw error;
    logToConsole(to, subject, code, `Mail transport unavailable (${error.message})`);
    return;
  }

  try {
    const info = await transporter.sendMail({ from: env.mail.from, to, subject, text, html });

    const preview = nodemailer.getTestMessageUrl?.(info);
    if (preview) console.info(`[mail] OTP email for ${to} -> ${preview}`);
  } catch (error) {
    if (env.isProduction) throw error;
    logToConsole(to, subject, code, `Send failed (${error.message})`);
  }
};

const otpTemplate = (name, code, reason) => ({
  text: `Hi ${name},\n\nYour TaskFlow ${reason} code is ${code}.\nIt expires in ${env.otp.expiresMinutes} minutes and can be used once.\n\nIf you did not request this, ignore this email.`,
  html: `<p>Hi ${name},</p><p>Your TaskFlow ${reason} code is <strong style="font-size:20px;letter-spacing:3px">${code}</strong>.</p><p>It expires in ${env.otp.expiresMinutes} minutes and can be used once.</p><p>If you did not request this, ignore this email.</p>`,
});

export const sendRegistrationOtp = (user, code) =>
  sendMail({
    to: user.email,
    subject: 'Verify your TaskFlow account',
    code,
    ...otpTemplate(user.name, code, 'account verification'),
  });

export const sendLoginOtp = (user, code) =>
  sendMail({
    to: user.email,
    subject: 'Your TaskFlow login code',
    code,
    ...otpTemplate(user.name, code, 'login'),
  });
