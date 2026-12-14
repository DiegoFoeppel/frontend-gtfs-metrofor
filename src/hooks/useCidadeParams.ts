import { DEFAULT_CITY, getCity, isAvailableCity, type City } from "@/config/cities";
import { useSearchParams } from "react-router";

export function useCidadeParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCidade = searchParams.get("cidade");

  // Se não houver parâmetro ou for inválido, faz fallback seguro para a cidade padrão
  const cidade = isAvailableCity(rawCidade) ? rawCidade : DEFAULT_CITY;

  const { center, zoom } = getCity(cidade);

  const setCidade = (novaCidade: City) => {
    setSearchParams(
      (prev) => {
        prev.set("cidade", novaCidade);
        return prev;
      },
      { replace: true }, // Evita encher o histórico do botão "Voltar" a cada troca
    );
  };

  return { cidade, center, zoom, setCidade };
}
