import { CloudIcon, RainIcon, SnowIcon, StormIcon, SunIcon } from '../ui/Icons.jsx';

const ICONS = {
  clear: SunIcon,
  cloudy: CloudIcon,
  fog: CloudIcon,
  rain: RainIcon,
  snow: SnowIcon,
  storm: StormIcon,
};
const WET = new Set(['rain', 'snow', 'storm']);
const SHOW_RAIN_CHANCE_FROM = 30; // below this, the percentage is just noise

// One day's forecast in a few characters. UI only
export function WeatherChip({ weather }) {
  const Icon = ICONS[weather.kind] ?? CloudIcon;
  const showChance =
    weather.rainChance !== null && weather.rainChance >= SHOW_RAIN_CHANCE_FROM;
  const label = `${weather.label}. High ${weather.tempMax}°, low ${weather.tempMin}°${
    weather.rainChance === null ? '' : `, ${weather.rainChance}% chance of rain`
  }`;

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-1 text-xs font-normal normal-case tracking-normal ${
        WET.has(weather.kind) ? 'text-accent' : 'text-muted'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {weather.tempMax}° / {weather.tempMin}°{showChance && ` · ${weather.rainChance}%`}
    </span>
  );
}
