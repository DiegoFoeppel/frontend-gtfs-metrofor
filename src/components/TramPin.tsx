import { cn } from "cn";
import { TramFrontIcon } from "lucide-react";

export function TramPin({ active }: { active: boolean }) {
  return (
    <div
      className={cn(
        "text-background flex items-center justify-center rounded-full shadow-md transition-all",
        active
          ? "bg-primary text-primary-foreground ring-primary/30 size-8 ring-4"
          : "bg-foreground hover:bg-muted-foreground size-5.5",
      )}
    >
      <TramFrontIcon className={cn(active ? "size-5" : "size-3.5")} />
    </div>
  );
}
