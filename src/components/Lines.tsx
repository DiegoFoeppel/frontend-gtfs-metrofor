import { MapRoute } from "@/components/ui/map";
import type { CompleteRoute } from "@/types";

type Props = {
  routes: CompleteRoute[];
  onSelectLine: (line: CompleteRoute) => void;
  active?: string;
  /** Há uma linha selecionada (daqui ou de cidade sem horários): as outras apagam. */
  dimmed: boolean;
};

export function RouteExample({ routes, onSelectLine, active, dimmed }: Props) {
  return (
    <>
      {routes.map((line) => {
        const id = line.properties.routeId;

        return (
          <MapRoute
            key={id}
            id={id}
            onClick={() => onSelectLine(line)}
            coordinates={line.geometry.coordinates}
            color={line.properties.color}
            width={6}
            opacity={dimmed ? 0.35 : 1}
            active={id === active}
            activeOpacity={1}
          />
        );
      })}
    </>
  );
}
