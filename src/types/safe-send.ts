import type { PageBrand } from "./brand";

/** Who sent it and how their page looks: on every page that knows the sender. */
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
      body: string;
    } & Sender);
