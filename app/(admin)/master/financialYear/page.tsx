"use client";

import BackPanel from "@/app/utilsComponents/BackPanel";
import PageHeader from "@/app/utilsComponents/PageHeader";
import { useFinancialYears, useSwitchFY } from "@/app/hooks/financialYearHook/useFinancialYear";
import { usePermissions } from "@/app/hooks/usePermissions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fyService } from "@/app/services/financialYearService/financialYear.service";
import { useRouter } from "next/navigation";
import { useFYStore, FY_STORAGE_KEY } from "@/app/store/financialYear/financialYear.store";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

export default function FinancialYearPage() {
  const { data: years, isLoading, isError } = useFinancialYears();
  const { mutate: switchFY, isPending } = useSwitchFY();
  const { canAction } = usePermissions();
  const router = useRouter();
  const client = useQueryClient();
  const close = useMutation({
    mutationFn: fyService.closeFY,
    onSuccess: async () => {
      localStorage.removeItem(FY_STORAGE_KEY);
      useFYStore.setState({ activeFY: null });
      client.removeQueries({ queryKey: ["financial-years", "active"], type: "inactive" });
      await client.invalidateQueries({ queryKey: ["financial-years", "active"] });
      await client.invalidateQueries();
      toast.success("Year closed and locked");
    },
    onError: () => toast.error("Could not close year. Refresh and check its status."),
  });
  const busy = close.isPending || isPending;
  return <BackPanel>
    <div className="space-y-5 p-5">
      <PageHeader title="Financial years" description="Creating a year makes it active. Closing a year permanently locks its transactions."
        actionLabel={canAction("master.financialYear", "add") ? "Add year" : undefined}
        onAction={canAction("master.financialYear", "add") ? () => router.push("/master/financialYear/add") : undefined} />
      <div className="overflow-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50"><tr>{["Year", "Start", "End", "Status", "Actions"].map(label =>
            <th className="p-4" key={label}>{label}</th>)}</tr></thead>
          <tbody>{years?.length ? years.map(year =>
            <tr key={year._id} className="border-t">
              <td className="p-4 font-semibold">{year.label}</td>
              <td className="p-4">{year.startDate.slice(0, 10)}</td>
              <td className="p-4">{year.endDate.slice(0, 10)}</td>
              <td className="p-4">{year.isClosed ? "Locked" : year.isActive ? "Active" : "Open"}</td>
              <td className="flex gap-2 p-4">
                {!year.isClosed && !year.isActive && canAction("master.financialYear", "edit") &&
                  <Button disabled={busy} onClick={() => switchFY(year._id)}>Activate</Button>}
                {!year.isClosed && canAction("master.financialYear", "approve") &&
                  <Button variant="outline" disabled={busy} onClick={() => {
                    if (window.confirm("Permanently lock " + year.label + " for the whole company? Confirm that the accounts have been reviewed.")) close.mutate(year._id);
                  }}>Close year</Button>}
              </td>
            </tr>) : <tr><td colSpan={5} className="p-5">{isLoading ? "Loading…" : isError ? "Could not load years." : "No years created."}</td></tr>}</tbody>
        </table>
      </div>
    </div>
  </BackPanel>;
}
