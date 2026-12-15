import type { ReactNode } from "react";
import { CommandItem } from "./ui/command";

type Props = {
  value: string;
  color: string;
  name: string;
  /** Etiquetas à direita do nome (tipo de transporte, situação). */
  tags: ReactNode;
  /** Linhas abaixo do nome (terminais, quantidade de estações). */
  details: ReactNode;
  onSelect: () => void;
};

/** Item da lista de linhas, igual para as cidades com e sem horários. */
export function LineListItem({ value, color, name, tags, details, onSelect }: Props) {
  return (
    <CommandItem
      className='cursor-pointer gap-3 py-3 pr-1 md:py-2 [&>svg]:hidden' /* [&>svg]:hidden tira o "check" invisível do CommandItem, que reservava 24 px à direita */
      value={value}
      onSelect={onSelect}
    >
      {/* CommandItem é um flex em linha (items-center): a bolinha fica numa coluna
          própria, centralizada na altura de todo o conteúdo */}
      <span className='size-3 shrink-0 rounded-full' style={{ background: color }} />
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex items-center gap-2'>
          <span className='min-w-0 flex-1 text-base leading-tight font-medium'>{name}</span>
          {tags}
        </div>
        <div className='flex flex-col gap-0.5 text-sm text-muted-foreground'>{details}</div>
      </div>
    </CommandItem>
  );
}
