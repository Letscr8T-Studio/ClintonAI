// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteAppUser } from "./delete-user";

const m = vi.hoisted(() => ({
  getUser: vi.fn(),
  deleteUser: vi.fn(),
  admins: vi.fn(),
  accounts: vi.fn(),
  list: vi.fn(),
  remove: vi.fn(),
  billing: vi.fn(),
  token: vi.fn(),
  revoke: vi.fn(),
  logo: vi.fn(),
}));

const table = (name: string) => {
  const chain = {
    select: () => chain,
    eq: () => (name === "connected_accounts" ? m.accounts() : chain),
    maybeSingle: () => m.admins(),
  };
  return chain;
};
vi.mock("@/server/supabase", () => ({
  getSupabaseAdmin: () => ({
    auth: { admin: { getUserById: m.getUser, deleteUser: m.deleteUser } },
    from: table,
    storage: { from: (bucket: string) => ({ list: (p: string) => m.list(bucket, p), remove: m.remove }) },
  }),
}));
vi.mock("@/server/billing/repository", () => ({ getBilling: m.billing }));
vi.mock("@/server/accounts/repository", () => ({ getRefreshToken: m.token }));
vi.mock("@/server/google/oauth", () => ({ revokeToken: m.revoke }));
vi.mock("@/server/brand/repository", () => ({ getLogoPath: m.logo }));

const USER = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.getUser.mockResolvedValue({ data: { user: { id: USER } }, error: null });
  m.deleteUser.mockResolvedValue({ error: null });
  m.admins.mockResolvedValue({ data: null, error: null });
  m.accounts.mockResolvedValue({ data: [{ id: "acc1" }], error: null });
  m.billing.mockResolvedValue({ status: null, cancelAtPeriodEnd: false });
  m.token.mockResolvedValue("refresh");
  m.revoke.mockResolvedValue(undefined);
  m.logo.mockResolvedValue("logo.png");
  m.remove.mockResolvedValue({ error: null });
  // One page of files in each folder, then empty.
  const seen = new Set<string>();
  m.list.mockImplementation(async (bucket: string) => {
    if (seen.has(bucket)) return { data: [], error: null };
    seen.add(bucket);
    return { data: [{ name: "f1" }], error: null };
  });
});

describe("deleteAppUser", () => {
  it("revokes Gmail, removes their files, then deletes the account", async () => {
    expect(await deleteAppUser(USER)).toBe("deleted");
    expect(m.revoke).toHaveBeenCalledWith("refresh");
    expect(m.remove).toHaveBeenCalledWith([`${USER}/f1`]);
    expect(m.list).toHaveBeenCalledWith("attachments", USER);
    expect(m.list).toHaveBeenCalledWith("safe-send", USER);
    expect(m.remove).toHaveBeenCalledWith(["logo.png"]);
    expect(m.deleteUser).toHaveBeenCalledWith(USER);
  });

  it("still deletes when Google can't be reached", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    m.revoke.mockRejectedValue(new Error("google down"));
    expect(await deleteAppUser(USER)).toBe("deleted");
  });

  it("never deletes a founder, someone still paying, or an account that's gone", async () => {
    m.admins.mockResolvedValue({ data: { user_id: USER }, error: null });
    expect(await deleteAppUser(USER)).toBe("admin");
    m.admins.mockResolvedValue({ data: null, error: null });
    m.billing.mockResolvedValue({ status: "active", cancelAtPeriodEnd: false });
    expect(await deleteAppUser(USER)).toBe("paying");
    m.getUser.mockResolvedValue({ data: { user: null }, error: { message: "not found" } });
    expect(await deleteAppUser(USER)).toBe("not_found");
    expect(m.deleteUser).not.toHaveBeenCalled();
    expect(m.revoke).not.toHaveBeenCalled();
  });

  it("allows deleting someone whose subscription is already cancelled", async () => {
    m.billing.mockResolvedValue({ status: "active", cancelAtPeriodEnd: true });
    expect(await deleteAppUser(USER)).toBe("deleted");
  });
});
