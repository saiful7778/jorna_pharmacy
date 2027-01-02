import { useCallback, useEffect, useMemo } from "react";

import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash } from "lucide-react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import toast from "react-hot-toast";

import { InputField } from "#/components/form-fields/InputField";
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
import type { CustomerOptionType } from "#/features/customer/components/CustomerSearchableInput";
import { CustomerSearchableInputField } from "#/features/customer/components/CustomerSearchableInputField";
import type { MedicineOptionType } from "#/features/medicine/components/MedicineSearchableInput";
import { MedicineSearchableInputField } from "#/features/medicine/components/MedicineSearchableInputField";
import { formatCurrency } from "#/utils/formatCurrency";

import { useSaleCreate } from "../api/sale.api.hook";
import { saleCreateFormSchema, saleMedicineFormItem } from "../sale.schema";
import type {
  SaleCreateFormInputType,
  SaleCreateFormType,
  SaleCreateType,
} from "../sale.schema";

type SaleMedicineFormInputType = SaleCreateFormInputType["items"][number];
type SaleMedicineFormType = SaleCreateFormType["items"][number];

const defaultItemValue: SaleMedicineFormInputType = {
  medicineId: "",
  medicineName: "",
  price: 0,
  stock: 0,
  quantity: "",
};

const formInitialValue: SaleCreateFormInputType = {
  customerName: "",
  customerPhone: "",
  customerAddress: "",
  items: [],
  subtotalAmount: "",
  totalAmount: "",
  discountPercent: "",
  discountAmount: "",
  paidAmount: "",
};

// eslint-disable-next-line react-refresh/only-export-components
export const openSaleCreateDialog = Atom.make(false).pipe(Atom.keepAlive);

export function SaleCreateDialog({ customerId }: { customerId?: string }) {
  const [open, setOpen] = useAtom(openSaleCreateDialog);
  const form = useForm<SaleCreateFormInputType, unknown, SaleCreateFormType>({
    resolver: zodResolver(saleCreateFormSchema),
    defaultValues: { ...formInitialValue, customerId },
  });

  const { reset, handleSubmit, control, setValue, getValues } = form;

  const { mutate, isPending } = useSaleCreate<keyof SaleCreateType>({
    onSuccess: () => {
      reset();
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
  const subtotalAmountValue = useWatch({ control, name: "subtotalAmount" });
  const discountAmount = useWatch({ control, name: "discountAmount" });
  const paidAmount = useWatch({ control, name: "paidAmount" });

  const computedSubtotalAmount = useMemo(
    () =>
      itemsValue.reduce(
        (acc, { price, quantity }) =>
          acc + Number(price) * (Number(quantity) || 0),
        0
      ),
    [itemsValue]
  );
  const hasItems = itemsValue.length > 0;
  const subtotalAmount = Number(subtotalAmountValue) || 0;
  const totalAmount = useMemo(
    () => subtotalAmount - (Number(discountAmount) || 0),
    [subtotalAmount, discountAmount]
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
        Math.round(((subtotalAmount * (Number(percent) || 0)) / 100) * 100) /
          100
      );
      if (getValues("discountAmount") !== next) {
        setValue("discountAmount", next);
      }
    }
  }, [subtotalAmount, setValue, getValues]);

  useEffect(() => {
    if (customerId) {
      setValue("customerId", customerId);
    }
    return () => {
      reset(formInitialValue);
    };
  }, [reset, setValue, customerId]);

  const onSaleDiscountPercentChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("discountAmount", "", { shouldDirty: true });
        return;
      }
      const base = Number(getValues("subtotalAmount")) || 0;
      setValue(
        "discountAmount",
        base > 0
          ? String(
              Math.round(((base * (Number(value) || 0)) / 100) * 100) / 100
            )
          : "",
        { shouldDirty: true }
      );
    },
    [getValues, setValue]
  );

  const onSaleDiscountAmountChange = useCallback(
    (value: string) => {
      if (value === "") {
        setValue("discountPercent", "", { shouldDirty: true });
        return;
      }
      const base = Number(getValues("subtotalAmount")) || 0;
      setValue(
        "discountPercent",
        base > 0
          ? String(Math.round(((Number(value) || 0) / base) * 100 * 100) / 100)
          : "",
        { shouldDirty: true }
      );
    },
    [getValues, setValue]
  );

  const onSubmit = handleSubmit((values) => {
    mutate({
      customerName: values.customerName,
      customerId: values.customerId,
      customerAddress: values.customerAddress,
      customerPhone: values.customerPhone,
      subtotalAmount: values.subtotalAmount,
      totalAmount: values.totalAmount,
      discountAmount: values.discountAmount,
      paidAmount: values.paidAmount,
      items: values.items.map((item) => ({
        medicineId: item.medicineId,
        quantity: item.quantity,
      })),
    });
  });

  const formId = "sale_create_form";

  const onCustomerFieldReset = useCallback(() => {
    setValue("customerId", undefined, {
      shouldDirty: true,
    });
    setValue("customerPhone", undefined, {
      shouldDirty: true,
    });
    setValue("customerAddress", undefined, {
      shouldDirty: true,
    });
  }, [setValue]);

  const onCustomerSelect = useCallback(
    (selectedCustomer: CustomerOptionType) => {
      setValue("isNewCustomer", false, {
        shouldDirty: true,
      });
      setValue("customerId", selectedCustomer.id, {
        shouldDirty: true,
      });
      setValue("customerPhone", selectedCustomer.phone ?? undefined, {
        shouldDirty: true,
      });
      setValue("customerAddress", selectedCustomer.address ?? undefined, {
        shouldDirty: true,
      });
    },
    [setValue]
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-5xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>New Sale</DialogTitle>
          <DialogDescription>
            Carefully field those fields to create new sale entry
          </DialogDescription>
        </DialogStickyHeader>
        <DialogResponsiveBody>
          <form id={formId} onSubmit={onSubmit}>
            <FieldGroup>
              {!customerId && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <CustomerSearchableInputField
                    control={control}
                    name="customerName"
                    label="Customer"
                    placeholder="Search customer"
                    description="Type customer name to search"
                    onReset={onCustomerFieldReset}
                    onOptionSelect={onCustomerSelect}
                    defaultOpen
                    disabled={isPending}
                  />
                  <InputField
                    control={control}
                    name="customerPhone"
                    label="Phone"
                    placeholder="Customer Phone Number"
                    disabled={isPending}
                  />
                  <InputField
                    control={control}
                    name="customerAddress"
                    label="Address"
                    placeholder="Customer Address"
                    disabled={isPending}
                  />
                </div>
              )}
              <SaleMedicineItems form={form} isPending={isPending} />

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
                      inputMode="numeric"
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
                      onValueChange={onSaleDiscountPercentChange}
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
                      onValueChange={onSaleDiscountAmountChange}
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

function SaleMedicineItems({
  form,
  isPending,
}: {
  form: UseFormReturn<SaleCreateFormInputType, any, SaleCreateFormType>;
  isPending?: boolean;
}) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  return (
    <FieldSet>
      <FieldLegend>Medicines</FieldLegend>
      <div className="space-y-2">
        <SaleMedicineAddRow
          onAdd={(item) => append(item)}
          isPending={isPending}
        />

        <GridTable>
          <GridTableHeader>
            <GridTableRow>
              <GridTableHead span={1}></GridTableHead>
              <GridTableHead span={4}>
                <Label>Medicine</Label>
              </GridTableHead>
              <GridTableHead span={2}>
                <Label>Stock</Label>
              </GridTableHead>
              <GridTableHead span={2}>
                <Label>Price</Label>
              </GridTableHead>
              <GridTableHead span={2}>
                <Label>Qty</Label>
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
            {fields.map((field, idx) => (
              <GridTableRow key={field.id} className="border-t">
                <GridTableCell span={1}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {`${idx + 1}.`}
                  </div>
                </GridTableCell>
                <GridTableCell span={4}>
                  <div className="flex h-7 min-w-0 items-center px-2 text-sm font-medium">
                    <span className="truncate">
                      {field.medicineName || "—"}
                    </span>
                  </div>
                </GridTableCell>
                <GridTableCell span={2}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {field.stock}
                  </div>
                </GridTableCell>
                <GridTableCell span={2}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {formatCurrency(Number(field.price) || 0)}
                  </div>
                </GridTableCell>
                <GridTableCell span={2}>
                  <div className="flex h-7 items-center px-2 text-xs">
                    {Number(field.quantity)}
                  </div>
                </GridTableCell>
                <GridTableCell span={1}>
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      onClick={() => remove(idx)}
                      disabled={isPending}
                      className="rounded-none"
                    >
                      <Trash />
                      <span className="sr-only">remove item</span>
                    </Button>
                  </div>
                </GridTableCell>
              </GridTableRow>
            ))}
          </GridTableBody>
        </GridTable>
      </div>
    </FieldSet>
  );
}

function SaleMedicineAddRow({
  onAdd,
  isPending,
}: {
  onAdd: (item: SaleMedicineFormType) => void;
  isPending?: boolean;
}) {
  const form = useForm<
    SaleMedicineFormInputType,
    unknown,
    SaleMedicineFormType
  >({
    resolver: zodResolver(saleMedicineFormItem),
    defaultValues: defaultItemValue,
  });
  const { control, setValue, setError, handleSubmit, reset } = form;

  const onMedicineSelect = useCallback(
    (selectedMedicine: MedicineOptionType) => {
      if (selectedMedicine.stock === 0) {
        toast.error("This medicine is out of stock");
        return;
      }
      if (selectedMedicine.sellPerUnit == null) {
        toast.error("This medicine might not exist");
        return;
      }
      setValue("stock", selectedMedicine.stock, { shouldDirty: true });
      setValue("medicineId", selectedMedicine.id, { shouldDirty: true });
      setValue("price", selectedMedicine.sellPerUnit, { shouldDirty: true });
    },
    [setValue]
  );

  const onAddItem = handleSubmit(
    (values) => {
      onAdd(values);
      reset(defaultItemValue);
    },
    (errors) => {
      if (errors.medicineId) {
        setError("medicineName", {
          message: "Select a medicine from the list",
        });
      }
    }
  );

  return (
    <div>
      <GridTable>
        <GridTableBody>
          <GridTableRow className="items-start">
            <GridTableCell span={5} className="min-w-0">
              <MedicineSearchableInputField
                control={control}
                showAddon={false}
                name="medicineName"
                placeholder="Search medicine"
                className="rounded-none border-none"
                onOptionSelect={onMedicineSelect}
                requiredField
                defaultOpen
                showError={false}
                disabled={isPending}
              />
            </GridTableCell>
            <GridTableCell span={2} className="min-w-0">
              <InputField
                control={control}
                name="stock"
                className="rounded-none border-none"
                placeholder="Stock"
                requiredField
                readOnly
                showError={false}
                disabled={isPending}
              />
            </GridTableCell>
            <GridTableCell span={2} className="min-w-0">
              <InputField
                control={control}
                name="price"
                className="rounded-none border-none"
                placeholder="Price"
                valueModifier={(value) => formatCurrency(Number(value) || 0)}
                requiredField
                readOnly
                showError={false}
                disabled={isPending}
              />
            </GridTableCell>
            <GridTableCell span={3} className="min-w-0">
              <InputField
                control={control}
                name="quantity"
                className="rounded-none border-none"
                placeholder="Quantity"
                requiredField
                showError={false}
                disabled={isPending}
              />
            </GridTableCell>
          </GridTableRow>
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
