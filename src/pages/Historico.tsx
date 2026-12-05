import { ClienteList } from "../components/ClienteList";
import { Toast } from "../components/Toast";
import { Assinatura } from "../components/Assinatura";
import { useKickoff } from "../hooks/useKickoff";
import { PageHero } from "../components/ui/PageHero";

export function Historico({ readOnly = false }: { readOnly?: boolean }) {
  const hook = useKickoff();
  return (
    <div className="landing-bg grain min-h-screen flex flex-col">
      <main className="relative z-10 flex-1 w-full max-w-[1700px] mx-auto px-4 sm:px-6 py-6">
        <div className="mb-5">
          <PageHero
            compacto
            eyebrow="● Onboarding"
            titulo={readOnly ? "Clientes" : "Pipeline Onboarding"}
            subtitulo={
              readOnly
                ? "Clique no nome de um cliente para ver os detalhes."
                : "Acompanhe cada cliente da venda ao Primeiro Sucesso. Arraste os cards entre as fases."
            }
          />
        </div>
        <ClienteList hook={hook} readOnly={readOnly} />
      </main>
      <Assinatura />
      {hook.toast && (
        <Toast
          msg={hook.toast.msg}
          tipo={hook.toast.tipo}
          onClose={() => hook.setToast(null)}
        />
      )}
    </div>
  );
}
