"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/Badge";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { api } from "@/lib/api";
import { HealthStatus, Workspace } from "@/lib/types";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [wsName, setWsName] = useState("");
  const [wsIndustry, setWsIndustry] = useState("");
  const [wsDescription, setWsDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, ws] = await Promise.all([api.health(), api.listWorkspaces()]);
      setHealth(h);
      setWorkspaces(ws);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!wsName.trim()) return;
    setSubmitting(true);
    try {
      await api.createWorkspace({
        name: wsName.trim(),
        industry: wsIndustry.trim() || undefined,
        description: wsDescription.trim() || undefined,
      });
      setWsName("");
      setWsIndustry("");
      setWsDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Checking system health & settings..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <header className="border-b border-[#e5e2dc] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1b4332]">
          Configuration & Infrastructure
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Workspace & System Settings</h1>
      </header>

      {health ? (
        <section className="rounded-xl border border-[#e5e2dc] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#141619]">Backend Readiness</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3">
              <p className="text-xs text-[#525866]">PostgreSQL</p>
              <div className="mt-1">
                <Badge variant={health.database === "connected" ? "accent" : "warning"}>
                  {health.database}
                </Badge>
              </div>
            </div>
            <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3">
              <p className="text-xs text-[#525866]">pgvector</p>
              <div className="mt-1">
                <Badge variant={health.pgvector_enabled ? "accent" : "neutral"}>
                  {health.pgvector_enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            </div>
            <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3">
              <p className="text-xs text-[#525866]">Redis / ARQ</p>
              <div className="mt-1">
                <Badge variant={health.redis_configured ? "accent" : "neutral"}>
                  {health.redis_configured ? "Configured" : "Not configured"}
                </Badge>
              </div>
            </div>
            <div className="rounded-lg border border-[#e5e2dc] bg-[#faf9f6] p-3">
              <p className="text-xs text-[#525866]">Langfuse Tracing</p>
              <div className="mt-1">
                <Badge variant={health.langfuse_enabled ? "accent" : "neutral"}>
                  {health.langfuse_enabled ? "Active" : "Standby"}
                </Badge>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-[#e5e2dc] bg-white p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#141619]">Workspaces ({workspaces.length})</h2>
        <div className="space-y-2">
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className="flex items-center justify-between rounded-lg border border-[#e5e2dc] bg-[#faf9f6] px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-[#141619]">{ws.name}</p>
                <p className="text-xs text-[#525866]">{ws.industry || "General"}</p>
              </div>
              {ws.is_demo ? <Badge variant="demo">Demo</Badge> : <Badge>Custom</Badge>}
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateWorkspace} className="pt-4 border-t border-[#e5e2dc] space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525866]">
            Create New Brand Workspace
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="Brand workspace name"
              required
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
            <input
              value={wsIndustry}
              onChange={(e) => setWsIndustry(e.target.value)}
              placeholder="Industry (e.g. DTC Skincare)"
              className="rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
            />
          </div>
          <textarea
            value={wsDescription}
            onChange={(e) => setWsDescription(e.target.value)}
            placeholder="Brief brand positioning notes..."
            rows={2}
            className="w-full rounded-lg border border-[#e5e2dc] px-3 py-2 text-sm outline-none focus:border-[#1b4332]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#1b4332] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Workspace"}
          </button>
        </form>
      </section>
    </div>
  );
}
