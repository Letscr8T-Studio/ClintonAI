// Paid plans (Bachs, US dollars only): the Upgrade button, the billing controls in Settings, and
// what the API answers.

export const billingCopy = {
  price: "$9 a month",
  upgrade: "Upgrade to Pro · $9 a month",
  upgradeNote:
    "Unlimited Safe Send, AI checks and rewrites (fair use). Paid in US dollars by card. Cancel any time.",
  opening: "Opening checkout…",
  manage: "Manage billing",
  openingPortal: "Opening…",
  cancel: "Cancel Pro",
  cancelConfirm:
    "Cancel Pro? You keep Pro until the end of the period you've paid for, then go back to Free.",
  cancelYes: "Yes, cancel",
  cancelNo: "Keep Pro",
  cancelling: "Cancelling…",
  renews: (date: string) => `Renews on ${date}`,
  endsOn: (date: string) => `Pro ends on ${date}. You won't be charged again.`,
  pastDue:
    "Your last payment didn't go through. Bachs will try again; update your card under Manage billing.",
  pass: (note: string | null) =>
    note ? `Given to you by Clinton AI (${note}).` : "Given to you by Clinton AI.",
  returned: {
    success: "Thank you! You're on Pro.",
    pending: "Thanks! Your payment is being confirmed. Refresh in a minute if Pro doesn't show yet.",
    cancelled: "Checkout was cancelled. You haven't been charged.",
  },
  errors: {
    unavailable: "Upgrading isn't available right now. Please try again later.",
    already_paid: "You're already on Pro.",
    no_subscription: "There's no paid plan on this account.",
    no_email: "Your account has no email address, so we can't start a payment.",
    failed: "Something went wrong with the payment service. Please try again.",
    rateLimited: "Too many tries. Wait a minute and try again.",
  },
};
