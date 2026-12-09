import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AuthContext } from "../../lib/auth";
import ProtectedRoute from "../../components/ProtectedRoute";

// builds mini public and protected route
function renderApp(auth: { session: Session | null; loading: boolean }) {
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<p>Private page</p>} />
          </Route>
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("ProtectedRoute", () => {
  it("shows nothing while the login is still loading", () => {
    renderApp({ session: null, loading: true });
    expect(screen.queryByText("Private page")).not.toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("sends logged-out users to the login page", () => {
    renderApp({ session: null, loading: false });
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Private page")).not.toBeInTheDocument();
  });

  it("shows the page to logged-in users", () => {
    renderApp({ session: {} as Session, loading: false });
    expect(screen.getByText("Private page")).toBeInTheDocument();
  });
});