import { useEffect, useMemo, useState } from "react";
import { mutate, useRefs, type Transaction, type TxType } from "../api";
import { fcfa, parseAmount, todayISO } from "../format";
import { Icon } from "./Icon";
import { AmountField, Chips, Segmented, Sheet } from "./ui";

const LAST_KEY = "coffre.last";
type Last = Partial<Record<TxType, { pocket?: number; category?: number; to?: number }>>;
const readLast = (): Last => JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}");

/**
 * Saisie rapide d'une transaction (objectif : 10 secondes).
 * Type → montant → catégorie → poche → Enregistrer. La dernière poche et
 * catégorie utilisées sont pré-sélectionnées.
 */
export function TransactionForm({
  open,
  onClose,
  editing,
  initialType = "expense",
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editing?: Transaction | null;
  initialType?: TxType;
  onSaved?: (msg: string) => void;
}) {
  const { pockets, categories, pocketById } = useRefs();
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [pocketId, setPocketId] = useState<number | null>(null);
  const [toPocketId, setToPocketId] = useState<number | null>(null);
  const [label, setLabel] = useState("");
  const [date, setDate] = useState(todayISO());
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Réinitialisation à l'ouverture
  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategoryId(editing.category_id);
      setPocketId(editing.pocket_id);
      setToPocketId(editing.to_pocket_id);
      setLabel(editing.label);
      setDate(editing.date);
      setMore(true);
    } else {
      setType(initialType);
      setAmount("");
      setLabel("");
      setDate(todayISO());
      setMore(false);
    }
  }, [open, editing, initialType]);

  // Valeurs par défaut "dernière utilisée" quand on change de type
  useEffect(() => {
    if (!open || editing) return;
    const last = readLast()[type] ?? {};
    const firstPocket = pockets[0]?.id ?? null;
    setPocketId(pockets.some((p) => p.id === last.pocket) ? last.pocket! : firstPocket);
    setToPocketId(pockets.some((p) => p.id === last.to) ? last.to! : pockets.find((p) => p.id !== firstPocket)?.id ?? null);
    setCategoryId(type === "transfer" ? null : categories.some((c) => c.id === last.category && c.kind === type) ? last.category! : null);
  }, [open, type, editing, pockets, categories]);

  const cats = useMemo(() => categories.filter((c) => c.kind === type), [categories, type]);
  const value = parseAmount(amount);
  const pocket = pocketById(pocketId);
  const freeAfter = pocket ? pocket.free - (Number.isFinite(value) ? value : 0) + (editing?.type !== "income" && editing?.pocket_id === pocketId ? editing.amount : 0) : 0;
  const eatsVaults = type !== "income" && pocket && pocket.allocated > 0 && freeAfter < 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!Number.isFinite(value) || value <= 0) return setError("Montant invalide");
    if (!pocketId) return setError("Choisis une poche");
    if (type === "transfer" && (!toPocketId || toPocketId === pocketId)) return setError("Choisis une poche de destination différente");
    setBusy(true);
    try {
      const body = {
        type,
        amount: value,
        date,
        label: label.trim(),
        pocket_id: pocketId,
        to_pocket_id: type === "transfer" ? toPocketId : null,
        category_id: type === "transfer" ? null : categoryId,
      };
      if (editing) await mutate(`/transactions/${editing.id}`, "PUT", body);
      else await mutate("/transactions", "POST", body);
      const last = readLast();
      last[type] = { pocket: pocketId, category: categoryId ?? undefined, to: toPocketId ?? undefined };
      localStorage.setItem(LAST_KEY, JSON.stringify(last));
      onSaved?.(editing ? "Transaction modifiée" : type === "income" ? `+${fcfa(value)} enregistré` : `${fcfa(value)} enregistré`);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing || !confirm("Supprimer cette transaction ?")) return;
    await mutate(`/transactions/${editing.id}`, "DELETE");
    onSaved?.("Transaction supprimée");
    onClose();
  }

  const pocketOptions = (exclude?: number | null) =>
    pockets
      .filter((p) => p.id !== exclude)
      .map((p) => ({
        value: p.id,
        color: p.color,
        label: (
          <span className="chip-two">
            <b>{p.name}</b>
            <small>{p.allocated ? `${fcfa(p.free)} libre` : fcfa(p.balance)}</small>
          </span>
        ),
      }));

  return (
    <Sheet open={open} onClose={onClose} title={editing ? "Modifier" : "Nouvelle transaction"}>
      {pockets.length === 0 ? (
        <p className="muted">Crée d'abord une poche (cash, Orange Money…) dans le profil.</p>
      ) : (
        <form onSubmit={submit} className="form">
          <Segmented
            value={type}
            onChange={setType}
            options={[
              { value: "expense", label: "Dépense" },
              { value: "income", label: "Entrée" },
              { value: "transfer", label: "Transfert" },
            ]}
          />
          <AmountField value={amount} onChange={setAmount} autoFocus={!editing} />
          {amount && Number.isFinite(value) && <div className="amount-preview">{fcfa(value)}</div>}

          {type !== "transfer" && (
            <div className="field">
              <label>Catégorie</label>
              <Chips value={categoryId} onChange={(v) => setCategoryId(v === categoryId ? null : v)} options={cats.map((c) => ({ value: c.id, label: <span className="chip-icon"><Icon name={c.icon} size={18} />{c.name}</span>, color: c.color }))} />
            </div>
          )}

          <div className="field">
            <label>{type === "income" ? "Arrive dans" : type === "transfer" ? "Depuis" : "Payé avec"}</label>
            <Chips value={pocketId} onChange={setPocketId} options={pocketOptions()} />
          </div>

          {type === "transfer" && (
            <div className="field">
              <label>Vers</label>
              <Chips value={toPocketId} onChange={setToPocketId} options={pocketOptions(pocketId)} />
            </div>
          )}

          {eatsVaults && (
            <div className="callout warn">
              <Icon name="warning" size={18} />
              Ce montant dépasse le libre de {pocket!.name} : tu entames {fcfa(-freeAfter)} fléchés vers tes coffres.
            </div>
          )}

          {more ? (
            <>
              <div className="field">
                <label>Libellé</label>
                <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex. Taxi Cocody" maxLength={140} />
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </>
          ) : (
            <button type="button" className="link-btn" onClick={() => setMore(true)}>
              + Libellé, date
            </button>
          )}

          {error && <div className="callout bad">{error}</div>}
          <button className="btn primary big" disabled={busy}>
            {busy ? "…" : "Enregistrer"}
          </button>
          {editing && (
            <button type="button" className="btn danger-ghost" onClick={remove}>
              Supprimer
            </button>
          )}
        </form>
      )}
    </Sheet>
  );
}
