import { maskCNPJ } from "../lib/format";
import { campoMenorCls } from "./ui/estilos";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const inputCls = campoMenorCls;

/**
 * Permite cadastrar mais de um CNPJ para o mesmo cliente. Os valores continuam
 * gravados num único campo de texto (kickoffs.cliente_cnpj), separados por
 * vírgula, para não quebrar exports e telas que apenas exibem o campo.
 */
export function ListaCNPJ({ value, onChange }: Props) {
  const cnpjs = value.trim() ? value.split(/[,;\n]/).map((c) => c.trim()) : [""];
  const salvar = (novos: string[]) =>
    onChange(
      novos
        .map((c) => c.trim())
        .filter((c, i) => c !== "" || i === 0)
        .join(", "),
    );

  return (
    <div className="space-y-2">
      {cnpjs.map((cnpj, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="text"
            value={cnpj}
            onChange={(e) => {
              const novos = [...cnpjs];
              novos[i] = maskCNPJ(e.target.value);
              onChange(novos.join(", "));
            }}
            className={`${inputCls} font-mono`}
            placeholder="00.000.000/0000-00"
          />
          {cnpjs.length > 1 && (
            <button
              type="button"
              onClick={() => salvar(cnpjs.filter((_, j) => j !== i))}
              className="shrink-0 w-8 h-8 rounded-md border border-brand-border text-brand-muted hover:border-red-400 hover:text-red-500"
              aria-label="Remover CNPJ"
            >
              −
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...cnpjs, ""].join(", "))}
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
      >
        + Adicionar CNPJ
      </button>
    </div>
  );
}
