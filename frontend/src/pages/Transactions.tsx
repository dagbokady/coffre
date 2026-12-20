import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApi, useRefs, type Transaction, type TransactionPage } from "../api";
import { TransactionForm } from "../components/TransactionForm";
import { Donut, Empty, PageHeader, Segmented, useToast } from "../components/ui";
import { currentMonth, dayHeader, fcfa, monthBounds, monthLabel, pct, shiftMonth, short, weekBounds } from "../format";

type Period = "week" | "month" | "all";

export default function Transactions() {
  const [params, setParams] = useSearchParams();
  const { pockets, categories, pocketById, categoryById } = useRefs();
  const [period, setPeriod] = useState<Period>("month");
  const [month, setMonth] = useState(currentMonth());
  const [limit, setLimit] = useState(60);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const toast = useToast();

  const pocket = params.get("pocket") ?? "";
  const category = params.get("category") ?? "";
  const [start, end] = period === "week" ? weekBounds() : period === "month" ? monthBounds(month) : ["", ""];

  const qs = new URLSearchParams({ limit: String(limit) });
  if (pocket) qs.set("pocket_id", pocket);
  if (category) qs.set("category_id", category);
  if (start) qs.set("start", start);
  if (end) qs.set("end", end);
  const { data } = useApi<TransactionPage>(`/transactions?${qs}`);

  const statsStart = start || "2000-01-01";
  const statsEnd = end || "2999-12-31";
  const stats = useApi<{ total: number; by_category: { category_id: number | null; amount: number }[] }>(
    `/stats/spending?start=${statsStart}&end=${statsEnd}`,
  );

  const setFilter = (key: string, value: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };

  const groups = useMemo(() => {
    const out: [string, Transaction[]][] = [];
    for (const t of data?.items ?? []) {
      const last = out[out.length - 1];
      if (last && last[0] === t.date) last[1].push(t);
      else out.push([t.date, [t]]);
    }
    return out;
  }, [data]);

  const slices = (stats.data?.by_category ?? []).map((r) => {
    const c = categoryById(r.category_id);
    return { key: r.category_id ?? "none", value: r.amount, color: c?.color ?? "#555", label: c ? `${c.icon} ${c.name}` : "Sans catégorie", id: r.category_id };
  });
  const periodLabel = period === "week" ? "cette semaine" : period === "month" ? monthLabel(month).toLowerCase() : "depuis le début";

  return (
    <>
      <PageHeader title="Transactions" />

      <Segmented
        value={period}
        onChange={(p) => {
          setPeriod(p);
          setLimit(60);
        }}
        options={[
          { value: "week", label: "Semaine" },
          { value: "month", label: "Mois" },
          { value: "all", label: "Tout" },
        ]}
      />
      {period === "month" && (
        <div className="month-nav">
          <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mois précédent">
            ‹
          </button>
          <b>{monthLabel(month)}</b>
          <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= currentMonth()} aria-label="Mois suivant">
            ›
          </button>
        </div>
      )}

      {slices.length > 0 && (
        <div className="card chart-card">
          <Donut
            slices={slices}
            center={
              <>
                <small className="muted">Dépensé</small>
                <b>{short(stats.data!.total)}</b>
              </>
            }
          />
          <ul className="legend">
            {slices.slice(0, 6).map((s) => (
              <li key={s.key}>
                <button className={`legend-btn ${category && String(s.id) === category ? "active" : ""}`} onClick={() => s.id && setFilter("category", String(s.id) === category ? "" : String(s.id))}>
                  <i className="dot" style={{ background: s.color }} />
                  <span className="legend-label">{s.label}</span>
                  <span className="muted small">{pct(s.value / stats.data!.total)}</span>
                  <b>{short(s.value)}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="filters">
        <select value={pocket} onChange={(e) => setFilter("pocket", e.target.value)} aria-label="Filtrer par poche">
          <option value="">Toutes les poches</option>
          {pockets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select value={category} onChange={(e) => setFilter("category", e.target.value)} aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name} {c.kind === "income" ? "(entrée)" : ""}
            </option>
          ))}
        </select>
      </div>

      {data && data.items.length === 0 && (
        <Empty icon="🧾" title={`Rien ${periodLabel}`}>
          Touche le bouton + pour enregistrer une dépense ou une entrée.
        </Empty>
      )}

      {groups.map(([day, items]) => (
        <section key={day} className="day-group">
          <h3 className="day-head">{dayHeader(day)}</h3>
          <div className="card list">
            {items.map((t) => {
              const c = categoryById(t.category_id);
              const p = pocketById(t.pocket_id);
              const to = pocketById(t.to_pocket_id);
              const isTransfer = t.type === "transfer";
              return (
                <button key={t.id} className="row" onClick={() => setEditing(t)}>
                  <span className="row-icon" style={{ background: `${c?.color ?? "#8a8f98"}22` }}>
                    {isTransfer ? "⇄" : c?.icon ?? (t.type === "income" ? "＋" : "−")}
                  </span>
                  <span className="row-main">
                    <b>{t.label || (isTransfer ? "Transfert" : c?.name ?? (t.type === "income" ? "Entrée" : "Dépense"))}</b>
                    <small className="muted">
                      {isTransfer ? `${p?.name ?? "?"} → ${to?.name ?? "?"}` : `${t.label && c ? `${c.name} · ` : ""}${p?.name ?? ""}`}
                    </small>
                  </span>
                  <span className={`row-amount ${t.type === "income" ? "good" : t.type === "expense" ? "bad" : "muted"}`}>
                    {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
                    {fcfa(t.amount)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {data && data.total > data.items.length && (
        <button className="btn ghost wide" onClick={() => setLimit(limit + 60)}>
          Voir plus ({data.total - data.items.length})
        </button>
      )}

      <TransactionForm open={!!editing} editing={editing} onClose={() => setEditing(null)} onSaved={toast.ok} />
      {toast.node}
    </>
  );
}
