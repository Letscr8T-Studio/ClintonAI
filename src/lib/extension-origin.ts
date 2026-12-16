/** Where an email was written: Compose on the web, or Gmail through the Chrome extension. */
export type Via = "web" | "extension";

/**
 * The extension's service worker calls the API from a chrome-extension:// origin, which Chrome
 * puts in the Origin header of every POST. Only used for the founders console's counts.
 */
export function viaOf(request: Request): Via {
  return request.headers.get("origin")?.startsWith("chrome-extension://") ? "extension" : "web";
}
