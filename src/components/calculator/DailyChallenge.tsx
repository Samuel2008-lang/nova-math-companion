import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Trophy, Flame, Star, CheckCircle, XCircle, Sparkles, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface DailyChallengeProps {
  className?: string;
  eli5Mode?: boolean;
  onCalculationDone?: (expression: string, result: string) => void;
}

interface Challenge {
  id: string;
  question: string;
  answer: number;
  hint: string;
  difficulty: "easy" | "medium" | "hard";
  explanation: string;
}

const ALL_CHALLENGES: ((seed: number) => Challenge)[] = [
  // Easy challenges
  (seed) => {
    const a = (seed % 50) + 50;
    const b = ((seed * 7) % 50) + 50;
    return {
      id: "add-easy",
      question: `${a} + ${b}`,
      answer: a + b,
      hint: "Add the two numbers together",
      difficulty: "easy",
      explanation: `Step 1: Add the ones place: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}\nStep 2: Add the tens place (with any carry)\nResult: ${a} + ${b} = ${a + b}`,
    };
  },
  (seed) => {
    const a = (seed % 100) + 50;
    const b = ((seed * 3) % 50) + 20;
    return {
      id: "sub-easy",
      question: `${a} - ${b}`,
      answer: a - b,
      hint: "Subtract the second number from the first",
      difficulty: "easy",
      explanation: `Subtract ${b} from ${a}:\n${a} - ${b} = ${a - b}`,
    };
  },
  (seed) => {
    const vals = [16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225];
    const val = vals[seed % vals.length];
    return {
      id: "sqrt-easy",
      question: `√${val} = ?`,
      answer: Math.sqrt(val),
      hint: "Find a number that multiplied by itself gives this value",
      difficulty: "easy",
      explanation: `The square root of ${val} is ${Math.sqrt(val)} because ${Math.sqrt(val)} × ${Math.sqrt(val)} = ${val}`,
    };
  },
  // Medium challenges
  (seed) => {
    const a = (seed % 12) + 5;
    const b = ((seed * 7) % 12) + 5;
    return {
      id: "mult-med",
      question: `${a} × ${b}`,
      answer: a * b,
      hint: "Multiply these numbers",
      difficulty: "medium",
      explanation: `${a} × ${b} = ${a * b}\n\nBreakdown: ${a} × ${b} = ${a} × ${Math.floor(b / 10) * 10 || 10} + ${a} × ${b % 10 || b} (if applicable)`,
    };
  },
  (seed) => {
    const pct = ((seed % 4) + 1) * 10;
    const val = ((seed * 3) % 10 + 1) * 50;
    return {
      id: "perc-med",
      question: `What is ${pct}% of ${val}?`,
      answer: (pct / 100) * val,
      hint: "Convert percentage to decimal, then multiply",
      difficulty: "medium",
      explanation: `Step 1: Convert ${pct}% to decimal: ${pct}/100 = ${pct / 100}\nStep 2: Multiply: ${pct / 100} × ${val} = ${(pct / 100) * val}`,
    };
  },
  (seed) => {
    const n = (seed % 10) + 5;
    return {
      id: "square-med",
      question: `${n}² = ?`,
      answer: n * n,
      hint: "Square the number (multiply by itself)",
      difficulty: "medium",
      explanation: `${n}² means ${n} × ${n}\n= ${n * n}`,
    };
  },
  (seed) => {
    const a = (seed % 10) + 2;
    const b = ((seed * 7) % 10) + 2;
    const c = ((seed * 3) % 5) + 2;
    return {
      id: "order-med",
      question: `(${a} + ${b}) × ${c} = ?`,
      answer: (a + b) * c,
      hint: "Remember PEMDAS - parentheses first!",
      difficulty: "medium",
      explanation: `Step 1: Solve parentheses: ${a} + ${b} = ${a + b}\nStep 2: Multiply: ${a + b} × ${c} = ${(a + b) * c}`,
    };
  },
  // Hard challenges
  (seed) => {
    const a = (seed % 3) + 2;
    const b = ((seed * 7) % 4) + 2;
    const c = ((seed * 3) % 3) + 2;
    const d = ((seed * 11) % 4) + 2;
    const result = (a / b) + (c / d);
    return {
      id: "frac-hard",
      question: `${a}/${b} + ${c}/${d} = ? (decimal)`,
      answer: parseFloat(result.toFixed(2)),
      hint: "Convert fractions to decimals and add",
      difficulty: "hard",
      explanation: `Step 1: ${a}/${b} = ${(a / b).toFixed(4)}\nStep 2: ${c}/${d} = ${(c / d).toFixed(4)}\nStep 3: Add: ${(a / b).toFixed(4)} + ${(c / d).toFixed(4)} = ${result.toFixed(2)}`,
    };
  },
  (seed) => {
    const a = (seed % 5) + 2;
    const b = ((seed * 7) % 10) + 5;
    const c = ((seed * 3) % 20) + 10;
    return {
      id: "algebra-hard",
      question: `If ${a}x + ${b} = ${c}, what is x?`,
      answer: parseFloat(((c - b) / a).toFixed(2)),
      hint: "Isolate x by subtracting, then dividing",
      difficulty: "hard",
      explanation: `Step 1: Subtract ${b} from both sides: ${a}x = ${c} - ${b} = ${c - b}\nStep 2: Divide by ${a}: x = ${c - b}/${a} = ${((c - b) / a).toFixed(2)}`,
    };
  },
  (seed) => {
    const base = (seed % 8) + 2;
    const exp = (seed % 3) + 2;
    return {
      id: "power-hard",
      question: `${base}^${exp} = ?`,
      answer: Math.pow(base, exp),
      hint: `Multiply ${base} by itself ${exp} times`,
      difficulty: "hard",
      explanation: `${base}^${exp} = ${Array(exp).fill(base).join(" × ")} = ${Math.pow(base, exp)}`,
    };
  },
  (seed) => {
    const n = (seed % 4) + 4;
    const factorial = (num: number): number => num <= 1 ? 1 : num * factorial(num - 1);
    return {
      id: "factorial-hard",
      question: `${n}! = ?`,
      answer: factorial(n),
      hint: "Multiply all integers from 1 to n",
      difficulty: "hard",
      explanation: `${n}! = ${Array.from({length: n}, (_, i) => n - i).join(" × ")} = ${factorial(n)}`,
    };
  },
];

const generateDailyChallenge = (date: Date, offset: number = 0): Challenge => {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate() + offset;
  const random = (max: number) => ((seed * 9301 + 49297) % 233280) % max;
  const idx = random(ALL_CHALLENGES.length);
  return ALL_CHALLENGES[idx](seed);
};

export function DailyChallenge({ className, eli5Mode, onCalculationDone }: DailyChallengeProps) {
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [status, setStatus] = useState<"pending" | "correct" | "incorrect">("pending");
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [completedToday, setCompletedToday] = useState<string[]>([]);
  const [totalSolved, setTotalSolved] = useState(0);

  useEffect(() => {
    // Load all saved data
    const savedStreak = localStorage.getItem("novacalc-streak");
    const savedLastDate = localStorage.getItem("novacalc-last-challenge-date");
    const savedAchievements = localStorage.getItem("novacalc-achievements");
    const savedCompleted = localStorage.getItem("novacalc-completed-today");
    const savedCompletedDate = localStorage.getItem("novacalc-completed-date");
    const savedTotalSolved = localStorage.getItem("novacalc-total-solved");

    const today = new Date().toDateString();

    // Load streak - check if it's still valid
    if (savedStreak && savedLastDate) {
      const lastDate = new Date(savedLastDate);
      const daysDiff = Math.floor((new Date().getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff <= 1) {
        setStreak(parseInt(savedStreak));
      } else {
        // Streak broken - more than 1 day passed
        setStreak(0);
        localStorage.setItem("novacalc-streak", "0");
      }
    }

    if (savedAchievements) setAchievements(JSON.parse(savedAchievements));
    if (savedTotalSolved) setTotalSolved(parseInt(savedTotalSolved));

    // Load completed challenges for today
    if (savedCompleted && savedCompletedDate === today) {
      setCompletedToday(JSON.parse(savedCompleted));
    } else {
      // New day - reset completed list
      localStorage.setItem("novacalc-completed-today", "[]");
      localStorage.setItem("novacalc-completed-date", today);
    }

    // Generate today's challenge
    setChallenge(generateDailyChallenge(new Date(), 0));
  }, []);

  useEffect(() => {
    const newChallenge = generateDailyChallenge(new Date(), challengeIndex);
    setChallenge(newChallenge);
    setUserAnswer("");
    setShowHint(false);
    setShowExplanation(false);
    
    // Check if already completed
    if (completedToday.includes(newChallenge.id + "-" + challengeIndex)) {
      setStatus("correct");
    } else {
      setStatus("pending");
    }
  }, [challengeIndex, completedToday]);

  const checkAchievements = (newStreak: number, difficulty: string, newTotal: number) => {
    const newAchievements: string[] = [];

    if (newStreak >= 3 && !achievements.includes("streak-3")) {
      newAchievements.push("streak-3");
      toast.success("🏆 Achievement Unlocked: 3-Day Streak!");
    }
    if (newStreak >= 7 && !achievements.includes("streak-7")) {
      newAchievements.push("streak-7");
      toast.success("🏆 Achievement Unlocked: Week Warrior!");
    }
    if (newStreak >= 30 && !achievements.includes("streak-30")) {
      newAchievements.push("streak-30");
      toast.success("🏆 Achievement Unlocked: Math Master!");
    }
    if (difficulty === "hard" && !achievements.includes("hard-solver")) {
      newAchievements.push("hard-solver");
      toast.success("🏆 Achievement Unlocked: Hard Problem Solver!");
    }
    if (newTotal >= 10 && !achievements.includes("solver-10")) {
      newAchievements.push("solver-10");
      toast.success("🏆 Achievement Unlocked: 10 Problems Solved!");
    }
    if (newTotal >= 50 && !achievements.includes("solver-50")) {
      newAchievements.push("solver-50");
      toast.success("🏆 Achievement Unlocked: 50 Problems Solved!");
    }
    if (newTotal >= 100 && !achievements.includes("solver-100")) {
      newAchievements.push("solver-100");
      toast.success("🏆 Achievement Unlocked: Century Solver!");
    }

    if (newAchievements.length > 0) {
      const updated = [...achievements, ...newAchievements];
      setAchievements(updated);
      localStorage.setItem("novacalc-achievements", JSON.stringify(updated));
    }
  };

  const checkAnswer = () => {
    if (!challenge || !userAnswer) return;

    const userNum = parseFloat(userAnswer);
    const tolerance = challenge.difficulty === "hard" ? 0.05 : 0.01;
    const isCorrect = Math.abs(userNum - challenge.answer) < tolerance || 
                      Math.abs(userNum - challenge.answer) / Math.abs(challenge.answer) < tolerance;

    if (isCorrect) {
      setStatus("correct");
      setShowExplanation(true);
      
      const today = new Date().toDateString();
      const challengeKey = challenge.id + "-" + challengeIndex;
      
      // Only increment if not already completed
      if (!completedToday.includes(challengeKey)) {
        const newCompleted = [...completedToday, challengeKey];
        setCompletedToday(newCompleted);
        localStorage.setItem("novacalc-completed-today", JSON.stringify(newCompleted));
        localStorage.setItem("novacalc-completed-date", today);
        
        // Update streak only on first challenge of the day
        if (completedToday.length === 0) {
          const lastDate = localStorage.getItem("novacalc-last-challenge-date");
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          
          let newStreak = 1;
          if (lastDate === yesterday.toDateString()) {
            newStreak = streak + 1;
          }
          
          setStreak(newStreak);
          localStorage.setItem("novacalc-streak", String(newStreak));
          localStorage.setItem("novacalc-last-challenge-date", today);
        }
        
        // Update total solved
        const newTotal = totalSolved + 1;
        setTotalSolved(newTotal);
        localStorage.setItem("novacalc-total-solved", String(newTotal));
        
        checkAchievements(streak + 1, challenge.difficulty, newTotal);
      }
      
      toast.success(`Correct! 🎉`);
    } else {
      setStatus("incorrect");
      setShowExplanation(true);
      toast.error(`Incorrect. The answer was ${challenge.answer}`);
    }
  };

  const nextChallenge = () => {
    setChallengeIndex(prev => prev + 1);
  };

  const prevChallenge = () => {
    if (challengeIndex > 0) {
      setChallengeIndex(prev => prev - 1);
    }
  };

  const resetChallenge = () => {
    setUserAnswer("");
    setStatus("pending");
    setShowHint(false);
    setShowExplanation(false);
  };

  if (!challenge) return null;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header with stats */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-semibold">Daily Challenges</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-orange-500">
            <Flame className="w-5 h-5" />
            <span className="font-bold">{streak}</span>
            <span className="text-xs text-muted-foreground">streak</span>
          </div>
          <div className="flex items-center gap-1 text-yellow-500">
            <Trophy className="w-5 h-5" />
            <span className="font-bold">{achievements.length}</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Total: {totalSolved}
          </div>
        </div>
      </div>

      {/* Challenge navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={prevChallenge}
          disabled={challengeIndex === 0}
          className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="text-sm text-muted-foreground">
          Challenge #{challengeIndex + 1}
        </span>
        <button
          onClick={nextChallenge}
          className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Challenge card */}
      <div className="glass-panel p-6 space-y-4">
        {/* Difficulty badge */}
        <div className="flex items-center justify-between">
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-xs font-medium",
              challenge.difficulty === "easy" && "bg-green-500/20 text-green-500",
              challenge.difficulty === "medium" && "bg-yellow-500/20 text-yellow-500",
              challenge.difficulty === "hard" && "bg-red-500/20 text-red-500"
            )}
          >
            {challenge.difficulty.toUpperCase()}
          </span>
          {status !== "pending" && (
            <button
              onClick={resetChallenge}
              className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
              title="Try again"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Question */}
        <div className="text-center py-4">
          <p className="text-2xl sm:text-3xl font-mono font-bold">{challenge.question}</p>
        </div>

        {/* Answer input */}
        {status === "pending" && (
          <div className="space-y-3">
            <input
              type="number"
              step="any"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && checkAnswer()}
              placeholder="Your answer"
              className="w-full bg-secondary/50 border-0 rounded-lg px-4 py-3 text-xl font-mono text-center focus:ring-2 focus:ring-primary focus:outline-none"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowHint(!showHint)}
                className="flex-1 px-4 py-2 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors text-sm"
              >
                {showHint ? "Hide Hint" : "Show Hint"}
              </button>
              <button
                onClick={checkAnswer}
                disabled={!userAnswer}
                className="flex-1 px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors disabled:opacity-50"
              >
                Check Answer
              </button>
            </div>
          </div>
        )}

        {/* Hint */}
        {showHint && status === "pending" && (
          <div className="text-center text-sm text-muted-foreground bg-secondary/30 px-3 py-2 rounded-lg">
            💡 {challenge.hint}
          </div>
        )}

        {/* Result */}
        {status !== "pending" && (
          <div
            className={cn(
              "text-center py-4 rounded-lg",
              status === "correct" ? "bg-green-500/20" : "bg-red-500/20"
            )}
          >
            {status === "correct" ? (
              <div className="flex items-center justify-center gap-2 text-green-500">
                <CheckCircle className="w-6 h-6" />
                <span className="font-bold text-lg">Correct!</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-red-500">
                <XCircle className="w-6 h-6" />
                <span className="font-bold text-lg">
                  Answer: {challenge.answer}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Explanation */}
        {showExplanation && (
          <div className="text-sm bg-secondary/30 px-4 py-3 rounded-lg animate-fade-in">
            <p className="font-medium text-foreground mb-2">📖 How to solve:</p>
            <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
              {challenge.explanation}
            </p>
          </div>
        )}
      </div>

      {/* Achievements showcase */}
      {achievements.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Your Achievements:</p>
          <div className="flex flex-wrap gap-2">
            {achievements.includes("streak-3") && (
              <span className="px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-medium flex items-center gap-1">
                <Star className="w-3 h-3" /> 3-Day Streak
              </span>
            )}
            {achievements.includes("streak-7") && (
              <span className="px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-500 text-xs font-medium flex items-center gap-1">
                <Star className="w-3 h-3" /> Week Warrior
              </span>
            )}
            {achievements.includes("streak-30") && (
              <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-500 text-xs font-medium flex items-center gap-1">
                <Trophy className="w-3 h-3" /> Math Master
              </span>
            )}
            {achievements.includes("hard-solver") && (
              <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-500 text-xs font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Hard Solver
              </span>
            )}
            {achievements.includes("solver-10") && (
              <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-500 text-xs font-medium flex items-center gap-1">
                <Star className="w-3 h-3" /> 10 Solved
              </span>
            )}
            {achievements.includes("solver-50") && (
              <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-500 text-xs font-medium flex items-center gap-1">
                <Trophy className="w-3 h-3" /> 50 Solved
              </span>
            )}
            {achievements.includes("solver-100") && (
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-yellow-500/20 to-orange-500/20 text-orange-500 text-xs font-medium flex items-center gap-1">
                <Trophy className="w-3 h-3" /> Century Solver
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
