"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "@/app/api/axios";
import { usePermissions } from "@/app/hooks/usePermissions";
import { useAuthStore } from "@/app/store/auth/auth.store";
import type { SalesInvoice, PurchaseInvoice } from "@/app/types";

type Action = "request" | "approved" | "rejected";

export default function InvoiceCancellation({ kind, invoice }: {
  kind: "sales" | "purchase";
  invoice: SalesInvoice | PurchaseInvoice;
}) {
  const { canAction } = usePermissions();
  const userId = useAuthStore(state => state.user?.id);
  const client = useQueryClient();
  const [reason, setReason] = useState("");
  const review = invoice.cancellation;
  const pending = review?.status === "pending";
  const resource = kind + ".invoice";
  const canReview = pending && userId !== review.requestedBy && userId !== invoice.createdBy &&
    canAction(resource, "approve");
  const canRequest = !pending && invoice.status === "confirmed" && invoice.createdBy &&
    !invoice.paidAmount && invoice.balanceAmount === invoice.grandTotal && canAction(resource, "delete");
  const action = useMutation({
    mutationFn: (decision: Action) => {
      const path = "/" + kind + "/" + invoice._id;
      return decision === "request"
        ? api.post(path + "/cancellation", { reason })
        : api.post(path + "/decision", { reason, decision, requestId: review?._id });
    },
    onSuccess: async () => {
      setReason("");
      toast.success("Cancellation status updated");
      await Promise.all([kind + "-invoices", "warehouse-stock", "stock-ledger", "outstanding"].map(
        key => client.invalidateQueries({ queryKey: [key] })
      ));
    },
  });

  if (!review && !canRequest) return null;

  const button = (decision: Action, label: string) => (
    <button type="button" disabled={action.isPending || !reason.trim()}
      className="rounded border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 disabled:opacity-50"
      onClick={() => {
        const warning = decision === "approved" ? " This reverses stock and the original journal." : "";
        if (window.confirm(label + " for " + invoice.invoiceNo + "?" + warning)) action.mutate(decision);
      }}>{label}</button>
  );

  return (
    <details open={Boolean(review)} className="rounded-lg border border-gray-200 bg-white p-4 text-sm print:hidden">
      <summary className="cursor-pointer font-medium">Cancellation {review?.status ?? "request"}</summary>
      {review && <p className="mt-2 break-words">{new Date(review.requestedAt).toLocaleDateString("en-IN")} · {review.reason}</p>}
      {review?.comment && <p className="mt-1 break-words">Reviewer · {review.comment}</p>}
      {pending && !canReview && <p className="mt-1 text-gray-500">Awaiting an independent reviewer</p>}
      {(canRequest || canReview) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input aria-label="Cancellation reason" placeholder={canRequest ? "Reason for request" : "Reason for decision"}
            className="min-w-0 flex-auto rounded border px-3 py-2" value={reason} maxLength={500}
            onChange={event => setReason(event.target.value)} disabled={action.isPending} />
          {canRequest && button("request", "Request cancellation")}
          {canReview && button("approved", "Approve cancellation")}
          {canReview && button("rejected", "Reject request")}
        </div>
      )}
      {action.isError && <p role="alert" className="mt-2 text-red-600">Could not update this invoice. Refresh and check its payments, returns and approval status.</p>}
    </details>
  );
}
