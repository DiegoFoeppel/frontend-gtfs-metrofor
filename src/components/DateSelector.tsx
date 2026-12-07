import { useId } from "react";
import { addDays, formatDateLabel, todayISO } from "@/lib/time";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

const DAYS_AHEAD = 5;

type Props = {
  date: string; // YYYY-MM-DD
  onChange: (date: string) => void;
};

function label(iso: string, today: string) {
  if (iso === today) return `Hoje · ${formatDateLabel(iso)}`;
  if (iso === addDays(today, 1)) return `Amanhã · ${formatDateLabel(iso)}`;
  return formatDateLabel(iso);
}

/** Escolhe o dia da consulta: hoje e os próximos 5 dias. */
export function DateSelector({ date, onChange }: Props) {
  const today = todayISO();
  const options = Array.from({ length: DAYS_AHEAD + 1 }, (_, i) =>
    addDays(today, i),
  );
  // Se a meia-noite passou com um dia já escolhido, ele continua na lista.
  if (!options.includes(date)) options.unshift(date);

  const labelId = useId();

  return (
    <div className='shrink-0 space-y-1.5'>
      <span
        id={labelId}
        className='block text-xs font-medium text-muted-foreground'
      >
        Alterar data
      </span>
    <Select
      items={options.map((d) => ({ label: label(d, today), value: d }))}
      value={date}
      onValueChange={(v) => v && onChange(v)}
    >
      <SelectTrigger
        className='w-full capitalize'
        aria-labelledby={labelId}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((d) => (
            <SelectItem key={d} value={d} className='capitalize'>
              {label(d, today)}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
    </div>
  );
}
