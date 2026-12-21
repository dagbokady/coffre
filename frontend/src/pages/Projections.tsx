import { useState } from "react";
import { useApi, type Projections as P, type Vault } from "../api";
import { Icon, IconBadge } from "../components/Icon";
import { ErrorState, PageSkeleton, CountUp, Empty, PageHeader, rise } from "../components/ui";
import { dateLabel, fcfa, short, signed } from "../format";
import { useMoney } from "../privacy";

const HORIZONS = ["1", "3", "6"] as const;

/** Courbe simple du patrimoine projeté pour chaque scénario. */
function Chart({ data }: { data: P }) {
  const pts = (k: number) => data.scenarios.map((s) => (k === 0 ? data.net_worth : s.net_worth[String(k) as "1"]));
  const ks = [0, 1, 3, 6];
  const all = ks.flatMap(pts);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = Math.max((hi - lo) * 0.08, 1);
  const min = lo - pad;
  const max = hi + pad;
  const W = 320;
  const H = 150;
  const x = (k: number) => 14 + (k / 6) * (W - 28);
  const y = (v: number) => H - 16 - ((v - min) / (max - min || 1)) * (H - 32);
  const colors = ["var(--muted)", "var(--accent)", "var(--good)"];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="proj-chart" role="img" aria-label="Évolution projetée du patrimoine">
      {min < 0 && <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeDasharray="4 4" />}
      {data.scenarios.map((s, i) => {
        const d = ks.map((k, j) => `${j ? "L" : "M"}${x(k)},${y(k === 0 ? data.net_worth : s.net_worth[String(k) as "1"])}`).join(" ");
        return (
          <g key={s.key}>
            <path d={d} fill="none" stroke={colors[i]} strokeWidth={2.5} strokeLinejoin="round" />
            <circle cx={x(6)} cy={y(s.net_worth["6"])} r={3.5} fill={colors[i]} />
          </g>
        );
      })}
      {ks.map((k) => (
        <text key={k} x={x(k)} y={H - 2} textAnchor="middle" className="axis">
          {k === 0 ? "auj." : `${k} m`}
        </text>
      ))}
    </svg>
  );
}

export default function Projections() {
  const { fcfa, short, hidden } = useMoney();
  const { data, error, reload } = useApi<P>("/projections");
  const { data: vaults } = useApi<Vault[]>("/vaults");
  const [selected, setSelected] = useState(0);

  if (!data)
    return (
      <>
        <PageHeader title="Projections" back="/" />
        {error ? <ErrorState message={error} onRetry={reload} /> : <PageSkeleton rows={3} />}
      </>
    );

  if (data.averages.income === 0 && data.averages.expense === 0) {
    return (
      <>
        <PageHeader title="Projections" back="/" />
        <Empty icon="telescope" title="Pas encore assez de données">
          Enregistre tes entrées et dépenses : les projections se calculent sur tes 3 derniers mois.
        </Empty>
      </>
    );
  }

  const s = data.scenarios[selected];
  const gain = data.scenarios[2].net_worth["6"] - data.scenarios[0].net_worth["6"];

  return (
    <>
      <PageHeader title="Projections" back="/" />

      {/* Carte focale : où mène le scénario choisi dans 6 mois */}
      <section className="focus-card rise" style={rise(0)} aria-label="Patrimoine dans 6 mois">
        <div className="focus-top">
          <div className="focus-label">Patrimoine à 6 mois</div>
          <span className="focus-pill">{s.label}</span>
        </div>
        <div className="focus-amount">
          {hidden ? "••••••" : <CountUp value={s.net_worth["6"]} />}
          <span className="focus-currency">FCFA</span>
        </div>
        <div className="focus-foot three">
          {HORIZONS.map((h) => (
            <div key={h}>
              <span className="focus-key">Dans {h} mois</span>
              <b>{short(s.net_worth[h])}</b>
            </div>
          ))}
        </div>
        <div className="focus-note">
          Basé sur la {data.averages.basis} : {fcfa(data.averages.income)} d'entrées et {fcfa(data.averages.expense)} de dépenses par mois.
        </div>
      </section>

      <div className="card rise" style={{ ...rise(1), marginTop: 14 }}>
        <Chart data={data} />
        <div className="kind-legend">
          <span>
            <i className="dot" style={{ background: "var(--muted)" }} /> Comme maintenant
          </span>
          <span>
            <i className="dot" style={{ background: "var(--accent)" }} /> −10 %
          </span>
          <span>
            <i className="dot" style={{ background: "var(--good)" }} /> −20 %
          </span>
        </div>
      </div>

      <div className="scenarios rise" style={rise(2)}>
        {data.scenarios.map((sc, i) => (
          <button key={sc.key} className={`card scenario ${i === selected ? "active" : ""}`} onClick={() => setSelected(i)}>
            <div className="scenario-title">{sc.label}</div>
            <div className={`small ${sc.monthly_saving >= 0 ? "good" : "bad"}`}>{signed(sc.monthly_saving)} / mois</div>
            {HORIZONS.map((h) => (
              <div key={h} className="scenario-line">
                <span className="muted">{h} mois</span>
                <b>{short(sc.net_worth[h])}</b>
              </div>
            ))}
          </button>
        ))}
      </div>

      {gain > 0 && (
        <div className="callout good">
          <Icon name="idea" size={20} />
          <span>
            En réduisant tes dépenses de 20 %, tu aurais <b>{fcfa(gain)}</b> de plus dans 6 mois.
          </span>
        </div>
      )}

      <section>
        <h2>Tes coffres · {s.label.toLowerCase()}</h2>
        {!vaults?.length ? (
          <p className="muted small">Crée un coffre pour voir quand tu atteindras tes objectifs.</p>
        ) : (
          <div className="card list">
            {vaults.map((v) => {
              const x = s.vaults.find((z) => z.vault_id === v.id);
              const base = data.scenarios[0].vaults.find((z) => z.vault_id === v.id);
              const saved = base?.months && x?.months ? Math.round(base.months - x.months) : 0;
              return (
                <div className="row" key={v.id}>
                  <IconBadge name={v.icon} color={v.color} />
                  <span className="row-main">
                    <b>{v.name}</b>
                    <small className="muted">
                      {v.current >= v.target_amount
                        ? "Déjà atteint"
                        : x?.monthly
                          ? `${fcfa(x.monthly)} / mois`
                          : "Pas d'épargne dans ce scénario"}
                      {saved > 0 && ` · ${saved} mois plus tôt`}
                    </small>
                  </span>
                  <span className="row-amount">{x?.date ? dateLabel(x.date, { month: "short", year: "numeric" }) : "—"}</span>
                </div>
              );
            })}
          </div>
        )}
        <p className="muted small">L'épargne mensuelle du scénario est répartie entre tes coffres au prorata de leur plan mensuel.</p>
      </section>
    </>
  );
}
