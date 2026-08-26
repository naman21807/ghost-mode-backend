import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate } from "../middleware/auth";
import argon2 from "argon2";
import {
  sendOtpEmail,
  sendPasswordResetOtpEmail,
} from "../lib/email";
import crypto from "node:crypto";
import { prisma } from "../lib/prisma";

const registerSchema = z.object({
  email: z.email(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .regex(
      /[A-Z]/,
      "Password must contain at least one uppercase letter"
    )
    .regex(
      /[a-z]/,
      "Password must contain at least one lowercase letter"
    )
    .regex(
      /[0-9]/,
      "Password must contain at least one number"
    )
    .regex(
      /[^A-Za-z0-9]/,
      "Password must contain at least one special character"
    ),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1, "Password is required"),
});

const otpRequestSchema = z.object({
  email: z.email(),
});

const otpVerifySchema = z.object({
  email: z.email(),
  otp: z.string().length(6).regex(/^\d{6}$/),
});

const forgotPasswordSchema = z.object({
  email: z.email(),
});

const verifyResetOtpSchema = z.object({
  email: z.email(),
  otp: z.string().length(6).regex(/^\d{6}$/),
});

const resetPasswordSchema = z.object({
  resetToken: z.string().min(1, "Reset token is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .regex(
      /[A-Z]/,
      "Password must contain at least one uppercase letter"
    )
    .regex(
      /[a-z]/,
      "Password must contain at least one lowercase letter"
    )
    .regex(
      /[0-9]/,
      "Password must contain at least one number"
    )
    .regex(
      /[^A-Za-z0-9]/,
      "Password must contain at least one special character"
    ),
});

export async function authRoutes(app: FastifyInstance) {
  /*
   * REGISTER
   */
  app.post("/register", async (request, reply) => {
    const result = registerSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid registration data",
        details: result.error.issues,
      });
    }

    const email = result.data.email.toLowerCase().trim();
    const password = result.data.password;

    if (!email.endsWith("@stu.upes.ac.in")) {
      return reply.status(400).send({
        error: "Invalid email",
        message: "Please use your UPES student email address",
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (existingUser) {
      return reply.status(409).send({
        error: "Conflict",
        message: "An account with this email already exists",
      });
    }

    const passwordHash = await argon2.hash(password);

    let user;

    try {
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
        },
      });

      const otp = crypto.randomInt(100000, 1000000).toString();
      const otpHash = await argon2.hash(otp);

      const expiresAt = new Date(
        Date.now() + 10 * 60 * 1000
      );

      await prisma.emailVerification.create({
        data: {
          userId: user.id,
          otpHash,
          expiresAt,
        },
      });

      await sendOtpEmail(email, otp);
    } catch (error) {
      if (user) {
        await prisma.emailVerification.deleteMany({
          where: {
            userId: user.id,
          },
        });

        await prisma.user.delete({
          where: {
            id: user.id,
          },
        });
      }

      request.log.error(error);

      return reply.status(500).send({
        error: "Internal Server Error",
        message: "Unable to complete registration. Please try again.",
      });
    }

    return reply.status(201).send({
      message: "Account created. Verification code sent.",
      user: {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      },
    });
  });

  /*
   * REQUEST SIGNUP OTP
   */
  app.post("/request-otp", async (request, reply) => {
    const result = otpRequestSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid email address",
      });
    }

    const email = result.data.email.toLowerCase().trim();

    if (!email.endsWith("@stu.upes.ac.in")) {
      return reply.status(400).send({
        error: "Invalid email",
        message: "Please use your UPES student email address",
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      return reply.status(404).send({
        error: "Not found",
        message: "No account exists with this email",
      });
    }

    if (user.emailVerified) {
      return reply.status(400).send({
        error: "Already verified",
        message: "Email is already verified",
      });
    }

    const recentVerification =
      await prisma.emailVerification.findFirst({
        where: {
          userId: user.id,
          createdAt: {
            gt: new Date(Date.now() - 60 * 1000),
          },
        },
      });

    if (recentVerification) {
      return reply.status(429).send({
        error: "Too many requests",
        message: "Please wait before requesting another code",
      });
    }

    await prisma.emailVerification.deleteMany({
      where: {
        userId: user.id,
      },
    });

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await argon2.hash(otp);

    const expiresAt = new Date(
      Date.now() + 10 * 60 * 1000
    );

    await prisma.emailVerification.create({
      data: {
        userId: user.id,
        otpHash,
        expiresAt,
      },
    });

    try {
      await sendOtpEmail(email, otp);
    } catch (error) {
      await prisma.emailVerification.deleteMany({
        where: {
          userId: user.id,
        },
      });

      request.log.error(error);

      return reply.status(500).send({
        error: "Internal Server Error",
        message: "Unable to send verification code. Please try again.",
      });
    }

    return reply.status(200).send({
      message: "Verification code sent",
    });
  });

  /*
   * VERIFY SIGNUP OTP
   */
  app.post("/verify-otp", async (request, reply) => {
    const result = otpVerifySchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid email or verification code",
      });
    }

    const email = result.data.email.toLowerCase().trim();
    const otp = result.data.otp;

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
      include: {
        emailVerifications: true,
      },
    });

    if (!user) {
      return reply.status(404).send({
        error: "Not found",
        message: "Account not found",
      });
    }

    if (user.emailVerified) {
      return reply.status(400).send({
        error: "Already verified",
        message: "Email is already verified",
      });
    }

    const verification = user.emailVerifications[0];

    if (!verification) {
      return reply.status(400).send({
        error: "Invalid code",
        message: "No active verification code found",
      });
    }

    if (verification.expiresAt < new Date()) {
      await prisma.emailVerification.delete({
        where: {
          id: verification.id,
        },
      });

      return reply.status(400).send({
        error: "Expired code",
        message: "Verification code has expired",
      });
    }

    if (verification.attempts >= 5) {
      await prisma.emailVerification.delete({
        where: {
          id: verification.id,
        },
      });

      return reply.status(429).send({
        error: "Too many attempts",
        message:
          "Too many incorrect attempts. Please request a new code.",
      });
    }

    const otpValid = await argon2.verify(
      verification.otpHash,
      otp
    );

    if (!otpValid) {
      await prisma.emailVerification.update({
        where: {
          id: verification.id,
        },
        data: {
          attempts: {
            increment: 1,
          },
        },
      });

      return reply.status(400).send({
        error: "Invalid code",
        message: "Incorrect verification code",
      });
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        emailVerified: true,
      },
    });

    await prisma.emailVerification.delete({
      where: {
        id: verification.id,
      },
    });

    const token = crypto.randomBytes(32).toString("hex");

    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6);

    const session = await prisma.session.create({
      data: {
        token,
        userId: updatedUser.id,
        expiresAt,
      },
    });

    return reply.status(200).send({
      message: "Email verified successfully",
      session: {
        token: session.token,
        expiresAt: session.expiresAt,
      },
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        emailVerified: updatedUser.emailVerified,
      },
    });
  });

  /*
   * LOGIN
   */
  app.post("/login", async (request, reply) => {
    const result = loginSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid login data",
        details: result.error.issues,
      });
    }

    const email = result.data.email.toLowerCase().trim();
    const password = result.data.password;

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "Invalid email or password",
      });
    }

    if (!user.emailVerified) {
      return reply.status(403).send({
        error: "Email not verified",
        message:
          "Please verify your UPES email before logging in",
      });
    }

    const passwordValid = await argon2.verify(
      user.passwordHash,
      password
    );

    if (!passwordValid) {
      return reply.status(401).send({
        error: "Unauthorized",
        message: "Invalid email or password",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");

    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6);

    const session = await prisma.session.create({
      data: {
        token,
        userId: user.id,
        expiresAt,
      },
    });

    return reply.status(200).send({
      message: "Login successful",
      session: {
        token: session.token,
        expiresAt: session.expiresAt,
      },
      user: {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
      },
    });
  });

  /*
   * FORGOT PASSWORD
   *
   * We intentionally return the same response whether the
   * account exists or not, preventing account enumeration.
   */
  app.post("/forgot-password", async (request, reply) => {
    const result = forgotPasswordSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid email address",
      });
    }

    const email = result.data.email.toLowerCase().trim();

    if (!email.endsWith("@stu.upes.ac.in")) {
      return reply.status(200).send({
        message:
          "If an account exists with this email, a verification code has been sent.",
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user || !user.emailVerified) {
      return reply.status(200).send({
        message:
          "If an account exists with this email, a verification code has been sent.",
      });
    }

    const recentReset = await prisma.passwordReset.findFirst({
      where: {
        userId: user.id,
        createdAt: {
          gt: new Date(Date.now() - 60 * 1000),
        },
      },
    });

    if (recentReset) {
      return reply.status(429).send({
        error: "Too many requests",
        message: "Please wait before requesting another code",
      });
    }

    await prisma.passwordReset.deleteMany({
      where: {
        userId: user.id,
      },
    });

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await argon2.hash(otp);

    const expiresAt = new Date(
      Date.now() + 10 * 60 * 1000
    );

    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        otpHash,
        expiresAt,
      },
    });

    try {
      await sendPasswordResetOtpEmail(email, otp);
    } catch (error) {
      await prisma.passwordReset.deleteMany({
        where: {
          userId: user.id,
        },
      });

      request.log.error(error);

      return reply.status(500).send({
        error: "Internal Server Error",
        message: "Unable to send password reset code. Please try again.",
      });
    }

    return reply.status(200).send({
      message:
        "If an account exists with this email, a verification code has been sent.",
    });
  });

  /*
   * VERIFY PASSWORD RESET OTP
   *
   * Successful verification produces a short-lived reset token.
   * The OTP itself can never be used to change the password.
   */
  app.post("/verify-reset-otp", async (request, reply) => {
    const result = verifyResetOtpSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid email or verification code",
      });
    }

    const email = result.data.email.toLowerCase().trim();
    const otp = result.data.otp;

    const user = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user || !user.emailVerified) {
      return reply.status(400).send({
        error: "Invalid code",
        message: "Invalid or expired verification code",
      });
    }

    const resetRequest = await prisma.passwordReset.findFirst({
      where: {
        userId: user.id,
        verifiedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!resetRequest) {
      return reply.status(400).send({
        error: "Invalid code",
        message: "Invalid or expired verification code",
      });
    }

    if (resetRequest.expiresAt < new Date()) {
      await prisma.passwordReset.delete({
        where: {
          id: resetRequest.id,
        },
      });

      return reply.status(400).send({
        error: "Expired code",
        message: "Verification code has expired",
      });
    }

    if (resetRequest.attempts >= 5) {
      await prisma.passwordReset.delete({
        where: {
          id: resetRequest.id,
        },
      });

      return reply.status(429).send({
        error: "Too many attempts",
        message:
          "Too many incorrect attempts. Please request a new code.",
      });
    }

    const otpValid = await argon2.verify(
      resetRequest.otpHash,
      otp
    );

    if (!otpValid) {
      await prisma.passwordReset.update({
        where: {
          id: resetRequest.id,
        },
        data: {
          attempts: {
            increment: 1,
          },
        },
      });

      return reply.status(400).send({
        error: "Invalid code",
        message: "Incorrect verification code",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const resetTokenExpiresAt = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await prisma.passwordReset.update({
      where: {
        id: resetRequest.id,
      },
      data: {
        verifiedAt: new Date(),
        resetTokenHash,
        resetTokenExpiresAt,
      },
    });

    return reply.status(200).send({
      message: "Code verified",
      resetToken,
      expiresAt: resetTokenExpiresAt,
    });
  });

  /*
   * RESET PASSWORD
   */
  app.post("/reset-password", async (request, reply) => {
    const result = resetPasswordSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        error: "Validation failed",
        message: "Invalid password reset data",
        details: result.error.issues,
      });
    }

    const resetToken = result.data.resetToken;
    const newPassword = result.data.newPassword;

    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const resetRequest = await prisma.passwordReset.findFirst({
      where: {
        resetTokenHash,
        verifiedAt: {
          not: null,
        },
      },
    });

    if (!resetRequest) {
      return reply.status(400).send({
        error: "Invalid reset token",
        message: "Invalid or expired password reset session",
      });
    }

    if (
      !resetRequest.resetTokenExpiresAt ||
      resetRequest.resetTokenExpiresAt < new Date()
    ) {
      await prisma.passwordReset.delete({
        where: {
          id: resetRequest.id,
        },
      });

      return reply.status(400).send({
        error: "Expired reset token",
        message: "Your password reset session has expired",
      });
    }

    const passwordHash = await argon2.hash(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: {
          id: resetRequest.userId,
        },
        data: {
          passwordHash,
        },
      }),

      // Invalidate every existing login session.
      prisma.session.deleteMany({
        where: {
          userId: resetRequest.userId,
        },
      }),

      // Make the reset token one-time-use.
      prisma.passwordReset.delete({
        where: {
          id: resetRequest.id,
        },
      }),
    ]);

    return reply.status(200).send({
      message:
        "Password reset successfully. Please log in with your new password.",
    });
  });

  /*
   * LOGOUT
   */
  app.post(
    "/logout",
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      const authorization = request.headers.authorization;

      const [, token] = authorization!.split(" ");

      await prisma.session.delete({
        where: {
          token,
        },
      });

      return reply.status(200).send({
        message: "Logout successful",
      });
    }
  );
}