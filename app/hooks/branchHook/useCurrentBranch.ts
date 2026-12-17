import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/app/store/auth/auth.store";
import axiosInstance from "@/app/api/axios";
import type { ApiResponse, Branch } from "@/app/types";

export function useCurrentBranch() {
  const user = useAuthStore(state => state.user);
  return useQuery({
    queryKey: ["branch", user?.companyId, user?.branchId],
    enabled: Boolean(user),
    queryFn: async () => (await axiosInstance.get<ApiResponse<Branch>>("/branches/current")).data.data,
  });
}
