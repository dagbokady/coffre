import { Link } from "react-router-dom";
import { useApi, type Dashboard, type TxType } from "../api";
import { BrandLogo, serviceMark, WalletArt } from "../components/Art";
import { Icon } from "../components/Icon";
import { CountUp, Empty, ErrorState, EyeToggle, rise } from "../components/ui";
import { monthLabel, pct, POCKET_KINDS } from "../format";
import { useMoney } from "../privacy";

/** Ouvre le formulaire de transaction (géré par App) avec un type déjà choisi. */
export const openAdd = (type: TxType) => window.dispatchEvent(new CustomEvent("coffre:add", { detail: type }));

const QUICK: { type: TxType; label: string; icon: string }[] = [
  { type: "expense", label: "Dépense", icon: "ui-out" },
  { type: "income", label: "Entrée", icon: "ui-in" },
  { type: "transfer", label: "Transfert", icon: "ui-swap" },
];

export default function Home() {
  const { data, error, reload } = useApi<Dashboard>("/dashboard");
  const { fcfa, short, hidden } = useMoney();

  if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <HomeSkeleton />;

  const m = data.month;
  const free = data.net_worth - data.allocated;
  const over = data.budget_alerts.filter((e) => e.level === "over");
  const low = data.budget_alerts.filter((e) => e.level === "warning");
  // Dépassement = rouge (on ne parle alors que de ceux-là), sinon vigilance orange.
  const shown = over.length ? over : low;
  const n = shown.length;
  const alertTitle = over.length
    ? `${n} enveloppe${n > 1 ? "s" : ""} dépassée${n > 1 ? "s" : ""}`
    : `${n} enveloppe${n > 1 ? "s approchent" : " approche"} de ${n > 1 ? "leur" : "sa"} limite`;

  const spentRatio = m.income > 0 ? m.expense / m.income : 0;


  return (
    <div className="home">
      {/* Barre de marque */}
      <div className="brand-bar rise" style={rise(0)}>
        <span className="brand">
          <BrandLogo size={40} />
          Finanza
        </span>
        <div className="head-btns">
          <EyeToggle />
          <Link to="/profil" className="icon-btn" aria-label="Profil et paramètres">
            <Icon name="ui-settings" size={20} />
          </Link>
        </div>
      </div>

      {/* ① Patrimoine */}
      <section className="hero-card rise" style={rise(1)} aria-label="Patrimoine">
        <div className="hero-text">
          <div className="hero-label">Patrimoine total</div>
          <div className="hero-amount">{hidden ? "••••••" : <><CountUp value={data.net_worth} /> FCFA</>}</div>
          <div className="hero-free">{fcfa(free)} disponibles</div>
        </div>
        <div className="hero-art">
          <WalletArt size={130} />
        </div>
      </section>

      {/* ② Actions rapides */}
      {data.pockets.length > 0 && (
        <div className="quick-actions rise" style={rise(2)}>
          {QUICK.map((q) => (
            <button key={q.type} className={`quick q-${q.type}`} onClick={() => openAdd(q.type)}>
              <span className="quick-disc">
                <Icon name={q.icon} size={20} />
              </span>
              <span>{q.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* ③ Vigilance budget : rien si tout va bien */}
      {n > 0 && (
        <Link to="/budget" className={`alert-card rise ${over.length ? "is-over" : ""}`} style={rise(3)}>
          <Icon name="ui-bell" size={24} className="alert-icon" />
          <b className="alert-title">{alertTitle}</b>
          <Icon name="ui-next" size={20} className="chev" />
        </Link>
      )}

      {/* ④ Bilan du mois */}
      <section className="rise" style={rise(4)}>
        <div className="section-head">
          <h2>{monthLabel(m.month)}</h2>
          <Link to="/projections" className="link-btn arrow big">
            Projections <Icon name="ui-next" size={16} />
          </Link>
        </div>
        <Link to="/transactions" className="card month-card" aria-label={`Voir le détail de ${monthLabel(m.month)}`}>
          <div className="stats3">
            <div>
              <div className="stat-label">Entrées</div>
              <div className="stat good">{short(m.income)}</div>
            </div>
            <div>
              <div className="stat-label">Dépenses</div>
              <div className="stat bad">{short(m.expense)}</div>
            </div>
            <div>
              <div className="stat-label">Épargne</div>
              <div className={`stat ${m.net >= 0 ? "good" : "bad"}`}>{short(m.net)}</div>
            </div>
          </div>
          {m.income > 0 && (
            <div className="month-ratio">
              <div className="spread">
                <span>Part des entrées dépensée</span>
                <b>{pct(spentRatio)}</b>
              </div>
              <div className="ratio-bar" role="meter" aria-label="Part des entrées dépensée" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(spentRatio * 100)}>
                <i style={{ width: `${Math.min(spentRatio, 1) * 100}%` }} />
              </div>
            </div>
          )}
        </Link>
      </section>

      {/* ⑤ Poches */}
      <section className="rise" style={rise(5)}>
        <div className="section-head">
          <h2>Mes poches</h2>
          <Link to="/profil#poches" className="link-btn arrow big">
            Gérer <Icon name="ui-next" size={16} />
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
          <div className="pocket-list">
            {data.pockets.map((p) => {
              const svc = serviceMark(p.name);
              return (
                <Link to={`/transactions?pocket=${p.id}`} key={p.id} className="pocket-row" style={{ "--pc": p.color } as React.CSSProperties}>
                  <span className="pocket-logo" style={svc ? { background: svc.bg, borderColor: "transparent" } : undefined}>
                    {svc ? svc.mark : <Icon name={POCKET_KINDS[p.kind].icon} size={30} />}
                  </span>
                  <span className="row-main">
                    <b>{p.name}</b>
                    <small>{POCKET_KINDS[p.kind].label}</small>
                  </span>
                  <b className="pocket-amount">{fcfa(p.balance)}</b>
                  <Icon name="ui-next" size={20} className="chev" />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

/** Squelette affiché au premier chargement, à la place du texte « Chargement… ». */
function HomeSkeleton() {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Chargement">
      <i style={{ width: 140, height: 36, marginTop: 8 }} />
      <i style={{ height: 180, marginTop: 20, borderRadius: 24 }} />
      <i style={{ height: 64, marginTop: 20 }} />
      <i style={{ height: 64, marginTop: 16 }} />
      <i style={{ height: 220, marginTop: 20 }} />
    </div>
  );
}
