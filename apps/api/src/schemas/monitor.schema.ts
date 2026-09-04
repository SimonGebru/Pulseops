import { z } from "zod";

const httpUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      try {
        const url = new URL(value);

        return (
          url.protocol === "http:" ||
          url.protocol === "https:"
        );
      } catch {
        return false;
      }
    },
    {
      message: "URL must be a valid HTTP or HTTPS URL",
    },
  );

export const organizationIdSchema = z.string().uuid();

export const monitorIdSchema = z.string().uuid();

export const activeMonitorSchema = z
  .object({
    active: z.boolean(),
  })
  .strict();

export const createMonitorSchema = z
  .object({
    name: z.string().trim().min(2).max(100),

    url: httpUrlSchema,

    method: z
      .enum([
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "HEAD",
      ])
      .default("GET"),

    intervalSeconds: z
      .number()
      .int()
      .min(30)
      .max(86400)
      .default(60),

    timeoutMs: z
      .number()
      .int()
      .min(500)
      .max(30000)
      .default(5000),

    expectedStatus: z
      .number()
      .int()
      .min(100)
      .max(599)
      .default(200),
  })
  .strict();

export const updateMonitorSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .optional(),

    url: httpUrlSchema.optional(),

    method: z
      .enum([
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "HEAD",
      ])
      .optional(),

    intervalSeconds: z
      .number()
      .int()
      .min(30)
      .max(86400)
      .optional(),

    timeoutMs: z
      .number()
      .int()
      .min(500)
      .max(30000)
      .optional(),

    expectedStatus: z
      .number()
      .int()
      .min(100)
      .max(599)
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    },
  );