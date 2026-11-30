// Settings → "Your private page": how a business brands the page Safe Send recipients open.

export const brandCopy = {
  id: "private-page",
  title: "Your private page",
  body: "Safe Send recipients read your email on a private page. Add your logo, name and colour so it looks like it came from you.",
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
  color: {
    legend: "Brand colour",
    hint: "Used for your avatar, links and the time strip.",
    custom: "Custom colour",
    hex: "Hex code",
    reset: "Use default",
    tooLight: "That colour is too light to read on white. Try a darker shade.",
    presets: [
      { name: "Clinton blue", value: "#2E4CF6" },
      { name: "Ink", value: "#11131A" },
      { name: "Navy", value: "#1E3A8A" },
      { name: "Teal", value: "#0F766E" },
      { name: "Forest", value: "#166534" },
      { name: "Purple", value: "#6D28D9" },
      { name: "Crimson", value: "#B91C1C" },
      { name: "Orange", value: "#C2410C" },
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
  saved: "Saved. Your next Safe Send links show this.",
  preview: {
    label: "Preview",
    open: "Open full preview",
    keeps:
      "Every page also shows your email address, a “Private message” badge and “Delivered privately by Clinton AI”, so readers know it's genuine.",
  },
};

/** Sample message for the full-page preview (/settings/preview). Never a real email. */
export const brandPreviewSample = {
  recipientEmail: "kemi@client.co",
  subject: "Proposal and pricing for Q1",
  body: "Hi Kemi,\n\nThanks for the call today. As promised, here is our proposal for the Q1 project, with the pricing we discussed.\n\nThe full deck is here: https://example.com/proposal\n\nHappy to walk through any of it this week.\n\nBest,\n",
  /** The Settings thumbnail's two lines. */
  excerpt: "Thanks for the call today. The full deck is here:",
  excerptLink: "example.com/proposal",
  banner: "Preview: this is how your Safe Send page looks. The message is a sample.",
  back: "Back to Settings",
};
