import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

let transporter = null

async function createTransporter() {
  if (env.mail.host) {
    console.info('[mail] using SMTP host ' + env.mail.host + ':' + env.mail.port)

    let auth
    if (env.mail.user) {
      auth = { user: env.mail.user, pass: env.mail.pass }
    }

    return nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: auth
    })
  }

  const account = await nodemailer.createTestAccount()

  console.info('')
  console.info('--------------------------------------------------')
  console.info('  Ethereal test inbox created')
  console.info('  User : ' + account.user)
  console.info('  Pass : ' + account.pass)
  console.info('  Read sent mail at https://ethereal.email/login')
  console.info('  A preview link is also logged for every message.')
  console.info('--------------------------------------------------')
  console.info('')

  return nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: { user: account.user, pass: account.pass }
  })
}

async function getTransporter() {
  if (!transporter) {
    transporter = await createTransporter()
  }
  return transporter
}

function logToConsole(to, subject, code, reason) {
  console.info('')
  console.info('----------------------------------------------')
  console.info('  ' + reason + ' - OTP logged to the console')
  console.info('  To      : ' + to)
  console.info('  Subject : ' + subject)
  console.info('  OTP     : ' + code)
  console.info('  Expires : ' + env.otp.expiresMinutes + ' minutes')
  console.info('----------------------------------------------')
  console.info('')
}

async function sendMail({ to, subject, text, html, code }) {
  let mailer

  try {
    mailer = await getTransporter()
  } catch (error) {
    transporter = null
    if (env.isProduction) throw error

    logToConsole(to, subject, code, 'Mail transport unavailable (' + error.message + ')')
    return
  }

  try {
    const info = await mailer.sendMail({
      from: env.mail.from,
      to: to,
      subject: subject,
      text: text,
      html: html
    })

    const preview = nodemailer.getTestMessageUrl(info)
    if (preview) {
      console.info('[mail] OTP email for ' + to + ' -> ' + preview)
    }
  } catch (error) {
    if (env.isProduction) throw error

    logToConsole(to, subject, code, 'Send failed (' + error.message + ')')
  }
}

function buildOtpEmail(name, code, reason) {
  const minutes = env.otp.expiresMinutes

  const text =
    'Hi ' +
    name +
    ',\n\nYour TaskFlow ' +
    reason +
    ' code is ' +
    code +
    '.\nIt expires in ' +
    minutes +
    ' minutes and can be used once.\n\nIf you did not request this, ignore this email.'

  const html =
    '<p>Hi ' +
    name +
    ',</p>' +
    '<p>Your TaskFlow ' +
    reason +
    ' code is <strong style="font-size:20px;letter-spacing:3px">' +
    code +
    '</strong>.</p>' +
    '<p>It expires in ' +
    minutes +
    ' minutes and can be used once.</p>' +
    '<p>If you did not request this, ignore this email.</p>'

  return { text: text, html: html }
}

export function sendRegistrationOtp(user, code) {
  const email = buildOtpEmail(user.name, code, 'account verification')

  return sendMail({
    to: user.email,
    subject: 'Verify your TaskFlow account',
    text: email.text,
    html: email.html,
    code: code
  })
}

export function sendLoginOtp(user, code) {
  const email = buildOtpEmail(user.name, code, 'login')

  return sendMail({
    to: user.email,
    subject: 'Your TaskFlow login code',
    text: email.text,
    html: email.html,
    code: code
  })
}

export function sendPasswordResetOtp(user, code) {
  const email = buildOtpEmail(user.name, code, 'password reset')

  return sendMail({
    to: user.email,
    subject: 'Reset your TaskFlow password',
    text: email.text,
    html: email.html,
    code: code
  })
}
