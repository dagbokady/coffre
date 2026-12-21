import { Link } from "react-router-dom";
import { useApi, useRefs, type Dashboard, type TxType } from "../api";
import { Icon } from "../components/Icon";
import { CountUp, Empty, EyeToggle, rise } from "../components/ui";
import { initials, monthLabel, pct, POCKET_KINDS } from "../format";
import { useMoney } from "../privacy";

/** Ouvre le formulaire de transaction (géré par App) avec un type déjà choisi. */
export const openAdd = (type: TxType) => window.dispatchEvent(new CustomEvent("coffre:add", { detail: type }));

// Dépense est l'action la plus fréquente : c'est la seule en couleur signature.
const QUICK: { type: TxType; label: string; icon: string; primary?: boolean }[] = [
  { type: "expense", label: "Dépense", icon: "ui-out", primary: true },
  { type: "income", label: "Entrée", icon: "ui-in" },
  { type: "transfer", label: "Transfert", icon: "ui-swap" },
];

export default function Home() {
  const { data, error } = useApi<Dashboard>("/dashboard");
  const { categoryById } = useRefs();
  const { fcfa, short, hidden } = useMoney();

  if (error) return <div className="callout bad">{error}</div>;
  if (!data) return <HomeSkeleton />;

  const m = data.month;
  const free = data.net_worth - data.allocated;
  const over = data.budget_alerts.filter((e) => e.level === "over");
  const low = data.budget_alerts.filter((e) => e.level === "warning");
  // Dépassement = rouge (on ne parle alors que de ceux-là), sinon vigilance orange.
  const shown = over.length ? over : low;
  const alertText =
    shown.length === 1
      ? `Enveloppe ${categoryById(shown[0].category_id)?.name ?? ""} ${over.length ? "dépassée" : "presque vide"}`
      : over.length
        ? "enveloppes dépassées"
        : "enveloppes proches de leur limite";

  const spentRatio = m.income > 0 ? m.expense / m.income : 0;
  // Répartition réelle du patrimoine entre les poches (soldes positifs uniquement).
  const positive = data.pockets.filter((p) => p.balance > 0);
  const positiveTotal = positive.reduce((s, p) => s + p.balance, 0);

  return (
    <div className="home">
      {/* Barre de marque */}
      <div className="brand-bar rise" style={rise(0)}>
        <span className="brand">
          <span className="brand-mark">
            <Icon name="ui-vaults" size={20} />
          </span>
          Coffre
        </span>
        <div className="head-btns">
          <EyeToggle />
          <Link to="/profil" className="icon-btn" aria-label="Profil et paramètres">
            <Icon name="ui-settings" size={20} />
          </Link>
        </div>
      </div>

      {/* ① Patrimoine : la carte signature */}
      <section className="focus-card rise" style={rise(1)} aria-label="Patrimoine">
        <div className="focus-label">Patrimoine total</div>
        <div className="focus-amount">
          {hidden ? "••••••" : <CountUp value={data.net_worth} />}
          <span className="focus-currency">FCFA</span>
        </div>

        {positive.length > 1 && (
          <div className="focus-split" aria-hidden>
            {positive.map((p) => (
              <i key={p.id} style={{ flex: p.balance / positiveTotal, background: p.color }} />
            ))}
          </div>
        )}

        <div className="focus-foot">
          <div>
            <span className="focus-key">
              <i className="dot live" /> Disponible
            </span>
            <b>{fcfa(free)}</b>
          </div>
          <Link to="/coffres">
            <span className="focus-key">
              <Icon name="ui-vaults" size={14} /> Dans tes coffres
            </span>
            <b>{fcfa(data.allocated)}</b>
          </Link>
        </div>
      </section>

      {/* ② Actions rapides */}
      {data.pockets.length > 0 && (
        <div className="quick-actions rise" style={rise(2)}>
          {QUICK.map((q) => (
            <button key={q.type} className={`quick ${q.primary ? "primary" : ""}`} onClick={() => openAdd(q.type)}>
              <span className="quick-disc">
                <Icon name={q.icon} size={20} />
              </span>
              <span>{q.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* ③ Vigilance budget : rien si tout va bien */}
      {shown.length > 0 && (
        <Link to="/budget" className={`alert-line rise ${over.length ? "is-over" : ""}`} style={rise(3)}>
          <Icon name={over.length ? "alert" : "warning"} size={18} className="alert-icon" />
          {shown.length > 1 && <span className="count-pill">{shown.length}</span>}
          <span className="row-main">{alertText}</span>
          <Icon name="ui-next" size={16} className="chev" />
        </Link>
      )}

      {/* ④ Bilan du mois : la carte mène au détail des dépenses */}
      <section className="rise" style={rise(4)}>
        <div className="section-head">
          <h2>{monthLabel(m.month)}</h2>
          <Link to="/projections" className="link-btn arrow">
            Projections <Icon name="ui-next" size={14} />
          </Link>
        </div>
        <Link to="/transactions" className="card month-card tappable" aria-label={`Voir le détail de ${monthLabel(m.month)}`}>
          <div className="stats3">
            <div>
              <div className="stat-label">
                <i className="dot" style={{ background: "var(--good)" }} /> Entrées
              </div>
              <div className="stat">{short(m.income)}</div>
            </div>
            <div>
              <div className="stat-label">
                <i className="dot" style={{ background: "var(--bad)" }} /> Dépenses
              </div>
              <div className="stat">{short(m.expense)}</div>
            </div>
            <div>
              <div className="stat-label">
                <i className="dot" style={{ background: "var(--primary)" }} /> Épargne
              </div>
              <div className={`stat ${m.net < 0 ? "bad" : ""}`}>{short(m.net)}</div>
            </div>
          </div>
          {m.income > 0 && (
            <div className="month-ratio">
              <div className="ratio-bar" role="meter" aria-label="Part des entrées dépensée" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(spentRatio * 100)}>
                <i style={{ width: `${Math.min(spentRatio, 1) * 100}%` }} />
              </div>
              <div className="spread">
                <span>
                  <b>{pct(spentRatio)}</b> des entrées dépensés
                </span>
                <span className="muted">{spentRatio <= 1 ? `${pct(1 - spentRatio)} conservés` : "au-delà des entrées"}</span>
              </div>
            </div>
          )}
        </Link>
      </section>

      {/* ⑤ Poches : des tuiles, chacune avec son identité */}
      <section className="rise" style={rise(5)}>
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
          <div className="pocket-grid">
            {data.pockets.map((p) => {
              const share = positiveTotal > 0 && p.balance > 0 ? p.balance / positiveTotal : 0;
              return (
                <Link to={`/transactions?pocket=${p.id}`} key={p.id} className="pocket-tile tappable" style={{ "--pc": p.color } as React.CSSProperties}>
                  <div className="pocket-top">
                    <span className="pocket-mark" aria-hidden>
                      {initials(p.name)}
                    </span>
                    <span className="pocket-kind">
                      <Icon name={POCKET_KINDS[p.kind].icon} size={14} />
                      {POCKET_KINDS[p.kind].label}
                    </span>
                  </div>
                  <div className="pocket-name">{p.name}</div>
                  <div className="pocket-balance">{fcfa(p.balance)}</div>
                  <div className="pocket-meta">{share > 0 ? `${pct(share)} du patrimoine` : "Solde négatif"}</div>
                  <div className="pocket-share" aria-hidden>
                    <i style={{ width: `${share * 100}%` }} />
                  </div>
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
      <i style={{ width: 120, height: 28, marginTop: 8 }} />
      <i style={{ height: 196, marginTop: 20, borderRadius: 20 }} />
      <i style={{ height: 76, marginTop: 20 }} />
      <i style={{ height: 150, marginTop: 40 }} />
      <i style={{ height: 260, marginTop: 40 }} />
    </div>
  );
}
