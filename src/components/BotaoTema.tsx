import { useTheme } from "../hooks/useTheme";

interface Props {
  className?: string;
}

export function BotaoTema({ className = "" }: Props) {
  const { tema, alternar } = useTheme();

  return (
    <button
      type="button"
      onClick={alternar}
      className={`p-1.5 rounded-md text-brand-muted dark:text-slate-400 hover:bg-brand-bg dark:hover:bg-slate-800 transition-colors flex items-center justify-center ${className}`}
      title="Alternar modo escuro/claro"
      aria-label="Alternar tema"
    >
      {tema === "dark" ? (
        <svg className="w-5 h-5 stroke-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
        </svg>
      ) : (
        <svg className="w-5 h-5 stroke-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
        </svg>
      )}
    </button>
  );
}
