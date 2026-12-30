import type * as EffectAtom from "@effect-atom/atom-react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Control, FieldValues, Path } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CompanyPaymentCreateDialog } from "./CompanyPaymentCreateDialog";

const { mutate, COMPANY_A, COMPANY_B } = vi.hoisted(() => ({
  mutate: vi.fn(),
  COMPANY_A: "11111111-1111-4111-8111-111111111111",
  COMPANY_B: "22222222-2222-4222-8222-222222222222",
}));

vi.mock("../api/companyPayment.api.hook", () => ({
  useCompanyPaymentCreate: () => ({ mutate, isPending: false }),
}));

vi.mock("#/features/purchase/components/PurchaseSelectorField", () => ({
  PurchaseSelectorField: () => null,
}));

vi.mock("./CompanySelectorField", async () => {
  const { useController } = await import("react-hook-form");

  return {
    CompanySelectorField: ({
      control,
      name,
    }: {
      control: Control<FieldValues>;
      name: Path<FieldValues>;
    }) => {
      const { field } = useController({ control, name });

      return (
        <button type="button" onClick={() => field.onChange(COMPANY_A)}>
          Select company
        </button>
      );
    },
  };
});

vi.mock("@effect-atom/atom-react", async (importOriginal) => {
  const actual = await importOriginal<typeof EffectAtom>();

  return {
    ...actual,
    useAtom: () => [true, vi.fn()],
  };
});

describe("CompanyPaymentCreateDialog", () => {
  beforeEach(() => {
    mutate.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows the company selector and submits the selected company", async () => {
    const user = userEvent.setup();

    render(<CompanyPaymentCreateDialog />);

    await user.click(screen.getByRole("button", { name: "Select company" }));
    await user.type(screen.getByLabelText("Amount"), "100");
    await user.click(screen.getByRole("button", { name: "Record" }));

    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: COMPANY_A, amount: 100 })
    );
  });

  it("uses the fixed company and hides the company selector", async () => {
    const user = userEvent.setup();

    render(<CompanyPaymentCreateDialog companyId={COMPANY_B} />);

    expect(
      screen.queryByRole("button", { name: "Select company" })
    ).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Amount"), "50");
    await user.click(screen.getByRole("button", { name: "Record" }));

    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: COMPANY_B, amount: 50 })
    );
  });
});
