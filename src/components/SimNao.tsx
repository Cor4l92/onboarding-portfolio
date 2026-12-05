interface Props {
  /** null = ainda sem resposta (nenhuma caixa marcada). */
  value: boolean | null;
  onChange: (v: boolean) => void;
  /** Se informado, clicar de novo na caixa marcada volta para "sem resposta". */
  onLimpar?: () => void;
  /** Texto da opção positiva (padrão "Sim"). */
  labelSim?: string;
  /** Texto da opção negativa (padrão "Não"). */
  labelNao?: string;
  /** Linha de apoio abaixo do rótulo, quando a resposta precisa de contexto. */
  descricaoSim?: string;
  descricaoNao?: string;
}

function Opcao({
  marcado,
  label,
  descricao,
  onClick,
}: {
  marcado: boolean;
  label: string;
  descricao?: string;
  onClick: () => void;
}) {
  return (
    <label
      className={`flex items-start gap-2 px-3 py-2 rounded-md border cursor-pointer text-sm ${
        marcado
          ? "border-brand-primary bg-brand-primary/10"
          : "border-brand-border bg-blue-50/70 hover:bg-blue-50 dark:bg-white/[0.03] hover:border-brand-primary/50"
      }`}
    >
      <input
        type="checkbox"
        checked={marcado}
        onChange={onClick}
        className="accent-brand-primary mt-0.5"
      />
      <span className="leading-snug">
        <span className="font-medium">{label}</span>
        {descricao && (
          <>
            <br />
            <span className="text-xs text-brand-muted">{descricao}</span>
          </>
        )}
      </span>
    </label>
  );
}

/**
 * Resposta de condição sim/não com dois checkboxes independentes (só um fica
 * marcado por vez). Substitui o checkbox único que trocava de rótulo.
 */
export function SimNao({
  value,
  onChange,
  onLimpar,
  labelSim = "Sim",
  labelNao = "Não",
  descricaoSim,
  descricaoNao,
}: Props) {
  const clicar = (v: boolean) => {
    if (onLimpar && value === v) onLimpar();
    else onChange(v);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Opcao
        marcado={value === true}
        label={labelSim}
        descricao={descricaoSim}
        onClick={() => clicar(true)}
      />
      <Opcao
        marcado={value === false}
        label={labelNao}
        descricao={descricaoNao}
        onClick={() => clicar(false)}
      />
    </div>
  );
}
