import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api, setToken } from "./api";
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
  { to: "/", label: "Accueil", icon: "◎", end: true },
  { to: "/transactions", label: "Transactions", icon: "⇅" },
  { to: "/coffres", label: "Coffres", icon: "▣" },
  { to: "/budget", label: "Budget", icon: "◔" },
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
      <img src="/icon.svg" alt="" width={72} height={72} />
      <h1>Coffre</h1>
      <form onSubmit={submit} className="form">
        <input type="password" autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="Code d'accès" />
        {error && <div className="callout bad">{error}</div>}
        <button className="btn primary big">Entrer</button>
      </form>
    </div>
  );
}

export default function App() {
  const [locked, setLocked] = useState(false);
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const { pathname } = useLocation();

  useEffect(() => {
    const onUnauthorized = () => setLocked(true);
    window.addEventListener("coffre:unauthorized", onUnauthorized);
    return () => window.removeEventListener("coffre:unauthorized", onUnauthorized);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (locked) return <Login onDone={() => location.reload()} />;

  const showFab = pathname === "/" || pathname === "/transactions";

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

      {showFab && (
        <button className="fab" onClick={() => setAdding(true)} aria-label="Nouvelle transaction">
          +
        </button>
      )}

      <nav className="tabbar">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? "active" : "")}>
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>

      <TransactionForm open={adding} onClose={() => setAdding(false)} onSaved={toast.ok} />
      {toast.node}
    </div>
  );
}
