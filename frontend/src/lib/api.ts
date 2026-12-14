import {
  CreativeBrief,
  CreativeOpportunity,
  CreativePerformance,
  CreativePerformanceSummary,
  CreativeVariation,
  HealthStatus,
  Product,
  ResearchInsight,
  ResearchRunResult,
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
  getProduct: (productId: string) => request<Product>(`/api/v1/products/${productId}`),
  createProduct: (payload: Partial<Product> & { workspace_id: string; name: string; description: string }) =>
    request<Product>("/api/v1/products", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (productId: string, payload: Partial<Product>) =>
    request<Product>(`/api/v1/products/${productId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  listSources: (workspaceId?: string, productId?: string) => {
    const params = new URLSearchParams();
    if (workspaceId) params.set("workspace_id", workspaceId);
    if (productId) params.set("product_id", productId);
    const query = params.toString();
    return request<ResearchSource[]>(`/api/v1/research/sources${query ? `?${query}` : ""}`);
  },
  createSource: (payload: {
    workspace_id: string;
    product_id?: string;
    source_type: string;
    title: string;
    source_url?: string;
    raw_content?: string;
  }) => request<ResearchSource>("/api/v1/research/sources", { method: "POST", body: JSON.stringify(payload) }),
  listInsights: (workspaceId?: string, productId?: string) => {
    const params = new URLSearchParams();
    if (workspaceId) params.set("workspace_id", workspaceId);
    if (productId) params.set("product_id", productId);
    const query = params.toString();
    return request<ResearchInsight[]>(`/api/v1/research/insights${query ? `?${query}` : ""}`);
  },
  runResearch: (payload: {
    workspace_id: string;
    product_id: string;
    query?: string;
    providers?: string[];
    max_results_per_provider?: number;
  }) => request<ResearchRunResult>("/api/v1/research/run", { method: "POST", body: JSON.stringify(payload) }),
  extractSourceInsights: (sourceId: string) =>
    request<ResearchInsight[]>(`/api/v1/research/sources/${sourceId}/extract`, { method: "POST" }),
  listOpportunities: (workspaceId?: string, productId?: string) => {
    const params = new URLSearchParams();
    if (workspaceId) params.set("workspace_id", workspaceId);
    if (productId) params.set("product_id", productId);
    const query = params.toString();
    return request<CreativeOpportunity[]>(`/api/v1/opportunities${query ? `?${query}` : ""}`);
  },
  generateOpportunities: (payload: {
    workspace_id: string;
    product_id: string;
    count?: number;
    feedback_notes?: string;
  }) =>
    request<CreativeOpportunity[]>("/api/v1/opportunities/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listBriefs: (workspaceId?: string, productId?: string) => {
    const params = new URLSearchParams();
    if (workspaceId) params.set("workspace_id", workspaceId);
    if (productId) params.set("product_id", productId);
    const query = params.toString();
    return request<CreativeBrief[]>(`/api/v1/briefs${query ? `?${query}` : ""}`);
  },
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
  generateBrief: (payload: {
    workspace_id: string;
    product_id: string;
    opportunity_id?: string;
    creative_format?: string;
    target_platform?: string;
    notes?: string;
  }) => request<CreativeBrief>("/api/v1/briefs/generate", { method: "POST", body: JSON.stringify(payload) }),
  updateBrief: (briefId: string, payload: Partial<CreativeBrief>) =>
    request<CreativeBrief>(`/api/v1/briefs/${briefId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  regenerateBrief: (briefId: string, notes?: string) =>
    request<CreativeBrief>(`/api/v1/briefs/${briefId}/regenerate`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),
  approveBrief: (briefId: string, reviewerName = "Creative Lead", notes?: string) =>
    request<CreativeBrief>(`/api/v1/briefs/${briefId}/approve`, {
      method: "POST",
      body: JSON.stringify({ reviewer_name: reviewerName, notes }),
    }),
  listVariations: (briefId: string) =>
    request<CreativeVariation[]>(`/api/v1/briefs/${briefId}/variations`),
  updateVariation: (variationId: string, payload: Partial<CreativeVariation>) =>
    request<CreativeVariation>(`/api/v1/briefs/variations/${variationId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listPerformance: (workspaceId?: string) =>
    request<CreativePerformance[]>(
      workspaceId ? `/api/v1/briefs/performance?workspace_id=${workspaceId}` : "/api/v1/briefs/performance"
    ),
  createPerformance: (payload: {
    workspace_id: string;
    brief_id: string;
    channel: string;
    spend: number;
    impressions: number;
    clicks: number;
    conversions: number;
    roas?: number;
    hook_rate?: number;
    hold_rate?: number;
    notes?: string;
  }) =>
    request<CreativePerformance>("/api/v1/briefs/performance", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  importPerformanceCsv: (workspaceId: string, csvText: string) =>
    request<CreativePerformance[]>("/api/v1/briefs/performance/import-csv", {
      method: "POST",
      body: JSON.stringify({ workspace_id: workspaceId, csv_text: csvText }),
    }),
  summarizePerformance: (workspaceId: string) =>
    request<CreativePerformanceSummary>(`/api/v1/briefs/performance/summary?workspace_id=${workspaceId}`),
};
