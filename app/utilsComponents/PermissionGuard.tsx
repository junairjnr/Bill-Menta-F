"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "next/navigation";
import { usePermissions } from "@/app/hooks/usePermissions";
import { getPermissionForPath } from "@/app/config/permissions";
import { tokenUtils } from "@/app/utilsComponents/token";

function GuardPlaceholder({ message }: { message: string }) {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center text-sm text-gray-500">
      {message}
    </div>
  );
}

const subscribe = () => () => {};

export default function PermissionGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { canView, canAction, isLoading, permissions } = usePermissions();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  const isAuthenticated = mounted && tokenUtils.isAuthenticated();

  useEffect(() => {
    if (!mounted) return;

    if (!tokenUtils.isAuthenticated()) {
      router.replace("/login");
      return;
    }

    if (isLoading || !permissions) return;

    const key = getPermissionForPath(pathname);
    if (key && !canView(key)) {
      router.replace("/dashboard");
    }
  }, [pathname, canView, isLoading, permissions, router, mounted]);

  if (!mounted) {
    return <GuardPlaceholder message="Loading..." />;
  }

  if (!isAuthenticated) {
    return <GuardPlaceholder message="Redirecting to login..." />;
  }

  if (!permissions) {
    return <GuardPlaceholder message="Loading..." />;
  }

  const key = getPermissionForPath(pathname);
  if (key && (!canView(key) || (pathname.endsWith("/add") && !canAction(key, "add")) || (pathname.split("/").includes("edit") && !canAction(key, "edit")))) {
    return <GuardPlaceholder message="You do not have permission to view this page." />;
  }

  return <>{children}</>;
}
