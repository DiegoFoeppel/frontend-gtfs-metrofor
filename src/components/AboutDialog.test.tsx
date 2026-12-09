import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AboutDialog from "./AboutDialog";
import { ABOUT } from "@/config/about";

afterEach(() => {
  ABOUT.pixKey = "";
  ABOUT.contact = "";
});

describe("AboutDialog", () => {
  it("abre com o aviso, as fontes e a citação exigida do Ipplan", async () => {
    render(<AboutDialog />);
    expect(screen.queryByText(/projeto independente/i)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /sobre e fontes/i }));

    expect(screen.getByText(/sem vínculo com o Metrofor/i)).toBeTruthy();
    expect(screen.getByText(/Fortaleza em Mapas \(Ipplan Fortaleza\)/)).toBeTruthy();
    expect(screen.getByText(/Lei nº\s*12\.527\/2011/)).toBeTruthy();
    expect(screen.getByText(/OpenStreetMap contributors/)).toBeTruthy();
    const repo = screen.getByRole("link", { name: /repositório no github/i });
    expect(repo.getAttribute("href")).toBe(ABOUT.githubUrl);
    expect(repo.getAttribute("rel")).toContain("noopener");
  });

  it("sem chave Pix, a seção de apoio não aparece", async () => {
    render(<AboutDialog />);
    await userEvent.click(screen.getByRole("button", { name: /sobre e fontes/i }));
    expect(screen.queryByText(/apoie o projeto/i)).toBeNull();
  });

  it("com chave Pix, mostra e copia", async () => {
    ABOUT.pixKey = "chave-aleatoria-123";
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<AboutDialog />);
    await userEvent.click(screen.getByRole("button", { name: /sobre e fontes/i }));
    expect(screen.getByText("chave-aleatoria-123")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /copiar/i }));
    expect(writeText).toHaveBeenCalledWith("chave-aleatoria-123");
    expect(await screen.findByText("Copiado")).toBeTruthy();
  });
});
