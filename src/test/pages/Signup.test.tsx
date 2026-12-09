import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Signup from "../../pages/Signup";

const { signUp } = vi.hoisted(() => ({ signUp: vi.fn() }));
vi.mock("../../lib/supabase", () => ({ supabase: { auth: { signUp } } }));

// Signup page at /signup and home page to see navigation
function renderSignup() {
  render(
    <MemoryRouter initialEntries={["/signup"]}>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

// Types a username, email and password and clicks sign up
async function signUpAs() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Username"), "test");
  await user.type(screen.getByLabelText("Email"), "test@test.com");
  await user.type(screen.getByLabelText("Password"), "secret123");
  await user.click(screen.getByRole("button", { name: "Sign up" }));
}

describe("Signup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs up with the username stored as user metadata", async () => {
    signUp.mockResolvedValue({ error: null });
    renderSignup();
    await signUpAs();

    expect(signUp).toHaveBeenCalledWith({
      email: "test@test.com",
      password: "secret123",
      options: { data: { username: "test" } },
    });
  });

  it("goes to the dashboard after signing up", async () => {
    signUp.mockResolvedValue({ error: null });
    renderSignup();
    await signUpAs();

    expect(await screen.findByText("Home page")).toBeInTheDocument();
  });

  it("shows the error and stays on the page when sign up fails", async () => {
    signUp.mockResolvedValue({ error: { message: "User already registered" } });
    renderSignup();
    await signUpAs();

    expect(await screen.findByText("User already registered")).toBeInTheDocument();
    expect(screen.queryByText("Home page")).not.toBeInTheDocument();
  });
});