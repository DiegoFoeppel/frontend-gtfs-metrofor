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

/** "Hoje · 15/12", "Qui · 17/12": curto para caber ao lado do sentido. */
function label(iso: string, today: string) {
  const [weekday, date] = formatDateLabel(iso).split(", ");
  if (iso === today) return `Hoje · ${date}`;
  if (iso === addDays(today, 1)) return `Amanhã · ${date}`;
  return `${weekday.slice(0, 3)} · ${date}`;
}

/** Escolhe o dia da consulta: hoje e os próximos 5 dias. */
export function DateSelector({ date, onChange }: Props) {
  const today = todayISO();
  const options = Array.from({ length: DAYS_AHEAD + 1 }, (_, i) =>
    addDays(today, i),
  );
  // Se a meia-noite passou com um dia já escolhido, ele continua na lista.
  if (!options.includes(date)) options.unshift(date);

  return (
    <div className='min-w-0 shrink-0'>
    <Select
      items={options.map((d) => ({ label: label(d, today), value: d }))}
      value={date}
      onValueChange={(v) => v && onChange(v)}
    >
      <SelectTrigger
        className='w-full capitalize'
        aria-label='Alterar data'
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
