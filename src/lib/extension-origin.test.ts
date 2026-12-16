import { describe, expect, it } from "vitest";
import { viaOf } from "./extension-origin";

const req = (origin?: string) =>
  new Request("http://localhost/api/emails", { method: "POST", headers: origin ? { origin } : {} });

describe("viaOf", () => {
  it("tells the extension from the web app by the Origin header", () => {
    expect(viaOf(req("chrome-extension://gpdaecjkgpoinopkgmccemlpenkaihni"))).toBe("extension");
    expect(viaOf(req("https://tryclinton.com"))).toBe("web");
    expect(viaOf(req())).toBe("web");
  });
});
