import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Login from "../../pages/Login";

const { signInWithPassword } = vi.hoisted(() => ({ signInWithPassword: vi.fn() }));
vi.mock("../../lib/supabase", () => ({ supabase: { auth: { signInWithPassword } } }));

// Login page at /login and home page to see navigation
function renderLogin() {
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

// Types an email and password and clicks log in
async function logIn() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "test@test.com");
  await user.type(screen.getByLabelText("Password"), "secret123");
  await user.click(screen.getByRole("button", { name: "Log in" }));
}

describe("Login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs in with the email and password typed", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    renderLogin();
    await logIn();

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "test@test.com",
      password: "secret123",
    });
  });

  it("goes to the dashboard after logging in", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    renderLogin();
    await logIn();

    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });

  it("shows the error and stays on the page when login fails", async () => {
    signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    renderLogin();
    await logIn();

    expect(await screen.findByText("Invalid login credentials")).toBeInTheDocument();
    expect(screen.queryByText("Home page")).not.toBeInTheDocument();
  });
});