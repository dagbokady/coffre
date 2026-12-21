import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApi, useRefs, type Transaction, type TransactionPage } from "../api";
import { Icon, IconBadge } from "../components/Icon";
import { TransactionForm } from "../components/TransactionForm";
import { Donut, Empty, PageHeader, rise, useToast } from "../components/ui";
import { currentMonth, dayHeader, monthBounds, monthLabel, pct, shiftMonth } from "../format";
import { useMoney } from "../privacy";

const PAGE = 60;

export default function Transactions() {
  const { fcfa, short, hidden } = useMoney();
  const [params, setParams] = useSearchParams();
  const { pockets, pocketById, categoryById } = useRefs();
  const [month, setMonth] = useState(currentMonth());
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const toast = useToast();

  const pocket = params.get("pocket") ?? "";
  const category = params.get("category") ?? "";
  const [start, end] = monthBounds(month);

  const qs = new URLSearchParams({ limit: String(limit), start, end });
  if (pocket) qs.set("pocket_id", pocket);
  if (category) qs.set("category_id", category);
  const { data, loading } = useApi<TransactionPage>(`/transactions?${qs}`);
  // Le graphique ne compte que les dépenses (jamais les transferts) : c'est fait côté serveur.
  const stats = useApi<{ total: number; by_category: { category_id: number | null; amount: number }[] }>(`/stats/spending?start=${start}&end=${end}`);

  const setFilter = (key: string, value: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };

  // Changement de mois : retour en haut, catégorie oubliée (elle dépend du mois), poche conservée.
  function goMonth(delta: number) {
    setMonth(shiftMonth(month, delta));
    setLimit(PAGE);
    if (category) setFilter("category", "");
  }
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [month]);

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
    return { key: r.category_id ?? "none", value: r.amount, color: c?.color ?? "#555", label: c?.name ?? "Sans catégorie", icon: c?.icon ?? "other", id: r.category_id };
  });
  const filtered = !!(pocket || category);

  return (
    <>
      <PageHeader title="Transactions" />

      <div className="month-nav">
        <button className="icon-btn" onClick={() => goMonth(-1)} aria-label="Mois précédent">
          <Icon name="ui-back" size={18} />
        </button>
        <b>{monthLabel(month)}</b>
        <button className="icon-btn" onClick={() => goMonth(1)} disabled={month >= currentMonth()} aria-label="Mois suivant">
          <Icon name="ui-next" size={18} />
        </button>
      </div>

      {slices.length > 0 && (
        <div className="card chart-card rise" style={rise(0)}>
          <Donut
            slices={slices}
            active={category ? Number(category) : undefined}
            center={
              <>
                <small className="caps muted">Dépensé</small>
                <b>{short(stats.data!.total)}</b>
              </>
            }
          />
          <ul className="legend">
            {slices.slice(0, 6).map((s) => (
              <li key={s.key}>
                <button
                  className={`legend-btn ${category && String(s.id) === category ? "active" : ""}`}
                  onClick={() => s.id && setFilter("category", String(s.id) === category ? "" : String(s.id))}
                  aria-pressed={!!category && String(s.id) === category}
                >
                  <i className="dot" style={{ background: s.color }} />
                  <span className="legend-icon">
                    <Icon name={s.icon} size={17} />
                  </span>
                  <span className="legend-label">{s.label}</span>
                  <span className="muted small">{pct(s.value / stats.data!.total)}</span>
                  <b>{short(s.value)}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pockets.length > 1 && (
        <div className="filter-row rise" style={rise(1)} aria-label="Filtrer par poche">
          <button className={`chip ${!pocket ? "active" : ""}`} onClick={() => setFilter("pocket", "")}>
            Toutes
          </button>
          {pockets.map((p) => (
            <button key={p.id} className={`chip ${String(p.id) === pocket ? "active" : ""}`} onClick={() => setFilter("pocket", String(p.id) === pocket ? "" : String(p.id))}>
              {p.name}
            </button>
          ))}
        </div>
      )}
      {category && (
        <button className="chip active filter-clear" onClick={() => setFilter("category", "")} aria-label="Retirer le filtre de catégorie">
          {categoryById(Number(category))?.name ?? "Catégorie"} <Icon name="ui-close" size={14} />
        </button>
      )}

      {data && data.items.length === 0 &&
        (filtered ? (
          <Empty icon="receipt" title="Aucun résultat">
            Aucune transaction ne correspond à ces filtres en {monthLabel(month).toLowerCase()}.
            <br />
            <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Retirer les filtres
            </button>
          </Empty>
        ) : (
          <Empty icon="receipt" title={`Aucun mouvement en ${monthLabel(month).toLowerCase()}`}>
            Touche le bouton + pour enregistrer une dépense ou une entrée.
          </Empty>
        ))}

      <div className={`tx-list ${loading ? "is-loading" : ""}`} aria-busy={loading}>
        {groups.map(([day, items], gi) => {
          const label = dayHeader(day);
          const recent = label === "Aujourd'hui" || label === "Hier";
          return (
            <section key={day} className="day-group rise" style={rise(Math.min(gi + 2, 8))}>
              <h3 className={`day-head ${recent ? "" : "past"}`}>
                <span>{label}</span>
                <small>
                  {items.length} opération{items.length > 1 ? "s" : ""}
                </small>
              </h3>
              <div className="card list">
                {items.map((t) => {
                  const c = categoryById(t.category_id);
                  const p = pocketById(t.pocket_id);
                  const to = pocketById(t.to_pocket_id);
                  const isTransfer = t.type === "transfer";
                  const sign = hidden ? "" : t.type === "income" ? "+ " : t.type === "expense" ? "− " : "";
                  return (
                    <button key={t.id} className="row tx-row" onClick={() => setEditing(t)}>
                      <IconBadge name={isTransfer ? "transfer" : c?.icon ?? (t.type === "income" ? "plus" : "minus")} color={isTransfer ? undefined : c?.color} size={40} iconSize={20} />
                      <span className="row-main">
                        <b>{t.label || (isTransfer ? "Transfert" : c?.name ?? (t.type === "income" ? "Entrée" : "Dépense"))}</b>
                        <small>{isTransfer ? `${p?.name ?? "?"} → ${to?.name ?? "?"}` : `${t.label && c ? `${c.name} · ` : ""}${p?.name ?? ""}`}</small>
                      </span>
                      <span className={`row-amount ${t.type === "income" ? "good" : t.type === "expense" ? "bad" : "muted"}`}>
                        {sign}
                        {fcfa(t.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {data && data.total > data.items.length && (
        <button className="btn ghost wide" onClick={() => setLimit(limit + PAGE)} disabled={loading}>
          {loading ? "Chargement…" : `Voir plus (${data.total - data.items.length})`}
        </button>
      )}

      <TransactionForm open={!!editing} editing={editing} onClose={() => setEditing(null)} onSaved={toast.ok} />
      {toast.node}
    </>
  );
}
