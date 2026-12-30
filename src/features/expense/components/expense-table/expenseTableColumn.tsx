import { DataTableColumnHeader } from "#/components/data-table/data-table-column-header";
import { FormatDateCell } from "#/components/FormatDateCell";
import { Badge } from "#/components/ui/badge";
import { Checkbox } from "#/components/ui/checkbox";
import type { ColumnDef } from "#/types/data-table";
import { formatCurrency } from "#/utils/formatCurrency";

import type { ListExpenseContractType } from "../../api/expense.contract";
import {
  expenseCategoryLabels,
  expenseCategoryOptions,
} from "../../expense.schema";
import { ExpenseTableRowAction } from "./ExpenseTableRowAction";

type ExpenseTableRowDataType =
  ListExpenseContractType["output"]["data"]["data"][number];

export const expenseTableColumn: Array<ColumnDef<ExpenseTableRowDataType>> = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all expenses on this page"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={table.getIsSomePageRowsSelected()}
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label="Select expense"
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Date" />
    ),
    cell: ({ getValue }) => (
      <FormatDateCell
        format="dd MMM, yyyy"
        value={getValue<ExpenseTableRowDataType["createdAt"]>()}
        className="block whitespace-nowrap font-medium"
      />
    ),
    meta: { label: "Date", variant: "date" },
    enableSorting: false,
  },
  {
    id: "note",
    accessorKey: "note",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Note" />
    ),
    cell: ({ getValue }) => {
      const note = getValue<ExpenseTableRowDataType["note"]>();

      return note ? (
        <div className="max-w-xs">
          <span className="line-clamp-1" title={note}>
            {note}
          </span>
        </div>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    },
    meta: { label: "Note" },
    enableSorting: false,
  },
  {
    id: "amount",
    accessorKey: "amount",
    header: ({ column }) => (
      <DataTableColumnHeader
        className="justify-end"
        column={column}
        label="Amount"
      />
    ),
    cell: ({ getValue }) => (
      <div className="text-right font-medium tabular-nums">
        {formatCurrency(getValue<ExpenseTableRowDataType["amount"]>())}
      </div>
    ),
    meta: { label: "Amount", variant: "number" },
    enableSorting: false,
  },
  {
    id: "category",
    accessorKey: "category",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Category" />
    ),
    cell: ({ getValue }) => (
      <Badge variant="secondary">
        {expenseCategoryLabels[getValue<ExpenseTableRowDataType["category"]>()]}
      </Badge>
    ),
    meta: {
      label: "Category",
      variant: "multiSelect",
      options: expenseCategoryOptions,
    },
    enableColumnFilter: true,
    enableSorting: false,
  },
  {
    id: "actions",
    cell: ({ row }) => <ExpenseTableRowAction expenseData={row.original} />,
    enableSorting: false,
    enableHiding: false,
  },
];
