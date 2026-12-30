import { sectionIds } from "./navigation";
import type { FaqItem, SectionCopy } from "./types";

// Answers must stay consistent with "Objections and answers" in docs/product/vision.md.
// Never promise deleting email from someone's inbox (trust rule 10).

export const faqSection: SectionCopy = {
  id: sectionIds.faq,
  headingId: "faq-h",
  pill: "FAQ",
  title: "Good questions.",
};

export const faqs: FaqItem[] = [
  {
    question: "Does the person I email need Clinton AI?",
    answer:
      "No. They get a normal email from your address, in whatever inbox they already use. Nothing to install, nothing to sign up for.",
  },
  {
    question: "What if they already opened it?",
    answer:
      "With Safe Send you can still take it back for 24 hours. The message stops opening, so it can’t be reread or passed on from that point, and its attached files stop downloading. A file someone already saved stays with them. The subject line stays, and nobody can stop a screenshot, so Clinton never promises that.",
  },
  {
    question: "Does Clinton read my inbox?",
    answer:
      "Not today. Clinton only asks Google for permission to send email for you. Inbox features like reminders and summaries come later, only with your permission, after Google’s security review.",
  },
  {
    question: "Which email accounts does it work with?",
    answer:
      "Gmail and Google Workspace today, on the web and inside Gmail with our Chrome extension. Outlook and Microsoft 365 are next, then Yahoo Mail and your own domain.",
  },
  {
    question: "How is this different from Undo Send?",
    answer:
      "Undo Send gives you a few seconds before the email leaves. Clinton gives you 24 hours after it’s delivered, an AI check before you send, and one-tap rewrites to get the words right.",
  },
  {
    question: "When can I start, and what does it cost?",
    answer:
      "Right now, anywhere in the world. Sign in with Google, connect your Gmail and send your first email in a minute. It’s free to start; if we add paid plans for heavier use, we’ll tell you before anything changes.",
  },
];
