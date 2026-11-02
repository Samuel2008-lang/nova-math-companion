import { useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Send, HelpCircle, Calculator, Percent, Split, TrendingUp, Scale, ThumbsUp, ThumbsDown, Mic, MicOff, Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { solveAsync } from "@/engine/client";

interface NovaAssistantProps {
  className?: string;
  eli5Mode?: boolean;
  onCalculation?: (expression: string, result: string, steps?: string[]) => void;
  initialQuery?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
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

const w2n = (w: string): number => {
  const map: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
  return map[w?.toLowerCase()] || parseInt(w) || 1;
};

type PatternResult = { answer: string; formula?: string; steps?: string[] };
type PatternHandler = (m: RegExpMatchArray, eli5: boolean) => PatternResult;

const patterns: { regex: RegExp; handler: PatternHandler }[] = [
  // Quadratic
  { regex: /(-?\d*)x\s*[²2^]\s*([+\-]\s*\d*)x\s*([+\-]\s*\d+)\s*=\s*0/i, handler: (m, eli5) => {
    const a = parseInt(m[1] || "1") || 1, b = parseInt(m[2].replace(/\s/g, '')) || 0, c = parseInt(m[3].replace(/\s/g, '')) || 0;
    const disc = b * b - 4 * a * c;
    const steps: string[] = [];
    steps.push(`We have: ${a}x² + ${b}x + ${c} = 0`);
    steps.push(`a = ${a}, b = ${b}, c = ${c}`);
    steps.push(`Discriminant = b² - 4ac = ${b}² - 4(${a})(${c}) = ${b*b} - ${4*a*c} = ${disc}`);
    if (disc < 0) { steps.push(eli5 ? `The discriminant is negative, so there are no real answers.` : `No real roots`); return { answer: "No real solutions", steps }; }
    const x1 = (-b + Math.sqrt(disc)) / (2 * a), x2 = (-b - Math.sqrt(disc)) / (2 * a);
    steps.push(eli5 ? `Now we use the quadratic formula: x = (-b ± √discriminant) / 2a` : `x = (${-b} ± √${disc}) / ${2 * a}`);
    steps.push(`x₁ = ${x1.toFixed(4)}${disc > 0 ? `, x₂ = ${x2.toFixed(4)}` : ''}`);
    steps.push(`Check: ${a}(${x1.toFixed(2)})² + ${b}(${x1.toFixed(2)}) + ${c} ≈ ${(a*x1*x1 + b*x1 + c).toFixed(2)} ✓`);
    return { answer: disc === 0 ? `x = ${x1.toFixed(4)}` : `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`, formula: `Quadratic formula`, steps };
  }},
  // Linear
  { regex: /(-?\d*)x\s*([+\-]\s*\d+)?\s*=\s*(-?\d*)x?\s*([+\-]\s*\d+)?$/i, handler: (m, eli5) => {
    const a = parseInt(m[1] || "1") || 1, b = parseInt((m[2] || "0").replace(/\s/g, '')) || 0;
    const hasRightX = m[0].indexOf('x') !== m[0].lastIndexOf('x');
    const d = hasRightX ? (parseInt(m[3] || "1") || 1) : 0, e = hasRightX ? (parseInt((m[4] || "0").replace(/\s/g, '')) || 0) : (parseInt(m[3] || "0") || 0);
    const leftCoeff = a - d, rightConst = e - b;
    if (leftCoeff === 0) return { answer: rightConst === 0 ? "Infinite solutions" : "No solution", steps: ["Coefficients cancel out"] };
    const x = rightConst / leftCoeff;
    const steps = eli5 ? [`We need to find x`, `${a}x ${b >= 0 ? '+' : ''}${b} = ${hasRightX ? `${d}x ${e >= 0 ? '+' : ''}${e}` : e}`, `Simplify: ${leftCoeff}x = ${rightConst}`, `Divide: x = ${rightConst} ÷ ${leftCoeff} = ${x}`, `Check: ${a}(${x}) ${b >= 0 ? '+' : ''}${b} = ${a * x + b} ✅`] : [`${leftCoeff}x = ${rightConst}`, `x = ${x}`];
    return { answer: `x = ${x}`, steps };
  }},
  // Simple x + a = b
  { regex: /x\s*([+\-])\s*(\d+)\s*=\s*(-?\d+)/i, handler: (m, eli5) => {
    const op = m[1], val = parseInt(m[2]), rhs = parseInt(m[3]), x = op === '+' ? rhs - val : rhs + val;
    return { answer: `x = ${x}`, steps: eli5 ? [`x ${op} ${val} = ${rhs}`, `Move ${val}: x = ${rhs} ${op === '+' ? '-' : '+'} ${val}`, `x = ${x}`, `Check: ${x} ${op} ${val} = ${x + (op === '+' ? val : -val)} ✅`] : [`x = ${rhs} ${op === '+' ? '-' : '+'} ${val} = ${x}`] };
  }},
  // Brackets
  { regex: /(-?\d*)\(\s*(-?\d*)x\s*([+\-]\s*\d+)\s*\)\s*=\s*(-?\d*)x\s*([+\-]\s*\d+)?/i, handler: (m, eli5) => {
    const mult = parseInt(m[1] || "1") || 1, innerCoeff = parseInt(m[2] || "1") || 1, innerConst = parseInt(m[3].replace(/\s/g, '')) || 0;
    const rightCoeff = parseInt(m[4] || "1") || 1, rightConst = parseInt((m[5] || "0").replace(/\s/g, '')) || 0;
    const leftCoeff = mult * innerCoeff, leftConst = mult * innerConst, netCoeff = leftCoeff - rightCoeff, netConst = rightConst - leftConst;
    if (netCoeff === 0) return { answer: netConst === 0 ? "Infinite solutions" : "No solution" };
    const x = netConst / netCoeff;
    const steps = eli5 ? [`Expand brackets: ${mult} × ${innerCoeff}x = ${leftCoeff}x, ${mult} × ${innerConst} = ${leftConst}`, `${leftCoeff}x ${leftConst >= 0 ? '+' : ''}${leftConst} = ${rightCoeff}x ${rightConst >= 0 ? '+' : ''}${rightConst}`, `Collect like terms: ${netCoeff}x = ${netConst}`, `x = ${x}`, `Check: ${mult}(${innerCoeff}(${x}) ${innerConst >= 0 ? '+' : ''}${innerConst}) = ${mult * (innerCoeff * x + innerConst)} ✅`] : [`Expand: ${leftCoeff}x ${leftConst >= 0 ? '+' : ''}${leftConst} = ${rightCoeff}x ${rightConst >= 0 ? '+' : ''}${rightConst}`, `x = ${x}`];
    return { answer: `x = ${x}`, steps };
  }},
  // (x ± a)²
  { regex: /\(\s*x\s*([+\-])\s*(\d+)\s*\)\s*[²2^]\s*=\s*(\d+)/i, handler: (m, eli5) => {
    const sign = m[1] === '+' ? 1 : -1, a = parseInt(m[2]), b = parseInt(m[3]), sqrtB = Math.sqrt(b);
    const x1 = sqrtB - sign * a, x2 = -sqrtB - sign * a;
    return { answer: `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`, steps: eli5 ? [`(x ${m[1]} ${a})² = ${b}`, `Take square root of both sides: x ${m[1]} ${a} = ±${sqrtB.toFixed(4)}`, `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`, `Check: (${x1.toFixed(2)} ${m[1]} ${a})² = ${Math.pow(x1 + sign * a, 2).toFixed(2)} ✅`] : [`x ${m[1]} ${a} = ±${sqrtB.toFixed(4)}`, `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`] };
  }},
  // Simultaneous
  { regex: /(-?\d*)x\s*([+\-])\s*(\d*)y\s*=\s*(-?\d+)\s*(?:and|,)\s*(-?\d*)x\s*([+\-])\s*(\d*)y\s*=\s*(-?\d+)/i, handler: (m, eli5) => {
    const a1 = parseInt(m[1] || "1") || 1, b1 = (m[2] === '-' ? -1 : 1) * (parseInt(m[3] || "1") || 1), c1 = parseInt(m[4]);
    const a2 = parseInt(m[5] || "1") || 1, b2 = (m[6] === '-' ? -1 : 1) * (parseInt(m[7] || "1") || 1), c2 = parseInt(m[8]);
    const det = a1 * b2 - a2 * b1;
    if (det === 0) return { answer: "No unique solution", steps: ["Determinant = 0"] };
    const x = (c1 * b2 - c2 * b1) / det, y = (a1 * c2 - a2 * c1) / det;
    return { answer: `x = ${x}, y = ${y}`, steps: eli5 ? [`Two equations:`, `${a1}x ${b1 >= 0 ? '+' : ''}${b1}y = ${c1}`, `${a2}x ${b2 >= 0 ? '+' : ''}${b2}y = ${c2}`, `Using elimination/Cramer's rule:`, `x = ${x}, y = ${y}`, `Check: ${a1}(${x}) ${b1 >= 0 ? '+' : ''}${b1}(${y}) = ${a1 * x + b1 * y} = ${c1} ✅`] : [`D=${det}, x=${x}, y=${y}`] };
  }},
  // Logarithm
  { regex: /log\s*(?:base\s*)?(\d+)?\s*(?:of\s*)?(\d+(?:\.\d+)?)/i, handler: (m) => {
    const base = parseInt(m[1] || "10"), n = parseFloat(m[2]), result = Math.log(n) / Math.log(base);
    return { answer: result.toFixed(6), steps: [`log base ${base} of ${n} = ${result.toFixed(6)} ✅`] };
  }},
  // Powers
  { regex: /(\d+(?:\.\d+)?)\s*(?:\^|to\s*the\s*power\s*(?:of)?|raised\s*to)\s*(\d+(?:\.\d+)?)/i, handler: (m) => {
    const base = parseFloat(m[1]), exp = parseFloat(m[2]), result = Math.pow(base, exp);
    return { answer: String(result), steps: [`${base}^${exp} = ${result} ✅`] };
  }},
  // Square root
  { regex: /(?:square\s*root|sqrt|√)\s*(?:of\s*)?(\d+(?:\.\d+)?)/i, handler: (m) => {
    const n = parseFloat(m[1]), result = Math.sqrt(n);
    return { answer: result.toFixed(6), steps: [`√${n} = ${result.toFixed(6)} ✅`] };
  }},
  // Factorial
  { regex: /(\d+)\s*(?:factorial|!)/i, handler: (m) => {
    const n = parseInt(m[1]); if (n > 20) return { answer: "Too large", steps: ["Try ≤ 20"] };
    let result = 1; for (let i = 2; i <= n; i++) result *= i;
    return { answer: String(result), steps: [`${n}! = ${result} ✅`] };
  }},
  // Word problems
  { regex: /(?:bought|buys|has|gets|got|picks?|takes?|eats?|gives?|receives?|finds?|collects?)\s+(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s*(\w+)?.*?(?:and|then|also|later|next)\s*(?:bought|buys|has|gets|got|picks?|takes?|eats?|gives?|receives?|finds?|collects?)\s*(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)?\s*(?:\w+)?.*?(?:how\s*many|total|altogether|in\s*all)/i, handler: (m) => {
    const a = w2n(m[1]), b = w2n(m[3] || "1"), t = a + b, item = m[2] || "items";
    return { answer: `${t} ${item}`, steps: [`${a} + ${b} = ${t} 🎉`] };
  }},
  // Percentage of
  { regex: /what\s*is\s*(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(\d+(?:\.\d+)?)/i, handler: (m) => {
    const pct = parseFloat(m[1]), val = parseFloat(m[2]), result = (pct / 100) * val;
    return { answer: result.toFixed(2), steps: [`${pct}% of ${val} = (${pct}/100) × ${val} = ${result.toFixed(2)} 🎯`] };
  }},
  // Percentage off
  { regex: /(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)\s*(?:of|on)?\s*(\d+(?:\.\d+)?)/i, handler: (m) => {
    const pct = parseFloat(m[1]), val = parseFloat(m[2]), disc = (pct / 100) * val, final_ = val - disc;
    return { answer: `Final: ${final_.toFixed(2)}`, steps: [`Original: ${val}`, `Discount: ${disc.toFixed(2)}`, `Final: ${final_.toFixed(2)} 💰`] };
  }},
  // Split
  { regex: /(?:split|divide)\s*(\d+(?:\.\d+)?)\s*(?:between|among|by)\s*(\d+)/i, handler: (m) => {
    const total = parseFloat(m[1]), parts = parseInt(m[2]), result = total / parts;
    return { answer: result.toFixed(2), steps: [`${total} ÷ ${parts} = ${result.toFixed(2)} ⚖️`] };
  }},
  // Profit
  { regex: /profit\s*(?:if|when)?\s*cost\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)\s*(?:and)?\s*sell(?:ing)?\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)/i, handler: (m) => {
    const cost = parseFloat(m[1]), sell = parseFloat(m[2]), profit = sell - cost, pct = ((profit / cost) * 100).toFixed(2);
    return { answer: `Profit: ${profit.toFixed(2)} (${pct}%)`, steps: [`${sell} - ${cost} = ${profit.toFixed(2)} (${pct}%)`] };
  }},
  // Simple interest
  { regex: /(?:simple\s*)?interest\s*(?:on|for)?\s*(\d+(?:\.\d+)?)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*%?\s*(?:for)?\s*(\d+)/i, handler: (m) => {
    const p = parseFloat(m[1]), r = parseFloat(m[2]), t = parseInt(m[3]), i = (p * r * t) / 100, total = p + i;
    return { answer: `Interest: ${i.toFixed(2)}, Total: ${total.toFixed(2)}`, steps: [`I = (${p}×${r}×${t})/100 = ${i.toFixed(2)}`, `Total: ${total.toFixed(2)} 💰`] };
  }},
  // Average
  { regex: /average\s*(?:of)?\s*([\d,\s]+(?:and\s*\d+)?)/i, handler: (m) => {
    const nums = m[1].match(/\d+/g)?.map(Number) || [];
    if (!nums.length) return { answer: "No numbers found" };
    const sum = nums.reduce((a, b) => a + b, 0), avg = sum / nums.length;
    return { answer: avg.toFixed(2), steps: [`Sum: ${sum}, Count: ${nums.length}, Average: ${avg.toFixed(2)} 📊`] };
  }},
  // Unit conversion
  { regex: /(?:convert|how\s*many)\s*(\d+(?:\.\d+)?)\s*(km|miles?|m|ft|feet|cm|inches?|in|kg|lbs?|pounds?|g|oz|l|liters?|gallons?|gal|c|f|celsius|fahrenheit)\s*(?:to|in)\s*(km|miles?|m|ft|feet|cm|inches?|in|kg|lbs?|pounds?|g|oz|l|liters?|gallons?|gal|c|f|celsius|fahrenheit)/i, handler: (m) => {
    const val = parseFloat(m[1]);
    let from = m[2].toLowerCase().replace(/s$/, ''), to = m[3].toLowerCase().replace(/s$/, '');
    if ((from === 'c' || from === 'celsiu') && (to === 'f' || to === 'fahrenheit')) { const r = val * 9 / 5 + 32; return { answer: `${r.toFixed(2)}°F`, steps: [`${val}°C × 9/5 + 32 = ${r.toFixed(2)}°F 🌡️`] }; }
    if ((from === 'f' || from === 'fahrenheit') && (to === 'c' || to === 'celsiu')) { const r = (val - 32) * 5 / 9; return { answer: `${r.toFixed(2)}°C`, steps: [`(${val}°F - 32) × 5/9 = ${r.toFixed(2)}°C 🌡️`] }; }
    const toBase: Record<string, number> = { km: 1000, mile: 1609.34, m: 1, ft: 0.3048, feet: 0.3048, cm: 0.01, inch: 0.0254, in: 0.0254, kg: 1, lb: 0.4536, pound: 0.4536, g: 0.001, oz: 0.02835, l: 1, liter: 1, gallon: 3.785, gal: 3.785 };
    const base = val * (toBase[from] || 1), result = base / (toBase[to] || 1);
    return { answer: `${result.toFixed(4)} ${to}`, steps: [`${val} ${from} = ${result.toFixed(4)} ${to} ✨`] };
  }},
  // BMI
  { regex: /bmi\s*(?:for)?\s*(\d+(?:\.\d+)?)\s*(?:kg)?\s*(?:and)?\s*(\d+(?:\.\d+)?)/i, handler: (m) => {
    const w = parseFloat(m[1]); let h = parseFloat(m[2]); if (h > 3) h /= 100;
    const bmi = w / (h * h), cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
    return { answer: `BMI: ${bmi.toFixed(1)} (${cat})`, steps: [`BMI = ${w}/(${h}×${h}) = ${bmi.toFixed(1)} → ${cat}`] };
  }},
  // Tip
  { regex: /tip\s*(?:of)?\s*(\d+(?:\.\d+)?)\s*%?\s*(?:on|for)\s*(\d+(?:\.\d+)?)/i, handler: (m) => {
    const pct = parseFloat(m[1]), bill = parseFloat(m[2]), tip = (pct / 100) * bill;
    return { answer: `Tip: ${tip.toFixed(2)}, Total: ${(bill + tip).toFixed(2)}`, steps: [`Bill: ${bill}, Tip: ${tip.toFixed(2)}, Total: ${(bill + tip).toFixed(2)} 🍽️`] };
  }},
  // Division word problems
  { regex: /(\d+)\s*(?:\w+)\s*(?:are|were|is)?\s*(?:shared|divided|split|distributed)\s*(?:equally)?\s*(?:among|between|by)\s*(\d+)/i, handler: (m) => {
    const total = parseInt(m[1]), parts = parseInt(m[2]), each = total / parts, rem = total % parts;
    return { answer: rem === 0 ? `${each} each` : `${Math.floor(each)} each, ${rem} remaining`, steps: [`${total} ÷ ${parts} = ${each.toFixed(2)} ${rem ? `(remainder ${rem})` : ''} ✨`] };
  }},
  // Algebraic ax + bx
  { regex: /(\d+)x\s*([+\-])\s*(\d+)x/i, handler: (m) => {
    const a = parseInt(m[1]), op = m[2], b = parseInt(m[3]), result = op === '+' ? a + b : a - b;
    return { answer: `${result}x`, steps: [`${a}x ${op} ${b}x = ${result}x ✨`] };
  }},
  // Basic arithmetic
  { regex: /(\d+(?:\.\d+)?)\s*([+\-×÷*/^xX])\s*(\d+(?:\.\d+)?)/, handler: (m) => {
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
    return { answer: String(result), steps: [`${a} ${sym} ${b} = ${result} ✅`] };
  }},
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
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [useAI, setUseAI] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const initialQueryProcessed = useRef(false);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  // Process initial query once
  useEffect(() => {
    if (initialQuery && !initialQueryProcessed.current) {
      initialQueryProcessed.current = true;
      processQuery(initialQuery);
    }
  }, [initialQuery]);

  const processQuery = useCallback(async (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    // Add user message
    setMessages(prev => [...prev, { role: "user", content: trimmed }]);
    setIsCalculating(true);
    setQuery("");

    // Check if this is a follow-up question (not math)
    const isFollowUp = /i\s*don'?t\s*understand|explain|what\s*do\s*you\s*mean|can\s*you\s*break|why|how\s*did|tell\s*me\s*more|simplify/i.test(trimmed);

    if (isFollowUp && useAI && messages.length > 0) {
      // Use AI to explain further
      try {
        const context = messages.slice(-6).map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');
        const { data: aiData, error } = await supabase.functions.invoke('solve-math', {
          body: { 
            expression: `Previous conversation:\n${context}\n\nUser asks: "${trimmed}"\n\nPlease explain the previous answer in very simple, easy-to-understand language. Break it down step by step as if explaining to a 10-year-old. Use everyday examples.`,
            type: 'explain'
          }
        });
        if (!error && aiData?.answer) {
          const answer = aiData.simplified || aiData.answer;
          const steps = aiData.steps || [];
          setMessages(prev => [...prev, { role: "assistant", content: answer, steps }]);
          setIsCalculating(false);
          return;
        }
      } catch {
        // Fall through
      }
      setMessages(prev => [...prev, { role: "assistant", content: "Let me try to explain differently. Could you tell me which part is confusing?" }]);
      setIsCalculating(false);
      return;
    }

    // 1) Offline engine first (verified answers, runs in worker with 5s timeout)
    try {
      const r = await solveAsync(trimmed);
      if (r.ok && r.verification.passed) {
        const steps = r.steps.map((s) => (eli5Mode && s.eli5 ? `${s.description}: ${s.expression} — ${s.eli5}` : `${s.description}: ${s.expression}`));
        steps.push(`✅ Check: ${r.verification.detail}`);
        setMessages(prev => [...prev, { role: "assistant", content: r.result, steps }]);
        onCalculation?.(trimmed, r.result, steps);
        setIsCalculating(false);
        return;
      }
    } catch { /* fall back to word-problem rules */ }

    // 2) Word-problem rules
    let localResult: PatternResult | null = null;
    for (const pattern of patterns) {
      const match = trimmed.match(pattern.regex);
      if (match) { localResult = pattern.handler(match, eli5Mode); break; }
    }

    if (!localResult) {
      const evalResult = safeEval(trimmed);
      if (evalResult !== null) {
        localResult = { answer: String(evalResult), steps: [`${trimmed} = ${evalResult} ✅`] };
      }
    }

    if (localResult) {
      setMessages(prev => [...prev, { role: "assistant", content: localResult!.answer, steps: localResult!.steps, formula: localResult!.formula }]);
      onCalculation?.(trimmed, localResult.answer, localResult.steps);

      // Verify with AI in background if enabled
      if (useAI) {
        try {
          const { data: aiData, error } = await supabase.functions.invoke('solve-math', {
            body: { expression: trimmed, type: 'verify' }
          });
          if (!error && aiData?.answer && aiData.verified) {
            const aiAnswer = aiData.answer.toString().trim();
            const localAnswer = localResult.answer.trim();
            if (aiAnswer !== localAnswer && !localAnswer.includes(aiAnswer) && !aiAnswer.includes(localAnswer)) {
              const aiSteps = aiData.steps || [];
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: "assistant", content: aiData.simplified || aiAnswer, steps: [...aiSteps, "✅ Verified by AI"] };
                return updated;
              });
              onCalculation?.(trimmed, aiData.simplified || aiAnswer, aiSteps);
            }
          }
        } catch { /* keep local result */ }
      }
      setIsCalculating(false);
      return;
    }

    // No local match - use AI
    if (useAI) {
      try {
        const { data: aiData, error } = await supabase.functions.invoke('solve-math', {
          body: { expression: trimmed, type: 'solve' }
        });
        if (error) throw error;
        if (aiData?.answer) {
          const aiSteps = aiData.steps || [];
          const answer = aiData.simplified || aiData.answer;
          setMessages(prev => [...prev, { role: "assistant", content: answer, steps: [...aiSteps, "🤖 Solved by AI"] }]);
          onCalculation?.(trimmed, answer, aiSteps);
          setIsCalculating(false);
          return;
        }
      } catch (err: any) {
        if (err?.message?.includes("429")) toast.error("AI rate limited. Try again shortly.");
        else if (err?.message?.includes("402")) toast.error("AI credits depleted.");
      }
    }

    setMessages(prev => [...prev, { role: "assistant", content: "I'm not sure how to solve that. Try rephrasing, e.g.:\n• 'What is 15% of 200?'\n• 'x² + 7x + 10 = 0'\n• 'Split 1000 between 5 people'" }]);
    setIsCalculating(false);
  }, [eli5Mode, useAI, onCalculation, messages]);

  const handleSubmit = () => { if (query.trim()) processQuery(query); };

  const startVoiceInput = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) { toast.error("Voice input not supported"); return; }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false; recognition.interimResults = false; recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => { setIsListening(false); toast.error("Voice failed"); };
    recognition.onresult = (event: any) => { const t = event.results[0][0].transcript; setQuery(t); processQuery(t); };
    recognition.start();
  }, [processQuery]);

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-semibold">Nova Math Assistant</span>
          {eli5Mode && <span className="px-2 py-0.5 rounded-full text-xs bg-primary/20 text-primary">ELI5</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setUseAI(!useAI)} className={cn("px-2 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1", useAI ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground")} title="Toggle AI">
            <Zap className="w-3 h-3" /> AI
          </button>
          <button onClick={() => setShowHelp(!showHelp)} className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground"><HelpCircle className="w-4 h-4" /></button>
        </div>
      </div>

      {showHelp && (
        <div className="p-3 bg-secondary/30 rounded-lg text-sm text-muted-foreground space-y-2 mt-2 flex-shrink-0">
          <p className="font-medium text-foreground">What I can solve:</p>
          <ul className="space-y-1 list-disc list-inside text-xs">
            <li>Quadratic: x² + 7x + 10 = 0</li>
            <li>Brackets: 2(3x - 1) = 4x + 6</li>
            <li>Simultaneous equations</li>
            <li>Logs, powers, roots, factorials</li>
            <li>%, tips, profit, interest</li>
            <li>Word problems, BMI, averages</li>
            <li>🤖 Complex problems via AI</li>
            <li>💬 Ask follow-up questions!</li>
          </ul>
        </div>
      )}

      {/* Chat area */}
      <div className="flex-1 overflow-auto mt-3 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground text-center">Ask me anything! I'll solve it step by step.</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => { setQuery(s.text); processQuery(s.text); }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 text-sm transition-colors">
                  <s.icon className="w-4 h-4 text-primary" /> {s.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[85%] rounded-lg px-3 py-2", msg.role === "user" ? "bg-primary text-primary-foreground" : "glass-panel")}>
              <p className={cn("text-sm whitespace-pre-line", msg.role === "assistant" && "font-mono")}>{msg.content}</p>
              {msg.formula && <p className="text-xs bg-secondary/30 px-2 py-1 rounded mt-1 font-mono">{msg.formula}</p>}
              {msg.steps && msg.steps.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-border/30 pt-2">
                  <p className="text-xs text-muted-foreground font-medium">{eli5Mode ? "🎈 Simple Steps:" : "📝 Steps:"}</p>
                  {msg.steps.map((step, j) => (
                    <div key={j} className="flex gap-2 text-xs">
                      <span className="text-primary font-bold">{j + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              )}
              {msg.role === "assistant" && i === messages.length - 1 && (
                <div className="flex gap-2 mt-2 pt-1 border-t border-border/20">
                  <button onClick={() => processQuery("I don't understand, can you explain simpler?")} className="text-xs text-muted-foreground hover:text-foreground">
                    Explain simpler →
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {isCalculating && (
          <div className="flex justify-start">
            <div className="glass-panel px-3 py-2 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 mt-3 flex-shrink-0">
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSubmit()} placeholder="Ask me anything..." className="flex-1 bg-secondary/50 border-0 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none" />
        <button onClick={startVoiceInput} className={cn("px-3 py-3 rounded-lg transition-colors", isListening ? "bg-red-500 text-white animate-pulse" : "bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground")} title="Voice input">
          {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>
        <button onClick={handleSubmit} disabled={isCalculating} className="px-4 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground transition-colors disabled:opacity-50">
          {isCalculating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}
