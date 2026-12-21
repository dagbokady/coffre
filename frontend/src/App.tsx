import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api, setToken, type TxType } from "./api";
import { BrandLogo } from "./components/Art";
import { Icon } from "./components/Icon";
import { TransactionForm } from "./components/TransactionForm";
import { useToast } from "./components/ui";
import Budget from "./pages/Budget";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Projections from "./pages/Projections";
import Transactions from "./pages/Transactions";
import VaultDetail from "./pages/VaultDetail";
import Vaults from "./pages/Vaults";

const TABS = [
  { to: "/", label: "Accueil", icon: "ui-home", end: true },
  { to: "/transactions", label: "Transactions", icon: "ui-transactions" },
  { to: "/coffres", label: "Coffres", icon: "ui-vaults" },
  { to: "/budget", label: "Budget", icon: "ui-budget" },
];

function Login({ onDone }: { onDone: () => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setToken(value.trim());
    try {
      await api("/pockets");
      onDone();
    } catch {
      setError("Code incorrect");
    }
  }
  return (
    <div className="login">
      <BrandLogo size={72} />
      <h1>Finanza</h1>
      <form onSubmit={submit} className="form">
        <input type="password" autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="Code d'accès" />
        {error && <div className="callout bad">{error}</div>}
        <button className="btn primary big">Entrer</button>
      </form>
    </div>
  );
}

/** Menu du bouton + : de bas en haut, l'action la plus fréquente au plus près du pouce. */
const FAB_ACTIONS: { type: TxType; label: string; icon: string }[] = [
  { type: "transfer", label: "Nouveau transfert", icon: "ui-swap" },
  { type: "income", label: "Nouvelle entrée", icon: "ui-in" },
  { type: "expense", label: "Nouvelle dépense", icon: "ui-out" },
];

export default function App() {
  const [locked, setLocked] = useState(false);
  const [adding, setAdding] = useState<TxType | null>(null);
  const toast = useToast();
  const { pathname } = useLocation();

  useEffect(() => {
    const onUnauthorized = () => setLocked(true);
    window.addEventListener("coffre:unauthorized", onUnauthorized);
    return () => window.removeEventListener("coffre:unauthorized", onUnauthorized);
  }, []);

  const [fabOpen, setFabOpen] = useState(false);
  useEffect(() => {
    const onAdd = (e: Event) => setAdding((e as CustomEvent<TxType>).detail ?? "expense");
    window.addEventListener("coffre:add", onAdd);
    return () => window.removeEventListener("coffre:add", onAdd);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    setFabOpen(false);
  }, [pathname]);

  if (locked) return <Login onDone={() => location.reload()} />;

  const showFab = pathname === "/transactions";

  return (
    <div className="app">
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/coffres" element={<Vaults />} />
          <Route path="/coffres/:id" element={<VaultDetail />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/projections" element={<Projections />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {showFab && fabOpen && (
        <div className="fab-backdrop" onClick={() => setFabOpen(false)}>
          <div className="fab-menu" role="menu" onClick={(e) => e.stopPropagation()}>
            {FAB_ACTIONS.map((a, i) => (
              <button
                key={a.type}
                role="menuitem"
                className={`fab-item q-${a.type}`}
                style={{ "--i": FAB_ACTIONS.length - 1 - i } as React.CSSProperties}
                onClick={() => {
                  setFabOpen(false);
                  setAdding(a.type);
                }}
              >
                <span>{a.label}</span>
                <span className="quick-disc">
                  <Icon name={a.icon} size={20} />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {showFab && (
        <button className={`fab ${fabOpen ? "open" : ""}`} onClick={() => setFabOpen(!fabOpen)} aria-label={fabOpen ? "Fermer le menu" : "Nouvelle opération"} aria-expanded={fabOpen}>
          <Icon name="ui-plus" size={26} />
        </button>
      )}

      <nav className="tabbar">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? "active" : "")}>
            <Icon name={t.icon} size={24} className="tab-icon" />
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>

      <TransactionForm open={!!adding} initialType={adding ?? "expense"} onClose={() => setAdding(null)} onSaved={toast.ok} />
      {toast.node}
    </div>
  );
}
