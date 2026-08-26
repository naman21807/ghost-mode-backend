import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendTestEmail(to: string) {
  const { data, error } = await resend.emails.send({
    from: "Ghost Mode <noreply@ghostmode.space>",
    to,
    subject: "Ghost Mode Test Email",
    html: `
      <h1>Ghost Mode</h1>
      <p>Email delivery is working!</p>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function sendOtpEmail(
  to: string,
  otp: string
) {
  const { data, error } = await resend.emails.send({
    from: "Ghost Mode <noreply@ghostmode.space>",
    to,
    subject: "Your Ghost Mode verification code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Ghost Mode</h1>

        <p>Use the verification code below to verify your UPES email address:</p>

        <div style="
          font-size: 32px;
          font-weight: bold;
          letter-spacing: 8px;
          margin: 30px 0;
        ">
          ${otp}
        </div>

        <p>This code expires in <strong>10 minutes</strong>.</p>

        <p>If you did not request this code, you can safely ignore this email.</p>

        <p>— Ghost Mode</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function sendPasswordResetOtpEmail(
  to: string,
  otp: string
) {
  const { data, error } = await resend.emails.send({
    from: "Ghost Mode <noreply@ghostmode.space>",
    to,
    subject: "Your Ghost Mode password reset code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Ghost Mode</h1>

        <p>
          We received a request to reset your Ghost Mode password.
        </p>

        <p>
          Use the verification code below to continue:
        </p>

        <div style="
          font-size: 32px;
          font-weight: bold;
          letter-spacing: 8px;
          margin: 30px 0;
        ">
          ${otp}
        </div>

        <p>
          This code expires in <strong>10 minutes</strong>.
        </p>

        <p>
          If you did not request a password reset, you can safely ignore
          this email.
        </p>

        <p>— Ghost Mode</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}