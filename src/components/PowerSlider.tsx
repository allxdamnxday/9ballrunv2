interface Props {
  value: number;
  onChange: (power: number) => void;
}

export default function PowerSlider({ value, onChange }: Props) {
  const speed = (0.5 + value * 4.5).toFixed(1);
  const percent = Math.round(value * 100);

  // Color gradient from green to yellow to red
  let barColor: string;
  if (value < 0.33) barColor = '#7ecf82';
  else if (value < 0.66) barColor = '#f5d000';
  else barColor = '#d42426';

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-baseline">
        <span className="text-xs text-pool-muted uppercase tracking-wider">Power</span>
        <span className="text-xs text-pool-muted">{speed} m/s</span>
      </div>

      <div className="relative">
        <input
          type="range"
          min={0}
          max={100}
          value={percent}
          onChange={(e) => onChange(Number(e.target.value) / 100)}
          className="w-full h-2 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, ${barColor} ${percent}%, rgba(90,122,92,0.3) ${percent}%)`,
          }}
        />
      </div>

      <div className="text-center text-sm font-mono" style={{ color: barColor }}>
        {percent}%
      </div>
    </div>
  );
}
