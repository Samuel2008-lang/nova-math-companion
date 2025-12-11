import { useState } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Send, HelpCircle, Calculator, Percent, Split, TrendingUp, Scale } from "lucide-react";

interface NovaAssistantProps {
  className?: string;
  eli5Mode?: boolean;
  onCalculationDone?: (expression: string, result: string) => void;
}

interface AssistantResult {
  query: string;
  answer: string;
  steps?: string[];
  formula?: string;
}

// Rule-based pattern matching for natural language math
const patterns = [
  {
    regex: /what\s*is\s*(\d+(?:\.\d+)?)\s*%\s*(?:of|off)\s*(\d+(?:\.\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const pct = parseFloat(m[1]);
      const val = parseFloat(m[2]);
      const result = (pct / 100) * val;
      return {
        answer: result.toFixed(2),
        formula: `${pct}% × ${val} = ${result.toFixed(2)}`,
        steps: eli5 ? [
          `Imagine you have ${val} cookies 🍪`,
          `${pct}% means ${pct} out of every 100`,
          `So we multiply: ${val} × ${pct} ÷ 100`,
          `That gives us ${result.toFixed(2)} cookies!`
        ] : [
          `Convert percentage to decimal: ${pct}% = ${pct / 100}`,
          `Multiply: ${pct / 100} × ${val} = ${result.toFixed(2)}`
        ]
      };
    }
  },
  {
    regex: /(?:split|divide)\s*(\d+(?:\.\d+)?)\s*(?:between|among|by)\s*(\d+)\s*(?:people|parts|ways)?/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const total = parseFloat(m[1]);
      const parts = parseInt(m[2]);
      const result = total / parts;
      return {
        answer: result.toFixed(2),
        formula: `${total} ÷ ${parts} = ${result.toFixed(2)}`,
        steps: eli5 ? [
          `You have ${total} to share with ${parts} people`,
          `Everyone gets the same amount`,
          `${total} ÷ ${parts} = ${result.toFixed(2)} each!`
        ] : [
          `Total amount: ${total}`,
          `Number of parts: ${parts}`,
          `Each part: ${total} ÷ ${parts} = ${result.toFixed(2)}`
        ]
      };
    }
  },
  {
    regex: /profit\s*(?:if|when)?\s*cost\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)\s*(?:and)?\s*sell(?:ing)?\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const cost = parseFloat(m[1]);
      const sell = parseFloat(m[2]);
      const profit = sell - cost;
      const profitPct = ((profit / cost) * 100).toFixed(2);
      return {
        answer: `Profit: ${profit.toFixed(2)} (${profitPct}%)`,
        formula: `Profit = Selling Price - Cost Price`,
        steps: eli5 ? [
          `You bought something for ${cost}`,
          `You sold it for ${sell}`,
          `Your profit is ${sell} - ${cost} = ${profit.toFixed(2)}`,
          `That's ${profitPct}% more than you paid!`
        ] : [
          `Cost Price (CP): ${cost}`,
          `Selling Price (SP): ${sell}`,
          `Profit = SP - CP = ${sell} - ${cost} = ${profit.toFixed(2)}`,
          `Profit % = (Profit / CP) × 100 = ${profitPct}%`
        ]
      };
    }
  },
  {
    regex: /loss\s*(?:if|when)?\s*cost\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)\s*(?:and)?\s*sell(?:ing)?\s*(?:price)?\s*(?:is)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const cost = parseFloat(m[1]);
      const sell = parseFloat(m[2]);
      const loss = cost - sell;
      const lossPct = ((loss / cost) * 100).toFixed(2);
      return {
        answer: `Loss: ${loss.toFixed(2)} (${lossPct}%)`,
        formula: `Loss = Cost Price - Selling Price`,
        steps: eli5 ? [
          `You bought something for ${cost}`,
          `You sold it for only ${sell}`,
          `Your loss is ${cost} - ${sell} = ${loss.toFixed(2)}`,
          `That's ${lossPct}% less than you paid 😢`
        ] : [
          `Cost Price (CP): ${cost}`,
          `Selling Price (SP): ${sell}`,
          `Loss = CP - SP = ${cost} - ${sell} = ${loss.toFixed(2)}`,
          `Loss % = (Loss / CP) × 100 = ${lossPct}%`
        ]
      };
    }
  },
  {
    regex: /tip\s*(?:of)?\s*(\d+(?:\.\d+)?)\s*%?\s*(?:on|for)\s*(\d+(?:\.\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const tipPct = parseFloat(m[1]);
      const bill = parseFloat(m[2]);
      const tip = (tipPct / 100) * bill;
      const total = bill + tip;
      return {
        answer: `Tip: ${tip.toFixed(2)}, Total: ${total.toFixed(2)}`,
        formula: `Tip = Bill × Tip% / 100`,
        steps: eli5 ? [
          `Your bill is ${bill}`,
          `${tipPct}% tip means: ${bill} × ${tipPct} ÷ 100`,
          `Tip amount: ${tip.toFixed(2)}`,
          `Total to pay: ${bill} + ${tip.toFixed(2)} = ${total.toFixed(2)}`
        ] : [
          `Bill amount: ${bill}`,
          `Tip percentage: ${tipPct}%`,
          `Tip = ${bill} × ${tipPct / 100} = ${tip.toFixed(2)}`,
          `Total = ${bill} + ${tip.toFixed(2)} = ${total.toFixed(2)}`
        ]
      };
    }
  },
  {
    regex: /bmi\s*(?:for)?\s*(\d+(?:\.\d+)?)\s*(?:kg|kilos?)?\s*(?:and)?\s*(\d+(?:\.\d+)?)\s*(?:m|meters?|cm)?/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const weight = parseFloat(m[1]);
      let height = parseFloat(m[2]);
      if (height > 3) height = height / 100; // Assume cm if > 3
      const bmi = weight / (height * height);
      let category = "";
      if (bmi < 18.5) category = "Underweight";
      else if (bmi < 25) category = "Normal weight";
      else if (bmi < 30) category = "Overweight";
      else category = "Obese";
      
      return {
        answer: `BMI: ${bmi.toFixed(1)} (${category})`,
        formula: `BMI = weight(kg) / height(m)²`,
        steps: eli5 ? [
          `Your weight: ${weight} kg`,
          `Your height: ${height} m`,
          `BMI = ${weight} ÷ (${height} × ${height})`,
          `BMI = ${bmi.toFixed(1)}`,
          `This means you are: ${category}`
        ] : [
          `Weight: ${weight} kg`,
          `Height: ${height} m`,
          `BMI = ${weight} / ${height}² = ${bmi.toFixed(1)}`,
          `Category: ${category}`
        ]
      };
    }
  },
  {
    regex: /(?:convert|how\s*many)\s*(\d+(?:\.\d+)?)\s*(km|miles?|m|ft|feet|cm|inches?|in)\s*(?:to|in)\s*(km|miles?|m|ft|feet|cm|inches?|in)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const value = parseFloat(m[1]);
      const from = m[2].toLowerCase().replace(/s$/, '');
      const to = m[3].toLowerCase().replace(/s$/, '');
      
      const toMeters: Record<string, number> = {
        km: 1000, mile: 1609.34, m: 1, ft: 0.3048, feet: 0.3048, cm: 0.01, inch: 0.0254, in: 0.0254
      };
      
      const meters = value * (toMeters[from] || 1);
      const result = meters / (toMeters[to] || 1);
      
      return {
        answer: `${value} ${from} = ${result.toFixed(4)} ${to}`,
        formula: `Convert via meters`,
        steps: eli5 ? [
          `Start with ${value} ${from}`,
          `First convert to meters: ${meters.toFixed(4)} m`,
          `Then convert to ${to}: ${result.toFixed(4)}`
        ] : [
          `${value} ${from} → ${meters.toFixed(4)} meters`,
          `${meters.toFixed(4)} meters → ${result.toFixed(4)} ${to}`
        ]
      };
    }
  },
  {
    regex: /(\d+(?:\.\d+)?)\s*([+\-×÷*/^])\s*(\d+(?:\.\d+)?)/,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const a = parseFloat(m[1]);
      const op = m[2];
      const b = parseFloat(m[3]);
      let result: number;
      let opName: string;
      
      switch (op) {
        case '+': result = a + b; opName = 'plus'; break;
        case '-': result = a - b; opName = 'minus'; break;
        case '×': case '*': result = a * b; opName = 'times'; break;
        case '÷': case '/': result = a / b; opName = 'divided by'; break;
        case '^': result = Math.pow(a, b); opName = 'to the power of'; break;
        default: result = 0; opName = '';
      }
      
      return {
        answer: String(result),
        formula: `${a} ${op} ${b} = ${result}`,
        steps: eli5 ? [
          `${a} ${opName} ${b}`,
          `equals ${result}!`
        ] : [
          `Calculate: ${a} ${op} ${b} = ${result}`
        ]
      };
    }
  }
];

const suggestions = [
  { icon: Percent, text: "What is 20% of 150?", category: "percentage" },
  { icon: Split, text: "Split 1200 between 4 people", category: "split" },
  { icon: TrendingUp, text: "Profit if cost 500 sell 750", category: "business" },
  { icon: Calculator, text: "Tip 15% on 85", category: "tip" },
  { icon: Scale, text: "BMI for 70kg and 175cm", category: "health" },
];

export function NovaAssistant({ className, eli5Mode = false, onCalculationDone }: NovaAssistantProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const processQuery = (input: string) => {
    const lowerInput = input.toLowerCase().trim();
    
    for (const pattern of patterns) {
      const match = lowerInput.match(pattern.regex);
      if (match) {
        const processed = pattern.handler(match, eli5Mode);
        setResult({
          query: input,
          answer: processed.answer,
          steps: processed.steps,
          formula: processed.formula
        });
        return;
      }
    }
    
    // If no pattern matches
    setResult({
      query: input,
      answer: "I couldn't understand that. Try asking things like:\n• What is 20% of 150?\n• Split 1000 between 5 people\n• Profit if cost 100 sell 150",
      steps: undefined,
      formula: undefined
    });
  };

  const handleSubmit = () => {
    if (query.trim()) {
      processQuery(query);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-semibold">Nova Math Assistant</span>
          {eli5Mode && (
            <span className="px-2 py-0.5 rounded-full text-xs bg-primary/20 text-primary">ELI5</span>
          )}
        </div>
        <button
          onClick={() => setShowHelp(!showHelp)}
          className="p-2 rounded-lg hover:bg-secondary/50 text-muted-foreground"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {showHelp && (
        <div className="p-3 bg-secondary/30 rounded-lg text-sm text-muted-foreground space-y-2">
          <p className="font-medium text-foreground">What I can help with:</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>Percentages: "What is 20% of 500?"</li>
            <li>Splitting: "Split 1200 between 4 people"</li>
            <li>Profit/Loss: "Profit if cost 100 sell 150"</li>
            <li>Tips: "Tip 15% on 85"</li>
            <li>BMI: "BMI for 70kg and 175cm"</li>
            <li>Unit conversions: "Convert 5 km to miles"</li>
            <li>Basic math: "25 × 4" or "144 ÷ 12"</li>
          </ul>
        </div>
      )}

      {/* Input */}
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
          
          <div className="text-2xl font-mono font-bold text-primary">
            {result.answer}
          </div>
          
          {result.formula && (
            <div className="text-sm bg-secondary/30 px-3 py-2 rounded-lg font-mono">
              {result.formula}
            </div>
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
          
          <button
            onClick={() => { setResult(null); setQuery(""); }}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Ask another question →
          </button>
        </div>
      )}
    </div>
  );
}
