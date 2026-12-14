"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Package,
  PackagePlus,
  Settings,
} from "lucide-react";
import React, { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { Workspace } from "@/lib/types";
import { Badge } from "./Badge";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/products/new", label: "Add Product", icon: PackagePlus },
  { href: "/research", label: "Research", icon: BookOpen },
  { href: "/opportunities", label: "Creative Opportunities", icon: Compass },
  { href: "/studio", label: "Creative Studio", icon: FlaskConical },
  { href: "/performance", label: "Performance", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [apiStatus, setApiStatus] = useState<"checking" | "connected" | "error">("checking");

  useEffect(() => {
    let active = true;
    Promise.all([api.health(), api.listWorkspaces()])
      .then(([health, ws]) => {
        if (!active) return;
        setApiStatus(health.status === "ok" ? "connected" : "error");
        setWorkspaces(ws);
      })
      .catch(() => {
        if (!active) return;
        setApiStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const activeWorkspace = workspaces[0];

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#141619] lg:flex">
      <aside className="w-full shrink-0 border-b border-[#e5e2dc] bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-[#e5e2dc] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1b4332]">nuvid.ai</p>
            <h1 className="text-sm font-semibold tracking-tight text-[#141619]">
              Creative Intelligence Studio
            </h1>
          </div>
        </div>

        <div className="border-b border-[#e5e2dc] px-5 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#525866]">Workspace</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-[#141619]">
              {activeWorkspace ? activeWorkspace.name : "No workspace loaded"}
            </span>
            {activeWorkspace?.is_demo ? <Badge variant="demo">Demo</Badge> : null}
          </div>
        </div>

        <nav className="flex flex-col gap-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href === "/products" && pathname.startsWith("/products/") && pathname !== "/products/new");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#1b4332] text-white"
                    : "text-[#525866] hover:bg-[#f3f1ec] hover:text-[#141619]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-[#e5e2dc] px-5 py-4 text-xs text-[#525866] lg:block">
          <div className="flex items-center justify-between">
            <span>Backend API</span>
            <Badge variant={apiStatus === "connected" ? "accent" : apiStatus === "error" ? "warning" : "neutral"}>
              {apiStatus === "connected" ? "Connected" : apiStatus === "error" ? "Offline" : "Checking"}
            </Badge>
          </div>
          <p className="mt-2 leading-relaxed">
            Research. Discover. Develop. Test.
          </p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
