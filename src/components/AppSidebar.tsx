import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { StopContent } from "./StationInfo";
import LineInfo from "./LineInfo";
import ListContent from "./ListContent";
import { ItdpPanel } from "./ItdpPanel";
import type { AnyCity } from "./CitySelect";
import type { ItdpCityId } from "@/config/itdpCities";
import type { ItdpView } from "@/hooks/useItdpView";
import { Button } from "./ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "./ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import type { City, CompleteRoute, Stop } from "@/types";

type Props = {
  city: City;
  onCityChange: (city: AnyCity) => void;
  /** Preenchido quando a cidade escolhida não tem GTFS. */
  itdp: { cityId: ItdpCityId; view: ItdpView } | null;
  routes: CompleteRoute[];
  stops: Stop[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectRoute: (line: CompleteRoute) => void;
  onSelectStop: (stop: Stop) => void;
  stop: Stop | null;
  line: CompleteRoute | null;
  clearStop: () => void;
  clearLine: () => void;
};

// Snap points do bottom sheet (estilo CityMapper): só o topo, metade, quase tela cheia.
const PEEK = "132px";
const HALF = 0.5;
const FULL = 0.92;
const SNAP_POINTS = [PEEK, HALF, FULL];

const AppSidebar = ({ open, onOpenChange, ...content }: Props) => {
  const isMobile = useIsMobile();
  const [snap, setSnap] = useState<string | number | null>(HALF);

  // Sincroniza o snap quando o pai abre/fecha o painel (ex.: tocar numa estação no mapa).
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setSnap(open ? (snap === PEEK ? HALF : snap) : PEEK);
  }

  const body: ReactNode = content.itdp ? (
    <ItdpPanel
      key={content.itdp.cityId}
      cityId={content.itdp.cityId}
      view={content.itdp.view}
      onCityChange={content.onCityChange}
    />
  ) : content.stop ? (
    <StopContent stop={content.stop} clearStop={content.clearStop} />
  ) : content.line ? (
    <LineInfo line={content.line} clearLine={content.clearLine} />
  ) : (
    <ListContent
      city={content.city}
      routes={content.routes}
      stops={content.stops}
      onSelectRoute={content.onSelectRoute}
      onSelectStop={content.onSelectStop}
      onCityChange={content.onCityChange}
    />
  );

  if (isMobile) {
    return (
      <Drawer
        open
        modal={false}
        disablePointerDismissal
        showSwipeHandle
        snapPoints={SNAP_POINTS}
        snapPoint={snap}
        // Um gesto = um ponto: sem isso, um arrasto rápido pulava do topo ao rodapé.
        snapToSequentialPoints
        onSnapPointChange={(next) => {
          setSnap(next);
          setPrevOpen(next !== PEEK);
          onOpenChange(next !== PEEK);
        }}
      >
        <DrawerContent aria-label='Linhas e estações' className='shadow-2xl [&_[data-slot=drawer-swipe-handle]]:h-7! [&_[data-slot=drawer-swipe-handle]]:items-center!'>
          <DrawerTitle className='sr-only'>Linhas e estações</DrawerTitle>
          {/* O popup tem 100dvh; só a parte acima do offset do snap é visível. */}
          <div
            // Só a tela cheia rola as listas; antes disso, arrastar sobre elas move o painel.
            className={cn(
              'flex min-h-0 flex-col gap-3 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]',
              snap !== FULL &&
                '[&_.touch-pan-y]:touch-none! [&_.touch-pan-y]:overflow-hidden!',
            )}
            style={{ height: "calc(100dvh - var(--drawer-snap-point-offset, 0px) - 0.75rem)" }}
          >
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <div
      className={cn(
        'absolute inset-y-0 left-0 z-10 w-96 transition-transform duration-300',
        !open && '-translate-x-full',
      )}
    >
      <aside
        aria-label='Painel de linhas e estações'
        inert={!open}
        className='flex h-full flex-col gap-3 border-r bg-background p-4 shadow-xl'
      >
        {body}
      </aside>

      {/* Alça na borda do painel: abre/recolhe e fica visível mesmo fechado. */}
      <Button
        variant='outline'
        onClick={() => onOpenChange(!open)}
        aria-label={open ? 'Recolher painel' : 'Abrir painel'}
        aria-expanded={open}
        className='absolute top-1/2 -right-6 h-14 w-6 -translate-y-1/2 rounded-l-none border-l-0 bg-background px-0 shadow-md'
      >
        {open ? <ChevronLeft /> : <ChevronRight />}
      </Button>
    </div>
  );
};

export default AppSidebar;
