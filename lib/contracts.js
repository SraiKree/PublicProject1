import { z } from "zod";
import { DEFAULT_QUERY_LIMIT } from "@/lib/constants";

const rangeSchema = z
  .object({
    min: z.number().optional(),
    max: z.number().optional(),
  })
  .refine(
    (value) =>
      typeof value.min !== "number" ||
      typeof value.max !== "number" ||
      value.min <= value.max,
    { message: "Range min must be <= max" },
  );

export const trackFilterSchema = z.object({
  genres: z.array(z.string().trim().min(1)).optional(),
  languages: z.array(z.string().trim().min(1)).optional(),
  bpm: rangeSchema.optional(),
  energy: rangeSchema.optional(),
  danceability: rangeSchema.optional(),
  valence: rangeSchema.optional(),
  year: rangeSchema.optional(),
  limit: z.number().int().min(1).max(DEFAULT_QUERY_LIMIT).optional(),
});

export const querySearchRequestSchema = z.object({
  filters: trackFilterSchema.default({}),
});

export const playlistGenerateRequestSchema = z
  .object({
    name: z.string().trim().min(3).max(100),
    description: z.string().max(300).optional(),
    public: z.boolean().optional().default(false),
    trackIds: z.array(z.string().min(1)).optional(),
    filters: trackFilterSchema.optional(),
  })
  .refine((value) => (value.trackIds?.length ?? 0) > 0 || !!value.filters, {
    message: "Provide either trackIds or filters",
  });
