"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/app/api/axios";
import type { ApiResponse } from "@/app/types";
import { registers, type Register } from "@/app/config/registers";
import { usePermissions } from "@/app/hooks/usePermissions";
import { useFYStore } from "@/app/store/financialYear/financialYear.store";
import PageHeader from "@/app/utilsComponents/PageHeader";
import { fmtMoney } from "@/app/utilsComponents/report-ui";
import { Button } from "@/components/ui/button";

type Row = Record<string, string | number>;

function download(key: string, fields: string[], rows: Row[]) {
  const escape = (value: string | number) => {
    const text = typeof value === "string" && /^\s*[=+@-]/.test(value) ? "'" + value : String(value ?? "");
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const body = [fields, ...rows.map(row => fields.map(field => row[field]))]
    .map(line => line.map(escape).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff", body], { type: "text/csv;charset=utf-8" }));
  link.download = key + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function RegisterView({ report }: { report: Register }) {
  const fy = useFYStore(state => state.activeFY);
  const { canAction, canViewPath } = usePermissions();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [bucket, setBucket] = useState("");
  const [page, setPage] = useState(0);
  const ageing = report.endpoint.startsWith("ageing/");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["register", report.key, fy?._id, from, to],
    queryFn: async () => (await axiosInstance.get<ApiResponse<Row[]>>("/reports/" + report.endpoint,
      { params: { from, to } })).data.data,
    staleTime: 0,
  });
  const fields = Array.from(new Set((data ?? []).flatMap(Object.keys))).filter(key => key !== "url");
  const rows = (data ?? []).filter(row => (!bucket || bucket === row.bucket) &&
    fields.some(field => String(row[field] ?? "").toLowerCase().includes(search.trim().toLowerCase())));
  const totals = (key: string, list = rows) => list.reduce((sum, r) => sum + Math.round(Number(r[key] ?? 0) * 100), 0) / 100;
  const size = 50;
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1));

  return <div className="space-y-4 p-4">
    <PageHeader title={report.title} description={report.detail} />
    <div className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 text-sm shadow-sm print:hidden">
      {!ageing && <>
        <label>From<input className="block rounded-md border p-2" type="date" value={from} max={to} onChange={e => { setPage(0); setFrom(e.target.value); }} /></label>
        <label>To<input className="block rounded-md border p-2" type="date" value={to} min={from} onChange={e => { setPage(0); setTo(e.target.value); }} /></label>
      </>}
      <label className="grow">Search<input className="block w-full rounded-md border p-2" value={search} onChange={e => { setPage(0); setSearch(e.target.value); }} /></label>
      <Button variant="outline" onClick={() => refetch()}>Refresh</Button>
      {canAction(report.permissionKey, "export") && <Button disabled={!rows.length} onClick={() => download(report.key, fields, rows)}>CSV</Button>}
      {canAction(report.permissionKey, "print") && <Button disabled={!rows.length} onClick={() => window.print()}>Print / PDF</Button>}
    </div>
    {ageing && data && <div className="flex flex-wrap gap-2">
      {["", ...new Set(data.map(r => String(r.bucket)))].map(group =>
        <button key={group} aria-pressed={group === bucket} className="rounded-md border bg-white px-3 py-2 text-sm aria-pressed:bg-emerald-800 aria-pressed:text-white"
          onClick={() => { setPage(0); setBucket(group); }}>{group || "All"} · {fmtMoney(totals("balance", data.filter(r => !group || r.bucket === group)))}</button>)}
    </div>}
    <div className="overflow-x-auto rounded-xl bg-white p-4 text-sm shadow-sm">
      {isLoading ? "Loading…" : isError ? <p role="alert">Could not load this report. Check your dates and access, then refresh.</p> :
        !rows.length ? "No matching records." :
        <table className="w-full whitespace-nowrap text-left">
          <thead><tr>{fields.map(field => <th key={field} className={"p-2 capitalize " + (report.amounts.includes(field) ? "text-right" : "")}>{field}</th>)}</tr></thead>
          <tbody>{rows.map((row, index) => <tr key={index} className={"border-t " + (Math.floor(index / size) !== current ? "hidden print:table-row" : "")}>
            {fields.map(field => <td key={field} className={"p-2 " + (report.amounts.includes(field) ? "text-right tabular-nums" : "")}>
              {field === "document" && row.url && canViewPath(String(row.url)) ?
                <Link className="font-medium text-blue-700" href={String(row.url)}>{row[field]}</Link> :
                report.amounts.includes(field) ? fmtMoney(Number(row[field])) : row[field] || "—"}
            </td>)}
          </tr>)}</tbody>
          <tfoot><tr className="border-t font-semibold">{fields.map((field, index) =>
            <td key={field} className="p-2 text-right">{index === 0 ? rows.length + " rows" : report.amounts.includes(field) ? fmtMoney(totals(field)) : ""}</td>)}</tr></tfoot>
        </table>}
    </div>
    {rows.length > size && <div className="flex items-center justify-end gap-3 print:hidden">
      <Button disabled={!current} onClick={() => setPage(current - 1)}>Previous</Button>
      {current + 1} / {Math.ceil(rows.length / size)}
      <Button disabled={(current + 1) * size >= rows.length} onClick={() => setPage(current + 1)}>Next</Button>
    </div>}
  </div>;
}

export default function Page({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = use(params);
  const report = registers.find(row => row.key === kind);
  return report ? <RegisterView key={kind} report={report} /> : <p>Unknown report.</p>;
}
