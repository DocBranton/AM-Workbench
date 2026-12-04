import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { useCad } from "@/lib/cad/store";
import { cn } from "@/lib/cn";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { Wingman } from "./Wingman";

export function AppShell({ children }: { children: ReactNode }) {
  const [nav, setNav] = useState(false);
  const [live, setLive] = useState(false);
  useEffect(() => {
    let cancel = false;
    void Promise.resolve(useCad.persist.rehydrate()).then(
      () => {
        if (cancel) return;
        useCad.getState().touchLogon();
        setLive(true);
      },
      () => {
        if (!cancel) setLive(true);
      },
    );
    return () => {
      cancel = true;
    };
  }, []);
  return (
    <div className={cn("flex h-dvh flex-col bg-bg text-fg", !live && "pointer-events-none")}>
      <TopBar onMenu={() => setNav(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar open={nav} onClose={() => setNav(false)} />
        <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>
      <Wingman />
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}