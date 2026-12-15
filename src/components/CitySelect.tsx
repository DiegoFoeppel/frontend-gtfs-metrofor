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

type Props = { value: AnyCity; onChange: (city: AnyCity) => void };

/** Seletor de cidade, separando as que têm horários das que só têm linhas e estações. */
export function CitySelect({ value, onChange }: Props) {
  const groups = [
    { label: "Com horários", cities: availableCities() },
    { label: "Só linhas e estações", cities: ITDP_CITIES },
  ];

  return (
    <div className='space-y-1.5'>
      <span id='city-label' className='block text-sm font-medium text-muted-foreground'>
        Escolher cidade
      </span>
      <Select
        items={groups.flatMap((g) => [...g.cities])}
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
