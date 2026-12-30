import { z } from "zod";

/** POST /api/safe-send/file: one attachment of the message behind a recipient's link. */
export const safeSendFileSchema = z.object({
  token: z.string().max(64),
  index: z.number().int().min(0).max(9),
});
