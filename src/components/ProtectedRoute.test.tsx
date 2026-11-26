import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import ProtectedRoute from "./ProtectedRoute";

const useAuth = vi.hoisted(() => vi.fn());
vi.mock("../lib/auth", () => ({ useAuth }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<p>Dashboard</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  it("redirects to login when logged out", () => {
    useAuth.mockReturnValue({ session: null, loading: false });
    renderAt("/");
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("shows the page when logged in", () => {
    useAuth.mockReturnValue({ session: { user: { id: "1" } }, loading: false });
    renderAt("/");
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });
});