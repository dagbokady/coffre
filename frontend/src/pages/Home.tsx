import { Link } from "react-router-dom";
import { useApi, useRefs, type Dashboard, type TxType } from "../api";
import { Icon } from "../components/Icon";
import { Empty, EyeToggle, Progress } from "../components/ui";
import { fcfa, monthLabel, pct, POCKET_KINDS, short } from "../format";
import { MASK, useHidden } from "../privacy";

/** Ouvre le formulaire de transaction (géré par App) avec un type déjà choisi. */
export const openAdd = (type: TxType) => window.dispatchEvent(new CustomEvent("coffre:add", { detail: type }));

const QUICK: { type: TxType; label: string; icon: string }[] = [
  { type: "expense", label: "Dépense", icon: "ui-out" },
  { type: "income", label: "Entrée", icon: "ui-in" },
  { type: "transfer", label: "Transfert", icon: "ui-swap" },
];

export default function Home() {
  const { data, error } = useApi<Dashboard>("/dashboard");
  const { categoryById } = useRefs();
  const hidden = useHidden();

  if (error) return <div className="callout bad">{error}</div>;
  if (!data) return <div className="loading">Chargement…</div>;

  // Montant affiché ou masqué selon le choix de l'utilisateur
  const money = (n: number) => (hidden ? MASK : fcfa(n));
  const compact = (n: number) => (hidden ? "•••" : short(n));

  const m = data.month;
  const over = data.budget_alerts.filter((e) => e.level === "over");
  const low = data.budget_alerts.filter((e) => e.level === "warning");
  // Rouge s'il y a au moins un dépassement (on ne parle alors que de ceux-là), orange sinon.
  const shown = over.length ? over : low;
  const alertText =
    shown.length === 1
      ? `Enveloppe ${categoryById(shown[0].category_id)?.name ?? ""} ${over.length ? "dépassée" : "presque vide"}`
      : over.length
        ? `${over.length} enveloppes dépassées`
        : `${low.length} enveloppes approchent de leur limite`;

  const spentRatio = m.income > 0 ? m.expense / m.income : 0;

  return (
    <>
      {/* ① Patrimoine */}
      <header className="home-head">
        <div className="home-top">
          <div className="eyebrow caps">Patrimoine total</div>
          <div className="head-btns">
            <EyeToggle />
            <Link to="/profil" className="icon-btn" aria-label="Profil et paramètres">
              <Icon name="ui-settings" size={20} />
            </Link>
          </div>
        </div>
        <div className="hero-amount">{money(data.net_worth)}</div>
        {data.allocated > 0 && (
          <div className="muted small">
            <b className="ink">{money(data.net_worth - data.allocated)}</b> disponibles
          </div>
        )}
      </header>

      {/* ② Actions rapides */}
      {data.pockets.length > 0 && (
        <div className="quick-actions">
          {QUICK.map((q) => (
            <button key={q.type} className="quick" onClick={() => openAdd(q.type)}>
              <Icon name={q.icon} size={20} />
              <span>{q.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* ③ Alerte budget : rien si tout va bien */}
      {shown.length > 0 && (
        <Link to="/budget" className={`callout ${over.length ? "bad" : "warn"} alert-line`}>
          <Icon name={over.length ? "alert" : "warning"} size={18} />
          <b className="row-main">{alertText}</b>
          <Icon name="ui-next" size={18} />
        </Link>
      )}

      {/* ④ Résumé du mois */}
      <section>
        <div className="section-head">
          <h2>{monthLabel(m.month)}</h2>
          <Link to="/projections" className="link-btn arrow">
            Projections <Icon name="ui-next" size={14} />
          </Link>
        </div>
        <div className="card month-card">
          <div className="stats3">
            <div>
              <div className="eyebrow">Entrées</div>
              <div className="stat good">{compact(m.income)}</div>
              <small className="muted">FCFA</small>
            </div>
            <div>
              <div className="eyebrow">Dépenses</div>
              <div className="stat bad">{compact(m.expense)}</div>
              <small className="muted">FCFA</small>
            </div>
            <div>
              <div className="eyebrow">Épargne</div>
              <div className={`stat ${m.net >= 0 ? "good" : "bad"}`}>{compact(m.net)}</div>
              <small className="muted">FCFA</small>
            </div>
          </div>
          {m.income > 0 && (
            <div className="month-ratio">
              <div className="spread small">
                <span className="muted">Part des entrées dépensée</span>
                <b>{pct(spentRatio)}</b>
              </div>
              <Progress value={Math.min(spentRatio, 1)} color={spentRatio > 1 ? "var(--bad)" : spentRatio > 0.9 ? "var(--warn)" : "var(--ink)"} />
            </div>
          )}
        </div>
      </section>

      {/* ⑤ Poches */}
      <section>
        <div className="section-head">
          <h2>Mes poches</h2>
          <Link to="/profil#poches" className="link-btn arrow">
            Gérer <Icon name="ui-next" size={14} />
          </Link>
        </div>
        {data.pockets.length === 0 ? (
          <Empty icon="wallet" title="Aucune poche pour l'instant">
            Ajoute tes poches (cash, Orange Money, compte bancaire…) avec leur solde actuel.
            <br />
            <Link to="/profil#poches" className="btn primary" style={{ marginTop: 12 }}>
              Créer ma première poche
            </Link>
          </Empty>
        ) : (
          <div className="card list">
            {data.pockets.map((p) => (
              <Link to={`/transactions?pocket=${p.id}`} key={p.id} className="row pocket-row">
                <span className="pocket-icon" style={{ color: p.color }}>
                  <Icon name={POCKET_KINDS[p.kind].icon} size={20} />
                </span>
                <span className="row-main">
                  <b>{p.name}</b>
                  <small>{POCKET_KINDS[p.kind].label}</small>
                </span>
                <span className="row-amount">{money(p.balance)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
