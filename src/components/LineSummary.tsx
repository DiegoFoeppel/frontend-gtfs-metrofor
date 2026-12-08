import { ArrowLeftRight, MapPin } from "lucide-react";
import type { CompleteRoute } from "@/types";

/** Resumo da linha: terminais (nos dois sentidos), tipo e quantidade de estações. */
export function LineSummary({ line }: { line: CompleteRoute }) {
  const { description, type, stopCount } = line.properties;
  const [from, to] = description.split(/\s+-\s+/);

  return (
    <span className='flex flex-col gap-1 whitespace-normal text-xs text-muted-foreground'>
      {to ? (
        <span className='flex flex-wrap items-center gap-x-1.5'>
          {from}
          <ArrowLeftRight className='size-3' role='img' aria-label='e' />
          {to}
        </span>
      ) : (
        <span>{description}</span>
      )}
      <span className='flex items-center gap-2'>
        <span className='rounded border px-1.5 font-medium'>
          {type ? "Metrô" : "VLT"}
        </span>
        {stopCount ? (
          <span className='flex items-center gap-1'>
            <MapPin className='size-3' aria-hidden />
            {stopCount} estações
          </span>
        ) : null}
      </span>
    </span>
  );
}
