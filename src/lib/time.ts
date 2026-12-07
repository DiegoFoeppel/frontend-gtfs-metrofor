const TIME_ZONE = "America/Fortaleza";

/** Minutos desde a meia-noite, no fuso de Fortaleza (independe do fuso do aparelho). */
export function nowMinutes(date = new Date()): number {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

/** "HH:MM" ou "HH:MM:SS" → minutos (aceita 24h+, como o padrão GTFS). */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export type NextTrain = { time: string; inMinutes: number };

/** Primeiro horário a partir de agora, ou null se não há mais partidas hoje. */
export function nextTrain(horarios: string[], now: number): NextTrain | null {
  let best: NextTrain | null = null;
  for (const time of horarios) {
    const diff = toMinutes(time) - now;
    if (diff >= 0 && (!best || diff < best.inMinutes)) {
      best = { time, inMinutes: diff };
    }
  }
  return best;
}

export function formatEta(inMinutes: number): string {
  if (inMinutes === 0) return "agora";
  if (inMinutes < 60) return `em ${inMinutes} min`;
  const h = Math.floor(inMinutes / 60);
  const m = inMinutes % 60;
  return m ? `em ${h}h${String(m).padStart(2, "0")}` : `em ${h}h`;
}

/** Dias da semana sem operação (0 = domingo). O calendar do feed diz que há serviço todo dia, mas não é verdade. */
export const NO_SERVICE_WEEKDAYS = [0];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function hasServiceToday(date = new Date()): boolean {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
  }).format(date);
  return !NO_SERVICE_WEEKDAYS.includes(WEEKDAYS.indexOf(name));
}

/** Data "YYYY-MM-DD" no fuso de Fortaleza. */
export function todayISO(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Soma dias a uma data "YYYY-MM-DD" (meio-dia UTC evita virada por fuso). */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Há operação nessa data ("YYYY-MM-DD")? Mesma regra de hasServiceToday. */
export function hasServiceOn(iso: string): boolean {
  return !NO_SERVICE_WEEKDAYS.includes(new Date(`${iso}T12:00:00Z`).getUTCDay());
}

/** "domingo, 07/12" */
export function formatDateLabel(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(`${iso}T12:00:00Z`));
}
