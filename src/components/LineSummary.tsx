import { ArrowLeftRight, MapPin } from "lucide-react";
import type { CompleteRoute } from "@/types";

/** Terminais da linha, nos dois sentidos ("Parangaba ⇄ Mucuripe"). */
export function LineDirections({ line }: { line: CompleteRoute }) {
  const [from, to] = line.properties.description.split(/\s+-\s+/);

  return to ? (
    <span className='flex flex-wrap items-center gap-x-1.5'>
      {from}
      <ArrowLeftRight className='size-3.5' role='img' aria-label='e' />
      {to}
    </span>
  ) : (
    <span>{line.properties.description}</span>
  );
}

/** Etiqueta do tipo de veículo: Metrô ou VLT. */
export function LineTypeBadge({ line, className }: { line: CompleteRoute; className?: string }) {
  return (
    <span className={`rounded border px-1.5 font-medium ${className ?? ""}`}>
      {line.properties.type ? "Metrô" : "VLT"}
    </span>
  );
}

/** Quantidade de estações (nada se o dado não existir). */
export function LineStopCount({ line }: { line: CompleteRoute }) {
  const { stopCount } = line.properties;
  if (!stopCount) return null;

  return (
    <span className='flex items-center gap-1 whitespace-nowrap'>
      <MapPin className='size-3.5' aria-hidden />
      {stopCount} estações
    </span>
  );
}

/** Resumo empilhado da linha (cabeçalho do painel): terminais, tipo e quantidade de estações. */
export function LineSummary({ line }: { line: CompleteRoute }) {
  return (
    <span className='flex flex-col gap-1 whitespace-normal text-sm text-muted-foreground'>
      <LineDirections line={line} />
      <span className='flex items-center gap-2'>
        <LineTypeBadge line={line} />
        <LineStopCount line={line} />
      </span>
    </span>
  );
}
