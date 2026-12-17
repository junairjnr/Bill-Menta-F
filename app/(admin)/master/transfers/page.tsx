"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import axiosInstance from "@/app/api/axios";
import { useWarehouses, useWarehouseStock } from "@/app/hooks/warehouseHooks/useWarehouse";
import { useFYStore } from "@/app/store/financialYear/financialYear.store";
import { usePermissions } from "@/app/hooks/usePermissions";
import FilterSelect from "@/app/formComponents/FilterSelect";
import PageHeader from "@/app/utilsComponents/PageHeader";
import { Button } from "@/components/ui/button";
import type { ApiResponse } from "@/app/types";

type Transfer = {
  _id: string;
  warehouseId: { name: string };
  destinationId: { name: string };
  itemId: { name: string };
  qty: number;
  date: string;
  notes: string;
  referenceNo: string;
};

export default function Transfers() {
  const { canAction } = usePermissions();
  const fy = useFYStore(s => s.activeFY);
  const [warehouseId, setWarehouse] = useState("");
  const [destinationId, setDestination] = useState("");
  const [itemId, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
  const client = useQueryClient();
  const warehouses = useWarehouses({ limit: 500 });
  const stock = useWarehouseStock(warehouseId);
  const source = warehouses.data?.data.map(row => ({ label: row.name, value: row._id })) ?? [];
  const products = (stock.data ?? []).flatMap(row =>
    row.itemId && typeof row.itemId === "object"
      ? [{ value: row.itemId._id, label: row.itemId.name + " · " + row.qty + " available", qty: row.qty }] : []);
  const selected = products.find(p => p.value === itemId);
  const history = useQuery({
    queryKey: ["transfers", fy?._id],
    queryFn: async () => (await axiosInstance.get<ApiResponse<Transfer[]>>("/warehouses/transfers")).data.data,
  });
  const mutation = useMutation({
    mutationFn: async () => axiosInstance.post("/warehouses/transfers", { warehouseId, destinationId, itemId, qty: Number(qty), date, notes }),
    onSuccess: () => {
      setQty("");
      setNotes("");
      setItem("");
      client.invalidateQueries();
      toast.success("Stock transferred");
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err.response?.data?.message || "Transfer failed"),
  });

  return <div className="space-y-4 p-4">
    <PageHeader title="Stock transfers" description="Move stock between warehouses in your branch at its current average cost." />
    {canAction("stock.transfer", "add") && <form className="grid gap-4 rounded-xl bg-white p-5 text-sm shadow-sm sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={event => {
        event.preventDefault();
        if (!mutation.isPending && selected && window.confirm("Move " + qty + " units of " + selected.label.split(" · ")[0] + " to " + source.find(w => w.value === destinationId)?.label + "?")) mutation.mutate();
      }}>
      <label>From warehouse<FilterSelect required options={source} placeholder="Choose source" value={warehouseId}
        onChange={id => { setWarehouse(id); setDestination(""); setItem(""); }} /></label>
      <label>To warehouse<FilterSelect required options={source.filter(w => w.value !== warehouseId)}
        placeholder="Choose destination" value={destinationId} onChange={setDestination} /></label>
      <label>Product<FilterSelect required value={itemId} options={products} disabled={!warehouseId || stock.isLoading}
        placeholder={stock.isLoading ? "Loading…" : warehouseId && !products.length ? "No available stock" : "Choose product"} onChange={setItem} /></label>
      <label>Quantity<input className="block w-full rounded-md border p-2" required type="number" min="0.001" step="0.001" max={selected?.qty} value={qty} onChange={e => setQty(e.target.value)} /></label>
      <label>Date<input className="block w-full rounded-md border p-2" required type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      <label>Reason<input required maxLength={500} className="block w-full rounded-md border p-2" value={notes} onChange={e => setNotes(e.target.value)} /></label>
      <Button type="submit" disabled={!selected || !notes.trim() || mutation.isPending}>{mutation.isPending ? "Moving…" : "Transfer stock"}</Button>
      {(stock.isError || warehouses.isError) && <p role="alert">Could not load warehouse stock.</p>}
    </form>}
    <section className="overflow-x-auto rounded-xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-semibold">Latest 100 transfers</h2>
      {history.isLoading ? "Loading…" : history.isError ? "Could not load transfers." : !history.data?.length ? "No transfers this year." :
        <table className="w-full text-left text-sm"><thead><tr>{["Date", "Product", "From", "To", "Qty", "Reason", "Reference"].map(label => <th key={label} className="p-2">{label}</th>)}</tr></thead>
          <tbody>{history.data.map(row => <tr className="border-t" key={row._id}>
            {[row.date.slice(0, 10), row.itemId?.name, row.warehouseId?.name, row.destinationId?.name, row.qty, row.notes, row.referenceNo].map((value, i) => <td className="p-2" key={i}>{value}</td>)}
          </tr>)}</tbody>
        </table>}
    </section>
  </div>;
}
