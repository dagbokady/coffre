import { useEffect, useState } from "react";
import { mutate, useApi, useRefs, type Budget as BudgetT, type MonthSummary } from "../api";
import { Icon } from "../components/Icon";
import { ErrorState, PageSkeleton, CountUp, Empty, Gauge, PageHeader, rise, Sheet, useToast } from "../components/ui";
import { currentMonth, fcfa, monthLabel, parseAmount, pct, shiftMonth, short } from "../format";
import { useMoney } from "../privacy";

function BudgetEditor({ open, onClose, month, budget, onSaved }: { open: boolean; onClose: () => void; month: string; budget?: BudgetT; onSaved: () => void }) {
  const { categories } = useRefs();
  const expenseCats = categories.filter((c) => c.kind === "expense");
  const [values, setValues] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const prev = useApi<MonthSummary>(open ? `/summary/${shiftMonth(month, -1)}` : null);

  useEffect(() => {
    if (!open) return;
    setError("");
    const v: Record<number, string> = {};
    budget?.envelopes.forEach((e) => (v[e.category_id] = String(e.amount)));
    setValues(v);
  }, [open, budget]);

  const total = Object.values(values).reduce((s, x) => s + (parseAmount(x) || 0), 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const envelopes = [];
    for (const [cid, raw] of Object.entries(values)) {
      if (!raw.trim()) continue;
      const amount = parseAmount(raw);
      if (!Number.isFinite(amount) || amount < 0) return setError("Un montant est invalide");
      envelopes.push({ category_id: Number(cid), amount });
    }
    await mutate(`/budgets/${month}`, "PUT", envelopes);
    onSaved();
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={`Budget · ${monthLabel(month)}`}>
      <form className="form" onSubmit={submit}>
        {prev.data && prev.data.income > 0 && (
          <div className="callout info">
            Le mois dernier : {fcfa(prev.data.income)} de revenus, {fcfa(prev.data.expense)} de dépenses.
          </div>
        )}
        <div className="budget-edit">
          {expenseCats.map((c) => (
            <label key={c.id} className="budget-line">
              <span className="chip-icon">
                <Icon name={c.icon} size={20} />
                {c.name}
              </span>
              <input
                inputMode="decimal"
                placeholder="—"
                value={values[c.id] ?? ""}
                onChange={(e) => setValues({ ...values, [c.id]: e.target.value.replace(/[^\d\s.,kKmM]/g, "") })}
              />
            </label>
          ))}
        </div>
        <div className="spread">
          <span className="muted">Total alloué</span>
          <b>{fcfa(total)}</b>
        </div>
        {error && <div className="callout bad">{error}</div>}
        <button className="btn primary big">Enregistrer le budget</button>
      </form>
    </Sheet>
  );
}

export default function Budget() {
  const { fcfa, short, hidden } = useMoney();
  const [month, setMonth] = useState(currentMonth());
  const { data, error, reload } = useApi<BudgetT>(`/budgets/${month}`);
  const { categoryById } = useRefs();
  const [editing, setEditing] = useState(false);
  const toast = useToast();

  async function copyPrevious() {
    try {
      await mutate(`/budgets/${month}/copy-previous`, "POST");
      toast.ok("Budget du mois précédent repris");
    } catch (e) {
      toast.err((e as Error).message);
    }
  }

  const ratio = data && data.total_allocated ? data.total_spent / data.total_allocated : 0;
  const isCurrent = month === currentMonth();

  // Rythme : part du mois écoulée, pour comparer à la part du budget consommée
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const elapsed = today.getDate() / daysInMonth;

  const left = data ? data.total_allocated - data.total_spent : 0;

  return (
    <>
      <PageHeader
        title="Budget"
        right={
          data && data.envelopes.length > 0 ? (
            <button className="icon-btn" onClick={() => setEditing(true)} aria-label="Modifier le budget">
              <Icon name="ui-edit" size={20} />
            </button>
          ) : null
        }
      />
      <div className="month-nav">
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mois précédent">
          <Icon name="ui-back" size={18} />
        </button>
        <b>{monthLabel(month)}</b>
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mois suivant">
          <Icon name="ui-next" size={18} />
        </button>
      </div>

      {!data && (error ? <ErrorState message={error} onRetry={reload} /> : <PageSkeleton />)}

      {data && data.envelopes.length === 0 && (
        <Empty icon="envelope" title="Pas encore de budget ce mois-ci">
          Répartis ton mois en enveloppes : transport, nourriture… Chaque dépense vide l'enveloppe correspondante.
          <div className="row-btns">
            <button className="btn primary" onClick={() => setEditing(true)}>
              Créer le budget
            </button>
            <button className="btn ghost" onClick={copyPrevious}>
              Reprendre le mois précédent
            </button>
          </div>
        </Empty>
      )}

      {data && data.envelopes.length > 0 && (
        <>
          {/* Carte focale : ce qu'il reste à dépenser */}
          <section className="focus-card rise" style={rise(0)} aria-label="Reste à dépenser">
            <div className="focus-top">
              <div className="focus-label">Reste à dépenser</div>
              {isCurrent && (
                <span className={`focus-pill ${ratio > elapsed + 0.1 ? "warn" : ratio < elapsed - 0.1 ? "good" : ""}`}>
                  {ratio > elapsed + 0.1 ? "Rythme rapide" : ratio < elapsed - 0.1 ? "Bien maîtrisé" : "Dans le rythme"}
                </span>
              )}
            </div>
            <div className="focus-amount" style={left < 0 ? { color: "var(--bad)" } : undefined}>
              {hidden ? "••••••" : <CountUp value={left} />}
              <span className="focus-currency">FCFA</span>
            </div>
            <div className="focus-bar" role="meter" aria-label="Budget utilisé" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}>
              <i style={{ width: `${Math.min(ratio, 1) * 100}%`, background: ratio > 1 ? "var(--bad)" : undefined }} />
              {/* trait corail : où on devrait en être à cette date du mois */}
              {isCurrent && <b style={{ left: `${elapsed * 100}%` }} title="Part du mois écoulée" />}
            </div>
            <div className="focus-foot">
              <div>
                <span className="focus-key">Dépensé · {pct(ratio)}</span>
                <b>{fcfa(data.total_spent)}</b>
              </div>
              <div>
                <span className="focus-key">{isCurrent ? `Mois écoulé · ${pct(elapsed)}` : "Budget du mois"}</span>
                <b>{fcfa(data.total_allocated)}</b>
              </div>
            </div>
          </section>

          <section className="rise" style={rise(1)}>
            <h2>Enveloppes</h2>
            <div className="card list envelope-list">
              {data.envelopes.map((e) => {
                const c = categoryById(e.category_id);
                return (
                  <div className={`envelope-row ${e.level}`} key={e.category_id} style={{ "--pc": c?.color ?? "#8a8f98" } as React.CSSProperties}>
                    <span className="mark">
                      <Icon name={c?.icon} size={20} />
                    </span>
                    <div className="envelope-main">
                      <div className="spread">
                        <b>{c?.name}</b>
                        <span className={`envelope-left ${e.remaining < 0 ? "bad" : ""}`}>
                          {e.remaining < 0 ? `${short(-e.remaining)} de trop` : `${short(e.remaining)} restant`}
                        </span>
                      </div>
                      <Gauge ratio={e.ratio} />
                      <small>
                        {fcfa(e.spent)} sur {fcfa(e.amount)}
                      </small>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          {data.unbudgeted_spent > 0 && (
            <div className="hint-line rise" style={rise(2)}>
              <Icon name="idea" size={16} />
              {fcfa(data.unbudgeted_spent)} dépensés dans des catégories sans enveloppe.
            </div>
          )}
        </>
      )}

      <BudgetEditor open={editing} onClose={() => setEditing(false)} month={month} budget={data} onSaved={() => toast.ok("Budget enregistré")} />
      {toast.node}
    </>
  );
}
