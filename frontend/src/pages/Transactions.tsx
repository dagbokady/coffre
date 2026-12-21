import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { mutate, useApi, useRefs, type Category, type Pocket, type Transaction, type TransactionPage, type TxType } from "../api";
import { Icon } from "../components/Icon";
import { TransactionForm } from "../components/TransactionForm";
import { Donut, Empty, ErrorState, EyeToggle, PageSkeleton, Sheet, rise, useToast } from "../components/ui";
import { currentMonth, dateLabel, dayHeader, monthBounds, monthLabel, pct, shiftMonth } from "../format";
import { useMoney } from "../privacy";

const PAGE = 60;
/** Catégories montrées dans le résumé avant « Autres ». */
const TOP = 4;

const TYPES: { value: TxType | ""; label: string }[] = [
  { value: "", label: "Toutes" },
  { value: "expense", label: "Dépenses" },
  { value: "income", label: "Entrées" },
  { value: "transfer", label: "Transferts" },
];
const TYPE_LABEL: Record<TxType, string> = { expense: "Dépense", income: "Entrée", transfer: "Transfert" };

/** Version pastel d'une couleur (mélange avec du blanc), pour un anneau doux. */
function soften(hex: string, k = 0.25) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const mix = (c: number) => Math.round(c + (255 - c) * k);
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

/** Nom affiché d'une opération : son libellé, sinon sa catégorie, sinon son type. */
function txTitle(t: Transaction, c?: Category) {
  return t.label || (t.type === "transfer" ? "Transfert" : c?.name ?? TYPE_LABEL[t.type]);
}

type Slice = { key: string | number; id: number | null; value: number; color: string; label: string; icon: string };

export default function Transactions() {
  const { fcfa, short, hidden } = useMoney();
  const [params, setParams] = useSearchParams();
  const { pockets, categories, pocketById, categoryById } = useRefs();
  const [month, setMonth] = useState(currentMonth());
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const pocket = params.get("pocket") ?? "";
  const category = params.get("category") ?? "";
  const type = (params.get("type") ?? "") as TxType | "";
  const [start, end] = monthBounds(month);
  const searching = q.length > 0;

  // Recherche : on attend une courte pause de frappe avant d'interroger le serveur.
  useEffect(() => {
    const id = setTimeout(() => setQ(query.trim()), 250);
    return () => clearTimeout(id);
  }, [query]);
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  // La recherche porte sur tout l'historique ; sinon on reste sur le mois choisi.
  const qs = new URLSearchParams({ limit: String(limit) });
  if (searching) qs.set("q", q);
  else {
    qs.set("start", start);
    qs.set("end", end);
  }
  if (pocket) qs.set("pocket_id", pocket);
  if (category) qs.set("category_id", category);
  if (type) qs.set("type", type);
  const list = useApi<TransactionPage>(`/transactions?${qs}`);
  // Le résumé ne compte que les dépenses (jamais les transferts) : c'est fait côté serveur.
  const stats = useApi<{ total: number; by_category: { category_id: number | null; amount: number }[] }>(`/stats/spending?start=${start}&end=${end}`);

  const setFilter = (key: string, value: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
    setLimit(PAGE);
  };
  const clearFilters = () => {
    setParams(new URLSearchParams(), { replace: true });
    setLimit(PAGE);
  };

  // Changement de mois : retour en haut, catégorie oubliée (elle dépend du mois), poche conservée.
  function goMonth(delta: number) {
    setMonth(shiftMonth(month, delta));
    setLimit(PAGE);
    setLegendOpen(false);
    if (category) setFilter("category", "");
  }
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [month]);

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
    setQ("");
  }

  const groups = useMemo(() => {
    const out: [string, Transaction[]][] = [];
    for (const t of list.data?.items ?? []) {
      const last = out[out.length - 1];
      if (last && last[0] === t.date) last[1].push(t);
      else out.push([t.date, [t]]);
    }
    return out;
  }, [list.data]);

  // Résumé : les plus grosses catégories, le reste regroupé dans « Autres ».
  const total = stats.data?.total ?? 0;
  const all: Slice[] = (stats.data?.by_category ?? []).map((r) => {
    const c = categoryById(r.category_id);
    return { key: r.category_id ?? "none", id: r.category_id, value: r.amount, color: soften(c?.color ?? "#9a9a9a"), label: c?.name ?? "Sans catégorie", icon: c?.icon ?? "other" };
  });
  const rest = all.slice(TOP + 1);
  const slices: Slice[] =
    rest.length > 0
      ? [...all.slice(0, TOP), { key: "others", id: null, value: all.slice(TOP).reduce((s, x) => s + x.value, 0), color: "#d9d6d2", label: `Autres (${all.length - TOP})`, icon: "other" }]
      : all;
  const legend = legendOpen ? all : slices;

  const advancedCount = (category ? 1 : 0) + (type ? 1 : 0);
  const filtered = !!(pocket || category || type);
  const firstLoad = !list.data && list.loading;

  return (
    <>
      {/* En-tête compact : titre, recherche, masquage */}
      <header className="page-header tx-header">
        <h1>Transactions</h1>
        <div className="spacer" />
        <button className={`icon-btn ${searchOpen ? "on" : ""}`} onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))} aria-label="Rechercher une opération" aria-expanded={searchOpen}>
          <Icon name="ui-search" size={20} />
        </button>
        <EyeToggle />
      </header>

      {searchOpen && (
        <div className="search-bar">
          <Icon name="ui-search" size={18} />
          <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Garba, loyer, salaire…" aria-label="Rechercher dans toutes les opérations" enterKeyHint="search" />
          <button className="search-cancel" onClick={closeSearch}>
            Annuler
          </button>
        </div>
      )}

      {!searching && (
        <>
          {/* Sélecteur de mois */}
          <div className="month-switch">
            <button className="icon-btn" onClick={() => goMonth(-1)} aria-label="Mois précédent">
              <Icon name="ui-back" size={18} />
            </button>
            <b key={month} className="month-switch-label">
              {monthLabel(month)}
            </b>
            <button className="icon-btn" onClick={() => goMonth(1)} disabled={month >= currentMonth()} aria-label="Mois suivant">
              <Icon name="ui-next" size={18} />
            </button>
          </div>

          {/* Résumé des dépenses */}
          {stats.data && total > 0 && (
            <section className="card spend-card rise" style={rise(0)} aria-label="Résumé des dépenses">
              <div className="spend-top">
                <div className="spend-text">
                  <span className="spend-label">Dépensé en {monthLabel(month).split(" ")[0].toLowerCase()}</span>
                  <b className="spend-total">{fcfa(total)}</b>
                  <small>
                    {all.length} catégorie{all.length > 1 ? "s" : ""}
                    {category ? " · touche pour tout revoir" : " · touche pour filtrer"}
                  </small>
                </div>
                <Donut slices={slices} size={92} active={category ? Number(category) : undefined} />
              </div>
              <ul className="spend-legend">
                {legend.map((s) => {
                  const on = !!category && String(s.id) === category;
                  const clickable = s.key !== "others" && s.id !== null;
                  return (
                    <li key={s.key}>
                      <button
                        className={`spend-row ${on ? "active" : ""} ${category && !on ? "dim" : ""}`}
                        onClick={() => (clickable ? setFilter("category", on ? "" : String(s.id)) : setLegendOpen(true))}
                        aria-pressed={clickable ? on : undefined}
                      >
                        <i className="dot" style={{ background: s.color }} />
                        <span className="spend-name">{s.label}</span>
                        <span className="spend-pct">{pct(s.value / total)}</span>
                        <b className="spend-amount">{short(s.value)}</b>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {legendOpen && rest.length > 0 && (
                <button className="link-btn spend-more" onClick={() => setLegendOpen(false)}>
                  Réduire
                </button>
              )}
            </section>
          )}
        </>
      )}

      {/* Filtres : bouton avancé + poches en une ligne défilante */}
      <div className="filter-bar">
        <button className={`filter-btn ${advancedCount ? "on" : ""}`} onClick={() => setFiltersOpen(true)} aria-label="Filtres avancés">
          <Icon name="ui-filter" size={18} />
          {advancedCount > 0 && <span className="filter-count">{advancedCount}</span>}
        </button>
        {pockets.length > 1 && (
          <div className="filter-row" aria-label="Filtrer par compte">
            <button className={`chip ${!pocket ? "active" : ""}`} onClick={() => setFilter("pocket", "")} aria-pressed={!pocket}>
              Toutes
            </button>
            {pockets.map((p) => (
              <button key={p.id} className={`chip ${String(p.id) === pocket ? "active" : ""}`} onClick={() => setFilter("pocket", String(p.id) === pocket ? "" : String(p.id))} aria-pressed={String(p.id) === pocket}>
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filtres actifs, retirables d'un geste */}
      {(category || type) && (
        <div className="active-filters">
          {type && (
            <button className="chip active" onClick={() => setFilter("type", "")} aria-label="Retirer le filtre de type">
              {TYPES.find((t) => t.value === type)?.label} <Icon name="ui-close" size={14} />
            </button>
          )}
          {category && (
            <button className="chip active" onClick={() => setFilter("category", "")} aria-label="Retirer le filtre de catégorie">
              {categoryById(Number(category))?.name ?? "Catégorie"} <Icon name="ui-close" size={14} />
            </button>
          )}
        </div>
      )}

      {searching && list.data && (
        <p className="search-count">
          {list.data.total} résultat{list.data.total > 1 ? "s" : ""} pour « {q} »
        </p>
      )}

      {/* États : erreur, chargement, vide */}
      {list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : firstLoad ? (
        <PageSkeleton hero={false} rows={5} />
      ) : (
        list.data &&
        list.data.items.length === 0 &&
        (searching ? (
          <Empty icon="search" title="Aucune opération trouvée">
            Rien ne correspond à « {q} ». Essaie un autre mot, ou vérifie l'orthographe.
          </Empty>
        ) : filtered ? (
          <Empty icon="receipt" title="Aucun résultat">
            Aucune opération ne correspond à ces filtres en {monthLabel(month).toLowerCase()}.
            <br />
            <button className="btn ghost" onClick={clearFilters}>
              Retirer les filtres
            </button>
          </Empty>
        ) : (
          <Empty icon="receipt" title={`Aucun mouvement en ${monthLabel(month).toLowerCase()}`}>
            Tes dépenses, entrées et transferts du mois apparaîtront ici.
            <br />
            <button className="btn primary" onClick={() => window.dispatchEvent(new CustomEvent("coffre:add", { detail: "expense" }))}>
              Ajouter une opération
            </button>
          </Empty>
        ))
      )}

      {/* Liste groupée par jour */}
      <div className={`tx-list ${list.loading && list.data ? "is-loading" : ""}`} aria-busy={list.loading}>
        {groups.map(([day, items], gi) => {
          const label = searching ? dateLabel(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : dayHeader(day);
          return (
            <section key={day} className="day-group rise" style={rise(Math.min(gi + 1, 8))}>
              <h3 className="day-head">
                <span>{label}</span>
                <small>
                  {items.length} opération{items.length > 1 ? "s" : ""}
                </small>
              </h3>
              <div className="card list">
                {items.map((t) => (
                  <TxRow key={t.id} t={t} c={categoryById(t.category_id)} p={pocketById(t.pocket_id)} to={pocketById(t.to_pocket_id)} fcfa={fcfa} hidden={hidden} onOpen={() => setSelected(t)} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {list.data && list.data.total > list.data.items.length && (
        <button className="btn ghost wide" onClick={() => setLimit(limit + PAGE)} disabled={list.loading}>
          {list.loading ? "Chargement…" : `Voir plus (${list.data.total - list.data.items.length})`}
        </button>
      )}

      {/* Filtres avancés */}
      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtres">
        <div className="filter-sheet">
          <h3>Type d'opération</h3>
          <div className="chips">
            {TYPES.map((t) => (
              <button key={t.value} className={`chip ${type === t.value ? "active" : ""}`} onClick={() => setFilter("type", t.value)} aria-pressed={type === t.value}>
                {t.label}
              </button>
            ))}
          </div>
          <h3>Catégorie</h3>
          <div className="chips">
            <button className={`chip ${!category ? "active" : ""}`} onClick={() => setFilter("category", "")} aria-pressed={!category}>
              Toutes
            </button>
            {categories.map((c) => (
              <button key={c.id} className={`chip chip-icon ${String(c.id) === category ? "active" : ""}`} onClick={() => setFilter("category", String(c.id) === category ? "" : String(c.id))} aria-pressed={String(c.id) === category}>
                <Icon name={c.icon} size={18} />
                {c.name}
              </button>
            ))}
          </div>
          <p className="muted small">La période se choisit avec le sélecteur de mois, en haut de la page.</p>
          <div className="sheet-actions">
            <button className="btn ghost" onClick={clearFilters} disabled={!filtered}>
              Tout effacer
            </button>
            <button className="btn primary" onClick={() => setFiltersOpen(false)}>
              Afficher
            </button>
          </div>
        </div>
      </Sheet>

      {/* Fiche d'une opération */}
      <TxDetail
        t={selected}
        c={categoryById(selected?.category_id)}
        p={pocketById(selected?.pocket_id)}
        to={pocketById(selected?.to_pocket_id)}
        fcfa={fcfa}
        hidden={hidden}
        onClose={() => setSelected(null)}
        onEdit={() => {
          setEditing(selected);
          setSelected(null);
        }}
        onDeleted={() => {
          setSelected(null);
          toast.ok("Opération supprimée");
        }}
      />

      <TransactionForm open={!!editing} editing={editing} onClose={() => setEditing(null)} onSaved={toast.ok} />
      {toast.node}
    </>
  );
}

type RowProps = { t: Transaction; c?: Category; p?: Pocket; to?: Pocket; fcfa: (n: number) => string; hidden: boolean };

/** Une ligne : icône pastel de la catégorie, nom, « catégorie · compte », montant signé. */
function TxRow({ t, c, p, to, fcfa, hidden, onOpen }: RowProps & { onOpen: () => void }) {
  const isTransfer = t.type === "transfer";
  const sign = hidden ? "" : t.type === "income" ? "+ " : t.type === "expense" ? "− " : "";
  const sub = isTransfer ? `${p?.name ?? "?"} → ${to?.name ?? "?"}` : [c?.name ?? "Sans catégorie", p?.name].filter(Boolean).join(" · ");
  return (
    <button className="row tx-row" onClick={onOpen}>
      <TxIcon t={t} c={c} />
      <span className="row-main">
        <b>{txTitle(t, c)}</b>
        <small>{sub}</small>
      </span>
      <span className={`row-amount ${t.type}`}>
        <span>
          {sign}
          {fcfa(t.amount).replace(/\s*FCFA$/, "")}
        </span>
        {!hidden && <small>FCFA</small>}
      </span>
    </button>
  );
}

function TxIcon({ t, c, size = 44 }: { t: Transaction; c?: Category; size?: number }) {
  const isTransfer = t.type === "transfer";
  const color = isTransfer ? "#6a4fd6" : c?.color ?? (t.type === "income" ? "#1aa64b" : "#8a8a8a");
  return (
    <span className="tx-icon" style={{ "--cc": color, width: size, height: size } as React.CSSProperties}>
      <Icon name={isTransfer ? "ui-swap" : c?.icon ?? (t.type === "income" ? "ui-in" : "ui-out")} size={Math.round(size * 0.5)} />
    </span>
  );
}

/** Feuille de détail : tout ce que l'on sait de l'opération, puis modifier / supprimer. */
function TxDetail({ t, c, p, to, fcfa, hidden, onClose, onEdit, onDeleted }: Omit<RowProps, "t"> & { t: Transaction | null; onClose: () => void; onEdit: () => void; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setConfirming(false);
    setError("");
  }, [t]);
  if (!t) return null;

  const isTransfer = t.type === "transfer";
  const sign = hidden ? "" : t.type === "income" ? "+ " : t.type === "expense" ? "− " : "";

  async function remove() {
    if (!t) return;
    setBusy(true);
    try {
      await mutate(`/transactions/${t.id}`, "DELETE");
      onDeleted();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open onClose={onClose} title={TYPE_LABEL[t.type]}>
      <div className="tx-detail">
        <TxIcon t={t} c={c} size={60} />
        <b className="tx-detail-name">{txTitle(t, c)}</b>
        <span className={`tx-detail-amount ${t.type}`}>
          {sign}
          {fcfa(t.amount)}
        </span>
      </div>
      <dl className="detail-list">
        <div>
          <dt>Date</dt>
          <dd>{dateLabel(t.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</dd>
        </div>
        {!isTransfer && (
          <div>
            <dt>Catégorie</dt>
            <dd>{c?.name ?? "Sans catégorie"}</dd>
          </div>
        )}
        {isTransfer ? (
          <>
            <div>
              <dt>Depuis</dt>
              <dd>{p?.name ?? "—"}</dd>
            </div>
            <div>
              <dt>Vers</dt>
              <dd>{to?.name ?? "—"}</dd>
            </div>
          </>
        ) : (
          <div>
            <dt>Compte</dt>
            <dd>{p?.name ?? "—"}</dd>
          </div>
        )}
      </dl>
      {error && <div className="callout bad">{error}</div>}
      {confirming ? (
        <div className="confirm-box">
          <b>Supprimer cette opération ?</b>
          <span>Elle disparaîtra de l'historique et le solde {isTransfer ? "des deux comptes" : `de ${p?.name ?? "ce compte"}`} sera recalculé. Cette action est définitive.</span>
          <div className="sheet-actions">
            <button className="btn ghost" onClick={() => setConfirming(false)} disabled={busy}>
              Annuler
            </button>
            <button className="btn danger" onClick={remove} disabled={busy}>
              {busy ? "Suppression…" : "Supprimer"}
            </button>
          </div>
        </div>
      ) : (
        <div className="sheet-actions">
          <button className="btn ghost danger-text" onClick={() => setConfirming(true)}>
            <Icon name="ui-trash" size={18} /> Supprimer
          </button>
          <button className="btn primary" onClick={onEdit}>
            <Icon name="ui-edit" size={18} /> Modifier
          </button>
        </div>
      )}
    </Sheet>
  );
}
