import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StopContent } from "./StationInfo";
import type { Stop } from "@/types";

const useStopsTimetables = vi.fn();
vi.mock("@/hooks/stops", () => ({
  useStopsTimetables: (...args: unknown[]) => useStopsTimetables(...args),
}));

const useStopRoutes = vi.fn();
vi.mock("@/hooks/routes", () => ({
  useStopRoutes: (...args: unknown[]) => useStopRoutes(...args),
}));

const lineA = { routeId: "A", routeLongName: "Linha A", routeColor: "d62828" };
const lineB = { routeId: "B", routeLongName: "Linha B", routeColor: "1d70b8" };

const stop: Stop = {
  stopId: "14",
  stopCode: "PCI",
  stopName: "Padre Cícero",
  stopLat: -3.74,
  stopLon: -38.54,
};

const timetables = [
  { routeId: "1", directionId: 0, sentido: "Carlito Benevides", horarios: ["11:50", "12:10", "12:30"] },
  { routeId: "1", directionId: 1, sentido: "Chico da Silva", horarios: ["11:00"] },
];

const ready = (data: unknown) => ({
  data,
  isLoading: false,
  isError: false,
  error: null,
  refetch: vi.fn(),
});

// Segunda-feira, 12:00 em Fortaleza (UTC-3)
const MONDAY_NOON = new Date("2026-03-09T15:00:00Z");
const SUNDAY_NOON = new Date("2026-03-08T15:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(MONDAY_NOON);
  useStopRoutes.mockReturnValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  useStopsTimetables.mockReset();
});

describe("StopContent", () => {
  it("mostra o próximo trem de cada sentido", () => {
    useStopsTimetables.mockReturnValue(ready({ timetables }));
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(screen.getByText("Sentido Carlito Benevides")).toBeInTheDocument();
    expect(screen.getByText("Sentido Chico da Silva")).toBeInTheDocument();
    // próximo do sentido 0: 12:10, em 10 min
    expect(screen.getAllByText("12:10").length).toBeGreaterThan(0);
    expect(screen.getByText(/em 10 min/)).toBeInTheDocument();
    // sentido 1 não tem mais partidas
    expect(screen.getByText("Sem mais partidas hoje")).toBeInTheDocument();
  });

  it("mostra a grade do dia aberta por padrão", () => {
    useStopsTimetables.mockReturnValue(ready({ timetables }));
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(screen.getByText("11:50")).toBeVisible();
    expect(screen.getByText("12:30")).toBeVisible();
  });

  it("com uma linha só, mostra o nome dela no topo, mesmo sem horários no dia", () => {
    useStopRoutes.mockReturnValue([lineA]);
    useStopsTimetables.mockReturnValue(ready({ timetables: [] }));
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(screen.getByText("Linha A")).toBeInTheDocument();
    expect(screen.queryByText("Horários da estação")).not.toBeInTheDocument();
  });

  it("com duas linhas no mesmo sentido, diz a linha de cada grade e que qualquer uma serve", () => {
    useStopRoutes.mockReturnValue([lineA, lineB]);
    useStopsTimetables.mockReturnValue(
      ready({
        timetables: [
          { routeId: "A", directionId: 1, sentido: "Recife", horarios: ["12:10"] },
          { routeId: "B", directionId: 1, sentido: "Recife", horarios: ["12:20"] },
        ],
      }),
    );
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(screen.getByText("Linha A")).toBeInTheDocument();
    expect(screen.getByText("Linha B")).toBeInTheDocument();
    expect(screen.getAllByText(/qualquer uma\s+serve/)).toHaveLength(1);
  });

  it("recolhe e mostra todas as grades de uma vez", async () => {
    vi.useRealTimers();
    useStopsTimetables.mockReturnValue(ready({ timetables }));
    render(<StopContent stop={stop} clearStop={() => {}} />);
    const grades = () => screen.getAllByRole("button", { name: "Grade do dia" });

    await userEvent.click(screen.getByRole("button", { name: "Recolher todas as grades" }));
    for (const g of grades()) expect(g).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(screen.getByRole("button", { name: "Mostrar todas as grades" }));
    for (const g of grades()) expect(g).toHaveAttribute("aria-expanded", "true");
  });

  it("avisa que não há operação aos domingos", () => {
    vi.setSystemTime(SUNDAY_NOON);
    useStopsTimetables.mockReturnValue(ready({ timetables }));
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(screen.getByText("Não há operação aos domingos.")).toBeInTheDocument();
    expect(screen.queryByText("Sentido Carlito Benevides")).not.toBeInTheDocument();
  });

  it("Recife no domingo: diz que não temos os horários e, em dezembro, avisa da abertura", () => {
    vi.setSystemTime(new Date("2026-12-20T15:00:00Z")); // domingo
    useStopsTimetables.mockReturnValue(ready({ timetables: [] }));
    render(<StopContent stop={{ ...stop, stopLat: -8.17, stopLon: -34.93 }} clearStop={() => {}} />);

    expect(screen.getByText(/Não temos os horários de domingo/)).toHaveTextContent("das 5h às 22h");
  });

  it("mostra mensagem quando a estação não tem horários", () => {
    useStopsTimetables.mockReturnValue(ready({ timetables: [] }));
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(
      screen.getByText("Nenhum horário previsto para esta estação hoje."),
    ).toBeInTheDocument();
  });

  it("mostra erro e permite tentar novamente", async () => {
    vi.useRealTimers();
    const refetch = vi.fn();
    useStopsTimetables.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Network Error"),
      refetch,
    });
    render(<StopContent stop={stop} clearStop={() => {}} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Network Error");
    await userEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("volta para a lista ao clicar na seta", async () => {
    vi.useRealTimers();
    const clearStop = vi.fn();
    useStopsTimetables.mockReturnValue(ready({ timetables }));
    render(<StopContent stop={stop} clearStop={clearStop} />);

    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(clearStop).toHaveBeenCalledOnce();
  });
});
