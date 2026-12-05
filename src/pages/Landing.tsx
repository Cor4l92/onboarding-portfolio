import { Link } from "react-router-dom";
import { PageHero } from "../components/ui/PageHero";
import { cardCls } from "../components/ui/estilos";
import { useAuth } from "../hooks/useAuth";

const CARDS = [
  {
    to: "/handoff",
    page: "handoff",
    titulo: "Handoff",
    texto: "Passagem do comercial para a implantação: módulos, perfil fiscal, produção e dores.",
  },
  {
    to: "/historico",
    page: "historico",
    titulo: "Pipeline de onboarding",
    texto: "Carteira de clientes em kanban, por fase do funil, com a régua de progresso.",
  },
  {
    to: "/kickoff",
    page: "kickoff",
    titulo: "Kickoff",
    texto: "Roteiro da reunião de kickoff por cliente: etapas, cronograma e levantamento.",
  },
  {
    to: "/checklist",
    page: "checklist",
    titulo: "Checklist de validação",
    texto: "Itens de validação por etapa, com progresso e exportação em PDF/DOCX.",
  },
  {
    to: "/guias",
    page: "guias",
    titulo: "Guias",
    texto: "Biblioteca interna de PDFs com envio, busca por categoria e download por URL assinada.",
  },
];

export function Landing() {
  const { canAccess } = useAuth();
  return (
    <div className="max-w-5xl mx-auto p-6 flex flex-col gap-6">
      <PageHero
        eyebrow="Painel de onboarding"
        titulo="Onboarding Kickoff"
        subtitulo="Conduza o onboarding de clientes de um ERP: do handoff comercial ao primeiro sucesso."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {CARDS.filter((c) => canAccess(c.page)).map((c) => (
          <Link key={c.to} to={c.to} className={`${cardCls} p-5 hover:-translate-y-1 transition-transform`}>
            <h2 className="font-bold text-brand-text mb-1">{c.titulo}</h2>
            <p className="text-sm text-brand-muted">{c.texto}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
