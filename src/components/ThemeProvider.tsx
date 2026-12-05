import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  aplicarTema,
  getTemaInicial,
  ThemeContext,
} from "../hooks/useTheme";
import type { Tema } from "../hooks/useTheme";

/** Provider do tema (escuro = identidade padrao; claro = variante branca).
    Mora em arquivo próprio, exportando só componente, para o fast refresh. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(getTemaInicial);

  useEffect(() => {
    aplicarTema(tema);
  }, [tema]);

  const alternar = () => setTema((prev) => (prev === "dark" ? "light" : "dark"));
  const definir = (t: Tema) => setTema(t);

  return (
    <ThemeContext.Provider value={{ tema, alternar, definir }}>
      {children}
    </ThemeContext.Provider>
  );
}
