import { MutationCache, QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onSuccess: () => {
      // Refresh derived balances and registers even when the source form
      // only invalidates its own invoice, return or payment list.
      void queryClient.invalidateQueries({
        predicate: ({ queryKey }) => /^(dashboard|reports?|register|accounting)(-|$)/.test(String(queryKey[0])),
      });
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5 minutes fresh
      gcTime: 1000 * 60 * 10, // 10 minutes in cache
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
