import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getToken, mutate, setToken, useApi, type Category, type Health, type Pocket, type PocketKind, type Snapshot } from "../api";
import { CATEGORY_ICONS, Icon, IconBadge, resolveIcon } from "../components/Icon";
import { ErrorState, PageSkeleton, AmountField, Chips, CountUp, PageHeader, rise, Segmented, Sheet, useToast } from "../components/ui";
import { currentMonth, fcfa, initials, monthLabel, parseAmount, POCKET_KINDS, short } from "../format";
import { useMoney } from "../privacy";

const COLORS = ["#4f7cff", "#ff7a00", "#3ecf8e", "#e8b84a", "#9b7bef", "#ef5bb0", "#5bc8ef", "#8a8f98"];

function PocketForm({ open, onClose, pocket, onDone }: { open: boolean; onClose: () => void; pocket?: Pocket | null; onDone: (m: string) => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<PocketKind>("mobile_money");
  const [color, setColor] = useState(COLORS[0]);
  const [balance, setBalance] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setName(pocket?.name ?? "");
    setKind(pocket?.kind ?? "mobile_money");
    setColor(pocket?.color ?? COLORS[0]);
    setBalance(pocket ? String(pocket.balance) : "");
  }, [open, pocket]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const negative = balance.trim().startsWith("-");
    const b = balance.trim() ? parseAmount(balance.replace("-", "")) : 0;
    if (!name.trim()) return setError("Donne un nom à la poche");
    if (!Number.isFinite(b)) return setError("Solde invalide");
    const signedB = negative ? -b : b;
    try {
      if (pocket) {
        await mutate(`/pockets/${pocket.id}`, "PATCH", { name: name.trim(), kind, color });
        if (signedB !== pocket.balance) await mutate(`/pockets/${pocket.id}/adjust?actual_balance=${signedB}`, "POST");
        onDone("Poche mise à jour");
      } else {
        await mutate("/pockets", "POST", { name: name.trim(), kind, color, initial_balance: signedB });
        onDone(`Poche « ${name.trim()} » créée`);
      }
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function archive() {
    if (!pocket || !confirm(`Retirer la poche « ${pocket.name} » ? Son historique est conservé.`)) return;
    await mutate(`/pockets/${pocket.id}`, "DELETE");
    onDone("Poche retirée");
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={pocket ? "Modifier la poche" : "Nouvelle poche"}>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label>Nom</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Orange Money, Cash, SGCI…" autoFocus={!pocket} maxLength={80} />
        </div>
        <div className="field">
          <label>Type</label>
          <Chips value={kind} onChange={setKind} options={(Object.keys(POCKET_KINDS) as PocketKind[]).map((k) => ({ value: k, label: <span className="chip-icon"><Icon name={POCKET_KINDS[k].icon} size={18} />{POCKET_KINDS[k].label}</span> }))} />
        </div>
        <div className="picker">
          {COLORS.map((c) => (
            <button type="button" key={c} className={`swatch ${c === color ? "active" : ""}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />
          ))}
        </div>
        <div className="field">
          <label>{pocket ? "Solde réel actuel" : "Solde actuel"}</label>
          <AmountField value={balance} onChange={setBalance} allowNegative />
          {pocket && <small className="muted">Si le solde a dérivé, l'app crée une transaction d'ajustement.</small>}
        </div>
        {error && <div className="callout bad">{error}</div>}
        <button className="btn primary big">{pocket ? "Enregistrer" : "Créer la poche"}</button>
        {pocket && (
          <button type="button" className="btn danger-ghost" onClick={archive}>
            Retirer cette poche
          </button>
        )}
      </form>
    </Sheet>
  );
}

function CategoryForm({ open, onClose, category, onDone }: { open: boolean; onClose: () => void; category?: Category | null; onDone: (m: string) => void }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("other");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [color, setColor] = useState(COLORS[0]);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? "");
    setIcon(resolveIcon(category?.icon));
    setKind(category?.kind ?? "expense");
    setColor(category?.color ?? COLORS[0]);
  }, [open, category]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const body = { name: name.trim(), icon, kind, color };
    if (category) await mutate(`/categories/${category.id}`, "PATCH", body);
    else await mutate("/categories", "POST", body);
    onDone(category ? "Catégorie modifiée" : "Catégorie ajoutée");
    onClose();
  }

  async function remove() {
    if (!category || !confirm(`Supprimer « ${category.name} » ? Si elle a déjà servi, elle est seulement masquée.`)) return;
    await mutate(`/categories/${category.id}`, "DELETE");
    onDone("Catégorie supprimée");
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={category ? "Modifier la catégorie" : "Nouvelle catégorie"}>
      <form className="form" onSubmit={submit}>
        <Segmented value={kind} onChange={setKind} options={[{ value: "expense", label: "Dépense" }, { value: "income", label: "Entrée" }]} />
        <div className="field">
          <label>Nom</label>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={!category} maxLength={60} />
        </div>
        <div className="field">
          <label>Icône</label>
          <div className="picker">
            {CATEGORY_ICONS.map((i) => (
              <button type="button" key={i} className={i === icon ? "active" : ""} onClick={() => setIcon(i)} aria-label={i}>
                <Icon name={i} size={24} />
              </button>
            ))}
          </div>
        </div>
        <div className="picker">
          {COLORS.map((c) => (
            <button type="button" key={c} className={`swatch ${c === color ? "active" : ""}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />
          ))}
        </div>
        <button className="btn primary big">Enregistrer</button>
        {category && (
          <button type="button" className="btn danger-ghost" onClick={remove}>
            Supprimer
          </button>
        )}
      </form>
    </Sheet>
  );
}

const HEALTH_LABEL: Record<string, { label: string; tone: string }> = {
  vert: { label: "Bonne santé", tone: "good" },
  orange: { label: "À surveiller", tone: "warn" },
  rouge: { label: "En difficulté", tone: "bad" },
};

/** Carte focale du mois en cours : le score de santé financière. */
function HealthFocus({ h }: { h: Health }) {
  const { short } = useMoney();
  const st = HEALTH_LABEL[h.health] ?? HEALTH_LABEL.orange;
  return (
    <section className="focus-card rise" style={rise(0)} aria-label="Santé financière du mois">
      <div className="focus-top">
        <div className="focus-label">Santé · {monthLabel(currentMonth())}</div>
        <span className={`focus-pill ${st.tone}`}>{st.label}</span>
      </div>
      <div className="focus-amount">
        <CountUp value={h.score} />
        <span className="focus-currency">/ 100</span>
      </div>
      <div className="focus-bar" aria-hidden>
        <i style={{ width: `${h.score}%` }} />
      </div>
      <div className="focus-foot three">
        <div>
          <span className="focus-key">Entrées</span>
          <b>{short(h.income)}</b>
        </div>
        <div>
          <span className="focus-key">Dépenses</span>
          <b>{short(h.expense)}</b>
        </div>
        <div>
          <span className="focus-key">Épargne</span>
          <b>{short(h.net)}</b>
        </div>
      </div>
      {h.breakdown && (
        <div className="focus-note">
          Épargne {h.breakdown.epargne}/60 · Budget {h.breakdown.budget}/20 · Coffres {h.breakdown.coffres}/20
        </div>
      )}
    </section>
  );
}

async function download(path: string, filename: string) {
  const res = await fetch(`/api${path}`, { headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : {} });
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Profile() {
  const { fcfa, short } = useMoney();
  const { hash } = useLocation();
  const pockets = useApi<Pocket[]>("/pockets");
  const categories = useApi<Category[]>("/categories");
  const snapshots = useApi<Snapshot[]>("/snapshots");
  const current = useApi<Health>(`/summary/${currentMonth()}`);
  const health = useApi<{ auth: boolean }>("/health");
  const [pocketEdit, setPocketEdit] = useState<Pocket | null | undefined>(undefined);
  const [catEdit, setCatEdit] = useState<Category | null | undefined>(undefined);
  const [catKind, setCatKind] = useState<"expense" | "income">("expense");
  const toast = useToast();

  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" }), 100);
  }, [hash]);

  return (
    <>
      <PageHeader title="Profil" back="/" />

      {!pockets.data && pockets.error && <ErrorState message={pockets.error} onRetry={() => (pockets.reload(), current.reload(), snapshots.reload(), categories.reload())} />}
      {!pockets.data && !pockets.error && <PageSkeleton />}
      {current.data && <HealthFocus h={current.data} />}

      {!!snapshots.data?.length && (
        <section className="rise" style={rise(1)}>
          <h2>Mois précédents</h2>
          <div className="card list">
            {snapshots.data.map((s) => {
              const st = HEALTH_LABEL[s.health] ?? HEALTH_LABEL.orange;
              return (
                <div className="row" key={s.month}>
                  <span className={`score-mark ${st.tone}`}>{s.score}</span>
                  <span className="row-main">
                    <b>{monthLabel(s.month)}</b>
                    <small>
                      Épargne {short(s.net)} · patrimoine {short(s.net_worth)}
                    </small>
                  </span>
                  <span className={`badge ${st.tone === "warn" ? "muted" : st.tone}`}>{st.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <p className="muted small rise" style={{ ...rise(2), marginTop: 12 }}>
        Score : 60 pts pour le taux d'épargne (plein à 30 %), 20 pts pour les enveloppes respectées, 20 pts pour les coffres dans les temps.
      </p>

      <section id="poches" className="rise" style={rise(3)}>
        <div className="section-head">
          <h2>Poches</h2>
          <button className="link-btn" onClick={() => setPocketEdit(null)}>
            + Ajouter
          </button>
        </div>
        <div className="card list">
          {pockets.data?.length === 0 && <p className="muted small pad">Aucune poche. Ajoute ton cash, ton Orange Money, ton compte bancaire…</p>}
          {pockets.data?.map((p) => (
            <button className="row" key={p.id} onClick={() => setPocketEdit(p)} style={{ "--pc": p.color } as React.CSSProperties}>
              <span className="mark">{initials(p.name)}</span>
              <span className="row-main">
                <b>{p.name}</b>
                <small className="muted">{POCKET_KINDS[p.kind].label}</small>
              </span>
              <span className="row-amount">{fcfa(p.balance)}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2>Catégories</h2>
          <button className="link-btn" onClick={() => setCatEdit(null)}>
            + Ajouter
          </button>
        </div>
        <Segmented value={catKind} onChange={setCatKind} options={[{ value: "expense", label: "Dépenses" }, { value: "income", label: "Entrées" }]} />
        <div className="chips" style={{ marginTop: 10 }}>
          {categories.data
            ?.filter((c) => c.kind === catKind)
            .map((c) => (
              <button key={c.id} className="chip" style={{ borderColor: `${c.color}88` }} onClick={() => setCatEdit(c)}>
                <span className="chip-icon">
                  <Icon name={c.icon} size={18} />
                  {c.name}
                </span>
              </button>
            ))}
        </div>
      </section>

      <section>
        <h2>Export</h2>
        <div className="row-btns">
          <button className="btn ghost" onClick={() => download("/export/transactions.csv", "coffre-transactions.csv")}>
            Transactions (CSV)
          </button>
          <button className="btn ghost" onClick={() => download("/export.json", "coffre-sauvegarde.json")}>
            Sauvegarde complète (JSON)
          </button>
        </div>
      </section>

      {health.data?.auth && (
        <section>
          <button
            className="btn danger-ghost wide"
            onClick={() => {
              setToken("");
              location.reload();
            }}
          >
            Verrouiller l'app
          </button>
        </section>
      )}

      <PocketForm open={pocketEdit !== undefined} pocket={pocketEdit} onClose={() => setPocketEdit(undefined)} onDone={toast.ok} />
      <CategoryForm open={catEdit !== undefined} category={catEdit} onClose={() => setCatEdit(undefined)} onDone={toast.ok} />
      {toast.node}
    </>
  );
}
