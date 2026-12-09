import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import RankProgress from "../../components/RankProgress";

describe("RankProgress", () => {
  it("shows the rank and RP below Master", () => {
    render(<RankProgress tier={7} rp={40} />);
    expect(screen.getByText("Silver III")).toBeInTheDocument();
    expect(screen.getByText("40 / 100 RP")).toBeInTheDocument();
  });

  it("shows a progress bar below Master", () => {
    render(<RankProgress tier={7} rp={40} />);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("shows Master and plain RP at Master", () => {
    render(<RankProgress tier={30} rp={250} />);
    expect(screen.getByText("Master")).toBeInTheDocument();
    expect(screen.getByText("250 RP")).toBeInTheDocument();
  });

  it("has no progress bar at Master", () => {
    render(<RankProgress tier={30} rp={250} />);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});