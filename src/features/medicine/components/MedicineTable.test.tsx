import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ListMedicineContractType } from "../api/medicine.contract";
import { MedicineTable } from "./medicine-table/MedicineTable";

vi.mock("#/components/FormatDateCell", () => ({
  FormatDateCell: ({ value }: { value: Date | string | number }) => (
    <time>{new Date(value).toISOString()}</time>
  ),
}));

vi.mock("./medicine-table/MedicineTableRowAction", () => ({
  MedicineTableRowAction: () => null,
}));

const META = {
  isFirstPage: true,
  isLastPage: true,
  currentPage: 1,
  previousPage: null,
  nextPage: null,
  pageCount: 1,
  queryCount: 3,
  totalCount: 3,
};

function buildData(): ListMedicineContractType["output"]["data"] {
  return {
    meta: META,
    data: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Napa",
        genericName: "Paracetamol",
        strength: "500mg",
        companyId: "55555555-5555-4555-8555-555555555555",
        type: "tablet",
        baseUnit: "strip",
        rackLocation: "A-1",
        minimumStock: 10,
        isActive: true,
        company: {
          id: "55555555-5555-4555-8555-555555555555",
          name: "Square Pharma",
        },
        stock: 85,
        sellPerUnit: 12,
        expiryDate: new Date(2027, 5, 1),
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        name: "Seclo",
        genericName: "Omeprazole",
        strength: "20mg",
        companyId: null,
        type: "capsule",
        baseUnit: "strip",
        rackLocation: null,
        minimumStock: 5,
        isActive: true,
        company: null,
        stock: 0,
        sellPerUnit: null,
        expiryDate: null,
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        name: "Old Cough Syrup",
        genericName: null,
        strength: null,
        companyId: null,
        type: "syrup",
        baseUnit: "bottle",
        rackLocation: null,
        minimumStock: 0,
        isActive: false,
        company: null,
        stock: 3,
        sellPerUnit: 55,
        expiryDate: new Date(2026, 9, 1),
      },
    ],
  };
}

function renderTable() {
  return render(
    <MedicineTable
      data={buildData()}
      filters={{ page: 1, limit: 20 }}
      setFilters={vi.fn()}
    />
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("MedicineTable", () => {
  it("shows the name, stock, price, and expiry of every medicine", () => {
    vi.useFakeTimers({ now: new Date(2026, 10, 22, 9, 0), toFake: ["Date"] });

    renderTable();

    const row = screen.getByRole("row", { name: /Napa/ });

    expect(within(row).getByText("Napa")).toBeVisible();
    expect(
      within(row).getByText(
        (_, element) => element?.textContent === "Paracetamol · 500mg"
      )
    ).toBeVisible();
    expect(
      within(row).getByText(
        (_, element) => element?.textContent === "Square Pharma · Rack A-1"
      )
    ).toBeVisible();
    expect(within(row).getByText("85")).toBeVisible();
    expect(within(row).getByText("12 ৳")).toBeVisible();
    expect(
      within(row).getByText(new Date(2027, 5, 1).toISOString())
    ).toBeVisible();
  });

  it("marks a medicine with no stock instead of showing a price", () => {
    renderTable();

    const row = screen.getByRole("row", { name: /Seclo/ });

    expect(within(row).getByText("Out of stock")).toBeVisible();
    expect(within(row).queryByText("0 ৳")).not.toBeInTheDocument();
    expect(within(row).getByText("No expiry")).toBeVisible();
    expect(within(row).getByText("No company")).toBeVisible();
  });

  it("alerts when the nearest expiry is inside the four month window", () => {
    vi.useFakeTimers({ now: new Date(2026, 10, 22, 9, 0), toFake: ["Date"] });

    renderTable();

    const expiredRow = screen.getByRole("row", { name: /Old Cough Syrup/ });

    expect(within(expiredRow).getByText("Expired")).toBeVisible();
    expect(within(expiredRow).getByText("Inactive")).toBeVisible();
  });

  it("flags stock below the minimum", () => {
    renderTable();

    const row = screen.getByRole("row", { name: /Seclo/ });

    expect(within(row).getByText("Low stock")).toBeVisible();
  });
});
