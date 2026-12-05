import { useEffect, useRef } from "react";

interface Props {
  msg: string;
  tipo: "ok" | "erro";
  onClose: () => void;
}

export function Toast({ msg, tipo, onClose }: Props) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const t = setTimeout(() => onCloseRef.current(), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  const bg = tipo === "ok" ? "bg-emerald-600" : "bg-red-600";
  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => onCloseRef.current()}
      className={`fixed bottom-6 right-6 z-50 ${bg} text-white px-4 py-3 rounded-lg shadow-cardHover max-w-sm cursor-pointer`}
    >
      {msg}
    </div>
  );
}
