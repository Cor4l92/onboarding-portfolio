import { createContext, useContext } from "react";

export type Tema = "light" | "dark";

/** Tema inicial: o escolhido pelo usuário; padrão = identidade escura. */
export function getTemaInicial(): Tema {
  const salvo = localStorage.getItem("theme");
  return salvo === "light" ? "light" : "dark";
}

export function aplicarTema(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "dark");
  localStorage.setItem("theme", tema);
}

export type TemaCtx = {
  tema: Tema;
  alternar: () => void;
  definir: (t: Tema) => void;
};

/** Estado do tema compartilhado entre App (fundo), Sidebar e BotaoTema.
    O provider mora em components/ThemeProvider.tsx (só componente lá, para
    o fast refresh do Vite; aqui ficam contexto, hook e funções). */
export const ThemeContext = createContext<TemaCtx | null>(null);

export function useTheme(): TemaCtx {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme precisa estar dentro de <ThemeProvider>");
  return ctx;
}
