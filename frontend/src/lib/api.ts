import {
  CreativeBrief,
  CreativeOpportunity,
  CreativePerformance,
  HealthStatus,
  Product,
  ResearchInsight,
  ResearchSource,
  Workspace,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthStatus>("/api/v1/health"),
  listWorkspaces: () => request<Workspace[]>("/api/v1/workspaces"),
  createWorkspace: (payload: { name: string; industry?: string; description?: string }) =>
    request<Workspace>("/api/v1/workspaces", { method: "POST", body: JSON.stringify(payload) }),
  listProducts: (workspaceId?: string) =>
    request<Product[]>(workspaceId ? `/api/v1/products?workspace_id=${workspaceId}` : "/api/v1/products"),
  createProduct: (payload: Partial<Product> & { workspace_id: string; name: string; description: string }) =>
    request<Product>("/api/v1/products", { method: "POST", body: JSON.stringify(payload) }),
  listSources: (workspaceId?: string) =>
    request<ResearchSource[]>(
      workspaceId ? `/api/v1/research/sources?workspace_id=${workspaceId}` : "/api/v1/research/sources"
    ),
  createSource: (payload: {
    workspace_id: string;
    product_id?: string;
    source_type: string;
    title: string;
    source_url?: string;
    raw_content?: string;
  }) => request<ResearchSource>("/api/v1/research/sources", { method: "POST", body: JSON.stringify(payload) }),
  listInsights: (workspaceId?: string) =>
    request<ResearchInsight[]>(
      workspaceId ? `/api/v1/research/insights?workspace_id=${workspaceId}` : "/api/v1/research/insights"
    ),
  listOpportunities: (workspaceId?: string) =>
    request<CreativeOpportunity[]>(
      workspaceId ? `/api/v1/opportunities?workspace_id=${workspaceId}` : "/api/v1/opportunities"
    ),
  listBriefs: (workspaceId?: string) =>
    request<CreativeBrief[]>(workspaceId ? `/api/v1/briefs?workspace_id=${workspaceId}` : "/api/v1/briefs"),
  createBrief: (payload: {
    workspace_id: string;
    product_id: string;
    opportunity_id?: string;
    title: string;
    creative_format: string;
    target_platform: string;
    hooks: string[];
    script: string;
    cta?: string;
  }) => request<CreativeBrief>("/api/v1/briefs", { method: "POST", body: JSON.stringify(payload) }),
  listPerformance: (workspaceId?: string) =>
    request<CreativePerformance[]>(
      workspaceId ? `/api/v1/briefs/performance?workspace_id=${workspaceId}` : "/api/v1/briefs/performance"
    ),
};
