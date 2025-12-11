import { useState } from "react";
import { cn } from "@/lib/utils";
import { ArrowUpDown, Ruler, Scale, Thermometer, Droplets, Clock } from "lucide-react";

type ConversionCategory = "length" | "weight" | "temperature" | "volume" | "time";

interface UnitConfig {
  name: string;
  units: { value: string; label: string; toBase: (v: number) => number; fromBase: (v: number) => number }[];
}

const conversionConfigs: Record<ConversionCategory, UnitConfig> = {
  length: {
    name: "Length",
    units: [
      { value: "m", label: "Meters", toBase: (v) => v, fromBase: (v) => v },
      { value: "km", label: "Kilometers", toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { value: "cm", label: "Centimeters", toBase: (v) => v / 100, fromBase: (v) => v * 100 },
      { value: "mm", label: "Millimeters", toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { value: "mi", label: "Miles", toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
      { value: "ft", label: "Feet", toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { value: "in", label: "Inches", toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
    ],
  },
  weight: {
    name: "Weight",
    units: [
      { value: "kg", label: "Kilograms", toBase: (v) => v, fromBase: (v) => v },
      { value: "g", label: "Grams", toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { value: "mg", label: "Milligrams", toBase: (v) => v / 1000000, fromBase: (v) => v * 1000000 },
      { value: "lb", label: "Pounds", toBase: (v) => v * 0.453592, fromBase: (v) => v / 0.453592 },
      { value: "oz", label: "Ounces", toBase: (v) => v * 0.0283495, fromBase: (v) => v / 0.0283495 },
    ],
  },
  temperature: {
    name: "Temperature",
    units: [
      { value: "c", label: "Celsius", toBase: (v) => v, fromBase: (v) => v },
      { value: "f", label: "Fahrenheit", toBase: (v) => (v - 32) * 5 / 9, fromBase: (v) => v * 9 / 5 + 32 },
      { value: "k", label: "Kelvin", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  volume: {
    name: "Volume",
    units: [
      { value: "l", label: "Liters", toBase: (v) => v, fromBase: (v) => v },
      { value: "ml", label: "Milliliters", toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { value: "gal", label: "Gallons (US)", toBase: (v) => v * 3.78541, fromBase: (v) => v / 3.78541 },
      { value: "qt", label: "Quarts", toBase: (v) => v * 0.946353, fromBase: (v) => v / 0.946353 },
      { value: "cup", label: "Cups", toBase: (v) => v * 0.236588, fromBase: (v) => v / 0.236588 },
    ],
  },
  time: {
    name: "Time",
    units: [
      { value: "s", label: "Seconds", toBase: (v) => v, fromBase: (v) => v },
      { value: "min", label: "Minutes", toBase: (v) => v * 60, fromBase: (v) => v / 60 },
      { value: "h", label: "Hours", toBase: (v) => v * 3600, fromBase: (v) => v / 3600 },
      { value: "d", label: "Days", toBase: (v) => v * 86400, fromBase: (v) => v / 86400 },
      { value: "wk", label: "Weeks", toBase: (v) => v * 604800, fromBase: (v) => v / 604800 },
    ],
  },
};

const categoryIcons: Record<ConversionCategory, typeof Ruler> = {
  length: Ruler,
  weight: Scale,
  temperature: Thermometer,
  volume: Droplets,
  time: Clock,
};

interface UnitConverterProps {
  className?: string;
  onCalculationDone?: (expression: string, result: string) => void;
}

export function UnitConverter({ className, onCalculationDone }: UnitConverterProps) {
  const [category, setCategory] = useState<ConversionCategory>("length");
  const [fromUnit, setFromUnit] = useState(conversionConfigs[category].units[0].value);
  const [toUnit, setToUnit] = useState(conversionConfigs[category].units[1].value);
  const [inputValue, setInputValue] = useState("");

  const config = conversionConfigs[category];

  const handleCategoryChange = (newCategory: ConversionCategory) => {
    setCategory(newCategory);
    setFromUnit(conversionConfigs[newCategory].units[0].value);
    setToUnit(conversionConfigs[newCategory].units[1].value);
    setInputValue("");
  };

  const swapUnits = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const convert = () => {
    if (!inputValue) return "";
    const value = parseFloat(inputValue);
    if (isNaN(value)) return "Error";

    const fromConfig = config.units.find((u) => u.value === fromUnit)!;
    const toConfig = config.units.find((u) => u.value === toUnit)!;

    const baseValue = fromConfig.toBase(value);
    const result = toConfig.fromBase(baseValue);
    const resultStr = result.toLocaleString(undefined, { maximumFractionDigits: 6 });
    
    // Report calculation for sharing
    onCalculationDone?.(`${value} ${fromConfig.label}`, `${resultStr} ${toConfig.label}`);

    return resultStr;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Category selector */}
      <div className="flex gap-2 flex-wrap">
        {(Object.keys(conversionConfigs) as ConversionCategory[]).map((cat) => {
          const Icon = categoryIcons[cat];
          return (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                category === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {conversionConfigs[cat].name}
            </button>
          );
        })}
      </div>

      {/* Conversion interface */}
      <div className="space-y-3">
        {/* From unit */}
        <div className="glass-panel p-4 space-y-2">
          <select
            value={fromUnit}
            onChange={(e) => setFromUnit(e.target.value)}
            className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary"
          >
            {config.units.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {unit.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Enter value"
            className="w-full bg-transparent border-0 text-3xl font-mono font-semibold focus:outline-none placeholder:text-muted-foreground/50"
          />
        </div>

        {/* Swap button */}
        <div className="flex justify-center">
          <button
            onClick={swapUnits}
            className="p-2 rounded-full bg-primary/20 hover:bg-primary/30 text-primary transition-colors"
          >
            <ArrowUpDown className="w-5 h-5" />
          </button>
        </div>

        {/* To unit */}
        <div className="glass-panel p-4 space-y-2">
          <select
            value={toUnit}
            onChange={(e) => setToUnit(e.target.value)}
            className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary"
          >
            {config.units.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {unit.label}
              </option>
            ))}
          </select>
          <div className="text-3xl font-mono font-semibold text-primary">
            {convert() || "0"}
          </div>
        </div>
      </div>
    </div>
  );
}
