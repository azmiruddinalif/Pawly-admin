import { z } from "zod";

export const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your work email")
    .pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Enter your password").max(128, "Passwords are at most 128 characters"),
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
