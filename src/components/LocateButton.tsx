import { LocateFixed } from "lucide-react";
import { Button } from "./ui/button";
import { useNearestStop } from "@/hooks/useNearestStop";
import type { Stop } from "@/types";

/** "Estação perto de mim", com a mensagem de erro. */
export function LocateButton({ stops, onFound }: { stops: Stop[]; onFound: (stop: Stop) => void }) {
  const { locate, isLocating, error } = useNearestStop(stops);

  return (
    <div className='space-y-1'>
      <Button
        variant='outline'
        className='w-full'
        disabled={isLocating}
        onClick={() => locate(({ stop }) => onFound(stop))}
      >
        <LocateFixed />
        {isLocating ? "Localizando..." : "Estação perto de mim"}
      </Button>
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </div>
  );
}
