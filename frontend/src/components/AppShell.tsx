"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Package,
  PackagePlus,
  Settings,
  X,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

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
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#e5e2dc] bg-white px-4 lg:hidden">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1b4332]">nuvid.ai</p>
          <p className="text-sm font-semibold tracking-tight">Creative Intelligence Studio</p>
        </div>
        <button
          type="button"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e5e2dc] text-[#141619] hover:bg-[#f3f1ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4332]"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <aside className="hidden w-64 shrink-0 border-r border-[#e5e2dc] bg-white lg:sticky lg:top-0 lg:block lg:h-screen lg:self-start lg:overflow-y-auto">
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

      {mobileMenuOpen ? (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          />
          <aside id="mobile-navigation" className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-[#e5e2dc] bg-white shadow-lg lg:hidden">
            <div className="border-b border-[#e5e2dc] px-5 py-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#525866]">Workspace</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{activeWorkspace ? activeWorkspace.name : "No workspace loaded"}</span>
                {activeWorkspace?.is_demo ? <Badge variant="demo">Demo</Badge> : null}
              </div>
            </div>
            <nav className="flex flex-col gap-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || (item.href === "/products" && pathname.startsWith("/products/") && pathname !== "/products/new");
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-[#1b4332] text-white" : "text-[#525866] hover:bg-[#f3f1ec] hover:text-[#141619]"}`}>
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[#e5e2dc] px-5 py-3 text-xs text-[#525866]">
              <div className="flex items-center justify-between">
                <span>Backend API</span>
                <Badge variant={apiStatus === "connected" ? "accent" : apiStatus === "error" ? "warning" : "neutral"}>{apiStatus === "connected" ? "Connected" : apiStatus === "error" ? "Offline" : "Checking"}</Badge>
              </div>
            </div>
          </aside>
        </>
      ) : null}

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
