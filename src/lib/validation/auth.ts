import { z } from "zod";

export const WORK_EMAIL_DOMAIN = "pawly.app";

export const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your work email")
    .pipe(z.email("Enter a valid email address"))
    .refine((v) => v.toLowerCase().endsWith(`@${WORK_EMAIL_DOMAIN}`), {
      message: `Use your @${WORK_EMAIL_DOMAIN} work email`,
    }),
  password: z.string().min(1, "Enter your password"),
});

export type Credentials = z.infer<typeof credentialsSchema>;

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter all 6 digits"),
});

export const backupCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/, "Backup codes look like ABCD-1234"),
});
