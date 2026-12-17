import type { ViewPermissionKey } from "./permissions";

export type Register = {
  key: string;
  title: string;
  endpoint: string;
  permissionKey: ViewPermissionKey;
  detail: string;
  amounts: string[];
};

const gst = "Confirmed documents less returns, using recorded tax. Review flagged splits before filing. This is an internal register.";
const ageing = "Current open invoices in the selected year, after payments and returns. Days overdue use the due date in India. Credits and missing dates are separate.";
const books = "Journal lines including both originals and reversals. Net movement equals debits less credits for the selected dates.";
const taxes = ["taxable", "CGST", "SGST", "IGST", "tax", "total"];
const money = ["debit", "credit", "net"];

export const registers: Register[] = [
  { key: "sales-gst", title: "GST sales register", endpoint: "gst/sales", permissionKey: "reports.sales", detail: gst, amounts: taxes },
  { key: "purchase-gst", title: "GST purchase register", endpoint: "gst/purchase", permissionKey: "reports.purchase", detail: gst, amounts: taxes },
  { key: "receivables", title: "Customer ageing", endpoint: "ageing/sales", permissionKey: "accounting.customerBalance", detail: ageing, amounts: ["balance"] },
  { key: "payables", title: "Supplier ageing", endpoint: "ageing/purchase", permissionKey: "accounting.customerBalance", detail: ageing, amounts: ["balance"] },
  { key: "day", title: "Day book", endpoint: "books/day", permissionKey: "accounting.entries", detail: books, amounts: money },
  { key: "cash", title: "Cash book", endpoint: "books/cash", permissionKey: "accounting.entries", detail: books, amounts: money },
  { key: "bank", title: "Bank book", endpoint: "books/bank", permissionKey: "accounting.entries", detail: books, amounts: money },
  { key: "flow", title: "Cash and bank movement", endpoint: "books/flow", permissionKey: "accounting.entries", detail: books + " Transfers between cash and bank offset each other.", amounts: money },
  { key: "activity", title: "Posting activity", endpoint: "activity", permissionKey: "settings.users", detail: "Latest 500 committed posting events in this branch and year. Times shown in UTC.", amounts: [] },
];
