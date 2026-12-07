import { useState } from "react";
import { hasServiceOn, todayISO } from "@/lib/time";

/**
 * Data consultada pelo usuário. `null` = "hoje" (acompanha a virada do dia);
 * qualquer outra data fixa a consulta nela.
 */
export function useServiceDate() {
  const [selected, setSelected] = useState<string | null>(null);
  const today = todayISO();
  const date = selected ?? today;
  const isToday = date === today;

  return {
    date,
    isToday,
    hasService: hasServiceOn(date),
    setDate: (next: string) => setSelected(next === todayISO() ? null : next),
  };
}
