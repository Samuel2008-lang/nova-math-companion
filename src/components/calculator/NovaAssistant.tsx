import { useState } from "react";
import { cn } from "@/lib/utils";
import { Sparkles, Send, HelpCircle, Calculator, Percent, Split, TrendingUp, Scale, ThumbsUp, ThumbsDown } from "lucide-react";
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
const patterns = [
  // Word problems - people and counting
  {
    regex: /(?:a\s+)?(?:man|woman|person|boy|girl|someone)\s+(?:bought|buys|has|gets|purchases?)\s+(\d+|a|one|two|three|four|five)\s*(\w+)?\s*(?:today|yesterday|now)?\s*(?:and)?\s*(?:bought|buys|gets|purchases?)\s*(\d+|a|one|two|three|four|five)?\s*(?:\2)?\s*(?:more|another|tomorrow|later)?[^?]*(?:how\s+many|total|altogether)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const wordToNum = (w: string): number => {
        const map: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
        return map[w?.toLowerCase()] || parseInt(w) || 1;
      };
      const first = wordToNum(m[1]);
      const second = wordToNum(m[3] || "1");
      const total = first + second;
      const item = m[2] || "items";
      
      return {
        answer: `${total} ${item}`,
        formula: `${first} + ${second} = ${total}`,
        steps: eli5 ? [
          `Let's count! 🧮`,
          `First purchase: ${first} ${item}`,
          `Second purchase: ${second} ${item}`,
          `Total: ${first} + ${second} = ${total} ${item}! 🎉`
        ] : [
          `First amount: ${first}`,
          `Second amount: ${second}`,
          `Total: ${first} + ${second} = ${total}`
        ]
      };
    }
  },
  // Age problems
  {
    regex: /(?:if|when)\s+(?:\w+)\s+is\s+(\d+)\s*(?:years?\s*old)?\s*(?:and|,)?\s*(?:\w+)\s+is\s+(\d+)\s*(?:years?\s*old)?[^?]*(?:how\s+old|age|difference|older|younger)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const age1 = parseInt(m[1]);
      const age2 = parseInt(m[2]);
      const diff = Math.abs(age1 - age2);
      const older = age1 > age2 ? "first person" : "second person";
      
      return {
        answer: `Difference: ${diff} years. The ${older} is older.`,
        formula: `|${age1} - ${age2}| = ${diff}`,
        steps: eli5 ? [
          `Let's find the age difference! 👶👴`,
          `First person: ${age1} years old`,
          `Second person: ${age2} years old`,
          `Difference: ${age1} - ${age2} = ${diff} years`,
          `The ${older} is older by ${diff} years!`
        ] : [
          `Age 1: ${age1}`,
          `Age 2: ${age2}`,
          `Difference: |${age1} - ${age2}| = ${diff}`
        ]
      };
    }
  },
  // Division word problems
  {
    regex: /(\d+)\s*(?:apples?|oranges?|candies?|cookies?|items?|things?|books?|pencils?|dollars?|pieces?)\s*(?:are|were|is)?\s*(?:shared|divided|split|distributed)\s*(?:equally|evenly)?\s*(?:among|between|by)\s*(\d+)\s*(?:people|children|kids|students?|friends?|groups?)?/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const total = parseInt(m[1]);
      const people = parseInt(m[2]);
      const each = total / people;
      const remainder = total % people;
      
      return {
        answer: remainder === 0 ? `${each} each` : `${Math.floor(each)} each with ${remainder} remaining`,
        formula: `${total} ÷ ${people} = ${each}`,
        steps: eli5 ? [
          `Time to share fairly! 🍪`,
          `Total items: ${total}`,
          `Number of people: ${people}`,
          `${total} ÷ ${people} = ${each}`,
          remainder === 0 
            ? `Each person gets exactly ${each}! Fair and square! ✨` 
            : `Each person gets ${Math.floor(each)}, with ${remainder} left over!`
        ] : [
          `Total: ${total}`,
          `Number of groups: ${people}`,
          `Each gets: ${total} ÷ ${people} = ${each}`
        ]
      };
    }
  },
  // Percentage of a number
  {
    regex: /what\s*is\s*(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(\d+(?:\.\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const pct = parseFloat(m[1]);
      const val = parseFloat(m[2]);
      const result = (pct / 100) * val;
      return {
        answer: result.toFixed(2),
        formula: `${pct}% × ${val} = ${result.toFixed(2)}`,
        steps: eli5 ? [
          `Let's find ${pct}% of ${val}! 🔢`,
          `Percent means "out of 100"`,
          `So ${pct}% = ${pct}/100 = ${pct / 100}`,
          `Now multiply: ${pct / 100} × ${val} = ${result.toFixed(2)}`,
          `Answer: ${result.toFixed(2)}! 🎯`
        ] : [
          `Convert percentage to decimal: ${pct}% = ${pct / 100}`,
          `Multiply: ${pct / 100} × ${val} = ${result.toFixed(2)}`
        ]
      };
    }
  },
  // Percentage off/discount
  {
    regex: /(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)\s*(?:of|on)?\s*(\d+(?:\.\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const pct = parseFloat(m[1]);
      const val = parseFloat(m[2]);
      const discount = (pct / 100) * val;
      const finalPrice = val - discount;
      return {
        answer: `Discount: ${discount.toFixed(2)}, Final: ${finalPrice.toFixed(2)}`,
        formula: `${val} - (${pct}% × ${val}) = ${finalPrice.toFixed(2)}`,
        steps: eli5 ? [
          `Let's calculate the discount! 🏷️`,
          `Original price: ${val}`,
          `Discount: ${pct}% of ${val}`,
          `= ${pct}/100 × ${val} = ${discount.toFixed(2)} off!`,
          `Final price: ${val} - ${discount.toFixed(2)} = ${finalPrice.toFixed(2)}`,
          `You save ${discount.toFixed(2)}! 💰`
        ] : [
          `Original: ${val}`,
          `Discount: ${pct}% = ${discount.toFixed(2)}`,
          `Final: ${val} - ${discount.toFixed(2)} = ${finalPrice.toFixed(2)}`
        ]
      };
    }
  },
  // Splitting money/items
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
          `Let's share ${total} among ${parts} people! 👥`,
          `We divide equally: ${total} ÷ ${parts}`,
          `Each person gets: ${result.toFixed(2)}`,
          `Everyone gets the same fair share! ⚖️`
        ] : [
          `Total amount: ${total}`,
          `Number of parts: ${parts}`,
          `Each part: ${total} ÷ ${parts} = ${result.toFixed(2)}`
        ]
      };
    }
  },
  // Profit calculation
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
          `Let's calculate your profit! 💵`,
          `You bought it for: ${cost}`,
          `You sold it for: ${sell}`,
          `Profit = Selling Price - Cost Price`,
          `= ${sell} - ${cost} = ${profit.toFixed(2)}`,
          profit > 0 ? `Great! You made ${profit.toFixed(2)}! 🎉` : `Oops, you lost ${Math.abs(profit).toFixed(2)}! 😢`
        ] : [
          `Cost Price (CP): ${cost}`,
          `Selling Price (SP): ${sell}`,
          `Profit = SP - CP = ${sell} - ${cost} = ${profit.toFixed(2)}`,
          `Profit % = (Profit / CP) × 100 = ${profitPct}%`
        ]
      };
    }
  },
  // Loss calculation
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
          `Let's see the loss... 📉`,
          `You bought it for: ${cost}`,
          `You sold it for only: ${sell}`,
          `Loss = Cost Price - Selling Price`,
          `= ${cost} - ${sell} = ${loss.toFixed(2)}`,
          `You lost ${loss.toFixed(2)} (${lossPct}% of what you paid) 😢`
        ] : [
          `Cost Price (CP): ${cost}`,
          `Selling Price (SP): ${sell}`,
          `Loss = CP - SP = ${cost} - ${sell} = ${loss.toFixed(2)}`,
          `Loss % = (Loss / CP) × 100 = ${lossPct}%`
        ]
      };
    }
  },
  // Tip calculation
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
          `Let's calculate the tip! 🍽️`,
          `Your bill is: ${bill}`,
          `Tip percentage: ${tipPct}%`,
          `Tip = ${bill} × ${tipPct}% = ${tip.toFixed(2)}`,
          `Total to pay: ${bill} + ${tip.toFixed(2)} = ${total.toFixed(2)}`,
          `Be a great tipper! 💝`
        ] : [
          `Bill amount: ${bill}`,
          `Tip percentage: ${tipPct}%`,
          `Tip = ${bill} × ${tipPct / 100} = ${tip.toFixed(2)}`,
          `Total = ${bill} + ${tip.toFixed(2)} = ${total.toFixed(2)}`
        ]
      };
    }
  },
  // BMI calculation
  {
    regex: /bmi\s*(?:for)?\s*(\d+(?:\.\d+)?)\s*(?:kg|kilos?)?\s*(?:and)?\s*(\d+(?:\.\d+)?)\s*(?:m|meters?|cm)?/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const weight = parseFloat(m[1]);
      let height = parseFloat(m[2]);
      if (height > 3) height = height / 100;
      const bmi = weight / (height * height);
      let category = "";
      let emoji = "";
      if (bmi < 18.5) { category = "Underweight"; emoji = "🍃"; }
      else if (bmi < 25) { category = "Normal weight"; emoji = "💪"; }
      else if (bmi < 30) { category = "Overweight"; emoji = "⚖️"; }
      else { category = "Obese"; emoji = "🏥"; }
      
      return {
        answer: `BMI: ${bmi.toFixed(1)} (${category})`,
        formula: `BMI = weight(kg) / height(m)²`,
        steps: eli5 ? [
          `Let's check your BMI! ${emoji}`,
          `Your weight: ${weight} kg`,
          `Your height: ${height} m`,
          `BMI = weight ÷ (height × height)`,
          `= ${weight} ÷ (${height} × ${height})`,
          `= ${weight} ÷ ${(height * height).toFixed(4)} = ${bmi.toFixed(1)}`,
          `Category: ${category} ${emoji}`
        ] : [
          `Weight: ${weight} kg`,
          `Height: ${height} m`,
          `BMI = ${weight} / ${height}² = ${bmi.toFixed(1)}`,
          `Category: ${category}`
        ]
      };
    }
  },
  // Simple interest
  {
    regex: /(?:simple\s*)?interest\s*(?:on|for)?\s*(\d+(?:\.\d+)?)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*%?\s*(?:for)?\s*(\d+)\s*(?:years?|yrs?)?/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const principal = parseFloat(m[1]);
      const rate = parseFloat(m[2]);
      const time = parseInt(m[3]);
      const interest = (principal * rate * time) / 100;
      const total = principal + interest;
      
      return {
        answer: `Interest: ${interest.toFixed(2)}, Total: ${total.toFixed(2)}`,
        formula: `I = P × R × T / 100`,
        steps: eli5 ? [
          `Let's calculate simple interest! 🏦`,
          `Principal (money you put in): ${principal}`,
          `Rate: ${rate}% per year`,
          `Time: ${time} years`,
          `Interest = Principal × Rate × Time ÷ 100`,
          `= ${principal} × ${rate} × ${time} ÷ 100`,
          `= ${interest.toFixed(2)}`,
          `After ${time} years, you'll have: ${total.toFixed(2)}! 💰`
        ] : [
          `Principal: ${principal}`,
          `Rate: ${rate}%`,
          `Time: ${time} years`,
          `Simple Interest = (${principal} × ${rate} × ${time}) / 100 = ${interest.toFixed(2)}`,
          `Total Amount = ${total.toFixed(2)}`
        ]
      };
    }
  },
  // Average calculation
  {
    regex: /average\s*(?:of)?\s*([\d,\s]+(?:and\s*\d+)?)/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const numbers = m[1].match(/\d+/g)?.map(n => parseFloat(n)) || [];
      if (numbers.length === 0) return { answer: "No numbers found", formula: "", steps: [] };
      
      const sum = numbers.reduce((a, b) => a + b, 0);
      const avg = sum / numbers.length;
      
      return {
        answer: avg.toFixed(2),
        formula: `Average = Sum / Count`,
        steps: eli5 ? [
          `Let's find the average! 📊`,
          `Numbers: ${numbers.join(", ")}`,
          `Step 1: Add them all up: ${numbers.join(" + ")} = ${sum}`,
          `Step 2: Count how many: ${numbers.length} numbers`,
          `Step 3: Divide: ${sum} ÷ ${numbers.length} = ${avg.toFixed(2)}`,
          `The average is ${avg.toFixed(2)}! 🎯`
        ] : [
          `Numbers: ${numbers.join(", ")}`,
          `Sum: ${sum}`,
          `Count: ${numbers.length}`,
          `Average: ${sum} / ${numbers.length} = ${avg.toFixed(2)}`
        ]
      };
    }
  },
  // Unit conversion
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
          `Let's convert measurements! 📏`,
          `Start with: ${value} ${from}`,
          `First, convert to meters: ${meters.toFixed(4)} m`,
          `Then convert to ${to}: ${result.toFixed(4)}`,
          `So ${value} ${from} = ${result.toFixed(4)} ${to}! ✨`
        ] : [
          `${value} ${from} → ${meters.toFixed(4)} meters`,
          `${meters.toFixed(4)} meters → ${result.toFixed(4)} ${to}`
        ]
      };
    }
  },
  // Basic arithmetic with words
  {
    regex: /(\d+(?:\.\d+)?)\s*([+\-×÷*/^xX])\s*(\d+(?:\.\d+)?)/,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const a = parseFloat(m[1]);
      let op = m[2];
      const b = parseFloat(m[3]);
      let result: number;
      let opName: string;
      let opSymbol: string;
      
      if (op.toLowerCase() === 'x') op = '×';
      
      switch (op) {
        case '+': result = a + b; opName = 'Adding'; opSymbol = '+'; break;
        case '-': result = a - b; opName = 'Subtracting'; opSymbol = '-'; break;
        case '×': case '*': result = a * b; opName = 'Multiplying'; opSymbol = '×'; break;
        case '÷': case '/': result = a / b; opName = 'Dividing'; opSymbol = '÷'; break;
        case '^': result = Math.pow(a, b); opName = 'Power'; opSymbol = '^'; break;
        default: result = 0; opName = ''; opSymbol = '';
      }
      
      return {
        answer: String(result),
        formula: `${a} ${opSymbol} ${b} = ${result}`,
        steps: eli5 ? [
          `Let's do some math! 🧮`,
          `${opName}: ${a} ${opSymbol} ${b}`,
          `The answer is: ${result}! ✅`
        ] : [
          `Calculate: ${a} ${opSymbol} ${b} = ${result}`
        ]
      };
    }
  },
  // Algebraic expressions (variable with coefficient)
  {
    regex: /(\d+)x\s*([+\-])\s*(\d+)x/i,
    handler: (m: RegExpMatchArray, eli5: boolean) => {
      const a = parseInt(m[1]);
      const op = m[2];
      const b = parseInt(m[3]);
      const result = op === '+' ? a + b : a - b;
      
      return {
        answer: `${result}x`,
        formula: `${a}x ${op} ${b}x = ${result}x`,
        steps: eli5 ? [
          `We're combining like terms! 📝`,
          `${a}x means ${a} groups of x`,
          `${b}x means ${b} groups of x`,
          `${a}x ${op} ${b}x = ${result}x`,
          `Answer: ${result}x (${result} groups of x)! ✨`
        ] : [
          `Combine like terms:`,
          `${a}x ${op} ${b}x = (${a} ${op} ${b})x = ${result}x`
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
  { icon: Calculator, text: "5x + 2x", category: "algebra" },
];

export function NovaAssistant({ className, eli5Mode = false }: NovaAssistantProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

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
        setFeedback(null);
        return;
      }
    }
    
    // If no pattern matches, provide helpful guidance
    setResult({
      query: input,
      answer: "I'll help you solve that! Try phrasing it like:\n\n• 'What is 20% of 150?'\n• 'Split 1000 between 5 people'\n• 'Profit if cost 100 sell 150'\n• 'A man bought 2 cars today and buys 3 cars tomorrow, how many total?'\n• '5x + 2x' (combining like terms)\n• 'Average of 10, 20, 30'\n• 'Simple interest on 1000 at 5% for 2 years'",
      steps: undefined,
      formula: undefined
    });
    setFeedback(null);
  };

  const handleSubmit = () => {
    if (query.trim()) {
      processQuery(query);
    }
  };

  const handleFeedback = (type: "up" | "down") => {
    setFeedback(type);
    toast.success(type === "up" ? "Thanks for the feedback! 👍" : "Thanks! We'll work on improving this.");
    
    // Save feedback to localStorage for future improvements
    const feedbackData = JSON.parse(localStorage.getItem("novacalc-feedback") || "[]");
    feedbackData.push({
      query: result?.query,
      answer: result?.answer,
      feedback: type,
      timestamp: Date.now()
    });
    localStorage.setItem("novacalc-feedback", JSON.stringify(feedbackData.slice(-100)));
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
            <li>Word problems: "A man bought 2 cars today and 3 tomorrow, total?"</li>
            <li>Profit/Loss: "Profit if cost 100 sell 150"</li>
            <li>Tips: "Tip 15% on 85"</li>
            <li>BMI: "BMI for 70kg and 175cm"</li>
            <li>Interest: "Interest on 1000 at 5% for 2 years"</li>
            <li>Averages: "Average of 10, 20, 30"</li>
            <li>Algebra: "5x + 2x"</li>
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
          
          <div className="text-2xl font-mono font-bold text-primary whitespace-pre-line">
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

          {/* Feedback */}
          <div className="flex items-center justify-between pt-2 border-t border-border/30">
            <button
              onClick={() => { setResult(null); setQuery(""); }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Ask another question →
            </button>
            
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Was this helpful?</span>
              <button
                onClick={() => handleFeedback("up")}
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  feedback === "up" ? "bg-green-500/20 text-green-500" : "hover:bg-secondary/50 text-muted-foreground"
                )}
              >
                <ThumbsUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleFeedback("down")}
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  feedback === "down" ? "bg-red-500/20 text-red-500" : "hover:bg-secondary/50 text-muted-foreground"
                )}
              >
                <ThumbsDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
