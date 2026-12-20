import { useEffect, useState } from "react";
import { mutate, useApi, useRefs, type Budget as BudgetT, type MonthSummary } from "../api";
import { Icon } from "../components/Icon";
import { Empty, Gauge, PageHeader, Sheet, useToast } from "../components/ui";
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
  const { fcfa, short } = useMoney();
  const [month, setMonth] = useState(currentMonth());
  const { data } = useApi<BudgetT>(`/budgets/${month}`);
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

  return (
    <>
      <PageHeader
        title="Budget"
        right={
          data && data.envelopes.length > 0 ? (
            <button className="btn ghost sm" onClick={() => setEditing(true)}>
              Modifier
            </button>
          ) : null
        }
      />
      <div className="month-nav">
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mois précédent">
          <Icon name="ui-back" size={20} />
        </button>
        <b>{monthLabel(month)}</b>
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mois suivant">
          <Icon name="ui-next" size={20} />
        </button>
      </div>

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
          <div className="card budget-total">
            <div className="spread">
              <div>
                <div className="eyebrow">Reste à dépenser</div>
                <div className={`big-amount ${data.total_allocated - data.total_spent < 0 ? "bad" : ""}`}>{fcfa(data.total_allocated - data.total_spent)}</div>
              </div>
              <div className="right">
                <div className="muted small">{fcfa(data.total_spent)} dépensés</div>
                <div className="muted small">sur {fcfa(data.total_allocated)}</div>
              </div>
            </div>
            <Gauge ratio={ratio} />
            {isCurrent && (
              <div className="muted small">
                {pct(ratio)} du budget utilisé · {pct(elapsed)} du mois écoulé{" "}
                {ratio > elapsed + 0.1 ? "— tu dépenses plus vite que prévu" : ratio < elapsed - 0.1 ? "— bien maîtrisé" : ""}
              </div>
            )}
          </div>

          <div className="envelopes">
            {data.envelopes.map((e) => {
              const c = categoryById(e.category_id);
              return (
                <div className={`card envelope ${e.level}`} key={e.category_id}>
                  <div className="spread">
                    <b className="chip-icon">
                      <Icon name={c?.icon} size={20} />
                      {c?.name}
                    </b>
                    <span className={e.remaining < 0 ? "bad" : ""}>
                      {e.remaining < 0 ? `−${short(-e.remaining)} dépassé` : `${short(e.remaining)} restant`}
                    </span>
                  </div>
                  <Gauge ratio={e.ratio} />
                  <div className="spread muted small">
                    <span>{fcfa(e.spent)} dépensés</span>
                    <span>sur {fcfa(e.amount)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {data.unbudgeted_spent > 0 && <div className="callout info">{fcfa(data.unbudgeted_spent)} dépensés dans des catégories sans enveloppe.</div>}
        </>
      )}

      <BudgetEditor open={editing} onClose={() => setEditing(false)} month={month} budget={data} onSaved={() => toast.ok("Budget enregistré")} />
      {toast.node}
    </>
  );
}
