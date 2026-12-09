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

/** Tipo (Metrô/VLT) e quantidade de estações. */
export function LineMeta({ line, className }: { line: CompleteRoute; className?: string }) {
  const { type, stopCount } = line.properties;

  return (
    <span className={`flex items-center gap-2 ${className ?? ""}`}>
      <span className='rounded border px-1.5 font-medium'>
        {type ? "Metrô" : "VLT"}
      </span>
      {stopCount ? (
        <span className='flex items-center gap-1 whitespace-nowrap'>
          <MapPin className='size-3.5' aria-hidden />
          {stopCount} estações
        </span>
      ) : null}
    </span>
  );
}

/** Resumo empilhado da linha (cabeçalho do painel): terminais, tipo e quantidade de estações. */
export function LineSummary({ line }: { line: CompleteRoute }) {
  return (
    <span className='flex flex-col gap-1 whitespace-normal text-sm text-muted-foreground'>
      <LineDirections line={line} />
      <LineMeta line={line} />
    </span>
  );
}
