import { useCallback, useEffect, useMemo } from "react";

import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash } from "lucide-react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";

import { DateTimePickerField } from "#/components/form-fields/DateTimePickerField";
import { InputField } from "#/components/form-fields/InputField";
import { SelectField } from "#/components/form-fields/SelectField";
import { Button } from "#/components/ui/button";
import { ButtonSpinner } from "#/components/ui/button-spinner";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogResponsiveBody,
  DialogResponsiveContent,
  DialogStickyFooter,
  DialogStickyHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { FieldGroup, FieldLegend, FieldSet } from "#/components/ui/field";
import {
  GridTable,
  GridTableBody,
  GridTableCell,
  GridTableHead,
  GridTableHeader,
  GridTableRow,
} from "#/components/ui/grid-table";
import { Label } from "#/components/ui/label";
import { MEDICINE_TYPE } from "#/db/schemas/enums/enum-values";
import type { MedicineTypeEnumType } from "#/db/schemas/enums/zod-db-enums";
import type { CompanyOptionType } from "#/features/company/components/CompanySearchableInput";
import { CompanySearchableInputField } from "#/features/company/components/CompanySearchableInputField";
import type { MedicineOptionType } from "#/features/medicine/components/MedicineSearchableInput";
import { MedicineSearchableInputField } from "#/features/medicine/components/MedicineSearchableInputField";
import { medicineTypeToBaseUnit } from "#/features/medicine/medicine.constant";
import { formatCurrency } from "#/utils/formatCurrency";

import { usePurchaseCreate } from "../api/purchase.api.hook";
import {
  purchaseCreateFormSchema,
  purchaseMedicineFormItem,
} from "../purchase.schema";
import type {
  PurchaseCreateFormInputType,
  PurchaseCreateFormType,
  PurchaseCreateType,
} from "../purchase.schema";

type PurchaseMedicineFormInputType =
  PurchaseCreateFormInputType["items"][number];
type PurchaseMedicineFormType = PurchaseCreateFormType["items"][number];

const roundTwo = (value: number) => Math.round(value * 100) / 100;

const defaultItemValue: PurchaseMedicineFormInputType = {
  isNew: true,
  medicineName: "",
  genericName: "",
  strength: "",
  baseUnit: "",
  qtyPurchased: "",
  costPerUnit: "",
  sellPerUnit: "",
  vatPercent: "",
  vatAmount: "",
};

function getFormInitialValue(
  inputValue?: Partial<PurchaseCreateFormInputType>
): PurchaseCreateFormInputType {
  return {
    ...inputValue,
    isNewCompany: false,
    companyName: "",
    companyPhone: "",
    companyAddress: "",
    items: [],
    subtotalAmount: "",
    discountPercent: "",
    discountAmount: "",
    vatPercent: "",
    vatAmount: "",
    totalAmount: "",
    paidAmount: "",
  };
}

const medicineTypeOptions = MEDICINE_TYPE.map((type) => ({
  value: type,
  label: type.charAt(0).toUpperCase() + type.slice(1),
}));

// eslint-disable-next-line react-refresh/only-export-components
export const openPurchaseCreateDialog = Atom.make(false).pipe(Atom.keepAlive);

export function PurchaseCreateDialog({ companyId }: { companyId?: string }) {
  const [open, setOpen] = useAtom(openPurchaseCreateDialog);
  const form = useForm<
    PurchaseCreateFormInputType,
    unknown,
    PurchaseCreateFormType
  >({
    resolver: zodResolver(purchaseCreateFormSchema),
    defaultValues: getFormInitialValue({ companyId }),
  });

  const { reset, handleSubmit, control, setValue, getValues } = form;

  const { mutate, isPending } = usePurchaseCreate<keyof PurchaseCreateType>({
    onSuccess: () => {
      form.reset();
      setOpen(false);
    },
    onValidationErrors: (fields) => {
      fields.forEach(({ fieldName, message }) => {
        form.setError(fieldName, {
          message,
        });
      });
    },
  });

  const itemsValue = useWatch({ control, name: "items" });
  const isNewCompany = useWatch({ control, name: "isNewCompany" });
  const subtotalAmountValue = useWatch({ control, name: "subtotalAmount" });
  const discountAmount = useWatch({ control, name: "discountAmount" });
  const vatAmountValue = useWatch({ control, name: "vatAmount" });
  const paidAmount = useWatch({ control, name: "paidAmount" });

  const computedSubtotalAmount = useMemo(
    () =>
      itemsValue.reduce(
        (acc, { qtyPurchased, costPerUnit }) =>
          acc + (Number(qtyPurchased) || 0) * (Number(costPerUnit) || 0),
        0
      ),
    [itemsValue]
  );
  const hasItems = itemsValue.length > 0;
  const subtotalAmount = Number(subtotalAmountValue) || 0;
  const computedItemVatAmount = useMemo(
    () =>
      itemsValue.reduce(
        (acc, { vatAmount }) => acc + (Number(vatAmount) || 0),
        0
      ),
    [itemsValue]
  );
  const vatAmount = Number(vatAmountValue) || 0;
  const totalAmount = useMemo(
    () =>
      roundTwo(
        subtotalAmount -
          (Number(discountAmount) || 0) +
          (Number(vatAmount) || 0)
      ),
    [subtotalAmount, discountAmount, vatAmount]
  );

  const dueAmount = useMemo(
    () => totalAmount - (Number(paidAmount) || 0),
    [totalAmount, paidAmount]
  );

  useEffect(() => {
    const next = hasItems ? String(computedSubtotalAmount) : "0";
    if (getValues("subtotalAmount") !== next) {
      setValue("subtotalAmount", next);
    }
  }, [hasItems, computedSubtotalAmount, setValue, getValues]);

  useEffect(() => {
    if (!hasItems) return;
    const nextVatAmount = String(roundTwo(computedItemVatAmount));
    if (getValues("vatAmount") !== nextVatAmount) {
      setValue("vatAmount", nextVatAmount);
    }
    const nextVatPercent =
      subtotalAmount > 0
        ? String(roundTwo((computedItemVatAmount / subtotalAmount) * 100))
        : "0";
    if (getValues("vatPercent") !== nextVatPercent) {
      setValue("vatPercent", nextVatPercent);
    }
  }, [hasItems, computedItemVatAmount, subtotalAmount, setValue, getValues]);

  useEffect(() => {
    const next = totalAmount > 0 ? String(totalAmount) : "";
    if (getValues("totalAmount") !== next) {
      setValue("totalAmount", next);
    }
  }, [totalAmount, setValue, getValues]);

  useEffect(() => {
    if (subtotalAmount <= 0) {
      if (getValues("discountPercent")) setValue("discountPercent", "");
      if (getValues("discountAmount")) setValue("discountAmount", "");
      return;
    }
    const percent = getValues("discountPercent");
    if (percent !== "" && percent !== undefined) {
      const next = String(
        roundTwo((subtotalAmount * (Number(percent) || 0)) / 100)
      );
      if (getValues("discountAmount") !== next) {
        setValue("discountAmount", next);
      }
    }
  }, [subtotalAmount, setValue, getValues]);

  useEffect(() => {
    if (!hasItems && subtotalAmount <= 0) {
      if (getValues("vatPercent")) setValue("vatPercent", "");
      if (getValues("vatAmount")) setValue("vatAmount", "");
    }
  }, [hasItems, subtotalAmount, setValue, getValues]);

  useEffect(() => {
    return () => {
      reset(getFormInitialValue());
    };
  }, [reset]);

  const onPurchaseDiscountPercentChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("discountAmount", "", { shouldDirty: true });
        return;
      }
      const base = Number(getValues("subtotalAmount")) || 0;
      setValue(
        "discountAmount",
        base > 0 ? String(roundTwo((base * (Number(value) || 0)) / 100)) : "",
        { shouldDirty: true }
      );
    },
    [getValues, setValue]
  );

  const onPurchaseDiscountAmountChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("discountPercent", "", { shouldDirty: true });
        return;
      }
      const base = Number(getValues("subtotalAmount")) || 0;
      setValue(
        "discountPercent",
        base > 0 ? String(roundTwo(((Number(value) || 0) / base) * 100)) : "",
        { shouldDirty: true }
      );
    },
    [getValues, setValue]
  );

  const onPurchaseVatPercentChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("vatAmount", "", { shouldDirty: true });
        return;
      }
      const base = Number(getValues("subtotalAmount")) || 0;
      setValue(
        "vatAmount",
        base > 0 ? String(roundTwo((base * (Number(value) || 0)) / 100)) : "",
        { shouldDirty: true }
      );
    },
    [getValues, setValue]
  );

  const onPurchaseVatAmountChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("vatPercent", "", { shouldDirty: true });
        return;
      }
      const base = Number(getValues("subtotalAmount")) || 0;
      setValue(
        "vatPercent",
        base > 0 ? String(roundTwo(((Number(value) || 0) / base) * 100)) : "",
        { shouldDirty: true }
      );
    },
    [getValues, setValue]
  );

  const onSubmit = handleSubmit((values) => {
    mutate({
      companyId: values.companyId ?? companyId,
      companyName: values.isNewCompany ? values.companyName : undefined,
      companyPhone: values.isNewCompany ? values.companyPhone : undefined,
      companyAddress: values.isNewCompany ? values.companyAddress : undefined,
      subtotalAmount: values.subtotalAmount,
      totalAmount: values.totalAmount,
      discountAmount: values.discountAmount,
      vatPercent: values.vatPercent,
      vatAmount: values.vatAmount,
      paidAmount: values.paidAmount,
      items: values.items,
    });
  });

  const formId = "purchase_create_form";

  const onCompanyTextChange = useCallback(() => {
    setValue("isNewCompany", true, { shouldDirty: true });
    setValue("companyId", undefined, { shouldDirty: true });
    setValue("companyPhone", "", { shouldDirty: true });
    setValue("companyAddress", "", { shouldDirty: true });
  }, [setValue]);

  const onCompanySelect = useCallback(
    (selectedCompany: CompanyOptionType) => {
      setValue("isNewCompany", false, { shouldDirty: true });
      setValue("companyId", selectedCompany.id, { shouldDirty: true });
      setValue("companyPhone", selectedCompany.phone ?? "", {
        shouldDirty: true,
      });
      setValue("companyAddress", selectedCompany.address ?? "", {
        shouldDirty: true,
      });
    },
    [setValue]
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-5xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>New Purchase</DialogTitle>
          <DialogDescription>
            Carefully fill these fields to create new purchase entry
          </DialogDescription>
        </DialogStickyHeader>
        <DialogResponsiveBody>
          <form id={formId} onSubmit={onSubmit}>
            <FieldGroup>
              {!companyId && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <CompanySearchableInputField
                    control={control}
                    name="companyName"
                    label="Company"
                    placeholder="Search or type company name"
                    description="Select an existing company or type a new one"
                    requiredField
                    defaultOpen
                    onValueChange={onCompanyTextChange}
                    onOptionSelect={onCompanySelect}
                    disabled={isPending}
                  />
                  <InputField
                    control={control}
                    name="companyPhone"
                    label="Phone"
                    placeholder="Company phone number"
                    readOnly={!isNewCompany}
                    disabled={isPending}
                  />
                  <InputField
                    control={control}
                    name="companyAddress"
                    label="Address"
                    placeholder="Company address"
                    readOnly={!isNewCompany}
                    disabled={isPending}
                  />
                </div>
              )}
              <PurchaseMedicineItems form={form} isPending={isPending} />

              <div className="ml-auto w-full max-w-sm border">
                <div className="grid grid-cols-2">
                  <div className="border-r border-b p-2">
                    <Label>Subtotal amount</Label>
                  </div>
                  <div className="border-b">
                    <InputField
                      control={control}
                      name="subtotalAmount"
                      className="rounded-none border-none"
                      placeholder="Subtotal amount"
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      showError={false}
                      readOnly={hasItems}
                      disabled={isPending}
                    />
                  </div>
                  <div className="border-r border-b p-2">
                    <Label>Discount (%)</Label>
                  </div>
                  <div className="border-b">
                    <InputField
                      control={control}
                      name="discountPercent"
                      className="rounded-none border-none"
                      placeholder="Discount percent"
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      showError={false}
                      onValueChange={onPurchaseDiscountPercentChange}
                      disabled={isPending}
                    />
                  </div>
                  <div className="border-r border-b p-2">
                    <Label>Discount amount</Label>
                  </div>
                  <div className="border-b">
                    <InputField
                      control={control}
                      name="discountAmount"
                      className="rounded-none border-none"
                      placeholder="Discount amount"
                      type="number"
                      min={0}
                      max={subtotalAmount}
                      step="any"
                      inputMode="decimal"
                      showError={false}
                      onValueChange={onPurchaseDiscountAmountChange}
                      disabled={isPending}
                    />
                  </div>
                  <div className="border-r border-b p-2">
                    <Label>VAT (%)</Label>
                  </div>
                  <div className="border-b">
                    <InputField
                      control={control}
                      name="vatPercent"
                      className="rounded-none border-none"
                      placeholder="VAT percent"
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      showError={false}
                      onValueChange={onPurchaseVatPercentChange}
                      disabled={isPending}
                    />
                  </div>
                  <div className="border-r border-b p-2">
                    <Label>VAT amount</Label>
                  </div>
                  <div className="border-b">
                    <InputField
                      control={control}
                      name="vatAmount"
                      className="rounded-none border-none"
                      placeholder="VAT amount"
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      showError={false}
                      onValueChange={onPurchaseVatAmountChange}
                      disabled={isPending}
                    />
                  </div>
                  <div className="border-r border-b p-2">
                    <Label>Total amount</Label>
                  </div>
                  <div className="border-b">
                    <InputField
                      control={control}
                      name="totalAmount"
                      className="rounded-none border-none"
                      placeholder="Total amount"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      showError={false}
                      readOnly
                      disabled={isPending}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 border-r p-2">
                    <Label>Paid amount</Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="link"
                      className="h-auto p-0 text-xs"
                      onClick={() =>
                        setValue("paidAmount", String(totalAmount), {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      disabled={isPending || totalAmount <= 0}
                    >
                      Paid Full
                    </Button>
                  </div>
                  <div>
                    <InputField
                      control={control}
                      name="paidAmount"
                      className="rounded-none border-none"
                      placeholder="Paid amount"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      showError={false}
                      disabled={isPending}
                    />
                  </div>

                  {dueAmount > 0 && (
                    <>
                      <div className="border-t border-r p-2">
                        <Label className="text-muted-foreground">
                          Due amount
                        </Label>
                      </div>
                      <div className="border-t px-2 py-0.5">
                        <span className="text-xs text-muted-foreground">
                          {formatCurrency(dueAmount)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </FieldGroup>
          </form>
        </DialogResponsiveBody>
        <DialogStickyFooter>
          <DialogClose render={<Button variant="secondary" />}>
            Cancel
          </DialogClose>
          <ButtonSpinner form={formId} type="submit" isLoading={isPending}>
            Submit
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}

function PurchaseMedicineItems({
  form,
  isPending,
}: {
  form: UseFormReturn<PurchaseCreateFormInputType, any, PurchaseCreateFormType>;
  isPending?: boolean;
}) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  return (
    <FieldSet>
      <FieldLegend>Medicines</FieldLegend>

      <PurchaseMedicineAddRow
        onAdd={(item) => append(item)}
        isPending={isPending}
      />

      <GridTable>
        <GridTableHeader>
          <GridTableRow>
            <GridTableHead span={1}></GridTableHead>
            <GridTableHead span={3}>
              <Label>Medicine</Label>
            </GridTableHead>
            <GridTableHead span={2}>
              <Label>Qty</Label>
            </GridTableHead>
            <GridTableHead span={2}>
              <Label>Cost / unit</Label>
            </GridTableHead>
            <GridTableHead span={1}>
              <Label>Sell / unit</Label>
            </GridTableHead>
            <GridTableHead span={2}>
              <Label>VAT</Label>
            </GridTableHead>
            <GridTableHead span={1} />
          </GridTableRow>
        </GridTableHeader>
        <GridTableBody>
          {fields.length === 0 && (
            <GridTableRow className="border-t">
              <GridTableCell span={12}>
                <div className="py-3 text-center text-xs text-muted-foreground">
                  No medicines added
                </div>
              </GridTableCell>
            </GridTableRow>
          )}
          {fields.map((field, idx) => {
            const details = [
              field.genericName,
              field.strength,
              field.medicineType,
              field.expiryDate?.toLocaleDateString(),
            ]
              .filter(Boolean)
              .join(" - ");

            return (
              <GridTableRow key={field.id} className="border-t">
                <GridTableCell span={1}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {`${idx + 1}.`}
                  </div>
                </GridTableCell>
                <GridTableCell span={3}>
                  <div className="flex min-w-0 flex-col px-2 py-1.5">
                    <span className="truncate text-sm font-medium">
                      {field.medicineName || "—"}
                    </span>
                    {details && (
                      <span className="truncate text-xs text-muted-foreground">
                        {details}
                      </span>
                    )}
                  </div>
                </GridTableCell>
                <GridTableCell span={2}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {`${field.qtyPurchased}${field.baseUnit ? ` ${field.baseUnit}` : ""}`}
                  </div>
                </GridTableCell>
                <GridTableCell span={2}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {formatCurrency(Number(field.costPerUnit))}
                  </div>
                </GridTableCell>
                <GridTableCell span={1}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {formatCurrency(Number(field.sellPerUnit))}
                  </div>
                </GridTableCell>
                <GridTableCell span={2}>
                  <div className="flex h-7 items-center px-2 text-xs tabular-nums">
                    {[
                      Number(field.vatPercent) > 0
                        ? `${Number(field.vatPercent)}%`
                        : "",
                      Number(field.vatAmount) > 0
                        ? formatCurrency(Number(field.vatAmount))
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </div>
                </GridTableCell>
                <GridTableCell span={1}>
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="rounded-none"
                      onClick={() => remove(idx)}
                      disabled={isPending}
                    >
                      <Trash />
                      <span className="sr-only">remove item</span>
                    </Button>
                  </div>
                </GridTableCell>
              </GridTableRow>
            );
          })}
        </GridTableBody>
      </GridTable>
    </FieldSet>
  );
}

function PurchaseMedicineAddRow({
  onAdd,
  isPending,
}: {
  onAdd: (item: PurchaseMedicineFormType) => void;
  isPending?: boolean;
}) {
  const form = useForm<
    PurchaseMedicineFormInputType,
    unknown,
    PurchaseMedicineFormType
  >({
    resolver: zodResolver(purchaseMedicineFormItem),
    defaultValues: defaultItemValue,
  });
  const { control, setValue, getValues, setError, handleSubmit, reset } = form;
  const isNew = useWatch({ control, name: "isNew" });

  const onMedicineTextChange = useCallback(() => {
    setValue("isNew", true, { shouldDirty: true });
    setValue("medicineId", undefined, { shouldDirty: true });
  }, [setValue]);

  const onMedicineSelect = useCallback(
    (selectedMedicine: MedicineOptionType) => {
      setValue("isNew", false, { shouldDirty: true });
      setValue("medicineId", selectedMedicine.id, { shouldDirty: true });
    },
    [setValue]
  );

  const onMedicineTypeSelect = useCallback(
    (value: string) => {
      const medicineType = value as MedicineTypeEnumType;
      setValue("baseUnit", medicineTypeToBaseUnit[medicineType], {
        shouldDirty: true,
      });
    },
    [setValue]
  );

  const getLineTotal = useCallback(() => {
    const qty = Number(getValues("qtyPurchased")) || 0;
    const cost = Number(getValues("costPerUnit")) || 0;
    return qty * cost;
  }, [getValues]);

  const onQtyOrCostChange = useCallback(() => {
    const base = getLineTotal();
    const percent = getValues("vatPercent");
    const amount = getValues("vatAmount");

    if (percent !== "" && percent !== undefined) {
      if (base > 0) {
        setValue(
          "vatAmount",
          String(roundTwo((base * (Number(percent) || 0)) / 100)),
          { shouldDirty: true }
        );
      }
      return;
    }

    if (amount !== "" && amount !== undefined && base > 0) {
      setValue(
        "vatPercent",
        String(roundTwo(((Number(amount) || 0) / base) * 100)),
        { shouldDirty: true }
      );
    }
  }, [getLineTotal, getValues, setValue]);

  const onVatPercentChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("vatAmount", "", { shouldDirty: true });
        return;
      }
      const base = getLineTotal();
      setValue(
        "vatAmount",
        base > 0 ? String(roundTwo((base * (Number(value) || 0)) / 100)) : "",
        { shouldDirty: true }
      );
    },
    [getLineTotal, setValue]
  );

  const onVatAmountChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("vatPercent", "", { shouldDirty: true });
        return;
      }
      const base = getLineTotal();
      setValue(
        "vatPercent",
        base > 0 ? String(roundTwo(((Number(value) || 0) / base) * 100)) : "",
        { shouldDirty: true }
      );
    },
    [getLineTotal, setValue]
  );

  const onAddItem = handleSubmit(
    (values) => {
      onAdd(values);
      reset(defaultItemValue);
    },
    (errors) => {
      if (errors.baseUnit?.message) {
        setError("medicineType", { message: errors.baseUnit.message });
      }
    }
  );

  return (
    <div>
      <GridTable>
        <GridTableBody>
          <GridTableRow className="items-start">
            <GridTableCell span={6} className="min-w-0">
              <MedicineSearchableInputField
                control={control}
                showAddon={false}
                defaultOpen
                name="medicineName"
                placeholder="Search or type medicine name"
                className="rounded-none border-none"
                onValueChange={onMedicineTextChange}
                onOptionSelect={onMedicineSelect}
                requiredField
                disabled={isPending}
                showError={false}
              />
            </GridTableCell>
            <GridTableCell span={2} className="min-w-0">
              <InputField
                control={control}
                name="qtyPurchased"
                className="rounded-none border-none"
                placeholder="Qty"
                type="number"
                min={1}
                inputMode="numeric"
                onValueChange={onQtyOrCostChange}
                requiredField
                disabled={isPending}
                showError={false}
              />
            </GridTableCell>
            <GridTableCell span={2} className="min-w-0">
              <InputField
                control={control}
                name="costPerUnit"
                className="rounded-none border-none"
                placeholder="Cost price"
                type="number"
                min={0}
                inputMode="decimal"
                onValueChange={onQtyOrCostChange}
                requiredField
                disabled={isPending}
                showError={false}
              />
            </GridTableCell>
            <GridTableCell span={2} className="min-w-0">
              <InputField
                control={control}
                name="sellPerUnit"
                className="rounded-none border-none"
                placeholder="Sell price"
                type="number"
                min={0}
                inputMode="decimal"
                requiredField
                disabled={isPending}
                showError={false}
              />
            </GridTableCell>
          </GridTableRow>
          <GridTableRow className="items-start border-t">
            <GridTableCell span={12} className="min-w-0">
              <div className="grid grid-cols-2">
                <InputField
                  control={control}
                  name="vatPercent"
                  className="rounded-none border-none"
                  placeholder="VAT %"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  onValueChange={onVatPercentChange}
                  disabled={isPending}
                  showError={false}
                />
                <InputField
                  control={control}
                  name="vatAmount"
                  className="rounded-none border-none"
                  placeholder="VAT amount"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  onValueChange={onVatAmountChange}
                  disabled={isPending}
                  showError={false}
                />
              </div>
            </GridTableCell>
          </GridTableRow>
          {isNew && (
            <GridTableRow className="items-start border-t">
              <GridTableCell span={3} className="min-w-0">
                <InputField
                  control={control}
                  name="genericName"
                  className="rounded-none border-none"
                  placeholder="Generic name"
                  disabled={isPending}
                  showError={false}
                />
              </GridTableCell>
              <GridTableCell span={2} className="min-w-0">
                <InputField
                  control={control}
                  name="strength"
                  className="rounded-none border-none"
                  placeholder="Strength (e.g. 500mg)"
                  disabled={isPending}
                  showError={false}
                />
              </GridTableCell>
              <GridTableCell span={3} className="min-w-0">
                <SelectField
                  control={control}
                  name="medicineType"
                  className="rounded-none border-none"
                  placeholder="Medicine type"
                  options={medicineTypeOptions}
                  onValueChange={onMedicineTypeSelect}
                  disabled={isPending}
                />
              </GridTableCell>
              <GridTableCell span={4} className="min-w-0">
                <DateTimePickerField
                  control={control}
                  name="expiryDate"
                  placeholder="Expiry date"
                  triggerClassName="rounded-none border-none"
                  showTimeSelection={false}
                  disabled={isPending}
                />
              </GridTableCell>
            </GridTableRow>
          )}
        </GridTableBody>
      </GridTable>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mt-2"
        onClick={onAddItem}
        disabled={isPending}
      >
        <Plus />
        <span>Add item</span>
      </Button>
    </div>
  );
}
