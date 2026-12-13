import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";

export default function AppLayout({ children }: { children: ReactNode }) {
  // Theme initialization lives in the root layout (src/app/layout.tsx);
  // beforeInteractive scripts are only valid there.
  return <AppShell>{children}</AppShell>;
}
