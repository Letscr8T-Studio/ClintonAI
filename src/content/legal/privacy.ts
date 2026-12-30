import { legalEntity as who, type LegalDoc } from "./types";

// Privacy policy. Every claim here must stay true of the code: update both together.

export const privacyPolicy: LegalDoc = {
  title: "Privacy policy",
  updated: "30 December 2026",
  intro: `${who.name} helps you write, check and send email safely from your own Gmail. This page explains what we collect, why, who helps us run the service, how long we keep things, and your rights. ${who.name} is run by ${who.operator} (${who.country}).`,
  sections: [
    {
      id: "collect",
      heading: "What we collect",
      paragraphs: ["Only what the product needs to work:"],
      list: [
        "Your account: name, email address and profile picture from Google sign-in.",
        "Gmail access: a token that lets us send email as you. We ask for send-only access (gmail.send). We cannot read your inbox.",
        "Emails you send through Clinton AI, while they wait: the text (encrypted), recipients, subject and any attachments, until the email leaves or you cancel it. Afterwards we keep only the subject, recipients, times and status, so your Outbox and Home can show them.",
        "Safe Send emails: the content and any attached files, encrypted with keys of their own, for up to 24 hours. Withdrawing or the end of the 24 hours destroys the keys and the files.",
        'What Clinton caught: the kinds of mistakes found (for example "wrong name"), never the text.',
        'Settings: your Smart Delay, sender name, "Likely opened" choice, and appearance (stored on your device).',
        'Feedback you send us with "Send feedback": your message, the page you sent it from, and your account.',
        "Which Clinton AI emails we've sent you (a welcome and up to two tips about getting started), and whether you unsubscribed from them.",
        "Waitlist: your email and, if you answer it, the survey.",
        "Basic technical data: error reports with email addresses removed, and request logs kept by our hosting provider.",
      ],
    },
    {
      id: "ai",
      heading: "The AI check and Rewrite",
      paragraphs: [
        "When you press Check & send, ask Clinton to rewrite, or pause while writing in Gmail with the Chrome extension, the email's recipients, subject and text are sent to our AI provider, AvariAI (Mirakle Labs Ltd), to look for mistakes or rewrite it. AvariAI passes it, encrypted in transit, to the AI model behind it: Google's Gemini, or Anthropic's Claude as a backup. AvariAI holds the text only in memory while answering and doesn't store or log it, only usage details for billing (time, model and amount used). Google and Anthropic may keep requests for up to 30 days to detect abuse, then delete them. None of them use it to train AI models, and we never store that text either.",
        "The AI only advises. Nothing changes in your email unless you choose a fix.",
      ],
    },
    {
      id: "extension",
      heading: "The Clinton AI Chrome extension",
      paragraphs: [
        "The extension brings the check and Send with Clinton AI into Gmail on your computer. Chrome describes its access as reading and changing your data on mail.google.com and tryclinton.com; this is what it actually does with that access:",
        "Our use of information received through the extension complies with the Chrome Web Store User Data Policy, including the Limited Use requirements. You can remove the extension at any time from Chrome's extensions page; it keeps nothing of its own.",
      ],
      list: [
        "In Gmail it looks only at the compose windows you are writing in: recipients, subject, text and signature. It never reads your inbox, the emails you open, the conversations you reply to, or any other website.",
        "While you are signed in to Clinton AI, about a second and a half after you stop typing (once the email has a recipient and some text), it sends the recipients, subject and text to the AI check described above. It never sends the same version twice, and sends nothing while you are signed out.",
        "When you choose Send with Clinton AI, the email goes to your Clinton AI Outbox, exactly as if you had written it on tryclinton.com, and Gmail's copy of the draft is discarded so it can't be sent twice.",
        "Highlights are drawn without changing your text. Your email changes only when you press Fix it.",
        "It uses your tryclinton.com sign-in and stores nothing else on your device. No analytics, no advertising, no selling of data, and no code loaded from elsewhere.",
      ],
    },
    {
      id: "google",
      heading: "Google user data",
      paragraphs: [
        `${who.name}'s use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.`,
        "What we receive from Google: your name, email address and profile picture when you sign in with Google (scopes: openid, email, profile), and, if you connect Gmail, permission to send email as you (gmail.send). We do not receive, read or store the contents of your mailbox: gmail.send can only send.",
        "How we use it: your name and email address identify your account and appear as the sender of your emails; the Gmail permission is used only to send the emails you write and choose to send in Clinton AI, from your own address, at the time you choose (including Smart Delay, Send later and Safe Send). Nothing else.",
        "With whom we share, transfer or disclose Google user data. Only these, and only to run the service for you:",
      ],
      list: [
        "Google (Gmail API): the emails you send, so Gmail can deliver them from your address.",
        "The people you email: they receive the email you chose to send them.",
        "Supabase (our database and sign-in provider): stores your name, email address and the Gmail token, encrypted, on our behalf.",
        "Vercel (our hosting provider): runs the app that sends your email, on our behalf.",
        "Authorities, only if the law requires it.",
      ],
      after: [
        "We do not sell Google user data, use it for advertising, or transfer it to data brokers or information resellers. We do not use Google user data to develop, improve or train generalised AI or machine-learning models. No person at Clinton AI reads it, except with your permission for support, for security investigations, or where the law requires. You can disconnect Gmail at any time in Settings; we then revoke the access with Google and delete the token.",
      ],
    },
    {
      id: "tracking",
      heading: '"Likely opened" and Safe Send opens',
      paragraphs: [
        "\"Likely opened\" is off unless you turn it on. When it's on, an email you send includes a tiny invisible image; when the recipient's mail app loads it, we record that the email was probably opened, and when. We record nothing else about the recipient. It's a guess: some mail apps load images automatically, others block them.",
        "Safe Send emails count how many times each person opened their private link, without recording anything else about them. If you use these features, you are responsible for telling recipients where the law requires it.",
      ],
    },
    {
      id: "processors",
      heading: "Who helps us run Clinton AI",
      paragraphs: [
        "These providers process data for us, only to run the service, under their data protection terms:",
      ],
      list: [
        "Supabase: database, sign-in and file storage.",
        "Vercel: hosting.",
        "Google: sign-in and sending your email through Gmail.",
        "AvariAI (Mirakle Labs Ltd), with Google LLC (Gemini) and Anthropic PBC (Claude) behind it: the AI check and Rewrite.",
        "Sentry: error reports, with email addresses removed.",
        "Resend: sends our welcome and getting-started emails to your sign-in address. Every one has an unsubscribe link.",
        "Bachs: payments for Pro, in US dollars. Bachs holds your card details; we keep only your plan, its status and renewal date.",
        "Tally: the waitlist survey (now closed).",
      ],
    },
    {
      id: "retention",
      heading: "How long we keep things",
      paragraphs: [
        "Email text and attachments: until the email leaves or is cancelled. If an email couldn't be sent, its text stays encrypted for at most 7 days so you can try again or edit it (its attachments are deleted at once; others you didn't send: at most 24 hours). Safe Send content and its attached files: at most 24 hours. Your email history (subjects, recipients, status) and account: until you delete your account. Error reports: at most 90 days. Feedback: until you delete your account. Monthly usage counts (how many Safe Sends, AI checks and rewrites you used, stored against a one-way fingerprint of your sign-in email, never your email text): this month and last month only, kept even if you delete your account so the monthly free limits work. Waitlist entries: until launch, or until you ask us to remove you.",
      ],
    },
    {
      id: "rights",
      heading: "Your rights",
      paragraphs: [
        `Wherever you live, you can ask to see, correct, export or delete your data, or object to how we use it, by writing to ${who.privacyEmail}. We answer within 30 days. When we delete your account, your profile, Gmail token, email history and anything still waiting to send are removed with it. You can also complain to your data protection authority (in Nigeria, the NDPC; in the EU or UK, your national authority).`,
      ],
    },
    {
      id: "security",
      heading: "Security",
      paragraphs: [
        "Email text waiting to send is encrypted (AES-256-GCM). Gmail tokens and Safe Send keys are kept in a separate encrypted vault. Each person can only ever reach their own data. No system is perfect; if something goes wrong that affects you, we will tell you promptly.",
      ],
    },
    {
      id: "changes",
      heading: "Changes and contact",
      paragraphs: [
        `If we change this policy in a way that matters, we'll tell you in the app or by email before it applies. Questions: ${who.privacyEmail}.`,
      ],
    },
  ],
};
