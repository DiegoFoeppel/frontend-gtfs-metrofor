import { TriangleAlert } from "lucide-react";

/** Aviso curto sobre a operação (obras, domingos...). */
export function NoticeBox({ children }: { children: React.ReactNode }) {
  return (
    <p className='flex shrink-0 gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm'>
      <TriangleAlert className='mt-0.5 size-4 shrink-0' aria-hidden />
      <span>{children}</span>
    </p>
  );
}
