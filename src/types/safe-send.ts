import type { PageBrand } from "./brand";

/** Who sent it and how their page looks: on every page that knows the sender. */
/** An attached file, as the recipient's page lists it (opened one at a time, by index). */
export type SafeSendFile = { name: string; type: string; size: number };

type Sender = { senderName: string; senderEmail: string; brand: PageBrand | null };

/** What a recipient's Safe Send link shows. Built on the server; the body is present only while readable. */
export type SafeSendViewModel =
  | { kind: "not_found" }
  | { kind: "unreadable" }
  | ({ kind: "withdrawn"; withdrawnAt: string } & Sender)
  | ({ kind: "expired" } & Sender)
  | ({
      kind: "readable";
      recipientEmail: string;
      subject: string;
      sentAt: string | null;
      expiresAt: string;
      /** The message, without the sender's signature when it ended with it. */
      body: string;
      /** The signature lifted off the end of the message, for the sign-off. */
      signature: string | null;
      /** Attached files, in order. Missing on previews. */
      files?: SafeSendFile[];
    } & Sender);
