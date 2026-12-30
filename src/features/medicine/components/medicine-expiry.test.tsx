import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MedicineExpiryAlert } from "./MedicineExpiryAlert";
import { MedicineExpiryBadge } from "./MedicineExpiryBadge";

afterEach(() => {
  vi.useRealTimers();
});

function setNow(date: Date) {
  vi.useFakeTimers({ now: date, toFake: ["Date"] });
}

describe("MedicineExpiryBadge", () => {
  it("marks a batch that already expired", () => {
    setNow(new Date(2026, 10, 22, 9, 0));

    render(<MedicineExpiryBadge expiryDate={new Date(2026, 8, 1)} />);

    expect(screen.getByText("Expired")).toBeInTheDocument();
  });

  it("counts down a batch inside the four month window", () => {
    setNow(new Date(2026, 10, 22, 9, 0));

    render(<MedicineExpiryBadge expiryDate={new Date(2027, 1, 3)} />);

    expect(screen.getByText("2m 13d left")).toBeInTheDocument();
  });

  it("stays quiet for a batch that expires later than four months", () => {
    setNow(new Date(2026, 10, 22, 9, 0));

    render(<MedicineExpiryBadge expiryDate={new Date(2027, 11, 1)} />);

    expect(screen.queryByText(/left/)).not.toBeInTheDocument();
    expect(screen.queryByText("Expired")).not.toBeInTheDocument();
  });

  it("says so when a batch has no expiry date", () => {
    render(<MedicineExpiryBadge expiryDate={null} />);

    expect(screen.getByText("No expiry")).toBeInTheDocument();
  });
});

describe("MedicineExpiryAlert", () => {
  it("tells the user how many medicines expire soon and filters the list", async () => {
    const user = userEvent.setup();
    const onShowExpiringSoon = vi.fn();

    render(
      <MedicineExpiryAlert
        expiringSoonCount={3}
        expiredCount={1}
        onShowExpiringSoon={onShowExpiringSoon}
      />
    );

    expect(
      screen.getByText(/3 medicines expire within 4 months/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/1 already expired/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /show expiring medicines/i })
    );

    expect(onShowExpiringSoon).toHaveBeenCalledOnce();
  });

  it("still offers the filter when only expired stock exists", () => {
    render(
      <MedicineExpiryAlert
        expiringSoonCount={0}
        expiredCount={2}
        onShowExpiringSoon={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: /show expiring medicines/i })
    ).toBeInTheDocument();
  });

  it("stays hidden when nothing is expiring", () => {
    const { container } = render(
      <MedicineExpiryAlert
        expiringSoonCount={0}
        expiredCount={0}
        onShowExpiringSoon={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
