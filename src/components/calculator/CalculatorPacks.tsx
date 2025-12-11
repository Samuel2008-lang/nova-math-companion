import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { GraduationCap, Wrench, Briefcase, Building2, Dumbbell, ChevronDown, ChevronUp, Calculator } from "lucide-react";
import { toast } from "sonner";

interface Pack {
  id: string;
  name: string;
  icon: typeof GraduationCap;
  description: string;
  formulas: Formula[];
}

interface Formula {
  name: string;
  formula: string;
  inputs: { name: string; unit?: string }[];
  calculate: (inputs: number[]) => { result: number; unit: string; explanation: string };
}

const packs: Pack[] = [
  {
    id: "student",
    name: "Student Pack",
    icon: GraduationCap,
    description: "GPA, physics, chemistry equations",
    formulas: [
      {
        name: "GPA Calculator",
        formula: "GPA = Σ(Grade Points × Credits) / Total Credits",
        inputs: [{ name: "Total Grade Points" }, { name: "Total Credits" }],
        calculate: ([points, credits]) => ({
          result: points / credits,
          unit: "GPA",
          explanation: `GPA = ${points} / ${credits} = ${(points / credits).toFixed(2)}`
        })
      },
      {
        name: "Speed = Distance / Time",
        formula: "v = d / t",
        inputs: [{ name: "Distance", unit: "m" }, { name: "Time", unit: "s" }],
        calculate: ([d, t]) => ({
          result: d / t,
          unit: "m/s",
          explanation: `Speed = ${d} m ÷ ${t} s = ${(d / t).toFixed(2)} m/s`
        })
      },
      {
        name: "Force = Mass × Acceleration",
        formula: "F = ma",
        inputs: [{ name: "Mass", unit: "kg" }, { name: "Acceleration", unit: "m/s²" }],
        calculate: ([m, a]) => ({
          result: m * a,
          unit: "N",
          explanation: `Force = ${m} kg × ${a} m/s² = ${(m * a).toFixed(2)} N`
        })
      },
      {
        name: "Kinetic Energy",
        formula: "KE = ½mv²",
        inputs: [{ name: "Mass", unit: "kg" }, { name: "Velocity", unit: "m/s" }],
        calculate: ([m, v]) => ({
          result: 0.5 * m * v * v,
          unit: "J",
          explanation: `KE = ½ × ${m} × ${v}² = ${(0.5 * m * v * v).toFixed(2)} J`
        })
      },
      {
        name: "Molarity",
        formula: "M = moles / liters",
        inputs: [{ name: "Moles of solute" }, { name: "Volume", unit: "L" }],
        calculate: ([moles, vol]) => ({
          result: moles / vol,
          unit: "M",
          explanation: `Molarity = ${moles} mol ÷ ${vol} L = ${(moles / vol).toFixed(4)} M`
        })
      }
    ]
  },
  {
    id: "engineering",
    name: "Engineering Pack",
    icon: Wrench,
    description: "Ohm's law, power, electronics",
    formulas: [
      {
        name: "Ohm's Law (Voltage)",
        formula: "V = IR",
        inputs: [{ name: "Current", unit: "A" }, { name: "Resistance", unit: "Ω" }],
        calculate: ([i, r]) => ({
          result: i * r,
          unit: "V",
          explanation: `Voltage = ${i} A × ${r} Ω = ${(i * r).toFixed(2)} V`
        })
      },
      {
        name: "Power (Electrical)",
        formula: "P = IV",
        inputs: [{ name: "Current", unit: "A" }, { name: "Voltage", unit: "V" }],
        calculate: ([i, v]) => ({
          result: i * v,
          unit: "W",
          explanation: `Power = ${i} A × ${v} V = ${(i * v).toFixed(2)} W`
        })
      },
      {
        name: "Resistance (Series)",
        formula: "R_total = R1 + R2",
        inputs: [{ name: "R1", unit: "Ω" }, { name: "R2", unit: "Ω" }],
        calculate: ([r1, r2]) => ({
          result: r1 + r2,
          unit: "Ω",
          explanation: `Total = ${r1} + ${r2} = ${(r1 + r2).toFixed(2)} Ω`
        })
      },
      {
        name: "Resistance (Parallel)",
        formula: "1/R = 1/R1 + 1/R2",
        inputs: [{ name: "R1", unit: "Ω" }, { name: "R2", unit: "Ω" }],
        calculate: ([r1, r2]) => ({
          result: (r1 * r2) / (r1 + r2),
          unit: "Ω",
          explanation: `Total = (${r1} × ${r2}) / (${r1} + ${r2}) = ${((r1 * r2) / (r1 + r2)).toFixed(2)} Ω`
        })
      },
      {
        name: "Capacitance Energy",
        formula: "E = ½CV²",
        inputs: [{ name: "Capacitance", unit: "F" }, { name: "Voltage", unit: "V" }],
        calculate: ([c, v]) => ({
          result: 0.5 * c * v * v,
          unit: "J",
          explanation: `Energy = ½ × ${c} × ${v}² = ${(0.5 * c * v * v).toFixed(4)} J`
        })
      }
    ]
  },
  {
    id: "business",
    name: "Business Pack",
    icon: Briefcase,
    description: "Profit/loss, ROI, VAT",
    formulas: [
      {
        name: "Profit Margin",
        formula: "Margin = (Revenue - Cost) / Revenue × 100",
        inputs: [{ name: "Revenue" }, { name: "Cost" }],
        calculate: ([rev, cost]) => ({
          result: ((rev - cost) / rev) * 100,
          unit: "%",
          explanation: `Margin = (${rev} - ${cost}) / ${rev} × 100 = ${(((rev - cost) / rev) * 100).toFixed(2)}%`
        })
      },
      {
        name: "ROI (Return on Investment)",
        formula: "ROI = (Gain - Cost) / Cost × 100",
        inputs: [{ name: "Gain" }, { name: "Cost" }],
        calculate: ([gain, cost]) => ({
          result: ((gain - cost) / cost) * 100,
          unit: "%",
          explanation: `ROI = (${gain} - ${cost}) / ${cost} × 100 = ${(((gain - cost) / cost) * 100).toFixed(2)}%`
        })
      },
      {
        name: "VAT Calculator",
        formula: "Total = Price × (1 + VAT%/100)",
        inputs: [{ name: "Price" }, { name: "VAT Rate", unit: "%" }],
        calculate: ([price, vat]) => ({
          result: price * (1 + vat / 100),
          unit: "",
          explanation: `Total = ${price} × (1 + ${vat}/100) = ${(price * (1 + vat / 100)).toFixed(2)}`
        })
      },
      {
        name: "Break-Even Point",
        formula: "BEP = Fixed Costs / (Price - Variable Cost)",
        inputs: [{ name: "Fixed Costs" }, { name: "Price per Unit" }, { name: "Variable Cost" }],
        calculate: ([fc, price, vc]) => ({
          result: fc / (price - vc),
          unit: "units",
          explanation: `BEP = ${fc} / (${price} - ${vc}) = ${(fc / (price - vc)).toFixed(0)} units`
        })
      },
      {
        name: "Markup Price",
        formula: "Selling Price = Cost × (1 + Markup%/100)",
        inputs: [{ name: "Cost" }, { name: "Markup", unit: "%" }],
        calculate: ([cost, markup]) => ({
          result: cost * (1 + markup / 100),
          unit: "",
          explanation: `Selling Price = ${cost} × (1 + ${markup}/100) = ${(cost * (1 + markup / 100)).toFixed(2)}`
        })
      }
    ]
  },
  {
    id: "construction",
    name: "Construction Pack",
    icon: Building2,
    description: "Area, volume, materials",
    formulas: [
      {
        name: "Rectangle Area",
        formula: "A = length × width",
        inputs: [{ name: "Length", unit: "m" }, { name: "Width", unit: "m" }],
        calculate: ([l, w]) => ({
          result: l * w,
          unit: "m²",
          explanation: `Area = ${l} × ${w} = ${(l * w).toFixed(2)} m²`
        })
      },
      {
        name: "Circle Area",
        formula: "A = πr²",
        inputs: [{ name: "Radius", unit: "m" }],
        calculate: ([r]) => ({
          result: Math.PI * r * r,
          unit: "m²",
          explanation: `Area = π × ${r}² = ${(Math.PI * r * r).toFixed(2)} m²`
        })
      },
      {
        name: "Box Volume",
        formula: "V = L × W × H",
        inputs: [{ name: "Length", unit: "m" }, { name: "Width", unit: "m" }, { name: "Height", unit: "m" }],
        calculate: ([l, w, h]) => ({
          result: l * w * h,
          unit: "m³",
          explanation: `Volume = ${l} × ${w} × ${h} = ${(l * w * h).toFixed(2)} m³`
        })
      },
      {
        name: "Cylinder Volume",
        formula: "V = πr²h",
        inputs: [{ name: "Radius", unit: "m" }, { name: "Height", unit: "m" }],
        calculate: ([r, h]) => ({
          result: Math.PI * r * r * h,
          unit: "m³",
          explanation: `Volume = π × ${r}² × ${h} = ${(Math.PI * r * r * h).toFixed(2)} m³`
        })
      },
      {
        name: "Blocks Needed",
        formula: "Blocks = Wall Area / Block Area",
        inputs: [{ name: "Wall Area", unit: "m²" }, { name: "Block Size", unit: "m²" }],
        calculate: ([wall, block]) => ({
          result: Math.ceil(wall / block * 1.1), // 10% waste
          unit: "blocks",
          explanation: `Blocks = (${wall} / ${block}) + 10% waste = ${Math.ceil(wall / block * 1.1)} blocks`
        })
      }
    ]
  },
  {
    id: "fitness",
    name: "Fitness Pack",
    icon: Dumbbell,
    description: "BMI, calories, health",
    formulas: [
      {
        name: "BMI (Body Mass Index)",
        formula: "BMI = weight(kg) / height(m)²",
        inputs: [{ name: "Weight", unit: "kg" }, { name: "Height", unit: "m" }],
        calculate: ([w, h]) => {
          const bmi = w / (h * h);
          let cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
          return {
            result: bmi,
            unit: `(${cat})`,
            explanation: `BMI = ${w} / ${h}² = ${bmi.toFixed(1)} - ${cat}`
          };
        }
      },
      {
        name: "BMR (Basal Metabolic Rate - Male)",
        formula: "BMR = 88.36 + (13.4 × weight) + (4.8 × height) - (5.7 × age)",
        inputs: [{ name: "Weight", unit: "kg" }, { name: "Height", unit: "cm" }, { name: "Age", unit: "years" }],
        calculate: ([w, h, a]) => ({
          result: 88.36 + (13.4 * w) + (4.8 * h) - (5.7 * a),
          unit: "cal/day",
          explanation: `BMR = 88.36 + (13.4×${w}) + (4.8×${h}) - (5.7×${a}) = ${(88.36 + (13.4 * w) + (4.8 * h) - (5.7 * a)).toFixed(0)} cal/day`
        })
      },
      {
        name: "BMR (Basal Metabolic Rate - Female)",
        formula: "BMR = 447.6 + (9.2 × weight) + (3.1 × height) - (4.3 × age)",
        inputs: [{ name: "Weight", unit: "kg" }, { name: "Height", unit: "cm" }, { name: "Age", unit: "years" }],
        calculate: ([w, h, a]) => ({
          result: 447.6 + (9.2 * w) + (3.1 * h) - (4.3 * a),
          unit: "cal/day",
          explanation: `BMR = 447.6 + (9.2×${w}) + (3.1×${h}) - (4.3×${a}) = ${(447.6 + (9.2 * w) + (3.1 * h) - (4.3 * a)).toFixed(0)} cal/day`
        })
      },
      {
        name: "Calories Burned (Walking)",
        formula: "Calories = 0.035 × weight × duration",
        inputs: [{ name: "Weight", unit: "kg" }, { name: "Duration", unit: "min" }],
        calculate: ([w, d]) => ({
          result: 0.035 * w * d,
          unit: "cal",
          explanation: `Calories = 0.035 × ${w} × ${d} = ${(0.035 * w * d).toFixed(0)} cal`
        })
      },
      {
        name: "Ideal Weight (Devine Formula - Male)",
        formula: "IBW = 50 + 2.3 × (height_inches - 60)",
        inputs: [{ name: "Height", unit: "cm" }],
        calculate: ([h]) => {
          const inches = h / 2.54;
          const ibw = 50 + 2.3 * (inches - 60);
          return {
            result: ibw,
            unit: "kg",
            explanation: `IBW = 50 + 2.3 × (${inches.toFixed(1)} - 60) = ${ibw.toFixed(1)} kg`
          };
        }
      }
    ]
  }
];

interface CalculatorPacksProps {
  className?: string;
  onCalculationDone?: (expression: string, result: string) => void;
}

export function CalculatorPacks({ className, onCalculationDone }: CalculatorPacksProps) {
  const [enabledPacks, setEnabledPacks] = useState<string[]>(() => {
    const saved = localStorage.getItem("novacalc-packs");
    return saved ? JSON.parse(saved) : [];
  });
  const [expandedPack, setExpandedPack] = useState<string | null>(null);
  const [selectedFormula, setSelectedFormula] = useState<Formula | null>(null);
  const [inputs, setInputs] = useState<number[]>([]);
  const [result, setResult] = useState<{ result: number; unit: string; explanation: string } | null>(null);

  useEffect(() => {
    localStorage.setItem("novacalc-packs", JSON.stringify(enabledPacks));
  }, [enabledPacks]);

  const togglePack = (packId: string) => {
    setEnabledPacks(prev => {
      const newPacks = prev.includes(packId) 
        ? prev.filter(p => p !== packId)
        : [...prev, packId];
      toast.success(prev.includes(packId) ? "Pack disabled" : "Pack enabled");
      return newPacks;
    });
  };

  const selectFormula = (formula: Formula) => {
    setSelectedFormula(formula);
    setInputs(new Array(formula.inputs.length).fill(0));
    setResult(null);
  };

  const calculate = () => {
    if (selectedFormula && inputs.every(i => !isNaN(i))) {
      const res = selectedFormula.calculate(inputs);
      setResult(res);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Pack List */}
      <div className="space-y-2">
        {packs.map(pack => (
          <div key={pack.id} className="glass-panel overflow-hidden">
            <div 
              className="flex items-center justify-between p-3 cursor-pointer hover:bg-secondary/30 transition-colors"
              onClick={() => setExpandedPack(expandedPack === pack.id ? null : pack.id)}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded-lg transition-colors",
                  enabledPacks.includes(pack.id) ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"
                )}>
                  <pack.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-sm">{pack.name}</p>
                  <p className="text-xs text-muted-foreground">{pack.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); togglePack(pack.id); }}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-medium transition-colors",
                    enabledPacks.includes(pack.id) 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  {enabledPacks.includes(pack.id) ? "ON" : "OFF"}
                </button>
                {expandedPack === pack.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </div>
            
            {expandedPack === pack.id && (
              <div className="border-t border-border/30 p-3 space-y-2 animate-fade-in">
                {pack.formulas.map((formula, i) => (
                  <button
                    key={i}
                    onClick={() => selectFormula(formula)}
                    className={cn(
                      "w-full text-left p-2 rounded-lg transition-colors",
                      selectedFormula === formula ? "bg-primary/20" : "hover:bg-secondary/50"
                    )}
                  >
                    <p className="text-sm font-medium">{formula.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{formula.formula}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Formula Calculator */}
      {selectedFormula && (
        <div className="glass-panel p-4 space-y-4 animate-fade-in">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" />
            <span className="font-semibold">{selectedFormula.name}</span>
          </div>
          <p className="text-sm text-muted-foreground font-mono">{selectedFormula.formula}</p>
          
          <div className="grid gap-3">
            {selectedFormula.inputs.map((input, i) => (
              <div key={i}>
                <label className="text-xs text-muted-foreground mb-1 block">
                  {input.name} {input.unit && `(${input.unit})`}
                </label>
                <input
                  type="number"
                  value={inputs[i] || ""}
                  onChange={(e) => {
                    const newInputs = [...inputs];
                    newInputs[i] = parseFloat(e.target.value) || 0;
                    setInputs(newInputs);
                  }}
                  className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
            ))}
          </div>
          
          <button
            onClick={calculate}
            className="w-full py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors"
          >
            Calculate
          </button>
          
          {result && (
            <div className="p-4 bg-primary/10 rounded-lg animate-fade-in">
              <p className="text-xs text-muted-foreground mb-1">Result:</p>
              <p className="text-2xl font-mono font-bold text-primary">
                {result.result.toFixed(4)} {result.unit}
              </p>
              <p className="text-sm text-muted-foreground mt-2">{result.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
