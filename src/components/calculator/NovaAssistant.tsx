import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Send, HelpCircle, Calculator, Percent, Split, TrendingUp, Scale, ThumbsUp, ThumbsDown, Mic, MicOff, Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface NovaAssistantProps {
  className?: string;
  eli5Mode?: boolean;
  onCalculation?: (expression: string, result: string, steps?: string[]) => void;
  initialQuery?: string;
}

interface AssistantResult {
  query: string;
  answer: string;
  steps?: string[];
  formula?: string;
}

// Helper: safely evaluate a math expression string
const safeEval = (expr: string): number | null => {
  try {
    const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/π/g, String(Math.PI)).replace(/e(?![a-z])/gi, String(Math.E));
    if (!/^[\d\s+\-*/().%]+$/.test(cleaned)) return null;
    const result = new Function(`return (${cleaned})`)();
    return typeof result === 'number' && isFinite(result) ? result : null;
  } catch { return null; }
};

// Word-to-number map
const w2n = (w: string): number => {
  const map: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
  return map[w?.toLowerCase()] || parseInt(w) || 1;
};

type PatternResult = { answer: string; formula?: string; steps?: string[] };
type PatternHandler = (m: RegExpMatchArray, eli5: boolean) => PatternResult;

const patterns: { regex: RegExp; handler: PatternHandler }[] = [
  // Quadratic equations: ax² + bx + c = 0
  {
    regex: /(-?\d*)x\s*[²2^]\s*([+\-]\s*\d*)x\s*([+\-]\s*\d+)\s*=\s*0/i,
    handler: (m, eli5) => {
      const a = parseInt(m[1] || "1") || 1;
      const b = parseInt(m[2].replace(/\s/g, '')) || 0;
      const c = parseInt(m[3].replace(/\s/g, '')) || 0;
      const disc = b * b - 4 * a * c;
      const steps: string[] = [];
      if (eli5) {
        steps.push(`We have a quadratic equation: ${a}x² + ${b}x + ${c} = 0 🧮`);
        steps.push(`Step 1: Identify a=${a}, b=${b}, c=${c}`);
        steps.push(`Step 2: Calculate discriminant = b² - 4ac = ${b}² - 4(${a})(${c}) = ${b*b} - ${4*a*c} = ${disc}`);
      } else {
        steps.push(`${a}x² + ${b}x + ${c} = 0`);
        steps.push(`Discriminant = ${b}² - 4(${a})(${c}) = ${disc}`);
      }
      if (disc < 0) {
        steps.push(eli5 ? `The discriminant is negative (${disc}), so there are no real solutions. 📉` : `No real roots (discriminant < 0)`);
        return { answer: "No real solutions", formula: `Discriminant = ${disc} < 0`, steps };
      }
      const x1 = (-b + Math.sqrt(disc)) / (2 * a);
      const x2 = (-b - Math.sqrt(disc)) / (2 * a);
      if (eli5) {
        steps.push(`Step 3: Use the quadratic formula: x = (-b ± √discriminant) / 2a`);
        steps.push(`x = (${-b} ± √${disc}) / ${2 * a}`);
        steps.push(`x₁ = ${x1.toFixed(4)} ✅`);
        if (disc > 0) steps.push(`x₂ = ${x2.toFixed(4)} ✅`);
        steps.push(`Verify: ${a}(${x1.toFixed(2)})² + ${b}(${x1.toFixed(2)}) + ${c} ≈ ${(a*x1*x1 + b*x1 + c).toFixed(2)} ≈ 0 ✓`);
      } else {
        steps.push(`x = (${-b} ± √${disc}) / ${2 * a}`);
        steps.push(`x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`);
      }
      const answer = disc === 0 ? `x = ${x1.toFixed(4)}` : `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`;
      return { answer, formula: `Quadratic formula`, steps };
    }
  },
  // Linear equation with variable
  {
    regex: /(-?\d*)x\s*([+\-]\s*\d+)?\s*=\s*(-?\d*)x?\s*([+\-]\s*\d+)?$/i,
    handler: (m, eli5) => {
      const a = parseInt(m[1] || "1") || 1;
      const b = parseInt((m[2] || "0").replace(/\s/g, '')) || 0;
      const hasRightX = m[0].indexOf('x') !== m[0].lastIndexOf('x');
      const d = hasRightX ? (parseInt(m[3] || "1") || 1) : 0;
      const e = hasRightX ? (parseInt((m[4] || "0").replace(/\s/g, '')) || 0) : (parseInt(m[3] || "0") || 0);
      const leftCoeff = a - d;
      const rightConst = e - b;
      if (leftCoeff === 0) return { answer: rightConst === 0 ? "Infinite solutions" : "No solution", steps: ["Coefficients cancel out"] };
      const x = rightConst / leftCoeff;
      const steps: string[] = [];
      if (eli5) {
        steps.push(`We need to find x! 🔍`);
        steps.push(`Original equation: ${a}x ${b >= 0 ? '+' : ''}${b} = ${hasRightX ? `${d}x ${e >= 0 ? '+' : ''}${e}` : e}`);
        if (hasRightX) steps.push(`Move all x terms to the left: ${a}x - ${d}x = ${e} - ${b}`);
        steps.push(`Simplify: ${leftCoeff}x = ${rightConst}`);
        steps.push(`Divide both sides by ${leftCoeff}: x = ${rightConst} ÷ ${leftCoeff} = ${x}`);
        steps.push(`Check: ${a}(${x}) ${b >= 0 ? '+' : ''}${b} = ${a * x + b} ✅`);
      } else {
        steps.push(`${leftCoeff}x = ${rightConst}`);
        steps.push(`x = ${x}`);
      }
      return { answer: `x = ${x}`, formula: `${a}x + ${b} = ${hasRightX ? `${d}x + ${e}` : e}`, steps };
    }
  },
  // Simple x + a = b
  {
    regex: /x\s*([+\-])\s*(\d+)\s*=\s*(-?\d+)/i,
    handler: (m, eli5) => {
      const op = m[1], val = parseInt(m[2]), rhs = parseInt(m[3]);
      const x = op === '+' ? rhs - val : rhs + val;
      return {
        answer: `x = ${x}`,
        formula: `x ${op} ${val} = ${rhs}`,
        steps: eli5
          ? [`We want to find x 🔍`, `x ${op} ${val} = ${rhs}`, `Move ${val} to the other side (${op === '+' ? 'subtract' : 'add'} ${val})`, `x = ${rhs} ${op === '+' ? '-' : '+'} ${val} = ${x}`, `Check: ${x} ${op} ${val} = ${x + (op === '+' ? val : -val)} ✅`]
          : [`x = ${rhs} ${op === '+' ? '-' : '+'} ${val} = ${x}`]
      };
    }
  },
  // Brackets: 2(3x - 1) = 4x + 6
  {
    regex: /(-?\d*)\(\s*(-?\d*)x\s*([+\-]\s*\d+)\s*\)\s*=\s*(-?\d*)x\s*([+\-]\s*\d+)?/i,
    handler: (m, eli5) => {
      const mult = parseInt(m[1] || "1") || 1;
      const innerCoeff = parseInt(m[2] || "1") || 1;
      const innerConst = parseInt(m[3].replace(/\s/g, '')) || 0;
      const rightCoeff = parseInt(m[4] || "1") || 1;
      const rightConst = parseInt((m[5] || "0").replace(/\s/g, '')) || 0;
      const leftCoeff = mult * innerCoeff;
      const leftConst = mult * innerConst;
      const netCoeff = leftCoeff - rightCoeff;
      const netConst = rightConst - leftConst;
      if (netCoeff === 0) return { answer: netConst === 0 ? "Infinite solutions" : "No solution" };
      const x = netConst / netCoeff;
      const steps: string[] = [];
      if (eli5) {
        steps.push(`Let's solve step by step! 📝`);
        steps.push(`Expand: ${mult} × ${innerCoeff}x = ${leftCoeff}x, ${mult} × ${innerConst} = ${leftConst}`);
        steps.push(`${leftCoeff}x ${leftConst >= 0 ? '+' : ''}${leftConst} = ${rightCoeff}x ${rightConst >= 0 ? '+' : ''}${rightConst}`);
        steps.push(`${netCoeff}x = ${netConst}`);
        steps.push(`x = ${x}`);
        steps.push(`Verify: ${mult}(${innerCoeff}(${x}) ${innerConst >= 0 ? '+' : ''}${innerConst}) = ${mult * (innerCoeff * x + innerConst)} ✅`);
      } else {
        steps.push(`Expand: ${leftCoeff}x ${leftConst >= 0 ? '+' : ''}${leftConst} = ${rightCoeff}x ${rightConst >= 0 ? '+' : ''}${rightConst}`);
        steps.push(`x = ${x}`);
      }
      return { answer: `x = ${x}`, steps };
    }
  },
  // (x ± a)² = b
  {
    regex: /\(\s*x\s*([+\-])\s*(\d+)\s*\)\s*[²2^]\s*=\s*(\d+)/i,
    handler: (m, eli5) => {
      const sign = m[1] === '+' ? 1 : -1;
      const a = parseInt(m[2]);
      const b = parseInt(m[3]);
      const sqrtB = Math.sqrt(b);
      const x1 = sqrtB - sign * a;
      const x2 = -sqrtB - sign * a;
      const steps: string[] = [];
      if (eli5) {
        steps.push(`(x ${m[1]} ${a})² = ${b} 🧮`);
        steps.push(`Take √: x ${m[1]} ${a} = ±${sqrtB.toFixed(4)}`);
        steps.push(`x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`);
        steps.push(`Verify: (${x1.toFixed(2)} ${m[1]} ${a})² = ${Math.pow(x1 + sign * a, 2).toFixed(2)} ≈ ${b} ✅`);
      } else {
        steps.push(`x ${m[1]} ${a} = ±${sqrtB.toFixed(4)}`);
        steps.push(`x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`);
      }
      return { answer: `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`, steps };
    }
  },
  // Simultaneous equations
  {
    regex: /(-?\d*)x\s*([+\-])\s*(\d*)y\s*=\s*(-?\d+)\s*(?:and|,)\s*(-?\d*)x\s*([+\-])\s*(\d*)y\s*=\s*(-?\d+)/i,
    handler: (m, eli5) => {
      const a1 = parseInt(m[1] || "1") || 1, b1 = (m[2] === '-' ? -1 : 1) * (parseInt(m[3] || "1") || 1);
      const c1 = parseInt(m[4]);
      const a2 = parseInt(m[5] || "1") || 1, b2 = (m[6] === '-' ? -1 : 1) * (parseInt(m[7] || "1") || 1);
      const c2 = parseInt(m[8]);
      const det = a1 * b2 - a2 * b1;
      if (det === 0) return { answer: "No unique solution", steps: ["Determinant = 0"] };
      const x = (c1 * b2 - c2 * b1) / det;
      const y = (a1 * c2 - a2 * c1) / det;
      return {
        answer: `x = ${x}, y = ${y}`,
        formula: `Cramer's rule`,
        steps: eli5
          ? [`Two equations with two unknowns! 🧩`, `Eq1: ${a1}x ${b1 >= 0 ? '+' : ''}${b1}y = ${c1}`, `Eq2: ${a2}x ${b2 >= 0 ? '+' : ''}${b2}y = ${c2}`, `Det = ${det}`, `x = ${x}, y = ${y}`, `Verify: ${a1}(${x}) ${b1 >= 0 ? '+' : ''}${b1}(${y}) = ${a1 * x + b1 * y} = ${c1} ✅`]
          : [`D=${det}, x=${x}, y=${y}`]
      };
    }
  },
  // Logarithm
  {
    regex: /log\s*(?:base\s*)?(\d+)?\s*(?:of\s*)?(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const base = parseInt(m[1] || "10");
      const n = parseFloat(m[2]);
      const result = Math.log(n) / Math.log(base);
      return {
        answer: result.toFixed(6),
        formula: `log${base}(${n}) = ${result.toFixed(6)}`,
        steps: eli5
          ? [`log base ${base} of ${n} = ${result.toFixed(6)} ✅`]
          : [`log${base}(${n}) = ${result.toFixed(6)}`]
      };
    }
  },
  // Powers
  {
    regex: /(\d+(?:\.\d+)?)\s*(?:\^|to\s*the\s*power\s*(?:of)?|raised\s*to)\s*(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const base = parseFloat(m[1]), exp = parseFloat(m[2]);
      const result = Math.pow(base, exp);
      return { answer: String(result), formula: `${base}^${exp} = ${result}`, steps: [`${base}^${exp} = ${result} ✅`] };
    }
  },
  // Square root
  {
    regex: /(?:square\s*root|sqrt|√)\s*(?:of\s*)?(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const n = parseFloat(m[1]);
      const result = Math.sqrt(n);
      return { answer: result.toFixed(6), formula: `√${n} = ${result.toFixed(6)}`, steps: [`√${n} = ${result.toFixed(6)} ✅`] };
    }
  },
  // Factorial
  {
    regex: /(\d+)\s*(?:factorial|!)/i,
    handler: (m) => {
      const n = parseInt(m[1]);
      if (n > 20) return { answer: "Too large", steps: ["Try a number ≤ 20"] };
      let result = 1;
      for (let i = 2; i <= n; i++) result *= i;
      return { answer: String(result), formula: `${n}! = ${result}`, steps: [`${n}! = ${result} ✅`] };
    }
  },
  // Word problems
  {
    regex: /(?:bought|buys|has|gets|got|picks?|takes?|eats?|gives?|receives?|finds?|collects?)\s+(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s*(\w+)?.*?(?:and|then|also|later|next|tomorrow|yesterday)\s*(?:bought|buys|has|gets|got|picks?|takes?|eats?|gives?|receives?|finds?|collects?)\s*(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)?\s*(?:\w+)?.*?(?:how\s*many|total|altogether|in\s*all)/i,
    handler: (m) => {
      const a = w2n(m[1]), b = w2n(m[3] || "1"), t = a + b;
      const item = m[2] || "items";
      return { answer: `${t} ${item}`, formula: `${a} + ${b} = ${t}`, steps: [`${a} + ${b} = ${t} 🎉`] };
    }
  },
  // Percentage of
  {
    regex: /what\s*is\s*(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const pct = parseFloat(m[1]), val = parseFloat(m[2]), result = (pct / 100) * val;
      return { answer: result.toFixed(2), formula: `${pct}% × ${val} = ${result.toFixed(2)}`, steps: [`${pct}% of ${val} = ${result.toFixed(2)} 🎯`] };
    }
  },
  // Percentage off
  {
    regex: /(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)\s*(?:of|on)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const pct = parseFloat(m[1]), val = parseFloat(m[2]);
      const disc = (pct / 100) * val, final_ = val - disc;
      return { answer: `Final: ${final_.toFixed(2)}`, steps: [`Original: ${val}`, `Discount: ${disc.toFixed(2)}`, `Final: ${final_.toFixed(2)} 💰`] };
    }
  },
  // Split
  {
    regex: /(?:split|divide)\s*(\d+(?:\.\d+)?)\s*(?:between|among|by)\s*(\d+)/i,
    handler: (m) => {
      const total = parseFloat(m[1]), parts = parseInt(m[2]), result = total / parts;
      return { answer: result.toFixed(2), formula: `${total} ÷ ${parts} = ${result.toFixed(2)}`, steps: [`${total} ÷ ${parts} = ${result.toFixed(2)} ⚖️`] };
    }
  },
  // Profit
  {
    regex: /profit\s*(?:if|when)?\s*cost\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)\s*(?:and)?\s*sell(?:ing)?\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const cost = parseFloat(m[1]), sell = parseFloat(m[2]), profit = sell - cost, pct = ((profit / cost) * 100).toFixed(2);
      return { answer: `Profit: ${profit.toFixed(2)} (${pct}%)`, steps: [`${sell} - ${cost} = ${profit.toFixed(2)} (${pct}%)`] };
    }
  },
  // Simple interest
  {
    regex: /(?:simple\s*)?interest\s*(?:on|for)?\s*(\d+(?:\.\d+)?)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*%?\s*(?:for)?\s*(\d+)/i,
    handler: (m) => {
      const p = parseFloat(m[1]), r = parseFloat(m[2]), t = parseInt(m[3]);
      const i = (p * r * t) / 100, total = p + i;
      return { answer: `Interest: ${i.toFixed(2)}, Total: ${total.toFixed(2)}`, formula: `I = PRT/100`, steps: [`I = (${p}×${r}×${t})/100 = ${i.toFixed(2)}`, `Total: ${total.toFixed(2)} 💰`] };
    }
  },
  // Average
  {
    regex: /average\s*(?:of)?\s*([\d,\s]+(?:and\s*\d+)?)/i,
    handler: (m) => {
      const nums = m[1].match(/\d+/g)?.map(Number) || [];
      if (!nums.length) return { answer: "No numbers found" };
      const sum = nums.reduce((a, b) => a + b, 0), avg = sum / nums.length;
      return { answer: avg.toFixed(2), formula: `(${nums.join("+")}) / ${nums.length}`, steps: [`Sum: ${sum}, Count: ${nums.length}, Average: ${avg.toFixed(2)} 📊`] };
    }
  },
  // Unit conversion
  {
    regex: /(?:convert|how\s*many)\s*(\d+(?:\.\d+)?)\s*(km|miles?|m|ft|feet|cm|inches?|in|kg|lbs?|pounds?|g|oz|l|liters?|gallons?|gal|c|f|celsius|fahrenheit)\s*(?:to|in)\s*(km|miles?|m|ft|feet|cm|inches?|in|kg|lbs?|pounds?|g|oz|l|liters?|gallons?|gal|c|f|celsius|fahrenheit)/i,
    handler: (m) => {
      const val = parseFloat(m[1]);
      let from = m[2].toLowerCase().replace(/s$/, ''), to = m[3].toLowerCase().replace(/s$/, '');
      if ((from === 'c' || from === 'celsiu') && (to === 'f' || to === 'fahrenheit')) {
        const r = val * 9 / 5 + 32;
        return { answer: `${r.toFixed(2)}°F`, steps: [`${val}°C × 9/5 + 32 = ${r.toFixed(2)}°F 🌡️`] };
      }
      if ((from === 'f' || from === 'fahrenheit') && (to === 'c' || to === 'celsiu')) {
        const r = (val - 32) * 5 / 9;
        return { answer: `${r.toFixed(2)}°C`, steps: [`(${val}°F - 32) × 5/9 = ${r.toFixed(2)}°C 🌡️`] };
      }
      const toBase: Record<string, number> = { km: 1000, mile: 1609.34, m: 1, ft: 0.3048, feet: 0.3048, cm: 0.01, inch: 0.0254, in: 0.0254, kg: 1, lb: 0.4536, pound: 0.4536, g: 0.001, oz: 0.02835, l: 1, liter: 1, gallon: 3.785, gal: 3.785 };
      const base = val * (toBase[from] || 1), result = base / (toBase[to] || 1);
      return { answer: `${result.toFixed(4)} ${to}`, steps: [`${val} ${from} = ${result.toFixed(4)} ${to} ✨`] };
    }
  },
  // BMI
  {
    regex: /bmi\s*(?:for)?\s*(\d+(?:\.\d+)?)\s*(?:kg)?\s*(?:and)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const w = parseFloat(m[1]); let h = parseFloat(m[2]); if (h > 3) h /= 100;
      const bmi = w / (h * h), cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
      return { answer: `BMI: ${bmi.toFixed(1)} (${cat})`, steps: [`BMI = ${w}/(${h}×${h}) = ${bmi.toFixed(1)} → ${cat}`] };
    }
  },
  // Tip
  {
    regex: /tip\s*(?:of)?\s*(\d+(?:\.\d+)?)\s*%?\s*(?:on|for)\s*(\d+(?:\.\d+)?)/i,
    handler: (m) => {
      const pct = parseFloat(m[1]), bill = parseFloat(m[2]), tip = (pct / 100) * bill;
      return { answer: `Tip: ${tip.toFixed(2)}, Total: ${(bill + tip).toFixed(2)}`, steps: [`Bill: ${bill}, Tip: ${tip.toFixed(2)}, Total: ${(bill + tip).toFixed(2)} 🍽️`] };
    }
  },
  // Division word problems
  {
    regex: /(\d+)\s*(?:\w+)\s*(?:are|were|is)?\s*(?:shared|divided|split|distributed)\s*(?:equally)?\s*(?:among|between|by)\s*(\d+)/i,
    handler: (m) => {
      const total = parseInt(m[1]), parts = parseInt(m[2]), each = total / parts, rem = total % parts;
      return {
        answer: rem === 0 ? `${each} each` : `${Math.floor(each)} each, ${rem} remaining`,
        steps: [`${total} ÷ ${parts} = ${each.toFixed(2)} ${rem ? `(remainder ${rem})` : ''} ✨`]
      };
    }
  },
  // Algebraic: ax + bx
  {
    regex: /(\d+)x\s*([+\-])\s*(\d+)x/i,
    handler: (m) => {
      const a = parseInt(m[1]), op = m[2], b = parseInt(m[3]);
      const result = op === '+' ? a + b : a - b;
      return { answer: `${result}x`, formula: `${a}x ${op} ${b}x = ${result}x`, steps: [`${a}x ${op} ${b}x = ${result}x ✨`] };
    }
  },
  // Basic arithmetic
  {
    regex: /(\d+(?:\.\d+)?)\s*([+\-×÷*/^xX])\s*(\d+(?:\.\d+)?)/,
    handler: (m) => {
      const a = parseFloat(m[1]); let op = m[2]; const b = parseFloat(m[3]);
      if (op.toLowerCase() === 'x') op = '×';
      let result: number, sym: string;
      switch (op) {
        case '+': result = a + b; sym = '+'; break;
        case '-': result = a - b; sym = '-'; break;
        case '×': case '*': result = a * b; sym = '×'; break;
        case '÷': case '/': result = a / b; sym = '÷'; break;
        case '^': result = Math.pow(a, b); sym = '^'; break;
        default: result = 0; sym = '';
      }
      return { answer: String(result), formula: `${a} ${sym} ${b} = ${result}`, steps: [`${a} ${sym} ${b} = ${result} ✅`] };
    }
  },
];

const suggestions = [
  { icon: Percent, text: "What is 20% of 150?", category: "percentage" },
  { icon: Split, text: "Split 1200 between 4 people", category: "split" },
  { icon: TrendingUp, text: "Profit if cost 500 sell 750", category: "business" },
  { icon: Calculator, text: "2(3x - 1) = 4x + 6", category: "equation" },
  { icon: Scale, text: "log base 2 of 64", category: "logarithm" },
  { icon: Calculator, text: "(x - 4)² = 16", category: "quadratic" },
];

export function NovaAssistant({ className, eli5Mode = false, onCalculation, initialQuery }: NovaAssistantProps) {
  const [query, setQuery] = useState(initialQuery || "");
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [useAI, setUseAI] = useState(true);

  // Process with local patterns first, then optionally verify with AI
  const processQuery = useCallback(async (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    setIsCalculating(true);

    // Try local patterns first
    let localResult: PatternResult | null = null;
    for (const pattern of patterns) {
      const match = trimmed.match(pattern.regex);
      if (match) {
        localResult = pattern.handler(match, eli5Mode);
        break;
      }
    }

    // If no pattern matched, try safeEval
    if (!localResult) {
      const evalResult = safeEval(trimmed);
      if (evalResult !== null) {
        localResult = {
          answer: String(evalResult),
          formula: `${trimmed} = ${evalResult}`,
          steps: [`${trimmed} = ${evalResult} ✅`]
        };
      }
    }

    // If we have a local result and AI is enabled, verify with AI
    if (localResult && useAI) {
      setResult({ query: input, answer: localResult.answer, steps: localResult.steps, formula: localResult.formula });
      onCalculation?.(input, localResult.answer, localResult.steps);
      setFeedback(null);

      // Verify in background
      try {
        const { data: aiData, error } = await supabase.functions.invoke('solve-math', {
          body: { expression: trimmed, type: 'verify' }
        });
        if (!error && aiData?.answer && aiData.verified) {
          // AI verified - check if answer differs
          const aiAnswer = aiData.answer.toString().trim();
          const localAnswer = localResult.answer.trim();
          if (aiAnswer !== localAnswer && !localAnswer.includes(aiAnswer) && !aiAnswer.includes(localAnswer)) {
            // AI disagrees - use AI result
            const aiSteps = aiData.steps || [];
            setResult({ 
              query: input, 
              answer: aiData.simplified || aiAnswer, 
              steps: [...aiSteps, "✅ Verified by AI"],
              formula: localResult.formula 
            });
            onCalculation?.(input, aiData.simplified || aiAnswer, aiSteps);
          }
        }
      } catch {
        // AI verification failed, keep local result
      }
      setIsCalculating(false);
      return;
    }

    // Local result without AI
    if (localResult) {
      setResult({ query: input, answer: localResult.answer, steps: localResult.steps, formula: localResult.formula });
      onCalculation?.(input, localResult.answer, localResult.steps);
      setFeedback(null);
      setIsCalculating(false);
      return;
    }

    // No local match - use AI if enabled
    if (useAI) {
      try {
        const { data: aiData, error } = await supabase.functions.invoke('solve-math', {
          body: { expression: trimmed, type: 'solve' }
        });
        if (error) throw error;
        if (aiData?.answer) {
          const aiSteps = aiData.steps || [];
          const answer = aiData.simplified || aiData.answer;
          setResult({ query: input, answer, steps: [...aiSteps, "🤖 Solved by AI"], formula: undefined });
          onCalculation?.(input, answer, aiSteps);
          setFeedback(null);
          setIsCalculating(false);
          return;
        }
      } catch (err: any) {
        if (err?.message?.includes("429")) {
          toast.error("AI rate limited. Try again in a moment.");
        } else if (err?.message?.includes("402")) {
          toast.error("AI credits depleted.");
        }
      }
    }

    // Fallback help message
    setResult({
      query: input,
      answer: "I'll help you solve that! Try phrasing like:\n\n• 'What is 15% of 200?'\n• '2(3x - 1) = 4x + 6'\n• 'x² + 7x + 10 = 0'\n• 'Split 1000 between 5 people'\n• 'Average of 10, 20, 30'",
    });
    setFeedback(null);
    setIsCalculating(false);
  }, [eli5Mode, useAI, onCalculation]);

  // Process initial query if provided
  useState(() => {
    if (initialQuery) {
      processQuery(initialQuery);
    }
  });

  const handleSubmit = () => {
    if (query.trim()) {
      processQuery(query);
    }
  };

  const startVoiceInput = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error("Voice input not supported in this browser");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => { setIsListening(false); toast.error("Voice input failed"); };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      processQuery(transcript);
    };

    recognition.start();
  }, [processQuery]);

  const handleFeedback = (type: "up" | "down") => {
    setFeedback(type);
    toast.success(type === "up" ? "Thanks! 👍" : "Thanks! We'll improve.");
    const data = JSON.parse(localStorage.getItem("novacalc-feedback") || "[]");
    data.push({ query: result?.query, answer: result?.answer, feedback: type, timestamp: Date.now() });
    localStorage.setItem("novacalc-feedback", JSON.stringify(data.slice(-100)));
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-semibold">Nova Math Assistant</span>
          {eli5Mode && <span className="px-2 py-0.5 rounded-full text-xs bg-primary/20 text-primary">ELI5</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setUseAI(!useAI)}
            className={cn(
              "px-2 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1",
              useAI ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground"
            )}
            title="Toggle AI-powered solving for complex problems"
          >
            <Zap className="w-3 h-3" />
            AI
          </button>
          <button onClick={() => setShowHelp(!showHelp)} className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground">
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="p-3 bg-secondary/30 rounded-lg text-sm text-muted-foreground space-y-2">
          <p className="font-medium text-foreground">What I can solve:</p>
          <ul className="space-y-1 list-disc list-inside text-xs">
            <li>Quadratic equations (x² + 7x + 10 = 0)</li>
            <li>Equations with brackets: 2(3x - 1) = 4x + 6</li>
            <li>Perfect square: (x - 4)² = 16</li>
            <li>Simultaneous equations</li>
            <li>Logarithms, powers, roots, factorials</li>
            <li>Percentages, discounts, tips, profit</li>
            <li>Word problems, BMI, interest, averages</li>
            <li>Unit & temperature conversions</li>
            <li>Any arithmetic expression</li>
            <li>🤖 Complex problems via AI (when AI toggle is ON)</li>
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="Ask me anything... e.g., x² + 7x + 10 = 0"
          className="flex-1 bg-secondary/50 border-0 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <button
          onClick={startVoiceInput}
          className={cn(
            "px-3 py-3 rounded-lg transition-colors",
            isListening ? "bg-red-500 text-white animate-pulse" : "bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground"
          )}
          title="Voice input"
        >
          {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>
        <button onClick={handleSubmit} disabled={isCalculating} className="px-4 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground transition-colors disabled:opacity-50">
          {isCalculating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>

      {!result && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => { setQuery(s.text); processQuery(s.text); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 text-sm transition-colors">
              <s.icon className="w-4 h-4 text-primary" />
              {s.text}
            </button>
          ))}
        </div>
      )}

      {result && (
        <div className="glass-panel p-4 space-y-3 animate-fade-in">
          <p className="text-xs text-muted-foreground">You asked: {result.query}</p>
          <div className="text-2xl font-mono font-bold text-primary whitespace-pre-line">{result.answer}</div>
          {result.formula && (
            <div className="text-sm bg-secondary/30 px-3 py-2 rounded-lg font-mono">{result.formula}</div>
          )}
          {result.steps && (
            <div className="space-y-2 pt-2 border-t border-border/30">
              <p className="text-xs font-medium text-muted-foreground">
                {eli5Mode ? "🎈 Simple Explanation:" : "📝 Steps:"}
              </p>
              {result.steps.map((step, i) => (
                <div key={i} className="flex gap-2 text-sm">
                  <span className="text-primary font-bold">{i + 1}.</span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-border/30">
            <button onClick={() => { setResult(null); setQuery(""); }} className="text-sm text-muted-foreground hover:text-foreground">
              Ask another question →
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Helpful?</span>
              <button onClick={() => handleFeedback("up")} className={cn("p-1.5 rounded-lg transition-colors", feedback === "up" ? "bg-green-500/20 text-green-500" : "hover:bg-secondary/50 text-muted-foreground")}>
                <ThumbsUp className="w-4 h-4" />
              </button>
              <button onClick={() => handleFeedback("down")} className={cn("p-1.5 rounded-lg transition-colors", feedback === "down" ? "bg-red-500/20 text-red-500" : "hover:bg-secondary/50 text-muted-foreground")}>
                <ThumbsDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
