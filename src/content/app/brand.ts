// Settings → "Your private page": how a business brands the page Safe Send recipients open.

export const brandCopy = {
  id: "private-page",
  title: "Your private page",
  body: "Safe Send recipients read your email on a private page. Put it on your letterhead: your logo, name and brand colours.",
  fields: {
    name: {
      label: "Business name",
      hint: "Shown at the top, next to your logo.",
      placeholder: "Acme Studio",
    },
    tagline: {
      label: "Tagline",
      hint: "Optional. One short line.",
      placeholder: "Brand design for growing teams",
    },
    website: { label: "Website", hint: "Optional. Shown as a link.", placeholder: "acme.com" },
  },
  primary: {
    legend: "Primary colour",
    hint: "The header band and your avatar. White text sits on it, so it needs to be fairly dark.",
    custom: "Custom primary colour",
    hex: "Primary hex code",
    reset: "Use default",
    tooLight: "White text won't be readable on that colour. Try a darker shade.",
    presets: [
      { name: "Ink", value: "#11131A" },
      { name: "Navy", value: "#1E3A8A" },
      { name: "Clinton blue", value: "#2E4CF6" },
      { name: "Teal", value: "#0F766E" },
      { name: "Forest", value: "#166534" },
      { name: "Purple", value: "#6D28D9" },
      { name: "Crimson", value: "#B91C1C" },
      { name: "Orange", value: "#C2410C" },
    ],
  },
  secondary: {
    legend: "Secondary colour",
    hint: "Accents: the line under the header, the glow, link underlines. Any colour works.",
    custom: "Custom secondary colour",
    hex: "Secondary hex code",
    reset: "Use default",
    presets: [
      { name: "Gold", value: "#D4A017" },
      { name: "Amber", value: "#F59E0B" },
      { name: "Coral", value: "#F97066" },
      { name: "Rose", value: "#E11D48" },
      { name: "Mint", value: "#34D399" },
      { name: "Sky", value: "#38BDF8" },
      { name: "Lilac", value: "#A78BFA" },
      { name: "Silver", value: "#CBD5E1" },
    ],
  },
  logo: {
    label: "Logo",
    hint: "PNG, JPEG or WebP, up to 1 MB. A square or wide logo on a clear background works best.",
    choose: "Upload logo",
    replace: "Replace",
    remove: "Remove",
    uploading: "Uploading…",
    uploaded: "Logo saved.",
    removed: "Logo removed.",
    alt: (name: string) => `${name} logo`,
    tooBig: "That file is over 1 MB. Try a smaller one.",
    badType: "Use a PNG, JPEG or WebP image.",
    rateLimited: "Too many uploads. Try again in a minute.",
    failed: "The logo didn't upload. Please try again.",
  },
  save: "Save page",
  saving: "Saving…",
  saved: "Saved. Your Safe Send pages look like this now.",
  preview: {
    label: "Preview",
    open: "Open full preview",
    /** The full preview shows the saved brand, so opening it saves first. */
    opening: "Saving…",
    keeps:
      "Every page also shows your email address, a “Private message” badge and “Delivered privately by Clinton AI”, so readers know it's genuine.",
  },
};

/** Sample message for the full-page preview (/settings/preview). Never a real email. */
export const brandPreviewSample = {
  recipientEmail: "kemi@client.co",
  subject: "Proposal and pricing for Q1",
  body: "Hi Kemi,\n\nThanks for the call today. As promised, here is our proposal for the Q1 project, with the pricing we discussed.\n\nThe full deck is here: https://example.com/proposal\n\nHappy to walk through any of it this week.\n\nBest,\n",
  /** A fixed time, so the Settings preview renders the same on server and browser. */
  sentAt: "2026-12-01T09:30:00Z",
  banner: "Preview: this is how your Safe Send page looks. The message is a sample.",
  back: "Back to Settings",
};
