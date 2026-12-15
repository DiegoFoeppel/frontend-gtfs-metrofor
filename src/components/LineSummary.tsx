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

/** Etiqueta de texto (tipo de transporte, situação). */
export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={`font-medium ${className ?? ""}`}>{children}</span>;
}

/** Bolinha com a cor da linha, antes do nome. */
export const LineDot = ({ color }: { color: string }) => (
  <span
    aria-hidden
    className='mr-2 inline-block size-2.5 rounded-full'
    style={{ backgroundColor: color }}
  />
);

/** Etiqueta do tipo de veículo: Metrô ou VLT. */
export function LineTypeBadge({ line, className }: { line: CompleteRoute; className?: string }) {
  return (
    <Tag className={className}>{line.properties.type ? "Metrô" : "VLT"}</Tag>
  );
}

/** Quantidade de estações (nada se o dado não existir). */
export function LineStopCount({ line }: { line: CompleteRoute }) {
  return <StopCount count={line.properties.stopCount} />;
}

export function StopCount({ count }: { count?: number }) {
  if (!count) return null;

  return (
    <span className='flex items-center gap-1 whitespace-nowrap'>
      <MapPin className='size-3.5' aria-hidden />
      {count} {count === 1 ? "estação" : "estações"}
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
