import { useCallback, useEffect, useState } from "react";

// ---------------------------------------------------------------- types
export type PocketKind = "cash" | "mobile_money" | "bank" | "investment";
export type TxType = "income" | "expense" | "transfer";

export interface Pocket {
  id: number;
  name: string;
  kind: PocketKind;
  initial_balance: number;
  color: string;
  position: number;
  archived: boolean;
  balance: number;
  allocated: number;
  free: number;
}

export interface Category {
  id: number;
  name: string;
  kind: "expense" | "income";
  icon: string;
  color: string;
  archived: boolean;
}

export interface Transaction {
  id: number;
  date: string;
  label: string;
  amount: number;
  type: TxType;
  pocket_id: number;
  to_pocket_id: number | null;
  category_id: number | null;
}

export interface TransactionPage {
  items: Transaction[];
  total: number;
}

export type VaultStatus = "en_avance" | "dans_les_temps" | "en_retard" | "atteint" | "sans_plan";

export interface Vault {
  id: number;
  name: string;
  icon: string;
  color: string;
  target_amount: number;
  target_date: string | null;
  monthly_target: number;
  start_date: string;
  archived: boolean;
  current: number;
  progress: number;
  expected_now: number;
  status: VaultStatus;
  pace: number;
  estimated_date: string | null;
  required_monthly: number | null;
  by_pocket: Record<string, number>;
}

export interface Allocation {
  id: number;
  vault_id: number;
  pocket_id: number;
  amount: number;
  date: string;
  note: string;
}

export interface Envelope {
  category_id: number;
  amount: number;
  spent: number;
  remaining: number;
  ratio: number;
  level: "ok" | "warning" | "over";
}

export interface Budget {
  month: string;
  envelopes: Envelope[];
  total_allocated: number;
  total_spent: number;
  unbudgeted_spent: number;
}

export interface MonthSummary {
  month: string;
  income: number;
  expense: number;
  net: number;
  savings_rate: number;
}

export interface Health extends MonthSummary {
  score: number;
  health: "vert" | "orange" | "rouge";
  breakdown: { epargne: number; budget: number; coffres: number };
  envelopes_over: number;
  vaults: { vault_id: number; name: string; current: number; progress: number; status: VaultStatus }[];
}

export interface Dashboard {
  today: string;
  net_worth: number;
  allocated: number;
  by_kind: Partial<Record<PocketKind, number>>;
  pockets: Pocket[];
  month: MonthSummary;
  previous_month: MonthSummary;
  budget_alerts: Envelope[];
  health: Health;
}

export interface Scenario {
  key: string;
  label: string;
  expense_factor: number;
  monthly_income: number;
  monthly_expense: number;
  monthly_saving: number;
  net_worth: Record<"1" | "3" | "6" | "12", number>;
  vaults: { vault_id: number; monthly: number; date: string | null; months: number | null }[];
}

export interface Projections {
  today: string;
  net_worth: number;
  averages: { income: number; expense: number; months: number; basis: string };
  scenarios: Scenario[];
}

export interface Snapshot {
  month: string;
  income: number;
  expense: number;
  net: number;
  net_worth: number;
  score: number;
  health: "vert" | "orange" | "rouge";
  details: {
    savings_rate: number;
    breakdown: { epargne: number; budget: number; coffres: number };
    envelopes_over: number;
    top_categories: { category_id: number | null; amount: number }[];
  };
}

// ---------------------------------------------------------------- client
const TOKEN_KEY = "coffre.token";
export const getToken = () => localStorage.getItem(TOKEN_KEY) ?? "";
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body = init.body;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`/api${path}`, { ...init, headers, body });
  if (res.status === 401) {
    window.dispatchEvent(new Event("coffre:unauthorized"));
    throw new ApiError(401, "Non autorisé");
  }
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const data = await res.json();
      msg = typeof data.detail === "string" ? data.detail : data.detail?.[0]?.msg ?? msg;
    } catch {
      /* corps non JSON */
    }
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

/** Toute écriture déclenche ce signal : les écrans rechargent leurs données. */
export function notifyChange() {
  window.dispatchEvent(new Event("coffre:changed"));
}

export async function mutate<T = unknown>(path: string, method: string, json?: unknown): Promise<T> {
  const out = await api<T>(path, { method, json });
  notifyChange();
  return out;
}

export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!path) return;
    setLoading(true);
    api<T>(path)
      .then((d) => {
        setData(d);
        setError(undefined);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [path]);

  useEffect(() => {
    load();
    window.addEventListener("coffre:changed", load);
    return () => window.removeEventListener("coffre:changed", load);
  }, [load]);

  return { data, error, loading, reload: load };
}

/** Données de référence partagées (poches et catégories). */
export function useRefs() {
  const pockets = useApi<Pocket[]>("/pockets");
  const categories = useApi<Category[]>("/categories");
  return {
    pockets: pockets.data ?? [],
    categories: categories.data ?? [],
    pocketById: (id: number | null | undefined) => pockets.data?.find((p) => p.id === id),
    categoryById: (id: number | null | undefined) => categories.data?.find((c) => c.id === id),
    ready: !!pockets.data && !!categories.data,
  };
}
