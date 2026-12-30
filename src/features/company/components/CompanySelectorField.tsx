import { useCallback, useId, useState } from "react";

import { useQuery } from "@tanstack/react-query";
import { Asterisk, Building2, Info } from "lucide-react";
import type {
  Control,
  ControllerFieldState,
  ControllerRenderProps,
  FieldValues,
  Path,
} from "react-hook-form";
import { Controller } from "react-hook-form";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "#/components/ui/field";
import {
  SearchableSelector,
  SearchableSelectorContent,
  SearchableSelectorEmpty,
  SearchableSelectorItem,
  SearchableSelectorLoadingSkeleton,
  SearchableSelectorTrigger,
} from "#/components/ui/searchable-selector";
import { Skeleton } from "#/components/ui/skeleton";
import { DEFAULT_PAGE_INDEX } from "#/constant";
import { orpcTQClient } from "#/oRPC/orpc";

import type { CompanyOptionType } from "./CompanySearchableInput";

interface CompanySelectorFieldProps<
  TFieldValues extends FieldValues,
  TTransformedValues = TFieldValues,
> {
  name: Path<TFieldValues>;
  control: Control<TFieldValues, any, TTransformedValues>;
  label?: string;
  description?: string;
  isDescriptionInfoIconShow?: boolean;
  requiredField?: boolean;
  disabled?: boolean;
  fetchApi?: boolean;
}

export function CompanySelectorField<
  TFieldValues extends FieldValues,
  TTransformedValues = TFieldValues,
>({
  name,
  control,
  label,
  description,
  isDescriptionInfoIconShow,
  requiredField = false,
  disabled = false,
  fetchApi = true,
}: CompanySelectorFieldProps<TFieldValues, TTransformedValues>) {
  const fieldId = useId();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          {label && (
            <FieldLabel htmlFor={fieldId} aria-disabled={disabled}>
              {label}
              {requiredField && (
                <Asterisk className="-mt-2 size-3 text-destructive" />
              )}
            </FieldLabel>
          )}
          <CompanySelectorFieldRender
            field={field}
            fieldState={fieldState}
            id={fieldId}
            disabled={disabled}
            fetchApi={fetchApi}
          />
          {description && (
            <FieldDescription
              className="flex items-start gap-1.5"
              aria-disabled={disabled}
            >
              {isDescriptionInfoIconShow && <Info className="mt-0.5 size-4" />}
              {description}
            </FieldDescription>
          )}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

interface CompanySelectorFieldRenderProps<TFieldValues extends FieldValues> {
  field: ControllerRenderProps<TFieldValues, Path<TFieldValues>>;
  fieldState: ControllerFieldState;
  id: string;
  disabled?: boolean;
  fetchApi?: boolean;
  placeholder?: string;
}

function CompanySelectorFieldRender<TFieldValues extends FieldValues>({
  field,
  fieldState,
  id,
  disabled = false,
  fetchApi = true,
  placeholder = "Select company",
}: CompanySelectorFieldRenderProps<TFieldValues>) {
  const [search, setSearch] = useState<string | undefined>(undefined);

  const { data, isLoading, isError, error } = useQuery(
    orpcTQClient.company.listForSearch.queryOptions({
      input: {
        search,
        searchFields: ["name", "phone", "address"],
        page: DEFAULT_PAGE_INDEX,
        limit: 5,
      },
      enabled: fetchApi,
      select: (result) => result.data,
    })
  );

  const fieldValue = field.value as string | undefined;

  const selectedCompany = fieldValue
    ? data?.find((company) => company.id === fieldValue)
    : undefined;

  const handleOnChange = useCallback(
    (value: string | undefined) => {
      field.onChange(value);
    },
    [field]
  );

  return (
    <SearchableSelector
      value={fieldValue}
      onChange={handleOnChange}
      onSearch={setSearch}
      disabled={disabled}
    >
      <SearchableSelectorTrigger id={id} aria-invalid={fieldState.invalid}>
        <Building2 className="size-4" />
        {selectedCompany ? (
          <span className="truncate">{companyLabel(selectedCompany)}</span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
      </SearchableSelectorTrigger>
      <SearchableSelectorContent
        data={data}
        isLoading={isLoading}
        isError={isError}
        error={error}
        title={placeholder}
        description="Select a company"
        searchPlaceholder="Search company..."
        loadingFallback={
          <SearchableSelectorLoadingSkeleton>
            <Skeleton className="h-8" />
          </SearchableSelectorLoadingSkeleton>
        }
        emptyFallback={
          <SearchableSelectorEmpty
            message="No companies found"
            icon={<Building2 className="size-8 opacity-20" />}
          />
        }
      >
        {(company) => <CompanyItem company={company} />}
      </SearchableSelectorContent>
    </SearchableSelector>
  );
}

function companyLabel(company: CompanyOptionType) {
  return company.phone ? `${company.name} · ${company.phone}` : company.name;
}

function CompanyItem({ company }: { company: CompanyOptionType }) {
  return (
    <SearchableSelectorItem item={company} getItemId={(item) => item.id}>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">{company.name}</span>
        {company.phone && (
          <span className="truncate text-xs text-muted-foreground">
            {company.phone}
          </span>
        )}
        {company.address && (
          <span className="truncate text-xs text-muted-foreground">
            {company.address}
          </span>
        )}
      </div>
    </SearchableSelectorItem>
  );
}
