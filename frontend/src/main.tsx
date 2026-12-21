import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "@fontsource-variable/inter";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// Retire l'écran de démarrage une fois l'app affichée. La minuterie sert de filet :
// requestAnimationFrame et les transitions sont suspendus quand la page est en arrière-plan.
function hideSplash() {
  const splash = document.getElementById("splash");
  if (!splash || splash.classList.contains("out")) return;
  splash.classList.add("out");
  setTimeout(() => splash.remove(), 400);
}
requestAnimationFrame(hideSplash);
setTimeout(hideSplash, 50);
