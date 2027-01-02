import type * as EffectAtom from "@effect-atom/atom-react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Control, FieldValues, Path } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CustomerPaymentCreateDialog } from "./CustomerPaymentCreateDialog";

const { mutate, CUSTOMER_A, CUSTOMER_B, SALE_A } = vi.hoisted(() => ({
  mutate: vi.fn(),
  CUSTOMER_A: "11111111-1111-4111-8111-111111111111",
  CUSTOMER_B: "22222222-2222-4222-8222-222222222222",
  SALE_A: "33333333-3333-4333-8333-333333333333",
}));

vi.mock("../api/customerPayment.api.hook", () => ({
  useCreateCustomerPayment: () => ({ mutate, isPending: false }),
}));

vi.mock("#/features/sale/components/SaleSelectorField", async () => {
  const { useController } = await import("react-hook-form");

  return {
    SaleSelectorField: ({
      control,
      name,
    }: {
      control: Control<FieldValues>;
      name: Path<FieldValues>;
    }) => {
      const { field } = useController({ control, name });

      return (
        <>
          <button type="button" onClick={() => field.onChange(SALE_A)}>
            Select sale
          </button>
          <button type="button" onClick={() => field.onChange(undefined)}>
            Clear sale
          </button>
        </>
      );
    },
  };
});

vi.mock("./CustomerSelectorField", async () => {
  const { useController } = await import("react-hook-form");

  return {
    CustomerSelectorField: ({
      control,
      name,
    }: {
      control: Control<FieldValues>;
      name: Path<FieldValues>;
    }) => {
      const { field } = useController({ control, name });

      return (
        <>
          <button type="button" onClick={() => field.onChange(CUSTOMER_A)}>
            Select customer A
          </button>
          <button type="button" onClick={() => field.onChange(CUSTOMER_B)}>
            Select customer B
          </button>
        </>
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

describe("CustomerPaymentCreateDialog", () => {
  beforeEach(() => {
    mutate.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("submits the payment for the currently selected customer", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <CustomerPaymentCreateDialog customerId={CUSTOMER_A} />
    );

    rerender(<CustomerPaymentCreateDialog customerId={CUSTOMER_B} />);

    await user.type(screen.getByLabelText("Amount"), "100");
    await user.click(screen.getByRole("button", { name: "Record" }));

    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: CUSTOMER_B, amount: 100 })
    );
  });

  it("clears an in-progress payment when the customer changes", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <CustomerPaymentCreateDialog customerId={CUSTOMER_A} />
    );

    const amountInput = screen.getByLabelText("Amount");
    await user.type(amountInput, "100");
    expect(amountInput).toHaveValue(100);

    rerender(<CustomerPaymentCreateDialog customerId={CUSTOMER_B} />);

    await waitFor(() => expect(amountInput).toHaveValue(null));
  });

  it("clears the selected sale when the customer changes", async () => {
    const user = userEvent.setup();

    render(<CustomerPaymentCreateDialog />);

    await user.click(screen.getByRole("button", { name: "Select customer A" }));
    await user.click(screen.getByRole("button", { name: "Select sale" }));
    await user.click(screen.getByRole("button", { name: "Select customer B" }));
    await user.type(screen.getByLabelText("Amount"), "100");
    await user.click(screen.getByRole("button", { name: "Record" }));

    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: CUSTOMER_B, amount: 100 })
    );
    expect(mutate.mock.calls[0]?.[0].saleId).toBeUndefined();
  });

  it("lets a preselected sale be cleared", async () => {
    const user = userEvent.setup();

    render(
      <CustomerPaymentCreateDialog customerId={CUSTOMER_A} saleId={SALE_A} />
    );

    await user.click(screen.getByRole("button", { name: "Clear sale" }));
    await user.type(screen.getByLabelText("Amount"), "50");
    await user.click(screen.getByRole("button", { name: "Record" }));

    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: CUSTOMER_A, amount: 50 })
    );
    expect(mutate.mock.calls[0]?.[0].saleId).toBeUndefined();
  });
});
