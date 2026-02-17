import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Send, HelpCircle, Calculator, Percent, Split, TrendingUp, Scale, ThumbsUp, ThumbsDown, Mic, MicOff } from "lucide-react";
import { toast } from "sonner";

interface NovaAssistantProps {
  className?: string;
  eli5Mode?: boolean;
}

interface AssistantResult {
  query: string;
  answer: string;
  steps?: string[];
  formula?: string;
}

// Extensive rule-based pattern matching for natural language math
const patterns: { regex: RegExp; handler: (m: RegExpMatchArray, eli5: boolean) => { answer: string; formula?: string; steps?: string[] } }[] = [
  // General counting / word problems with "how many" or "total"
  {
    regex: /(?:bought|buys|has|gets|got|purchases?|picks?|takes?|eats?|gives?|receives?|finds?|collects?)\s+(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s*(\w+)?.*?(?:and|then|also|later|next|tomorrow|yesterday)\s*(?:bought|buys|has|gets|got|purchases?|picks?|takes?|eats?|gives?|receives?|finds?|collects?)\s*(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten)?\s*(?:\w+)?.*?(?:how\s*many|total|altogether|in\s*all)/i,
    handler: (m, eli5) => {
      const w2n = (w: string): number => {
        const map: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
        return map[w?.toLowerCase()] || parseInt(w) || 1;
      };
      const a = w2n(m[1]), b = w2n(m[3] || "1"), t = a + b;
      const item = m[2] || "items";
      return {
        answer: `${t} ${item}`,
        formula: `${a} + ${b} = ${t}`,
        steps: eli5
          ? [`Let's count! 🧮`, `First: ${a} ${item}`, `Then: ${b} more ${item}`, `Total: ${a} + ${b} = ${t} ${item}! 🎉`]
          : [`${a} + ${b} = ${t}`]
      };
    }
  },
  // Simultaneous equations: ax + by = c and dx + ey = f
  {
    regex: /(\d*)x\s*([+\-])\s*(\d*)y\s*=\s*(-?\d+)\s*(?:and|,)\s*(\d*)x\s*([+\-])\s*(\d*)y\s*=\s*(-?\d+)/i,
    handler: (m, eli5) => {
      const a1 = parseInt(m[1] || "1"), b1 = (m[2] === '-' ? -1 : 1) * parseInt(m[3] || "1");
      const c1 = parseInt(m[4]);
      const a2 = parseInt(m[5] || "1"), b2 = (m[6] === '-' ? -1 : 1) * parseInt(m[7] || "1");
      const c2 = parseInt(m[8]);
      const det = a1 * b2 - a2 * b1;
      if (det === 0) return { answer: "No unique solution (parallel lines or identical)", steps: ["The determinant is 0, so no unique solution exists."] };
      const x = (c1 * b2 - c2 * b1) / det;
      const y = (a1 * c2 - a2 * c1) / det;
      return {
        answer: `x = ${x}, y = ${y}`,
        formula: `Using elimination/Cramer's rule`,
        steps: eli5
          ? [`We have two equations with two unknowns! 🧩`, `Equation 1: ${a1}x ${b1 >= 0 ? '+' : ''}${b1}y = ${c1}`, `Equation 2: ${a2}x ${b2 >= 0 ? '+' : ''}${b2}y = ${c2}`, `We use Cramer's Rule (a clever shortcut)!`, `Determinant = (${a1})(${b2}) - (${a2})(${b1}) = ${det}`, `x = ((${c1})(${b2}) - (${c2})(${b1})) / ${det} = ${x}`, `y = ((${a1})(${c2}) - (${a2})(${c1})) / ${det} = ${y}`, `Answer: x = ${x}, y = ${y} ✅`]
          : [`D = ${a1}×${b2} - ${a2}×${b1} = ${det}`, `x = (${c1}×${b2} - ${c2}×${b1}) / ${det} = ${x}`, `y = (${a1}×${c2} - ${a2}×${c1}) / ${det} = ${y}`]
      };
    }
  },
  // Logarithm: log base b of n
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
          ? [`Logarithms answer: "${base} to what power gives ${n}?" 🤔`, `log base ${base} of ${n}`, `= ln(${n}) / ln(${base})`, `= ${Math.log(n).toFixed(4)} / ${Math.log(base).toFixed(4)}`, `= ${result.toFixed(6)} ✅`]
          : [`log${base}(${n}) = ln(${n})/ln(${base}) = ${result.toFixed(6)}`]
      };
    }
  },
  // Indices / powers: a^b or a to the power of b
  {
    regex: /(\d+(?:\.\d+)?)\s*(?:\^|to\s*the\s*power\s*(?:of)?|raised\s*to)\s*(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const base = parseFloat(m[1]), exp = parseFloat(m[2]);
      const result = Math.pow(base, exp);
      return {
        answer: String(result),
        formula: `${base}^${exp} = ${result}`,
        steps: eli5
          ? [`Powers mean multiplying a number by itself! 💪`, `${base}^${exp} means multiply ${base} by itself ${exp} times`, `= ${result}`, `That's it! 🎯`]
          : [`${base}^${exp} = ${result}`]
      };
    }
  },
  // Square root
  {
    regex: /(?:square\s*root|sqrt|√)\s*(?:of\s*)?(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const n = parseFloat(m[1]);
      const result = Math.sqrt(n);
      return {
        answer: result.toFixed(6),
        formula: `√${n} = ${result.toFixed(6)}`,
        steps: eli5
          ? [`Square root asks: "What number times itself gives ${n}?" 🔢`, `√${n} = ${result.toFixed(6)}`, `Check: ${result.toFixed(3)} × ${result.toFixed(3)} ≈ ${n} ✅`]
          : [`√${n} = ${result.toFixed(6)}`]
      };
    }
  },
  // Factorial
  {
    regex: /(\d+)\s*(?:factorial|!)/i,
    handler: (m, eli5) => {
      const n = parseInt(m[1]);
      if (n > 20) return { answer: "Too large to compute exactly", steps: ["Factorials grow very fast! Try a smaller number."] };
      let result = 1;
      for (let i = 2; i <= n; i++) result *= i;
      return {
        answer: String(result),
        formula: `${n}! = ${result}`,
        steps: eli5
          ? [`Factorial means multiply all numbers from 1 to ${n}! 🎲`, `${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(" × ")}`, `= ${result}`, `That's a big number! 🤩`]
          : [`${n}! = ${result}`]
      };
    }
  },
  // Age problems
  {
    regex: /(?:if|when)\s+\w+\s+is\s+(\d+)\s*(?:years?\s*old)?\s*(?:and|,)?\s*\w+\s+is\s+(\d+)\s*(?:years?\s*old)?[^?]*(?:how\s+old|age|difference|older|younger)/i,
    handler: (m, eli5) => {
      const a1 = parseInt(m[1]), a2 = parseInt(m[2]);
      const diff = Math.abs(a1 - a2);
      return {
        answer: `Difference: ${diff} years`,
        formula: `|${a1} - ${a2}| = ${diff}`,
        steps: eli5 ? [`Ages: ${a1} and ${a2}`, `Difference: ${diff} years`] : [`|${a1} - ${a2}| = ${diff}`]
      };
    }
  },
  // Division word problems
  {
    regex: /(\d+)\s*(?:\w+)\s*(?:are|were|is)?\s*(?:shared|divided|split|distributed)\s*(?:equally|evenly)?\s*(?:among|between|by)\s*(\d+)/i,
    handler: (m, eli5) => {
      const total = parseInt(m[1]), people = parseInt(m[2]);
      const each = total / people, rem = total % people;
      return {
        answer: rem === 0 ? `${each} each` : `${Math.floor(each)} each with ${rem} remaining`,
        formula: `${total} ÷ ${people} = ${each}`,
        steps: eli5 ? [`Share ${total} among ${people}`, `${total} ÷ ${people} = ${each}`, rem ? `Remainder: ${rem}` : `Everyone gets exactly ${each}! ✨`] : [`${total} ÷ ${people} = ${each}`]
      };
    }
  },
  // Percentage of
  {
    regex: /what\s*is\s*(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const pct = parseFloat(m[1]), val = parseFloat(m[2]);
      const result = (pct / 100) * val;
      return {
        answer: result.toFixed(2),
        formula: `${pct}% × ${val} = ${result.toFixed(2)}`,
        steps: eli5 ? [`${pct}% means ${pct}/100 = ${pct / 100}`, `${pct / 100} × ${val} = ${result.toFixed(2)} 🎯`] : [`${pct / 100} × ${val} = ${result.toFixed(2)}`]
      };
    }
  },
  // Percentage off/discount
  {
    regex: /(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)\s*(?:of|on)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const pct = parseFloat(m[1]), val = parseFloat(m[2]);
      const discount = (pct / 100) * val, final_ = val - discount;
      return {
        answer: `Discount: ${discount.toFixed(2)}, Final: ${final_.toFixed(2)}`,
        formula: `${val} - ${pct}% = ${final_.toFixed(2)}`,
        steps: eli5 ? [`Original: ${val}`, `Discount: ${pct}% = ${discount.toFixed(2)}`, `Final: ${final_.toFixed(2)} 💰`] : [`${val} - ${discount.toFixed(2)} = ${final_.toFixed(2)}`]
      };
    }
  },
  // Split money
  {
    regex: /(?:split|divide)\s*(\d+(?:\.\d+)?)\s*(?:between|among|by)\s*(\d+)/i,
    handler: (m, eli5) => {
      const total = parseFloat(m[1]), parts = parseInt(m[2]);
      const result = total / parts;
      return {
        answer: result.toFixed(2),
        formula: `${total} ÷ ${parts} = ${result.toFixed(2)}`,
        steps: eli5 ? [`${total} shared among ${parts}`, `Each gets: ${result.toFixed(2)} ⚖️`] : [`${total} / ${parts} = ${result.toFixed(2)}`]
      };
    }
  },
  // Profit
  {
    regex: /profit\s*(?:if|when)?\s*cost\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)\s*(?:and)?\s*sell(?:ing)?\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const cost = parseFloat(m[1]), sell = parseFloat(m[2]);
      const profit = sell - cost, pct = ((profit / cost) * 100).toFixed(2);
      return {
        answer: `Profit: ${profit.toFixed(2)} (${pct}%)`,
        formula: `SP - CP = ${profit.toFixed(2)}`,
        steps: eli5 ? [`Bought for: ${cost}`, `Sold for: ${sell}`, `Profit: ${sell} - ${cost} = ${profit.toFixed(2)}`, profit > 0 ? `Made ${profit.toFixed(2)}! 🎉` : `Lost ${Math.abs(profit).toFixed(2)} 😢`] : [`Profit = ${sell} - ${cost} = ${profit.toFixed(2)} (${pct}%)`]
      };
    }
  },
  // Tip
  {
    regex: /tip\s*(?:of)?\s*(\d+(?:\.\d+)?)\s*%?\s*(?:on|for)\s*(\d+(?:\.\d+)?)/i,
    handler: (m, eli5) => {
      const pct = parseFloat(m[1]), bill = parseFloat(m[2]);
      const tip = (pct / 100) * bill, total = bill + tip;
      return {
        answer: `Tip: ${tip.toFixed(2)}, Total: ${total.toFixed(2)}`,
        formula: `${bill} × ${pct}% = ${tip.toFixed(2)}`,
        steps: eli5 ? [`Bill: ${bill}`, `Tip (${pct}%): ${tip.toFixed(2)}`, `Total: ${total.toFixed(2)} 🍽️`] : [`Tip = ${tip.toFixed(2)}, Total = ${total.toFixed(2)}`]
      };
    }
  },
  // BMI
  {
    regex: /bmi\s*(?:for)?\s*(\d+(?:\.\d+)?)\s*(?:kg)?\s*(?:and)?\s*(\d+(?:\.\d+)?)\s*(?:cm|m)?/i,
    handler: (m, eli5) => {
      const w = parseFloat(m[1]);
      let h = parseFloat(m[2]);
      if (h > 3) h /= 100;
      const bmi = w / (h * h);
      const cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
      return {
        answer: `BMI: ${bmi.toFixed(1)} (${cat})`,
        formula: `BMI = ${w} / ${h}² = ${bmi.toFixed(1)}`,
        steps: eli5 ? [`Weight: ${w}kg, Height: ${h}m`, `BMI = ${w} ÷ (${h} × ${h}) = ${bmi.toFixed(1)}`, `Category: ${cat}`] : [`BMI = ${bmi.toFixed(1)} (${cat})`]
      };
    }
  },
  // Simple interest
  {
    regex: /(?:simple\s*)?interest\s*(?:on|for)?\s*(\d+(?:\.\d+)?)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*%?\s*(?:for)?\s*(\d+)/i,
    handler: (m, eli5) => {
      const p = parseFloat(m[1]), r = parseFloat(m[2]), t = parseInt(m[3]);
      const i = (p * r * t) / 100, total = p + i;
      return {
        answer: `Interest: ${i.toFixed(2)}, Total: ${total.toFixed(2)}`,
        formula: `I = PRT/100`,
        steps: eli5 ? [`Principal: ${p}, Rate: ${r}%, Time: ${t} years`, `Interest = ${p} × ${r} × ${t} ÷ 100 = ${i.toFixed(2)}`, `Total: ${total.toFixed(2)} 💰`] : [`I = (${p}×${r}×${t})/100 = ${i.toFixed(2)}`]
      };
    }
  },
  // Average
  {
    regex: /average\s*(?:of)?\s*([\d,\s]+(?:and\s*\d+)?)/i,
    handler: (m, eli5) => {
      const nums = m[1].match(/\d+/g)?.map(Number) || [];
      if (!nums.length) return { answer: "No numbers found" };
      const sum = nums.reduce((a, b) => a + b, 0), avg = sum / nums.length;
      return {
        answer: avg.toFixed(2),
        formula: `(${nums.join(" + ")}) / ${nums.length} = ${avg.toFixed(2)}`,
        steps: eli5 ? [`Numbers: ${nums.join(", ")}`, `Sum: ${sum}`, `Count: ${nums.length}`, `Average: ${avg.toFixed(2)} 📊`] : [`Average = ${sum}/${nums.length} = ${avg.toFixed(2)}`]
      };
    }
  },
  // Unit conversion
  {
    regex: /(?:convert|how\s*many)\s*(\d+(?:\.\d+)?)\s*(km|miles?|m|ft|feet|cm|inches?|in)\s*(?:to|in)\s*(km|miles?|m|ft|feet|cm|inches?|in)/i,
    handler: (m, eli5) => {
      const val = parseFloat(m[1]), from = m[2].toLowerCase().replace(/s$/, ''), to = m[3].toLowerCase().replace(/s$/, '');
      const toM: Record<string, number> = { km: 1000, mile: 1609.34, m: 1, ft: 0.3048, feet: 0.3048, cm: 0.01, inch: 0.0254, in: 0.0254 };
      const meters = val * (toM[from] || 1), result = meters / (toM[to] || 1);
      return {
        answer: `${val} ${from} = ${result.toFixed(4)} ${to}`,
        formula: `Convert via meters`,
        steps: eli5 ? [`${val} ${from} → ${result.toFixed(4)} ${to} ✨`] : [`${val} ${from} = ${result.toFixed(4)} ${to}`]
      };
    }
  },
  // Algebraic: ax + bx
  {
    regex: /(\d+)x\s*([+\-])\s*(\d+)x/i,
    handler: (m, eli5) => {
      const a = parseInt(m[1]), op = m[2], b = parseInt(m[3]);
      const result = op === '+' ? a + b : a - b;
      return {
        answer: `${result}x`,
        formula: `${a}x ${op} ${b}x = ${result}x`,
        steps: eli5 ? [`Combine like terms: ${a}x ${op} ${b}x = ${result}x ✨`] : [`${a}x ${op} ${b}x = ${result}x`]
      };
    }
  },
  // Basic arithmetic
  {
    regex: /(\d+(?:\.\d+)?)\s*([+\-×÷*/^xX])\s*(\d+(?:\.\d+)?)/,
    handler: (m, eli5) => {
      const a = parseFloat(m[1]);
      let op = m[2];
      const b = parseFloat(m[3]);
      if (op.toLowerCase() === 'x') op = '×';
      let result: number, opName: string, sym: string;
      switch (op) {
        case '+': result = a + b; opName = 'Adding'; sym = '+'; break;
        case '-': result = a - b; opName = 'Subtracting'; sym = '-'; break;
        case '×': case '*': result = a * b; opName = 'Multiplying'; sym = '×'; break;
        case '÷': case '/': result = a / b; opName = 'Dividing'; sym = '÷'; break;
        case '^': result = Math.pow(a, b); opName = 'Power'; sym = '^'; break;
        default: result = 0; opName = ''; sym = '';
      }
      return {
        answer: String(result),
        formula: `${a} ${sym} ${b} = ${result}`,
        steps: eli5 ? [`${opName}: ${a} ${sym} ${b} = ${result} ✅`] : [`${a} ${sym} ${b} = ${result}`]
      };
    }
  },
  // Catch-all math expression evaluator
  {
    regex: /^[\d\s+\-*/().^]+$/,
    handler: (m, eli5) => {
      try {
        const expr = m[0].replace(/\^/g, '**');
        const result = new Function(`return (${expr})`)();
        return {
          answer: String(result),
          formula: `${m[0]} = ${result}`,
          steps: eli5 ? [`Calculating: ${m[0]} = ${result} ✅`] : [`${m[0]} = ${result}`]
        };
      } catch {
        return { answer: "Could not evaluate expression" };
      }
    }
  }
];

const suggestions = [
  { icon: Percent, text: "What is 20% of 150?", category: "percentage" },
  { icon: Split, text: "Split 1200 between 4 people", category: "split" },
  { icon: TrendingUp, text: "Profit if cost 500 sell 750", category: "business" },
  { icon: Calculator, text: "5x + 2x", category: "algebra" },
  { icon: Scale, text: "log base 2 of 64", category: "logarithm" },
  { icon: Calculator, text: "2x + 3y = 8 and x - y = 1", category: "simultaneous" },
];

export function NovaAssistant({ className, eli5Mode = false }: NovaAssistantProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [isListening, setIsListening] = useState(false);

  const processQuery = useCallback((input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    for (const pattern of patterns) {
      const match = trimmed.match(pattern.regex);
      if (match) {
        const processed = pattern.handler(match, eli5Mode);
        setResult({ query: input, answer: processed.answer, steps: processed.steps, formula: processed.formula });
        setFeedback(null);
        return;
      }
    }

    // Try evaluating as a math expression
    try {
      const cleaned = trimmed.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
      if (/^[\d\s+\-*/().]+$/.test(cleaned)) {
        const res = new Function(`return (${cleaned})`)();
        if (typeof res === 'number' && isFinite(res)) {
          setResult({ query: input, answer: String(res), formula: `${trimmed} = ${res}`, steps: eli5Mode ? [`Calculating: ${trimmed} = ${res} ✅`] : [`${trimmed} = ${res}`] });
          setFeedback(null);
          return;
        }
      }
    } catch { /* not a math expression */ }

    setResult({
      query: input,
      answer: "I'll help you solve that! Try phrasing it like:\n\n• 'What is 20% of 150?'\n• 'Split 1000 between 5 people'\n• 'Profit if cost 100 sell 150'\n• '5x + 2x' (combining like terms)\n• 'log base 2 of 64'\n• '2x + 3y = 8 and x - y = 1' (simultaneous)\n• '5 to the power of 3'\n• 'square root of 144'\n• '5 factorial'\n• 'Average of 10, 20, 30'",
      steps: undefined,
      formula: undefined
    });
    setFeedback(null);
  }, [eli5Mode]);

  const handleSubmit = () => {
    if (query.trim()) processQuery(query);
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
    toast.success(type === "up" ? "Thanks! 👍" : "Thanks! We'll improve this.");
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
        <button onClick={() => setShowHelp(!showHelp)} className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground">
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {showHelp && (
        <div className="p-3 bg-secondary/30 rounded-lg text-sm text-muted-foreground space-y-2">
          <p className="font-medium text-foreground">What I can help with:</p>
          <ul className="space-y-1 list-disc list-inside text-xs">
            <li>Percentages, discounts, tips</li>
            <li>Word problems (buying, sharing, counting)</li>
            <li>Profit/Loss calculations</li>
            <li>Simultaneous equations (2x + 3y = 8 and x - y = 1)</li>
            <li>Logarithms (log base 2 of 64)</li>
            <li>Powers & indices (5 to the power of 3)</li>
            <li>Square roots, factorials</li>
            <li>BMI, interest, averages</li>
            <li>Unit conversions</li>
            <li>Algebra (5x + 2x)</li>
            <li>Any arithmetic expression</li>
          </ul>
        </div>
      )}

      {/* Input with mic */}
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="Ask me anything... e.g., What is 15% of 200?"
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
        <button
          onClick={handleSubmit}
          className="px-4 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground transition-colors"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>

      {/* Suggestions */}
      {!result && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => { setQuery(s.text); processQuery(s.text); }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 text-sm transition-colors"
            >
              <s.icon className="w-4 h-4 text-primary" />
              {s.text}
            </button>
          ))}
        </div>
      )}

      {/* Result */}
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
