import { fetchAccount } from "./account";
import { runCheck } from "./check";
import { CLINTON_URL, links } from "./config";
import { isExtensionRequest, type ExtensionRequest } from "./messages";
import { fetchOutbox, runOutboxAction } from "./outbox";
import { queueEmail, takeBack } from "./send";
import { removeAttachment, uploadAttachment } from "./upload";

// Service worker: the only part of the extension that talks to tryclinton.com.

function handle(request: ExtensionRequest): Promise<unknown> {
  switch (request.type) {
    case "account":
      return fetchAccount(CLINTON_URL);
    case "check":
      return runCheck(CLINTON_URL, request.draft);
    case "queue":
      return queueEmail(CLINTON_URL, request.request);
    case "takeBack":
      return takeBack(CLINTON_URL, request.id);
    case "outbox":
      return fetchOutbox(CLINTON_URL);
    case "outboxAction":
      return runOutboxAction(CLINTON_URL, request.action);
    case "upload":
      return uploadAttachment(CLINTON_URL, request.file);
    case "removeUpload":
      return removeAttachment(CLINTON_URL, request.path);
  }
}

chrome.runtime.onMessage.addListener((message: unknown, sender, reply) => {
  // Only this extension's own pages and scripts; `externally_connectable` isn't declared anyway.
  if (sender.id !== chrome.runtime.id || !isExtensionRequest(message)) return false;
  handle(message).then(reply);
  return true; // the reply comes later
});

// Added from the Chrome Web Store: open sign-in once, so the account is made right away (signing in
// also signs new people up). Not on updates, and not when Chrome or the extension is reloaded.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === chrome.runtime.OnInstalledReason.INSTALL) void chrome.tabs.create({ url: links.welcome });
});
