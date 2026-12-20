import { api, ApiError, unwrap, type Schemas } from "./client";

export type TwoFactorStatus = Schemas["TwoFactorStatusDto"];

/**
 * The signed-in admin's 2FA state, or `null` when the API has no 2FA
 * endpoints (a backend from before KAN-173).
 */
export async function getTwoFactorStatus(): Promise<TwoFactorStatus | null> {
  try {
    return await unwrap(api.GET("/api/v1/auth/2fa"));
  } catch (e) {
    if (
      e instanceof ApiError &&
      e.status === 404 &&
      !e.code?.startsWith("TWO_FACTOR")
    )
      return null;
    throw e;
  }
}

export const startTwoFactorSetup = () =>
  unwrap(api.POST("/api/v1/auth/2fa/setup"));

export const enableTwoFactor = (code: string) =>
  unwrap(api.POST("/api/v1/auth/2fa/enable", { body: { code } }));

/** Emails a 6-digit sign-in code to the signed-in admin (nothing to set up). */
export const sendEmailCode = () => unwrap(api.POST("/api/v1/auth/2fa/email"));

export const verifyTwoFactor = (
  body: { code: string } | { backupCode: string } | { emailCode: string },
) => unwrap(api.POST("/api/v1/auth/2fa/verify", { body }));

export const regenerateBackupCodes = () =>
  unwrap(api.POST("/api/v1/auth/2fa/backup-codes"));

/** A sentence for a failed code check, with tries left when the API says. */
export function codeErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Try again.";
  if (error.status === 0) return error.message;
  if (error.code === "TWO_FACTOR_CODE_INCORRECT") {
    const left = error.details?.triesLeft;
    return typeof left === "number"
      ? `That code didn’t work. ${left} ${left === 1 ? "try" : "tries"} left before sign-in locks for 30 minutes.`
      : "That code didn’t work. Check the time on your phone and try the newest code.";
  }
  if (error.code === "OTP_INCORRECT") {
    const left = error.details?.attemptsRemaining;
    return typeof left === "number"
      ? `That code didn’t work. ${left} ${left === 1 ? "try" : "tries"} left for this code.`
      : "That code didn’t work. Check the newest email and try again.";
  }
  if (
    error.code === "OTP_INVALID_OR_EXPIRED" ||
    error.code === "OTP_TOO_MANY_ATTEMPTS"
  ) {
    return "That code has expired or was used up. Send a new code.";
  }
  if (error.code === "OTP_RESEND_TOO_SOON") return error.message;
  if (error.code === "TWO_FACTOR_LOCKED" || error.status === 429) {
    return "Too many wrong codes. Sign-in is locked for 30 minutes, or until a Super admin resets your 2FA.";
  }
  return error.message;
}
