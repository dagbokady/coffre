import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { short } from "../format";
import { Icon } from "./Icon";
import { toggleHidden, useHidden } from "../privacy";

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer">
            <Icon name="ui-close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Bouton œil : masque/affiche tous les montants de l'app (préférence globale). */
export function EyeToggle() {
  const hidden = useHidden();
  return (
    <button className="icon-btn" onClick={toggleHidden} aria-label={hidden ? "Afficher les montants" : "Masquer les montants"} aria-pressed={hidden}>
      <Icon name={hidden ? "ui-eye-off" : "ui-eye"} size={20} />
    </button>
  );
}

export function PageHeader({ title, back, right }: { title: ReactNode; back?: string; right?: ReactNode }) {
  return (
    <header className="page-header">
      {back && (
        <Link to={back} className="icon-btn" aria-label="Retour">
          <Icon name="ui-back" size={22} />
        </Link>
      )}
      <h1>{title}</h1>
      <div className="spacer" />
      <EyeToggle />
      {right}
    </header>
  );
}

export function Progress({ value, color, marker }: { value: number; color?: string; marker?: number }) {
  const v = Math.max(0, Math.min(value, 1));
  return (
    <div className="progress">
      <div className="progress-fill" style={{ width: `${v * 100}%`, background: color }} />
      {marker !== undefined && marker > 0 && marker < 1 && <div className="progress-marker" style={{ left: `${marker * 100}%` }} />}
    </div>
  );
}

/** Jauge d'enveloppe : vert → orange → rouge. */
export function Gauge({ ratio }: { ratio: number }) {
  const tone = ratio > 1 ? "var(--bad)" : ratio >= 0.8 ? "var(--warn)" : "var(--good)";
  return <Progress value={ratio} color={tone} />;
}

export interface Slice {
  key: string | number;
  value: number;
  color: string;
  label: string;
}

/**
 * Anneau de répartition. `active` met un segment en avant (les autres s'estompent),
 * ce qui reflète la catégorie filtrée dans la liste.
 */
export function Donut({ slices, size = 140, center, active }: { slices: Slice[]; size?: number; center?: ReactNode; active?: string | number }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 54;
  const c = 2 * Math.PI * r;
  const gap = slices.length > 1 ? 3 : 0;
  let acc = 0;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label="Répartition">
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
        {total > 0 &&
          slices.map((s) => {
            const len = (s.value / total) * c;
            const on = active === undefined || active === s.key;
            const el = (
              <circle
                key={s.key}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={active === s.key ? 18 : 14}
                opacity={on ? 1 : 0.3}
                strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`}
                strokeDashoffset={-acc}
                transform="rotate(-90 70 70)"
                style={{ transition: "opacity .2s, stroke-width .2s" }}
              />
            );
            acc += len;
            return el;
          })}
      </svg>
      <div className="donut-center">{center}</div>
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={56} />
      </div>
      <div className="empty-title">{title}</div>
      {children && <div className="empty-body">{children}</div>}
    </div>
  );
}

export function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: ReactNode; color?: string }[];
  value: T | null | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button
          type="button"
          key={String(o.value)}
          className={`chip ${value === o.value ? "active" : ""}`}
          style={value === o.value && o.color ? { borderColor: o.color, background: `${o.color}22` } : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button type="button" key={o.value} className={value === o.value ? "active" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Champ montant avec raccourcis "k" et "m" et aperçu formaté. */
export function AmountField({
  value,
  onChange,
  autoFocus,
  placeholder = "0",
  allowNegative,
}: {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
  allowNegative?: boolean;
}) {
  return (
    <div className="amount-field">
      <input
        inputMode="decimal"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(allowNegative ? /[^\d\s.,kKmM-]/g : /[^\d\s.,kKmM]/g, ""))}
      />
      <span>FCFA</span>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "err" } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? <div className={`toast ${msg.tone}`}>{msg.text}</div> : null;
  return { node, ok: (text: string) => setMsg({ text, tone: "ok" }), err: (text: string) => setMsg({ text, tone: "err" }) };
}

export function Delta({ now, before, inverse }: { now: number; before: number; inverse?: boolean }) {
  if (!before) return null;
  const diff = now - before;
  if (diff === 0) return <span className="delta muted">=</span>;
  const good = inverse ? diff < 0 : diff > 0;
  return (
    <span className={`delta ${good ? "good" : "bad"}`}>
      <Icon name={diff > 0 ? "ui-up" : "ui-down"} size={12} /> {short(Math.abs(diff))}
    </span>
  );
}
