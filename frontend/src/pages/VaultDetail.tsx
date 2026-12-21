import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { mutate, useApi, useRefs, type Allocation, type Projections, type Vault } from "../api";
import { Icon } from "../components/Icon";
import { ErrorState, PageSkeleton, AmountField, Chips, CountUp, Empty, PageHeader, rise, Segmented, Sheet, useToast } from "../components/ui";
import { dateLabel, fcfa, initials, parseAmount, pct, VAULT_STATUS } from "../format";
import { VaultForm } from "./Vaults";
import { useMoney } from "../privacy";

function FundSheet({ open, onClose, vault, onDone }: { open: boolean; onClose: () => void; vault: Vault; onDone: (msg: string) => void }) {
  const { pockets } = useRefs();
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [pocketId, setPocketId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setNote("");
    setError("");
    setMode("add");
  }, [open]);

  const available = mode === "add" ? pockets.filter((p) => p.free > 0) : pockets.filter((p) => (vault.by_pocket[p.id] ?? 0) > 0);
  useEffect(() => {
    if (open && !available.some((p) => p.id === pocketId)) setPocketId(available[0]?.id ?? null);
  }, [open, mode, available, pocketId]);

  const max = (id: number | null) => {
    const p = pockets.find((x) => x.id === id);
    if (!p) return 0;
    return mode === "add" ? p.free : vault.by_pocket[p.id] ?? 0;
  };
  const remaining = Math.max(vault.target_amount - vault.current, 0);
  const suggestions = mode === "add" ? [vault.monthly_target, remaining].filter((x, i, a) => x > 0 && x <= max(pocketId) && a.indexOf(x) === i) : [];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = parseAmount(amount);
    if (!pocketId) return setError("Choisis une poche");
    if (!Number.isFinite(v) || v <= 0) return setError("Montant invalide");
    if (v > max(pocketId)) return setError(`Maximum : ${fcfa(max(pocketId))}`);
    try {
      await mutate(`/vaults/${vault.id}/allocations`, "POST", { pocket_id: pocketId, amount: mode === "add" ? v : -v, note });
      onDone(mode === "add" ? `${fcfa(v)} fléchés vers ${vault.name}` : `${fcfa(v)} libérés`);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={`Alimenter « ${vault.name} »`}>
      <form className="form" onSubmit={submit}>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "add", label: "Flécher" },
            { value: "remove", label: "Libérer" },
          ]}
        />
        <p className="muted small">
          {mode === "add"
            ? "L'argent reste dans ta poche : il est seulement réservé pour ce coffre."
            : "L'argent redevient libre dans sa poche (ex. pour payer l'achat de l'objectif)."}
        </p>
        {available.length === 0 ? (
          <div className="callout warn">{mode === "add" ? "Aucune poche n'a d'argent libre." : "Rien n'est fléché sur ce coffre."}</div>
        ) : (
          <>
            <div className="field">
              <label>{mode === "add" ? "Depuis la poche" : "Dans la poche"}</label>
              <Chips
                value={pocketId}
                onChange={setPocketId}
                options={available.map((p) => ({
                  value: p.id,
                  color: p.color,
                  label: (
                    <span className="chip-two">
                      <b>{p.name}</b>
                      <small>{fcfa(max(p.id))} {mode === "add" ? "libre" : "fléchés"}</small>
                    </span>
                  ),
                }))}
              />
            </div>
            <AmountField value={amount} onChange={setAmount} autoFocus />
            {suggestions.length > 0 && (
              <div className="chips">
                {suggestions.map((s) => (
                  <button type="button" key={s} className="chip" onClick={() => setAmount(String(s))}>
                    {s === vault.monthly_target ? "Mensualité" : "Tout le reste"} · {fcfa(s)}
                  </button>
                ))}
              </div>
            )}
            <div className="field">
              <label>Note (optionnel)</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />
            </div>
          </>
        )}
        {error && <div className="callout bad">{error}</div>}
        <button className="btn primary big" disabled={available.length === 0}>
          Valider
        </button>
      </form>
    </Sheet>
  );
}

export default function VaultDetail() {
  const { fcfa, hidden } = useMoney();
  const { id } = useParams();
  const nav = useNavigate();
  const { data: v, error, reload } = useApi<Vault>(`/vaults/${id}`);
  const { data: allocs } = useApi<Allocation[]>(`/vaults/${id}/allocations`);
  const { data: proj } = useApi<Projections>("/projections");
  const { pocketById } = useRefs();
  const [funding, setFunding] = useState(false);
  const [editing, setEditing] = useState(false);
  const toast = useToast();

  if (!v) {
    const missing = !!error && /introuvable|not found/i.test(error);
    return (
      <>
        <PageHeader title="Coffre" back="/coffres" />
        {missing ? (
          <Empty icon="search" title="Coffre introuvable">
            Il a peut-être été supprimé.
            <br />
            <button className="btn ghost" onClick={() => nav("/coffres")}>
              Voir mes coffres
            </button>
          </Empty>
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : (
          <PageSkeleton rows={3} />
        )}
      </>
    );
  }

  const st = VAULT_STATUS[v.status];
  const remaining = Math.max(v.target_amount - v.current, 0);

  async function remove() {
    if (!confirm(`Supprimer le coffre « ${v!.name} » ? L'argent fléché redevient libre (rien n'est perdu).`)) return;
    await mutate(`/vaults/${v!.id}`, "DELETE");
    nav("/coffres");
  }

  async function removeAlloc(a: Allocation) {
    if (!confirm("Annuler ce mouvement ?")) return;
    await mutate(`/allocations/${a.id}`, "DELETE");
  }

  return (
    <>
      <PageHeader
        title={
          <span className="title-icon" style={{ "--pc": v.color } as React.CSSProperties}>
            <span className="mark">
              <Icon name={v.icon} size={22} />
            </span>
            {v.name}
          </span>
        }
        back="/coffres"
        right={
          <button className="icon-btn" onClick={() => setEditing(true)} aria-label="Modifier">
            <Icon name="ui-edit" size={20} />
          </button>
        }
      />

      {/* Carte focale : la progression du coffre */}
      <section className="focus-card rise" style={rise(0)} aria-label="Progression">
        <div className="focus-top">
          <div className="focus-label">Déjà fléché · {pct(v.progress)}</div>
          <span className={`focus-pill ${st.tone === "good" ? "good" : st.tone === "bad" ? "bad" : ""}`}>{st.label}</span>
        </div>
        <div className="focus-amount">
          {hidden ? "••••••" : <CountUp value={v.current} />}
          <span className="focus-currency">FCFA</span>
        </div>
        <div className="focus-bar" aria-hidden>
          <i style={{ width: `${Math.min(v.progress, 1) * 100}%`, background: v.color }} />
          {v.monthly_target > 0 && v.status !== "atteint" && <b style={{ left: `${Math.min(v.expected_now / v.target_amount, 1) * 100}%` }} title="Où tu devrais en être" />}
        </div>
        <div className="focus-foot">
          <div>
            <span className="focus-key">Objectif</span>
            <b>{fcfa(v.target_amount)}</b>
          </div>
          <div>
            <span className="focus-key">Reste</span>
            <b>{fcfa(remaining)}</b>
          </div>
        </div>
        {v.monthly_target > 0 && v.status !== "atteint" && <div className="focus-note">Trait corail : où tu devrais en être selon ton plan ({fcfa(v.expected_now)}).</div>}
      </section>
      <button className="btn primary big focus-action rise" style={rise(1)} onClick={() => setFunding(true)}>
        Alimenter le coffre
      </button>

      <section className="rise" style={rise(2)}>
        <h2>Le plan</h2>
        <div className="card kv">
          <div>
            <span>Plan mensuel</span>
            <b>{v.monthly_target ? fcfa(v.monthly_target) : "—"}</b>
          </div>
          <div>
            <span>Rythme réel (3 mois)</span>
            <b>{v.pace ? fcfa(v.pace) : "—"}</b>
          </div>
          <div>
            <span>Date estimée</span>
            <b>{v.status === "atteint" ? "Atteint" : dateLabel(v.estimated_date, { month: "long", year: "numeric" })}</b>
          </div>
          {v.target_date && (
            <>
              <div>
                <span>Date cible</span>
                <b>{dateLabel(v.target_date, { month: "long", year: "numeric" })}</b>
              </div>
              {v.required_monthly && (
                <div>
                  <span>Nécessaire / mois</span>
                  <b className={v.required_monthly > (v.pace || v.monthly_target) ? "bad" : "good"}>{fcfa(v.required_monthly)}</b>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {Object.keys(v.by_pocket).length > 0 && (
        <section>
          <h2>Où est l'argent</h2>
          <div className="card list">
            {Object.entries(v.by_pocket).map(([pid, amt]) => (
              <div className="row" key={pid} style={{ "--pc": pocketById(Number(pid))?.color } as React.CSSProperties}>
                <span className="mark">{initials(pocketById(Number(pid))?.name ?? "?")}</span>
                <span className="row-main">
                  <b>{pocketById(Number(pid))?.name ?? "Poche"}</b>
                </span>
                <span className="row-amount">{fcfa(amt)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {proj && v.status !== "atteint" && (
        <section>
          <h2>Projection</h2>
          <div className="card list">
            {proj.scenarios.map((s) => {
              const x = s.vaults.find((z) => z.vault_id === v.id);
              return (
                <div className="row" key={s.key}>
                  <span className="row-main">
                    <b>{s.label}</b>
                    <small className="muted">{x?.monthly ? `${fcfa(x.monthly)} / mois pour ce coffre` : "Pas d'épargne disponible"}</small>
                  </span>
                  <span className="row-amount">{x?.date ? dateLabel(x.date, { month: "short", year: "numeric" }) : "—"}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2>Historique</h2>
        {allocs?.length === 0 ? (
          <p className="muted small">Aucun fléchage pour l'instant.</p>
        ) : (
          <div className="card list">
            {allocs?.map((a) => (
              <button className="row" key={a.id} onClick={() => removeAlloc(a)} title="Annuler ce mouvement">
                <span className="row-main">
                  <b>{a.amount > 0 ? "Fléché" : "Libéré"} · {pocketById(a.pocket_id)?.name}</b>
                  <small className="muted">
                    {dateLabel(a.date)}
                    {a.note && ` · ${a.note}`}
                  </small>
                </span>
                <span className={`row-amount ${a.amount > 0 ? "good" : "muted"}`}>
                  {a.amount > 0 ? "+" : "−"}
                  {fcfa(Math.abs(a.amount))}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <button className="btn danger-ghost wide" onClick={remove}>
        Supprimer le coffre
      </button>

      <FundSheet open={funding} onClose={() => setFunding(false)} vault={v} onDone={toast.ok} />
      <VaultForm open={editing} onClose={() => setEditing(false)} vault={v} onSaved={() => toast.ok("Coffre mis à jour")} />
      {toast.node}
    </>
  );
}
