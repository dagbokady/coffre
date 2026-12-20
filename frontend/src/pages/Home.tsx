import { Link } from "react-router-dom";
import { useApi, useRefs, type Dashboard } from "../api";
import { Delta, Empty, Progress } from "../components/ui";
import { fcfa, monthLabel, pct, POCKET_KINDS, short } from "../format";

export default function Home() {
  const { data, error } = useApi<Dashboard>("/dashboard");
  const { categoryById } = useRefs();

  if (error) return <div className="callout bad">{error}</div>;
  if (!data) return <div className="loading">Chargement…</div>;

  const { month: m, previous_month: prev, health } = data;
  const kinds = Object.entries(data.by_kind).filter(([, v]) => v) as [keyof typeof POCKET_KINDS, number][];

  return (
    <>
      <header className="home-head">
        <div>
          <div className="eyebrow">Patrimoine total</div>
          <div className="hero-amount">{fcfa(data.net_worth)}</div>
          {data.allocated > 0 && (
            <div className="muted small">
              dont {fcfa(data.allocated)} fléchés vers tes coffres · {fcfa(data.net_worth - data.allocated)} libres
            </div>
          )}
        </div>
        <Link to="/profil" className="icon-btn" aria-label="Profil et paramètres">
          ⚙︎
        </Link>
      </header>

      {kinds.length > 1 && (
        <div className="kind-bar" aria-label="Répartition par type">
          {kinds.map(([k, v]) => (
            <div key={k} style={{ flex: Math.max(v, 0) }} className={`kind-seg k-${k}`} title={`${POCKET_KINDS[k].label} : ${fcfa(v)}`} />
          ))}
        </div>
      )}
      {kinds.length > 1 && (
        <div className="kind-legend">
          {kinds.map(([k, v]) => (
            <span key={k}>
              <i className={`dot k-${k}`} /> {POCKET_KINDS[k].label} {short(v)}
            </span>
          ))}
        </div>
      )}

      <section>
        <div className="section-head">
          <h2>Mes poches</h2>
          <Link to="/profil#poches" className="link-btn">
            Gérer
          </Link>
        </div>
        {data.pockets.length === 0 ? (
          <Empty icon="👛" title="Aucune poche pour l'instant">
            Ajoute tes poches (cash, Orange Money, compte bancaire…) avec leur solde actuel.
            <br />
            <Link to="/profil#poches" className="btn primary" style={{ marginTop: 12 }}>
              Créer mes poches
            </Link>
          </Empty>
        ) : (
          <div className="card list">
            {data.pockets.map((p) => (
              <Link to={`/transactions?pocket=${p.id}`} key={p.id} className="row">
                <span className="row-icon" style={{ background: `${p.color}22`, color: p.color }}>
                  {POCKET_KINDS[p.kind].icon}
                </span>
                <span className="row-main">
                  <b>{p.name}</b>
                  {p.allocated > 0 && <small className="muted">{fcfa(p.free)} libre</small>}
                </span>
                <span className="row-amount">{fcfa(p.balance)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {data.budget_alerts.length > 0 && (
        <section>
          {data.budget_alerts.map((e) => {
            const c = categoryById(e.category_id);
            return (
              <Link to="/budget" key={e.category_id} className={`callout ${e.level === "over" ? "bad" : "warn"}`}>
                {e.level === "over"
                  ? `🚨 Enveloppe ${c?.name ?? ""} dépassée de ${fcfa(-e.remaining)}`
                  : e.remaining === 0
                    ? `⚠️ Enveloppe ${c?.name ?? ""} épuisée`
                    : `⚠️ ${c?.name ?? ""} : il ne reste que ${fcfa(e.remaining)} (${pct(e.ratio)} utilisé)`}
              </Link>
            );
          })}
        </section>
      )}

      <section>
        <div className="section-head">
          <h2>{monthLabel(m.month)}</h2>
          <span className={`health-pill ${health.health}`}>Santé {health.score}/100</span>
        </div>
        <div className="card stats3">
          <div>
            <div className="eyebrow">Revenus</div>
            <div className="stat good">{short(m.income)}</div>
            <Delta now={m.income} before={prev.income} />
          </div>
          <div>
            <div className="eyebrow">Dépenses</div>
            <div className="stat bad">{short(m.expense)}</div>
            <Delta now={m.expense} before={prev.expense} inverse />
          </div>
          <div>
            <div className="eyebrow">Épargne nette</div>
            <div className={`stat ${m.net >= 0 ? "good" : "bad"}`}>{short(m.net)}</div>
            <Delta now={m.net} before={prev.net} />
          </div>
        </div>
        {m.income > 0 && (
          <div className="card savings-rate">
            <div className="spread">
              <span className="muted small">Taux d'épargne</span>
              <b>{pct(m.savings_rate)}</b>
            </div>
            <Progress value={m.savings_rate} color={m.savings_rate >= 0.1 ? "var(--good)" : "var(--warn)"} marker={0.2} />
          </div>
        )}
      </section>

      <Link to="/projections" className="card cta-card">
        <span className="cta-icon">🔭</span>
        <span>
          <b>Projections</b>
          <small className="muted">Où tu seras dans 1, 3 et 6 mois</small>
        </span>
        <span className="chev">›</span>
      </Link>
    </>
  );
}
