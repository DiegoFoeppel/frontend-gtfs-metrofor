import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { availableCities, type City } from "@/config/cities";
import { ITDP_CITIES, type ItdpCityId } from "@/config/itdpCities";

export type AnyCity = City | ItdpCityId;

type Props = {
  value: AnyCity;
  onChange: (city: AnyCity) => void;
  /** Ícone de informação ao lado do rótulo. */
  hint?: React.ReactNode;
};

/** Seletor de cidade: as que têm horários primeiro, depois as demais. */
export function CitySelect({ value, onChange, hint }: Props) {
  const groups: { label: string; cities: readonly { value: string; label: string }[] }[] = [
    { label: "Com horários", cities: availableCities() },
    { label: "Só o mapa", cities: ITDP_CITIES },
  ];
  const cities = groups.flatMap((g) => g.cities);

  return (
    <div className='space-y-1.5'>
      <div className='flex items-center gap-1'>
        <span id='city-label' className='text-sm font-medium text-muted-foreground'>
          Escolher cidade
        </span>
        {hint}
      </div>
      <Select
        items={cities}
        value={value}
        onValueChange={(v) => v && onChange(v as AnyCity)}
      >
        <SelectTrigger className='w-full' aria-labelledby='city-label'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {groups.map((group) => (
            <SelectGroup key={group.label}>
              <SelectLabel>{group.label}</SelectLabel>
              {group.cities.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
