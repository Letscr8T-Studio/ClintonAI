import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteUserCopy as copy } from "@/content/owner";
import { a11yViolations } from "@/test/a11y";
import { DeleteUser } from "./DeleteUser";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const fetchMock = vi.fn();
const USER = "11111111-1111-4111-8111-111111111111";
const reply = (body: unknown) => new Response(JSON.stringify(body));

beforeEach(() => {
  fetchMock.mockReset();
  router.push.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const openForm = () => {
  render(<DeleteUser userId={USER} email="test@x.co" />);
  fireEvent.click(screen.getByRole("button", { name: copy.open }));
};

describe("DeleteUser", () => {
  it("only deletes once the email is typed, then goes back to Users", async () => {
    fetchMock.mockResolvedValue(reply({ ok: true }));
    openForm();
    const confirm = screen.getByRole("button", { name: copy.confirm });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText(copy.confirmLabel("test@x.co")), {
      target: { value: " TEST@x.co " },
    });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/owner/users"));
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ userId: USER });
  });

  it("shows why it was refused", async () => {
    fetchMock.mockResolvedValue(reply({ ok: false, error: copy.errors.paying }));
    openForm();
    fireEvent.change(screen.getByLabelText(copy.confirmLabel("test@x.co")), {
      target: { value: "test@x.co" },
    });
    fireEvent.click(screen.getByRole("button", { name: copy.confirm }));
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.errors.paying);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("is accessible, open or closed", async () => {
    const { container } = render(
      <main>
        <DeleteUser userId={USER} email="test@x.co" />
      </main>,
    );
    expect(await a11yViolations(container)).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: copy.open }));
    expect(await a11yViolations(container)).toEqual([]);
  });
});
