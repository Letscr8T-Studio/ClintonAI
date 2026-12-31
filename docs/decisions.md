# Decision log

Short records of decisions that shape the codebase. Newest first. Add an entry whenever you make a
choice a future engineer might question. Format: date, decision, why, consequences.

## 2026-12-31: "Likely opened" removed

- **Decision (founder):** no more tracking pixel on normal emails. The toggle is gone from Compose, the extension and Settings, the Outbox badge is gone, and `/api/o/[token]` is deleted. Opens are only shown for Safe Send, where the recipient opens our own link.
- **Why:** a pixel's answer was too often wrong (Apple Mail loads every image, other apps block them all). A number people can't trust breaks "honest claims", and pixels can nudge spam filters.
- **Consequences:** the API still accepts `trackOpens` from extensions 0.1.1–0.1.2 and ignores it, so they keep working. Emails already held with it on go out without the pixel. The old columns (`profiles.open_tracking`, `emails.track_opens`, `opens_count`, `first_opened_at`, `open_token_hash`) and `record_email_open()` are unused and can be dropped in a later migration. Old emails' pixels now load nothing. The privacy policy and terms no longer mention it.

## 2026-12-31: The extension's panel fits Gmail's compose window (0.1.3)

- **Problem:** with several findings the panel was taller than the compose window (its top was cut off, a sideways scrollbar appeared) and each finding was a large card.
- **Change:** the panel measures the room above the pill and the compose window's edges (`panelBox.ts`), so it never sticks out. With room, the findings scroll and the send options stay pinned at the bottom; in a small window the whole panel scrolls. Findings use a compact card (`FindingItem compact`). Also drops "Likely opened" from the send options. Version 0.1.3 replaces 0.1.2 in review.

## 2026-12-30: Attach with Clinton AI, in the extension (0.1.2)

- **Decision:** the extension's send panel in Gmail has its own "Attach with Clinton AI" button. Files picked there go with the email when Clinton AI sends it, Safe Send included. Gmail's own paperclip files still can't: they live on Google's servers, and reading them would need the restricted `gmail.compose` scope (a yearly paid security audit and a scarier consent screen). Not worth it.
- **How it works:** the Gmail page reads the file, passes it to the service worker as base64 (extension messages are JSON; 18 MB fits well under Chrome's 64 MB message limit), which asks `POST /api/attachments` for a one-time upload URL and sends the file straight to storage, as Compose on the web does. No new Chrome permission: storage's upload URLs accept requests from anywhere, so the host permission stays tryclinton.com only. Taking a file off deletes it; Undo reopens the email in Gmail and asks for the files again (a Gmail window can't be given them); files left behind are swept within a day.
- **Consequences:** extension version 0.1.2. The AI check counts these files, so "see attached" isn't flagged.

## 2026-12-30: Delete an account from the founders console

- **Decision:** a person's page in the console has "Delete account" (type their email to confirm). Used for test sign-ups and for deletion requests under the privacy policy.
- **How it works:** `POST /api/owner/delete-user` (founders with their second step; logged in `admin_access_log`). Gmail tokens are revoked at Google (best effort), their files are removed from the `attachments`, `safe-send` and `brand-logos` buckets, then the Supabase auth user is deleted, which cascades through every table (Vault tokens and Safe Send keys go with their rows by trigger). Monthly usage counts stay, as the privacy policy says.
- **Guards:** never a founder's account (remove founders by hand); never someone with a live Bachs subscription that isn't set to cancel (cancel in Bachs first, or they'd keep being charged).

## 2026-12-30: Attachments with Safe Send

- **Decision:** Safe Send now carries attachments, with the same limits as normal emails (10 files, 18 MB). The card email still carries nothing: the files are listed on the recipient's page under the message.
- **How it works:** when the email leaves, each file is encrypted with its own random AES-256-GCM key and stored next to the content in the private `safe-send` bucket (`<content>.f<n>.bin`, iv ‖ ciphertext ‖ tag). The file keys, names, types and sizes live only inside the sealed content (`{"v":2,body,files}`), so destroying the message key shreds them too. Clicking a file asks `POST /api/safe-send/file` (public, rate-limited, doesn't count as an open) for a one-minute signed link to the encrypted file plus that one file's key; the browser decrypts it with WebCrypto and saves it. Decrypting in the browser keeps large files clear of Vercel's 4.5 MB response limit and means the plain file never leaves our server. Withdraw and expiry delete the content file and every possible file path next to it.
- **Honest claim (trust rule 7):** withdrawing stops every download from then on, but a file someone already saved stays with them. Compose's Safe Send help text, the FAQ and the recipient page say so.
- **Consequences:** no schema change. Messages sealed before this are bare text and still open. The privacy policy now names Safe Send attachments. The extension can't send Gmail's own attachments (Gmail doesn't let us read them); see the next entry for its own Attach.

## 2026-12-16: Welcome and nudge emails, feedback, and Upgrade at the limit

- **Emails (Resend):** a welcome email 5 minutes after sign-up; a day later, "connect Gmail" to anyone who hasn't; a day after connecting, "send your first email" to anyone who hasn't written one. Each once per person, at most one a day, only for people who signed up in the last 8 days, never after they unsubscribe. `lifecycle_due()` decides; `lifecycle_emails` records each send (claimed before sending, released if Resend fails). pg_cron calls `/api/cron/lifecycle` every 10 minutes with the dispatcher's URL and secret. Sent from `EMAIL_FROM` (`no-reply@`): the emails ask for no replies and point to Send feedback instead (founder decision). One-click unsubscribe (RFC 8058) plus a footer link to `/unsubscribe`, where a button (not the link) unsubscribes, so mail scanners can't. Off until `RESEND_API_KEY` and `EMAIL_FROM` are set.
- **Feedback:** "Send feedback" in the account menu and the extension popup opens `/feedback`; messages are stored in `feedback` (server only) and read in the console's Feedback screen.
- **Upgrade at the limit:** 402 limit answers (Safe Send, Rewrite) and the AI-check limit notice carry `upgrade: true` when Bachs is set up; the web app and the extension then show "Upgrade to Pro" (Settings → Your plan). The extension now also shows the AI-check limit notice, which it used to drop.

## 2026-12-16: Founders console, second version

- **What:** four screens: Overview (nudges and a live feed), Analytics (daily charts, step-by-step funnel, retention, feature use), Users (stages a founder can act on, filters, search, a page per person) and Revenue (MRR, paying, passes, upgrade leads).
- **New tracking:** `emails.via` (`web` or `extension`, from the `chrome-extension://` Origin of the extension's POST) and `profiles.extension_seen_at` (set at most hourly when the extension calls `/api/me`). Both server-only. Emails sent before 2026-12-16 all count as `web`.
- **Privacy:** the feed (`owner_recent()`) carries kinds and dates only, never a recipient or subject. Per-person monthly usage is matched by hashing each sign-in email the same way `usage_take()` keys it.
- **Stages:** "Onboarded" was ambiguous (it meant "finished the welcome tour", not "connected Gmail"). Stages are now: Signed up → Tour done · no Gmail → Gmail connected · not sent → Sent 1–4 → Sent 5+, plus Gmail disconnected and a "Gone quiet" flag (sent before, nothing for 14 days).

## 2026-12-16: Extension first

- **Decision (founder):** the landing page's main buttons say "Add to Chrome" and go to the Chrome Web Store (`addToChromeHref`). People create their account when they first use Clinton AI: the extension opens `/login?from=extension` right after it's added, and in Gmail a signed-out pill says "Set up Clinton AI, free" and opens sign-in. "Use it on the web" and "Sign in" stay for people not on Chrome and for existing users.
- **Consequences:** the extension must be Public on the Chrome Web Store (not Unlisted). Extension 0.1.1 carries the install welcome. Visitors on Safari, Firefox or phones land on a store page they can't use, so the web-app link stays next to every Add to Chrome button.

## 2026-12-14: Paid Pro through Bachs

- **Decision:** Pro is sold through Bachs checkout at $9 a month in US dollars, USD cards only (`payment_method_types: ["USD_CARD"]`). Business stays "Contact us".
- **How it works:** Settings → Upgrade asks `POST /api/billing/checkout` for a Bachs checkout page (a Bachs customer is created the first time; `profiles.bachs_customer_id`). Back on `/settings?billing=success`, the page asks Bachs for the customer's subscriptions before it renders, so Pro shows at once even if the webhook is late. `POST /api/webhooks/bachs` (HMAC-SHA256 over the raw body, 5-minute window, each event id once in `billing_events`) only means "something changed": we always re-read the subscriptions from Bachs, so repeated or out-of-order events can't leave a wrong plan.
- **Plan order:** a paid subscription (active, trialing or past_due) beats a founder's pass, which beats Free (`currentPlan()`). Cancelling keeps Pro to the end of the paid period. Manage billing opens Bachs's own portal (card, invoices); its URL is a session credential and is never logged.
- **Data:** we keep the Bachs customer and subscription ids, status, period end and cancel flag. Card details stay with Bachs. The privacy policy lists Bachs as a processor.
- **To do:** the Bachs fee shows on top of $9 at checkout; find the setting that makes the merchant pay it, or ask Bachs. Live keys need a verified Bachs account.

## 2026-12-14: Waitlist and Tally removed; Pro passes in the console

- **Why:** the validation phase is over and the app is live. The console should show real users only.
- **Removed:** the waitlist form, `/api/waitlist`, the Tally webhook and survey, the console's Signups and Analytics pages and its CSV export, Tally in the CSP (`frame-src` is now `'none'`), and the `TALLY_*` env vars. The `waitlist` table stays in the database untouched until the founders decide to email it and delete it.
- **Added:** a Plan column on Users. Founders give Pro or Business for 30 days, 90 days, 1 year or with no end, with a note; Free takes it back (`POST /api/owner/plan`, logged). `profiles.plan_until` and `plan_note`, server-only like `plan`; a pass past its end date counts as Free (`effectivePlan()`).

## 2026-12-14: Plans and monthly usage limits

- **Decision (founder):** Free and Pro ($9/mo) at launch. Business is shown as "Contact us" with no price until its team features exist (invites, one shared team brand, one bill for the team); founders can still give Business as a pass. Branding is in every plan. Free gets **3 Safe Sends, 20 AI-checked emails and 10 rewrites a month**; Pro and Business are "unlimited" with fair-use ceilings (3,000 Safe Sends, 3,000 checks, 1,000 rewrites). Numbers live in `src/lib/plans.ts`.
- **How it's enforced:** on the server only (`src/server/usage/`), so the web app, the extension and scripts all hit the same limit. `usage_take()` counts and checks in one locked step. Usage is keyed on a SHA-256 of the sign-in email, so deleting the account and signing up again doesn't reset the month. Rows hold hashes only, never email text (trust rule 6), and are kept for this month and last month.
- **What counts:** a Safe Send email when it's queued; a _checked email_ = the same recipients on the same day (the extension re-checks while typing, and that stays one); every rewrite.
- **At the limit:** Safe Send is refused but the email can still go as a normal email; the AI check falls back to the built-in rules with a notice (advise, never block: trust rule 4); Rewrite says when it comes back. Fails open if the database is down. The per-minute rate limits stay.
- **Plan** is `profiles.plan`, settable by the server only (no user grant). Settings shows "Your plan" with this month's counts. Until billing exists, a founder can set a plan by hand: `update public.profiles set plan = 'pro' where user_id = '…'`.
- **Billing: Bachs** (bachs.io), **US dollars only** (founder decision; Bachs subscriptions bill USD cards). Built: see "Paid Pro through Bachs" above.

## 2026-12-14: Google verification approved

- **What:** Google approved the OAuth verification for `gmail.send` (project `clinton-ai`) after the resubmission (new video, test account, privacy policy sharing section).
- **Consequences:** the "unverified app" notes are removed from the Gmail card and the landing page; the 100-user cap is gone. Phase 1 is marked Live. Any change to the consent screen (name, logo, domains, scopes) now triggers a new review, so the logo is still left off until there's a reason to resubmit. The extension can now go from Unlisted to Public.
- **To do:** change the test account's password (it was shared with the reviewers).
- **Landing page for launch:** the hero leads with the take-back ("Sent the wrong email? Unsend it."). No more "early access" or "Private beta" wording. Coming-soon features stay on the page, but "Partly live" is gone: those cards say "Live now", highlight the live feature and mark the rest "· soon".

## 2026-12-12: Privacy policy names who receives Google user data

- **Why:** Google's verification review said the policy "does not state with whom you share, transfer, or disclose Google user data".
- **Change:** the "Google user data" section now lists what we receive (name, email and profile picture; gmail.send), how it's used, and the only recipients: Google (Gmail API), the people the user emails, Supabase and Vercel as our processors, and authorities when the law requires. It also states no sale, no advertising, no data brokers and no AI/ML training on Google user data. Legal sections can now have paragraphs after their list (`after`).
- **Also needed for the resubmission:** a new demo video (scopes expanded; every gmail.send feature, including Safe Send and the extension), plus test credentials. See the verification pack.

## 2026-12-10: Extension live, verification submitted, Next.js 16.4.6

- **Chrome extension:** approved and published as **Unlisted** on 2026-12-07 (`site.chromeWebStoreUrl`). "Add to Chrome" sits as an optional, uncounted row at the end of Home's getting started, and as its own Settings section after the Gmail account. Go Public once Google approves the Gmail permission. Phase 3 is marked Live.
- **Google verification:** branding verified and published (no logo, so no extra brand review; the supabase.co authorised domain didn't block it). The data-access review was submitted on 2026-12-10 with the scope justification, demo video and notes. Until approval: the "unverified app" screen on Connect Gmail and the 100-user cap remain.
- **Next.js 16.4.2 → 16.4.6:** fixes seven moderate advisories in Next.js ≤16.4.4 (cache disclosure and poisoning, image-optimiser SVG bypass, Edge cookie exposure, response injection). The upgrade notice had been stopping builds and the dev server. `npm audit` still lists `glob`/`minimatch` inside `@sentry/bundler-plugins`: build-time only, never in the running site; left for Sentry to update.

## 2026-12-08: Emails that couldn't be sent can be tried again, edited or discarded

- **Decision:** Founder request. Failed emails get their own **Couldn't send** section in the Outbox, right after Waiting, with **Try again** (same text, sent now from the Gmail connected now), **Edit** (back to Compose once) and **Discard**. When Gmail isn't connected, a **Connect Gmail** button replaces Try again. Cancelled emails get their own small list at the bottom.
- **Data:** a failed email now keeps its encrypted text for 7 days (it never reached anyone, so it's still the user's unsent draft). A daily pg_cron job (`clinton-failed-email-cleanup`) wipes it after that. Sent and cancelled still wipe it at once. The trigger allows failed → held (only while the text exists) and failed → cancelled. Attachments are still deleted when an email fails, so those emails offer Edit (to attach again), not Try again. The privacy policy and Settings' "What Clinton keeps" say so.
- **Connect Gmail from where you are:** the button carries a return page (Home, Compose, Outbox or Settings only, checked against a fixed list and kept in the OAuth state cookie). Google sends you back there. From Compose, the email being written (with its signature) is saved to the session first and reopens on return.

## 2026-12-08: AvariAI runs the AI check and Rewrite

- **Decision:** Founder decision (OpenAI credit ran out; the team was introduced to AvariAI). `AI_PROVIDER=avari` routes the AI check and Rewrite through AvariAI (`src/server/ai/avari.ts`); `AI_PROVIDER=openai` still works and switching back is one setting.
- **How it works:** AvariAI's OpenAI-compatible Chat Completions endpoint (`/functions/v1/avari-v1/v1/chat/completions`, Bearer key). Their first, single-prompt endpoint returned 503 for every request; they retired it. It accepts `response_format` but doesn't enforce the JSON shape (answers come in ```json fences or with other keys), so the shape is also asked for in words, and every answer is parsed and validated with the same zod schema as before. A wrong or late answer is an error, and the check falls back to the rules, as it does for OpenAI.
- **Tested live on 2026-12-08** with made-up emails: a typo, a harsh tone, a ₦450,000/₦540,000 contradiction, a time already passed and an unfinished sentence were all caught, and a clean email was left alone, by both avari-lite and avari-smart, in 2–3 s. Rewrite worked too. Default `avari-lite`: avari-smart once took 103 s in a probe.
- **What AvariAI told us (2026-12-08):** it routes to Google Gemini 2.5 Flash and Anthropic Claude over TLS, keeps prompts and answers in memory only, and logs only billing metadata (time, masked key, model, credits, status). The privacy policy names all three.
- **AvariAI's written answers (2026-12-08), from Mirakle Labs Ltd (RC 9989764):**
  - avari-lite: Google Gemini 2.5 Flash-Lite, failing over to Anthropic Claude. avari-smart: Gemini 2.5 Flash, same failover.
  - AvariAI keeps no content, only billing metadata. Google and Anthropic hold requests for up to 30 days for abuse prevention under their paid API terms, then purge them.
  - No training by AvariAI, Google or Anthropic.
  - They will sign a data processing agreement. The privacy policy names all three companies and the 30-day window.
- **Still to do:** sign the DPA (ask for their standard schedule); get the price per 1,000 requests.
- **Consequences:** email text now passes through two companies (AvariAI and its upstream provider) instead of one, with weaker written guarantees than OpenAI's `store: false`. If AvariAI's answers fall short, switch back to OpenAI.

## 2026-12-01: The app is light by default

- **Decision:** Founder decision. With no Appearance choice saved, the signed-in app is light (it used to follow the device). People can still pick Dark or Device in Settings → Appearance, or with the command menu; that choice is kept per device as before.
- **Consequences:** only the fallback changes (`DEFAULT_THEME` in `lib/validation/theme.ts`). Anyone who already saved "Device" keeps it.

## 2026-12-01: Sign-ups open to everyone, before Google verification and the launch checklist

- **Decision:** Founder decision (the co-founder has already invited people to try it). Every "early access" button on the landing page (header, mobile menu, hero, announcement bar, footer, closing section) now goes to `/login` ("Try it free"). The waitlist form is gone from the page (the API and component stay). The Google Auth Platform app is published (Testing → In production) so anyone can sign in.
- **Why:** to get real people using it and giving feedback now, rather than after verification.
- **Consequences:**
  - **This opens sign-ups before the launch checklist is complete**, which CLAUDE.md calls a hard gate. Open items carry real risk with real users: shared rate limits, CSP and Sentry need checking in production; there's no human security review yet; the privacy policy hasn't had a legal review; and there's no zero-data-retention agreement with the AI provider. Close them as fast as possible.
  - **Until Google approves verification:** connecting Gmail shows "Google hasn't verified this app" (people must choose Advanced → Go to tryclinton.com), and only about 100 people can connect Gmail in total. The landing page and the Gmail card say this in plain words.
  - Sending depends on the production settings (`EMAIL_ENCRYPTION_KEY`, `CRON_SECRET`, `APP_URL`, dispatcher registered) and on the migrations being pushed.
  - The e2e test now checks that the try-it buttons go to sign-in. The announcement bar sits in its own labelled landmark, so the page passes axe's "region" rule.

## 2026-12-01: The Safe Send email becomes a notification about the person, with no "private" wording

- **Decision:** Founder decision (the old card read like a security notice). The email is laid out like a social-network message notification, in our own style:
  - the business name as a wordmark in the primary colour (text, never an image);
  - "Ada sent you a message";
  - a large initials avatar with a secondary-colour ring, then the name and a headline line (the first signature line after the name, else the business name);
  - the subject in a soft box, one "View message" button, and the full link written out small under it.
  - The words "private", "privately" and "Safe Send" are gone from the email; the footer says only that the message opens in the browser, not in the email. The preheader is "Ada Obi sent you a message: <subject>".
- **Consequences:**
  - **This drops the personal opening line** ("Hi, I've sent you this privately…"), one of the deliverability safeguards kept on 2026-11-13. The others stay: the written-out link, no images, and the plain-text part. The pre-beta inbox test (Gmail, Outlook, Yahoo; branded and unbranded) now matters more. If these land in spam, bring back a short line in the sender's voice first.
  - The reading page still shows its "Private message" badge (unchanged here).

## 2026-12-01: The Safe Send email wears the sender's brand colours, never their logo

- **Decision:** Founder decision. The card in the recipient's inbox uses the sender's page brand:
  - primary colour on the avatar, the "Read the message" button and the written-out link;
  - the secondary colour as a thin strip along the top of the card;
  - the business name under the sender's name, in the plain-text version too.
  - Without a brand it stays Clinton blue. Colours are re-checked (exact `#RRGGBB`, and the primary's contrast with white) before they go into style attributes; the name is escaped.
- **Why no logo:** images in a "you have a private message, click here" email are a spam and phishing signal, many apps block them by default, and the 2026-10-31 branded card already landed in Gmail spam. The logo stays on the private page.
- **Consequences:**
  - The brand is read at send time by the dispatcher (`getBrandForSender`, service role). If it can't be loaded, the card goes out in Clinton blue rather than failing the send.
  - Gmail's dark mode may adjust colours on some phones; we can't control that.
  - Part of the pre-beta deliverability test: send a branded and an unbranded Safe Send to Gmail, Outlook and Yahoo.

## 2026-12-01: One email signature, set in Settings

- **Decision:** a plain-text signature (up to 12 lines and 1,000 characters) in Settings → Signature, stored as `profiles.signature`.
  - **Compose:** shows it under the message with an "Add my signature" switch, on by default once one is set. It's kept out of the text box and the AI check, and added (one blank line, then the signature) when the email is queued.
  - **Edit and Undo:** an email coming back has the signature lifted off again, and the switch shows whether it had one, so it's never added twice.
  - **Safe Send page:** `open_safe_send` also returns the sender's current signature. When the message ends with it, it's lifted out of the body into the sign-off under the sender's name (a first line repeating the name is dropped; web addresses become links). If the signature changed since sending, it simply stays in the body.
  - **Gmail (extension):** unchanged. Gmail's own signature is kept, as before.
- **Why:** emails sent through the Gmail API don't get the Gmail signature, so emails from Compose went out unsigned, which looks wrong for a business.
- **Not now:** formatted (HTML) signatures and logos, which need HTML sending first. Importing the Gmail signature, which needs another Gmail permission (`gmail.settings.basic`) and more verification work.

## 2026-12-01: Safe Send page redesigned as a letterhead, with primary and secondary brand colours

- **Decision:** Founder decision.
  - **The page:** a full-width letterhead band in the sender's primary colour. It holds the logo (on a white tile, so any logo reads), the business name, tagline, website and the "Private message" badge, with a thin secondary-colour rule underneath. The letter is a sheet overlapping the band: the send time, the subject as headline, a From (always the real address) / To block, the body, and a sign-off with the sender, business and website. Withdrawn and expired notices use the same sheet.
  - **No time strip:** "Private to you · X can withdraw this until …" is gone. The inbox email doesn't mention withdrawing either (removed the same day, founder decision): its card says "Private to you", and its footer and plain-text version no longer mention the 24 hours. Recipients still find out if a message is withdrawn: the page says so, by whom and when (trust rule 2).
  - **Two colours:** the primary carries white text, so it must have 4.5:1 contrast with white. The secondary is decoration only (rules, rings, link underlines), so any colour is allowed.
  - **The full preview saves first**, so it never shows an older brand.
  - **No custom HTML or CSS:** on a tryclinton.com page it would allow fake login forms and scripts, and could get the domain flagged as phishing. Businesses brand the page through the fields above instead.
- **Consequences:** `open_safe_send` now returns the whole `page_brands` row minus ids and timestamps, so new brand fields reach the page without another function change. The Settings preview is the real page rendered `embedded` (no landmarks or h1) at 55% zoom, so it can't drift from what recipients see.

## 2026-11-30: Businesses brand their Safe Send page; the reply menu goes

- **Decision:** Founder decision.
  - **Branding:** Settings → "Your private page" sets a logo (PNG, JPEG or WebP, up to 1 MB, type sniffed from the bytes; no SVG), a business name, a tagline, a website (https only) and an accent colour (presets or custom, refused unless it has 4.5:1 contrast with white; split into primary and secondary on 2026-12-01). There's a live preview, plus a full one at `/settings/preview`. The page shows the brand on the letter, the withdrawn notice and the expired notice. Not on "link not valid": we don't know the sender there.
  - **Fixed under every brand:** the sender's real address, the "Private message" badge and the "Delivered privately by Clinton AI" footer with its invitation.
  - **No reply menu:** the reply, mailto and copy-address options are gone. The reader replies from the email that brought the link, which comes from the sender's own address. Withdrawn and expired notices still say who sent it and from which address (trust rule 2).
- **Why:** Recipients trust a page that looks like the business that sent it. The reply menu repeated what every inbox already does.
- **How it's built:** `page_brands` (one row per user; users read their own, only the server writes). The logos sit in the private `brand-logos` bucket under random names and are served by `/api/brand/logo/<file>` (immutable cache, `nosniff`, sandbox CSP), so the page's CSP stays `'self'`. `open_safe_send` now also returns `brand` (jsonb), and `toPageBrand` re-checks every field before the page uses it.
- **Consequences:**
  - **Phishing risk:** anyone can name their page "PayPal" and upload a logo. The real sender address and Clinton AI's footer limit the damage, but the security review must cover this. Options: allow a business name and logo only for senders on their own domain (not gmail.com and the like), verify the domain, or check for well-known brand names. Decide before sign-ups open.
  - **Paid tier:** branding is free for now. It's the natural paid feature for teams (Phase 8), along with hiding the "Try it free" line.
  - **Deleted accounts:** the brand row is removed with the account, but the logo file stays in the bucket (it was public on the pages anyway). A clean-up job can come later.

## 2026-11-13: Safe Send card and reading page redesigned for important recipients

- **Decision:** Founder decision (the plain note looked unprofessional for investors and executives).
  - **The card:** a hidden inbox preview line ("Preye Omusuku sent you a private message."), one line in the sender's voice, then one card: initials avatar, the subject, "Private to you · can be withdrawn for 24 hours", a "Read the message" button, and the full link written out under it. No images, inline styles only, the button a styled link in a table cell, and a plain-text version alongside.
  - **The reading page:** a private letter. Sender, date, subject as headline, the body in reading type with web addresses clickable (`linkify`, http(s) only, `rel="noopener noreferrer nofollow"`), a Reply link (`mailto:`), and a strip with the withdrawal time and a bar of the time left. Withdrawn and expired pages show who and when and offer a reply, so they now carry the sender's email. A quiet "Delivered privately by Clinton AI" footer.
  - `LocalTime` renders the time in UTC on the server and swaps to local time in the browser, so sentences never show a gap.
- **Why:** The recipient's first impression of Clinton AI is this email and page; they also carry the sender's reputation.
- **Consequences:**
  - **This partly reverses the 2026-10-31 deliverability note** (a branded card with one big button went to Gmail spam). The safeguards kept are the personal line first, the link written out, no images and the text part. **Before beta: send Safe Sends to Gmail, Outlook and Yahoo and check inbox placement.** If they land in spam, drop the button (keep the written-out link) before anything else.
  - Every recipient sees a small invitation to try Clinton AI (`?ref=safe-send`), our cheapest growth loop.

## 2026-11-13: Send with Clinton AI from Gmail: new emails only, in plain text, from the connected account

- **Decision:** The extension sends through the same Outbox as the web app. Gmail's draft is discarded once the email is held, and Undo reopens it in a new Gmail compose window. Not offered for replies and forwards, Gmail attachments, or a Gmail tab signed in to another account than the connected one: the panel says why, and Gmail's Send is used. Formatting and pictures are dropped (said before sending); link addresses are kept in the text.
- **Why:**
  - Replies can't stay in their conversation yet: sending has no In-Reply-To/References or thread id.
  - Gmail attachments can't be read by the extension.
  - Trust rule 5: the email must go from the address the person is looking at.
  - The draft is discarded so one email can't go twice (Clinton AI's and Gmail's Send).
- **Consequences:**
  - Next for the extension's usefulness: replies in their thread (needs `threadId` and reply headers, still within `gmail.send`), and HTML sending.
  - Undo relies on Gmail's `view=cm` compose link and its length limit; past 7,500 characters the body is copied to the clipboard instead.
  - Discard and the account check read Gmail's page (the bin button, the tab title): both live in `extension/src/gmail/` with tests.

## 2026-11-13: The extension signs in with the site's own session

- **Decision:** The Chrome extension has host permission for tryclinton.com, and its service worker calls the existing API routes with the site's session cookie. Chrome attaches it and treats the request as same-site. The extension stores no token, and there is no new table or auth route. Built and proven live in Chromium.
- **Why:** The repositories run as the signed-in user under row-level security. A separate device token would have meant service-role code paths with hand-written `user_id` filters, a code exchange and a token table: more to get wrong for no gain to the user. Signing out of the site now signs out the extension too.
- **Consequences:**
  - Anything that can act with the extension's host permission for tryclinton.com can use the session. That includes another installed extension granted the same site, which could read the page anyway; the security review should still note it.
  - If Chrome changes how extensions get cookies, fall back to device tokens (see the phase 3 plan).
  - Firefox and Safari behave differently; they're out of scope for now.

## 2026-11-13: Phase 3 (Chrome extension) opens before the Phase 1 gate

- **Decision:** Founder decision to start the Chrome extension now, ahead of Phase 2 (the roadmap allows swapping 2 and 3) and before Phase 1's gate (Google verification approved, beta used weekly). Phase 1 continues in parallel: verification is submitted now ([pack](google-verification.md)), the beta runs, Yahoo deliverability is fixed before Safe Send reaches real users. Plan: [phase 3](phases/phase-3-chrome-extension.md).
- **Why:** Production is live and passing every check; verification is weeks of waiting on Google, and the extension is the most likely answer to "use it inside Gmail". Building it during that wait saves the time.
- **Consequences:**
  - Two phases in progress at once. Phase 1 launch work (verification replies, beta issues, launch checklist) comes first whenever they compete.
  - The extension adds a second way in (device tokens, Bearer auth) that the security review must cover.
  - The extension can't be published to real users before Google verification either: it uses the same Gmail connection.

## 2026-11-03: Launch hardening: shared limits, CSP, signed webhook, real console auth, Sentry

- **Decision:**
  - **Rate limits** are counted in Postgres: `rate_limit_take(bucket, window)` is one atomic upsert per attempt, and old windows are deleted hourly by pg_cron. No new vendor; keys are SHA-256 hashed with the limiter's name. They fail open on database errors.
  - **CSP** is per request with a nonce and `'strict-dynamic'`. The root layout reads the request, so every page renders dynamically; a page built ahead of time can't carry a nonce.
  - **Survey completion** comes only from Tally's signed webhook.
  - **The founders console** uses Supabase Auth (the product sign-in), an `admins` table, TOTP MFA (`aal2`) and an access log. Non-admins see a 404.
  - **Sentry 11** has every `dataCollection` category off, events scrubbed of email addresses, no replay, and a `/monitoring` tunnel.
  - **Privacy policy and terms** are drafted from what the code does, with Google's Limited Use sentence word for word.
- **Why:** These are the launch checklist's "Must fix" items and the legal pages Google verification needs.
- **Consequences:**
  - The marketing page is no longer static: it costs a function invocation per visit. That's acceptable at our traffic; revisit with a CDN or hashes if it grows.
  - A Postgres round trip per limited request.
  - Founders must sign in to the product once and be added with `npm run admin:add`.
  - Sentry 11 collects personal data by default; any future Sentry option must be checked against `sentry-options.ts`.
  - The privacy policy must change whenever data handling does.

## 2026-11-03: Compose extras before launch: Bcc, attachments, Send later, Likely opened, Rewrite

- **Decision:** Founder decision to ship these everyday-email features in Phase 1. Bulk outreach (CSV import, mail merge, follow-ups) stays Phase 2.
  - **Attachments.** The browser uploads each file straight to the private `attachments` bucket with a one-time signed URL from `POST /api/attachments`, so large files never pass through our functions (Vercel's 4.5 MB body limit). The email row keeps only `{path, name, size, type}`. The dispatcher downloads the files, sends them as `multipart/mixed`, then deletes them. Cancel deletes them too; Edit/Undo keeps them so they come back into Compose. Uploads unused for 24 h are swept by the dispatcher.
  - **Gmail sending.** Every message now goes through the media-upload endpoint (`message/rfc822`, up to 35 MB) instead of the JSON `raw` field.
  - **Send later.** Uses the same hold and dispatcher as Smart Delay (`send_at` = the chosen time, `scheduled = true`), between 1 minute and 30 days ahead.
  - **"Likely opened".** Opt-in (`profiles.open_tracking`, off by default; switchable per email). Adds an HTML copy of the text with a 1×1 image; only the token's SHA-256 is stored. Never used with Safe Send, which already knows who opened it.
  - **Rewrite with Clinton.** Same provider as the check, `store: false`, never stored or logged, 20 s budget. The result replaces the text with Undo until the user edits it.
- **Why:** Bcc, attachments and scheduling are table stakes for a daily email tool. "Likely opened" was the most requested insight. Rewrite turns the check from "spot problems" into "fix them for me".
- **Consequences:**
  - **Attachments at rest.** Files are not encrypted by us (Supabase encrypts storage at rest). Unlike email bodies, they are protected by the bucket being service-role only and by a short life. Revisit with client-side encryption if the security review asks.
  - **Pixel limits.** Opens are a guess (Apple Mail preloads; other apps block images). The pixel can't tell recipients apart, and it may slightly raise spam scoring, so it stays opt-in and is listed in the launch checklist.
  - **Rewrite is a user edit.** It marks the check result out of date, so the email is checked again on send.

## 2026-11-02: Premium app pass: dark mode, inline highlights, Undo bar, command menu

- **Decision:** The signed-in app gets:
  - **Dark mode.** Every colour token is `light-dark(light, dark)`; the app root carries `data-theme` (system, light or dark) from a per-device `clinton-theme` cookie, read on the server so nothing flashes. Marketing stays light.
  - **Inline highlights in Compose.** Clinton's findings are highlighted in the message itself; a popover offers Fix it or Ignore. The panel still lists everything.
  - **The Undo bar.** Compose stays put after sending and shows "Sending in 4:59 · Undo · View"; Undo uses the Outbox's Edit.
  - **Speed.** A Ctrl/Cmd + K command menu and shortcuts (C, G then H/O/S, ?).
  - **Home.** Returning users get a compact header instead of the banner.
  - **Phones.** A floating Write button and a full-screen Compose with a docked Check & send.
- **Why:** These close the gap with premium mail apps (Superhuman, Gmail) where it matters to us: sending.
- **Consequences:**
  - New tokens: `surface` (cards, was `bg-white`), `night` (panels that stay dark in both themes, was `bg-ink`) and `brand-ink` / `danger-ink` for coloured text. Use them in app UI; `bg-white` is only for white-on-brand details.
  - `:root { color-scheme: light }` in `theme.css` is required: LightningCSS compiles `light-dark()` into variables that only a `color-scheme` declaration sets. Removing it leaves pages outside the app without colours.
  - For the same reason, tokens can't be re-themed per element (an inline `color-scheme` does nothing). The Appearance previews use the hex mirror in `brand.ts`.
  - The highlight mirror must use exactly the textarea's padding and font (`MessageField.tsx`).
  - The Outbox's `?queued=1` banner is gone.

## 2026-11-02: Smart Delay can be Off; the check knows the time and has 6 s

- **Decision:** Smart Delay accepts Off (0) as well as 1 to 30 minutes, in Settings, onboarding and per email. Off emails are sent straight away by the queue route (the dispatcher retries if that fails). The default stays 5 minutes. The AI check now gets the writer's local date, time and time zone ("Written: …"), reports times that have already passed (`timing`, never rewritten: only the sender knows the new time), obvious typos (`spelling`) and greetings left without a name. The model budget went from 2.5 s to 6 s, and up to 4 model findings.
- **Why:** Users asked to opt out of waiting. A real email ("Dear, i mizz you… lets talk today by 10am", written at 17:10) got no findings: from Lagos the model regularly took 2.3–2.6 s and was cut off at 2.5 s, falling back to the rules; and the model couldn't know the time had passed. Measured after the change: 1.3–2.3 s, all three mistakes caught in 5 of 5 runs.
- **Consequences:** With Smart Delay off there is no cancel window; Settings and Compose say so plainly. Pressing Check & send can take a few seconds longer on slow networks. An empty delay value is rejected, never read as Off. Deleting a Safe Send message row (e.g. account deletion) now also deletes its Vault key.

## 2026-11-02: Dashboard counts the last 30 days; checks are linked to the email they led to

- **Decision:** The dashboard numbers cover a rolling 30 days, not the calendar month. Every AI check run while writing an email is linked to that email (`ai_check_events.email_id`) when it is queued, and `findings_count` counts the distinct mistakes across all those checks, not just the last one.
- **Why:** The server doesn't know the user's time zone, and on the 2nd of a month "this month" shows almost nothing. Counting only the last check recorded "0 caught" whenever the user fixed things and Clinton checked again, hiding exactly the catches the dashboard exists to show.
- **Consequences:** Checks for emails never sent stay unlinked and don't appear in the caught list. Only finding types are stored, never the words (trust rule 6). Linking is best effort: a failure is logged and never blocks the send.

## 2026-10-31: Safe Send is card-only, one link per person, crypto-shredded

- **Update (deliverability):** the first branded card ("Ada Obi sent you a message", one big button) landed in Gmail spam. The card is now a short plain note in the sender's voice with the full link address visible, no banner, no button. Branded "you have a message" layouts read as phishing. (Revisited 2026-11-13: see the Safe Send redesign entry.)
- **Decision:** Recipients get a card with a private link, never the text, so withdrawing really works. Each person gets their own copy and a 256-bit link token (only its SHA-256 is stored), so one person can be withdrawn without the others; Bcc recipients are never shown to anyone. Content is AES-256-GCM encrypted with a per-message key held in Vault; withdrawing for everyone or reaching 24 hours destroys the key (and the file), so the ciphertext is unreadable forever. All database steps are service-role functions; the window is set by the database clock (exactly 24 h). Opens are counted only while readable and labelled approximate.
- **Why:** Trust rules 1, 2, 6, 7: withdraw never edit, always visible, minimal data with a short life, honest claims. A preview in the email would stay in the inbox forever.
- **Consequences:** Gmail keeps one sent copy per person. The subject line stays visible in the recipient's inbox (the Compose toggle says so). Safe Send is limited to 20 people. If the first copy fails, nothing is kept and normal retries apply; if a later copy fails, that person's link is withdrawn and the Outbox says who missed it.

## 2026-10-30: Smart Delay runs on pg_cron; never risk a double send

- **Decision:** Held emails are claimed in Postgres (`claim_emails()`, `FOR UPDATE SKIP LOCKED`) and sent by `POST /api/cron/dispatch`, which pg_cron calls every 20 s via pg_net with a shared secret (URL and secret in Vault, set per environment). Bodies are AES-256-GCM encrypted with an app key while held and wiped by the existing trigger once sent, cancelled or failed. Temporary Gmail errors retry twice (1 min, 5 min); `invalid_grant` fails immediately and marks the account revoked. An email stuck in "sending" for 10 minutes is marked failed, not retried. Edit takes an email back to Compose (cancelling it) so it can never leave mid-edit and is re-checked on send. A clean check sends straight to the Outbox.
- **Why:** The database is the one place that can guarantee "claimed once"; the Gmail API has no idempotency key, so a duplicate send is worse than a failure the user can see. Vercel Cron's minimum interval is too coarse for a 1-minute delay.
- **Consequences:** An email leaves up to ~20 s after its countdown ends. Losing `EMAIL_ENCRYPTION_KEY` makes waiting emails unreadable (they fail safely). Disconnecting Gmail cancels held emails; sent history stays (`on delete set null (account_id)`).

## 2026-10-29: "Fix it" suggests, the user applies; Clinton's icon is the Held C

- **Decision:** A finding can carry a suggestion that replaces exactly its quoted words. Rules supply certain fixes (right weekday in the writer's own form, recipient's name from their address, a name placeholder). The model may suggest a rewrite of the quoted words only, and must return none when the fix needs a fact it can't know (e.g. which salary is right). The panel shows before → after; nothing changes until the user taps **Fix it**. Findings without a safe fix say **Show me** and jump to the words. Separately, the AI sparkle icon was replaced everywhere by the Held C mark and removed from the icon kit.
- **Why:** Pointing alone made "Fix it" over-promise; silent auto-fixes would put words in the sender's mouth (trust rules 4 and 5). Previewed, user-applied fixes keep both. The sparkle is the category's generic AI symbol and contradicted the brand doc.
- **Consequences:** Suggestions add a little output; measured median 1.75 s, within the 2.5 s budget. Applying a fix is not treated as a user edit (the check result stays current).

## 2026-10-29: AI check = rules first, then a swappable model (OpenAI for now)

- **Decision:** The check runs deterministic rules (pure, in `src/lib/check/`, also runnable in the browser as a fallback), then one model call behind a provider interface. OpenAI `gpt-5.4-mini` today (fastest current model with reliable structured output in our benchmark), chosen by env; Anthropic can be added later without touching product code. Strict JSON schema, 2.5 s budget, max 3 model findings, and any excerpt not found verbatim in the email is dropped. The email is passed as data with an instruction to ignore instructions inside it.
- **Why:** Advise, never block (rule 4): rules are instant and explainable; the model adds tone/contradiction checks but can never delay or stop a send. The founder has OpenAI keys now, not Anthropic.
- **Consequences:** Only finding types, model name and latency are recorded. The provider's own retention must be disclosed before launch (launch checklist).

## 2026-10-29: "Connect Gmail" is its own OAuth step; tokens live in Vault

- **Decision:** Gmail sending is granted through our own OAuth flow, separate from sign-in, asking only for `gmail.send` (+ `openid email` to learn the address). PKCE and a state cookie bound to the signed-in user protect the round trip; `prompt=consent` guarantees a refresh token. The token is stored with `vault.create_secret` through a security-definer function only the service role can call; no one else, not even the owner, can read it. Disconnect revokes at Google (best effort) and deletes the row, and a trigger destroys the secret.
- **Why:** Supabase Auth does not keep Google refresh tokens, and Smart Delay must send after the user has left. Least privilege: no read scopes, so no restricted-scope security assessment.
- **Consequences:** Google's granular consent lets users untick `gmail.send`; we detect it and explain. `invalid_grant` on refresh marks the account revoked and the UI offers Reconnect. Dev must use the local Supabase for server-side writes.

## 2026-10-29: Sign-in with Supabase Auth + Google, server-side only

- **Decision:** "Continue with Google" via Supabase Auth, run entirely on the server: a server action starts OAuth (PKCE verifier in a cookie), `/auth/callback` exchanges the code, `@supabase/ssr` keeps the session in httpOnly cookies, and `src/proxy.ts` refreshes it on app routes. No Supabase client code ships to the browser. Sign-in requests only `email profile`; Gmail sending is a separate, later consent.
- **Why:** Least privilege and a smaller attack surface; users understand "sign in" and "let Clinton send" as different asks. Server-side PKCE avoids tokens in client JS.
- **Consequences:** User-facing reads go through `getSupabaseForUser()` (RLS applies). The `next` parameter is always passed through `safeNextPath` (no open redirects). Google credentials live in `supabase/.env` locally and in the Supabase dashboard when hosted, never in the app env.

## 2026-10-28: Phase 1 database: clients read, server writes, triggers guard the trust rules

- **Decision:** Signed-in users only SELECT their own rows (RLS + column grants that hide ciphertext, token references and link hashes). All writes go through server routes with the service role, after zod validation. The trust rules that can be expressed in data (withdraw never edit, permanent withdrawals, 24 h window, email lifecycle, body wiped after send, append-only history, no AI-check text column) are enforced by triggers and constraints, and proven by pgTAP tests.
- **Defaults:** Smart Delay 5 min (range 1-30 min); open tracking off until the user turns it on (opens are a guess; privacy first).
- **Why:** A bug in the app or a stolen user token cannot break a promise the database refuses to break.
- **Consequences:** New tables follow the same pattern. Types are generated (`src/types/supabase.gen.ts`), never hand-written; CI checks they match. Local Supabase uses ports 547xx.

## 2026-10-28: Phase 1 starts now; survey gate waived

- **Decision:** Start building the Phase 1 safety platform now, as the product plan states ("Phase 1 is the launch product and the only one built now"). The Phase 0 "survey shows people will pay" gate does not block it.
- **Why:** Founder decision. Survey results remain useful research for pricing and Phase 2/3 order, but the launch product is committed.
- **Consequences:** The launch checklist (docs/launch-checklist.md) is still a hard gate before real users connect Gmail.

## 2026-10-28: New logo, the "Held C"

- **Decision:** Replace the C + sparkle mark with the "Held C" (a C holding the send in its mouth) and set the wordmark as "Clinton AI" in one typeface. Chosen over a check-C and a way-back C.
- **Why:** The sparkle is generic AI imagery and smeared at 16 px; the arrow version read as a browser reload icon. The Held C is ownable, ties to Smart Delay, and stays legible in a browser tab.
- **Consequences:** One geometry file (`src/config/logo-mark.json`) feeds every logo surface; `npm run icons` regenerates the favicon files. A real `favicon.ico` exists again, so browsers stop showing the cached Unsend icon. See [brand.md](product/brand.md#logo).

## 2026-10-28: Rebrand to Clinton AI and production restructure

- **Decision:** The product is Clinton AI (tryclinton.com). "Unsend" becomes the take-back feature name. Codebase restructured into `src/` with layers `app → components → content/config/lib/types` and `app → server`.
- **Why:** The product grew from a single feature into a seven-pillar email copilot; the code needed to scale phase by phase with many contributors and AI agents.
- **Consequences:** Founders console cookie renamed (`clinton_owner`): founders sign in again once. Waitlist "already joined" flag moved to `clinton-waitlist-email`; the old `unsend-waitlist-email` key is still read. Old `favicon.ico`/`apple-icon.png` replaced with the Clinton AI mark (`icon.svg`, generated `apple-icon`).

## 2026-10-28: Content lives in `src/content/`

- **Decision:** All marketing copy and sample data are typed TS modules, not JSX literals and not a CMS.
- **Why:** One place to edit copy; type-checked; testable (anchors, duplicates, banned claims). A CMS is premature at this stage.
- **Consequences:** Components take data from content files. Revisit a CMS when non-engineers edit copy weekly.

## 2026-10-28: Testing stack

- **Decision:** Vitest + Testing Library + axe-core for unit/component/a11y; Playwright for e2e; GitHub Actions CI.
- **Why:** Fast, ESM-native, works with React 19 and Next 16; axe gives an objective accessibility gate.

## 2026-10-28: Validation with zod at every boundary

- **Decision:** API bodies and server env are parsed with zod 4.
- **Consequences:** In zod 4, keys using `z.unknown().transform()` must add `.optional()` first, or a missing key fails with a generic error (see `src/lib/validation/waitlist.ts`).

## 2026-10-28: Analytics "vs prior week" fix

- **Decision:** `prev7` now compares the last 7 days with days 7-13 ago. Previously it compared with days 14-20 ago.
- **Consequences:** The console's "Last 7 days" change badge may show different numbers than before. Covered by `analytics.test.ts`.

## 2026-10-23: Supabase + service-role-only access for the waitlist

- **Decision:** Waitlist table has RLS with no policies; only server routes (service role) access it.
- **Why:** Nobody can read the list from the browser.

## 2026-10-23: Founders console with shared password

- **Decision:** Env-configured allow-list + shared password + signed cookie.
- **Why:** Fastest safe option before the product has its own auth. Replace with Supabase Auth in Phase 1.
