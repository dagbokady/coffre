import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { mutate, useApi, type Vault } from "../api";
import { Icon, VAULT_ICONS } from "../components/Icon";
import { ErrorState, PageSkeleton, AmountField, CountUp, Empty, PageHeader, Progress, rise, Sheet, useToast } from "../components/ui";
import { dateLabel, fcfa, parseAmount, pct, short, VAULT_STATUS } from "../format";
import { useMoney } from "../privacy";

const COLORS = ["#f5b041", "#5b9def", "#4fc3a1", "#ef8a5b", "#9b7bef", "#ef5bb0"];

export function VaultForm({ open, onClose, vault, onSaved }: { open: boolean; onClose: () => void; vault?: Vault; onSaved?: (v: Vault) => void }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("target");
  const [color, setColor] = useState(COLORS[0]);
  const [target, setTarget] = useState("");
  const [monthly, setMonthly] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setName(vault?.name ?? "");
    setIcon(vault?.icon ?? "target");
    setColor(vault?.color ?? COLORS[0]);
    setTarget(vault ? String(vault.target_amount) : "");
    setMonthly(vault?.monthly_target ? String(vault.monthly_target) : "");
    setDate(vault?.target_date ?? "");
  }, [open, vault]);

  const t = parseAmount(target);
  const m = monthly ? parseAmount(monthly) : 0;

  // Aide : épargne mensuelle nécessaire pour la date choisie
  let hint = "";
  if (date && Number.isFinite(t) && t > 0) {
    const months = (new Date(date).getTime() - Date.now()) / (30.44 * 86400000);
    if (months > 0) hint = `Pour y arriver à cette date : ${fcfa(Math.ceil((t - (vault?.current ?? 0)) / months))} / mois`;
  } else if (Number.isFinite(t) && t > 0 && m > 0) {
    const months = (t - (vault?.current ?? 0)) / m;
    const d = new Date();
    d.setDate(d.getDate() + months * 30.44);
    hint = `À ce rythme : objectif atteint vers ${d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Donne un nom au coffre");
    if (!Number.isFinite(t) || t <= 0) return setError("Montant cible invalide");
    if (!Number.isFinite(m) || m < 0) return setError("Épargne mensuelle invalide");
    const body = { name: name.trim(), icon, color, target_amount: t, monthly_target: m, target_date: date || null };
    try {
      const saved = vault ? await mutate<Vault>(`/vaults/${vault.id}`, "PATCH", body) : await mutate<Vault>("/vaults", "POST", body);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={vault ? "Modifier le coffre" : "Nouveau coffre"}>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label>Nom</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Maison, Voiture…" autoFocus={!vault} maxLength={80} />
        </div>
        <div className="picker">
          {VAULT_ICONS.map((i) => (
            <button type="button" key={i} className={i === icon ? "active" : ""} onClick={() => setIcon(i)} aria-label={i}>
              <Icon name={i} size={24} />
            </button>
          ))}
        </div>
        <div className="picker">
          {COLORS.map((c) => (
            <button type="button" key={c} className={`swatch ${c === color ? "active" : ""}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />
          ))}
        </div>
        <div className="field">
          <label>Montant cible</label>
          <AmountField value={target} onChange={setTarget} placeholder="15 000 000" />
        </div>
        <div className="field">
          <label>Épargne mensuelle prévue</label>
          <AmountField value={monthly} onChange={setMonthly} placeholder="150 000" />
        </div>
        <div className="field">
          <label>Date cible (optionnel)</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        {hint && <div className="callout info">{hint}</div>}
        {error && <div className="callout bad">{error}</div>}
        <button className="btn primary big">{vault ? "Enregistrer" : "Créer le coffre"}</button>
      </form>
    </Sheet>
  );
}

export default function Vaults() {
  const { fcfa, short, hidden } = useMoney();
  const { data, error, reload } = useApi<Vault[]>("/vaults");
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  const total = data?.reduce((s, v) => s + v.current, 0) ?? 0;
  const target = data?.reduce((s, v) => s + v.target_amount, 0) ?? 0;

  const progress = target > 0 ? total / target : 0;

  return (
    <>
      <PageHeader
        title="Coffres"
        right={
          <button className="icon-btn accent" onClick={() => setCreating(true)} aria-label="Nouveau coffre">
            <Icon name="ui-plus" size={20} />
          </button>
        }
      />

      {data && data.length > 0 && (
        <section className="focus-card rise" style={rise(0)} aria-label="Total fléché">
          <div className="focus-top">
            <div className="focus-label">Total fléché</div>
            <span className="focus-pill">{pct(progress)} des objectifs</span>
          </div>
          <div className="focus-amount">
            {hidden ? "••••••" : <CountUp value={total} />}
            <span className="focus-currency">FCFA</span>
          </div>
          <div className="focus-bar" aria-hidden>
            <i style={{ width: `${Math.min(progress, 1) * 100}%` }} />
          </div>
          <div className="focus-foot">
            <div>
              <span className="focus-key">Objectifs cumulés</span>
              <b>{fcfa(target)}</b>
            </div>
            <div>
              <span className="focus-key">Reste à flécher</span>
              <b>{fcfa(Math.max(target - total, 0))}</b>
            </div>
          </div>
        </section>
      )}

      {!data && (error ? <ErrorState message={error} onRetry={reload} /> : <PageSkeleton rows={3} />)}

      {data?.length === 0 && (
        <Empty icon="target" title="Aucun coffre">
          Un coffre, c'est un objectif (maison, voiture…). Tu y flèches une partie de ton épargne sans la déplacer.
          <br />
          <button className="btn primary" style={{ marginTop: 12 }} onClick={() => setCreating(true)}>
            Créer mon premier coffre
          </button>
        </Empty>
      )}

      {data && data.length > 0 && <h2 className="rise" style={rise(1)}>Mes objectifs</h2>}
      <div className="vault-list">
        {data?.map((v, i) => {
          const st = VAULT_STATUS[v.status];
          return (
            <Link to={`/coffres/${v.id}`} key={v.id} className="card vault-card tappable rise" style={{ ...rise(i + 2), "--pc": v.color } as React.CSSProperties}>
              <div className="vault-top">
                <span className="mark">
                  <Icon name={v.icon} size={22} />
                </span>
                <span className="row-main">
                  <b>{v.name}</b>
                  <small>{v.status === "atteint" ? "Objectif atteint" : v.estimated_date ? `Estimé ${dateLabel(v.estimated_date, { month: "short", year: "numeric" })}` : "Pas encore de rythme"}</small>
                </span>
                <span className={`badge ${st.tone}`}>{st.label}</span>
              </div>
              <div className="vault-figures">
                <b>{fcfa(v.current)}</b>
                <span>
                  sur {short(v.target_amount)} · <b>{pct(v.progress)}</b>
                </span>
              </div>
              <Progress value={v.progress} color={v.color} marker={v.monthly_target ? v.expected_now / v.target_amount : undefined} />
            </Link>
          );
        })}
      </div>

      <VaultForm open={creating} onClose={() => setCreating(false)} onSaved={(v) => toast.ok(`Coffre « ${v.name} » créé`)} />
      {toast.node}
    </>
  );
}
