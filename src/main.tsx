import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { aplicarTema, getTemaInicial } from "./hooks/useTheme";

aplicarTema(getTemaInicial());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
