import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { CompanySearchableInputField } from "./CompanySearchableInputField";

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: undefined }),
}));

vi.mock("#/oRPC/orpc", () => ({
  orpcTQClient: {
    company: { listForSearch: { queryOptions: () => ({}) } },
  },
}));

function Harness() {
  const { control } = useForm<{ companyId?: string }>({
    defaultValues: { companyId: undefined },
  });

  return (
    <CompanySearchableInputField
      control={control}
      name="companyId"
      label="Company"
    />
  );
}

describe("CompanySearchableInputField", () => {
  it("renders when the company value is undefined", () => {
    render(<Harness />);

    expect(screen.getByRole("combobox", { name: "Company" })).toBeVisible();
  });
});
