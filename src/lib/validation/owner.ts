import { z } from "zod";
import { PLANS } from "@/lib/plans";

/** POST /api/owner/plan: put someone on a plan, for `days` or with no end (null). Free clears it. */
export const setPlanSchema = z.object({
  userId: z.uuid(),
  plan: z.enum(PLANS),
  days: z.number().int().min(1).max(3650).nullable(),
  note: z.string().trim().max(120).default(""),
});

export type SetPlanInput = z.infer<typeof setPlanSchema>;

/** POST /api/owner/delete-user: delete someone's account and everything in it. */
export const deleteUserSchema = z.object({ userId: z.uuid() });
