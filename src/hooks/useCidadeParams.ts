import { DEFAULT_CITY, getCity, isAvailableCity } from "@/config/cities";
import { isItdpCity } from "@/config/itdpCities";
import type { AnyCity } from "@/components/CitySelect";
import { useSearchParams } from "react-router";

export function useCidadeParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCidade = searchParams.get("cidade");

  // Se não houver parâmetro ou for inválido, faz fallback seguro para a cidade padrão
  const cidade = isAvailableCity(rawCidade) ? rawCidade : DEFAULT_CITY;
  // cidade sem GTFS: tem tela própria, e `cidade` fica na padrão
  const itdpCidade = isItdpCity(rawCidade) ? rawCidade : null;

  const { center, zoom } = getCity(cidade);

  const setCidade = (novaCidade: AnyCity) => {
    setSearchParams(
      (prev) => {
        prev.set("cidade", novaCidade);
        return prev;
      },
      { replace: true }, // Evita encher o histórico do botão "Voltar" a cada troca
    );
  };

  return { cidade, itdpCidade, center, zoom, setCidade };
}
