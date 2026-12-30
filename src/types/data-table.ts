import type {
  CellData,
  RowData,
  TableFeatures,
  ColumnDef as TanStackColumnDef,
} from "@tanstack/react-table";

import type { DataTableFeatures } from "#/components/data-table/table-features";

declare module "@tanstack/react-table" {
  interface TableMeta<
    in out TFeatures extends TableFeatures,
    in out TData extends RowData,
  > {
    queryKeys?: QueryKeys;
  }

  interface ColumnMeta<
    in out TFeatures extends TableFeatures,
    in out TData extends RowData,
    TValue extends CellData = CellData,
  > {
    label?: string;
    placeholder?: string;
    variant?: FilterVariant;
    options?: Array<Option>;
    range?: [number, number];
    unit?: string;
    icon?: React.FC<React.SVGProps<SVGSVGElement>>;
  }
}

export interface QueryKeys {
  searchText: string | undefined;
}

export interface Option {
  label: string;
  value: string;
  count?: number;
}

export type FilterVariant =
  | "text"
  | "number"
  | "range"
  | "date"
  | "dateRange"
  | "boolean"
  | "select"
  | "multiSelect";

export type ColumnDef<T extends RowData> = TanStackColumnDef<
  DataTableFeatures,
  T
>;

export type FiltersType = Partial<{
  page: number;
  limit: number;
  search: string | null;
  order: "asc" | "desc" | null;
  orderField: string | null;
  filter: Record<string, string | Array<string> | null>;
}>;
