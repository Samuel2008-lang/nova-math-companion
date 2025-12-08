import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Trophy, Flame, Star, CheckCircle, XCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface DailyChallengeProps {
  className?: string;
}

interface Challenge {
  id: string;
  question: string;
  answer: number;
  hint: string;
  difficulty: "easy" | "medium" | "hard";
  explanation: string;
}

const generateDailyChallenge = (date: Date): Challenge => {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const random = (max: number) => ((seed * 9301 + 49297) % 233280) % max;

  const challenges: Challenge[] = [
    {
      id: "add",
      question: `${random(50) + 50} + ${random(50) + 50}`,
      answer: 0,
      hint: "Add the two numbers together",
      difficulty: "easy",
      explanation: "Basic addition - add the ones place first, then the tens",
    },
    {
      id: "mult",
      question: `${random(12) + 5} × ${random(12) + 5}`,
      answer: 0,
      hint: "Multiply these numbers",
      difficulty: "medium",
      explanation: "Break down the multiplication: (a×b) = a × (10 + units of b)",
    },
    {
      id: "perc",
      question: `What is ${(random(4) + 1) * 10}% of ${(random(10) + 1) * 50}?`,
      answer: 0,
      hint: "Convert percentage to decimal, then multiply",
      difficulty: "medium",
      explanation: "To find X% of Y: multiply Y by (X/100)",
    },
    {
      id: "square",
      question: `${random(10) + 5}² = ?`,
      answer: 0,
      hint: "Square the number (multiply by itself)",
      difficulty: "medium",
      explanation: "n² = n × n. For two-digit squares, use (a+b)² = a² + 2ab + b²",
    },
    {
      id: "sqrt",
      question: `√${[16, 25, 36, 49, 64, 81, 100, 121, 144, 169][random(10)]} = ?`,
      answer: 0,
      hint: "Find a number that multiplied by itself gives this",
      difficulty: "easy",
      explanation: "The square root is the inverse of squaring",
    },
    {
      id: "frac",
      question: `${random(5) + 1}/${random(3) + 2} + ${random(5) + 1}/${random(3) + 2} = ? (decimal)`,
      answer: 0,
      hint: "Convert fractions to decimals and add",
      difficulty: "hard",
      explanation: "To add fractions: find common denominator or convert to decimals",
    },
    {
      id: "order",
      question: `(${random(10) + 2} + ${random(10) + 2}) × ${random(5) + 2} = ?`,
      answer: 0,
      hint: "Remember PEMDAS - parentheses first!",
      difficulty: "medium",
      explanation: "PEMDAS: Parentheses, Exponents, Multiplication/Division, Addition/Subtraction",
    },
    {
      id: "negative",
      question: `${random(20) + 10} - ${random(30) + 20} = ?`,
      answer: 0,
      hint: "The result will be negative",
      difficulty: "easy",
      explanation: "When subtracting a larger number, the result is negative",
    },
  ];

  const idx = random(challenges.length);
  const challenge = challenges[idx];

  // Calculate the actual answer
  try {
    const evalQuestion = challenge.question
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/²/g, "**2")
      .replace(/√(\d+)/g, "Math.sqrt($1)")
      .replace(/What is (\d+)% of (\d+)\?/g, "($1/100)*$2")
      .replace(/\(decimal\)/g, "");

    challenge.answer = parseFloat(eval(evalQuestion).toFixed(2));
  } catch {
    challenge.answer = 42; // Fallback
  }

  return challenge;
};

export function DailyChallenge({ className }: DailyChallengeProps) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [status, setStatus] = useState<"pending" | "correct" | "incorrect">("pending");
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [achievements, setAchievements] = useState<string[]>([]);

  useEffect(() => {
    // Load streak and achievements from storage
    const savedStreak = localStorage.getItem("novacalc-streak");
    const savedDate = localStorage.getItem("novacalc-last-challenge");
    const savedAchievements = localStorage.getItem("novacalc-achievements");

    if (savedStreak) setStreak(parseInt(savedStreak));
    if (savedAchievements) setAchievements(JSON.parse(savedAchievements));

    // Check if already completed today
    const today = new Date().toDateString();
    if (savedDate === today) {
      setStatus("correct");
    }

    // Generate today's challenge
    setChallenge(generateDailyChallenge(new Date()));
  }, []);

  const checkAchievements = (newStreak: number, difficulty: string) => {
    const newAchievements: string[] = [];

    if (newStreak >= 3 && !achievements.includes("streak-3")) {
      newAchievements.push("streak-3");
      toast.success("🏆 Achievement: 3-Day Streak!");
    }
    if (newStreak >= 7 && !achievements.includes("streak-7")) {
      newAchievements.push("streak-7");
      toast.success("🏆 Achievement: Week Warrior!");
    }
    if (newStreak >= 30 && !achievements.includes("streak-30")) {
      newAchievements.push("streak-30");
      toast.success("🏆 Achievement: Math Master!");
    }
    if (difficulty === "hard" && !achievements.includes("hard-solver")) {
      newAchievements.push("hard-solver");
      toast.success("🏆 Achievement: Hard Problem Solver!");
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
    const isCorrect = Math.abs(userNum - challenge.answer) < 0.01;

    if (isCorrect) {
      setStatus("correct");
      const newStreak = streak + 1;
      setStreak(newStreak);
      localStorage.setItem("novacalc-streak", String(newStreak));
      localStorage.setItem("novacalc-last-challenge", new Date().toDateString());
      checkAchievements(newStreak, challenge.difficulty);
      toast.success(`Correct! 🎉 Streak: ${newStreak} days`);
    } else {
      setStatus("incorrect");
      setShowExplanation(true);
      // Reset streak on wrong answer
      setStreak(0);
      localStorage.setItem("novacalc-streak", "0");
      toast.error(`Incorrect. The answer was ${challenge.answer}`);
    }
  };

  if (!challenge) return null;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header with streak */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-semibold">Daily Challenge</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-orange-500">
            <Flame className="w-5 h-5" />
            <span className="font-bold">{streak}</span>
            <span className="text-sm text-muted-foreground">day streak</span>
          </div>
          <div className="flex items-center gap-1 text-yellow-500">
            <Trophy className="w-5 h-5" />
            <span className="font-bold">{achievements.length}</span>
          </div>
        </div>
      </div>

      {/* Challenge card */}
      <div className="glass-panel p-6 space-y-4">
        {/* Difficulty badge */}
        <div className="flex items-center gap-2">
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
        </div>

        {/* Question */}
        <div className="text-center py-4">
          <p className="text-3xl font-mono font-bold">{challenge.question}</p>
        </div>

        {/* Answer input */}
        {status === "pending" && (
          <div className="space-y-3">
            <input
              type="number"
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
          <div className="text-sm text-muted-foreground bg-secondary/30 px-4 py-3 rounded-lg animate-fade-in">
            <p className="font-medium text-foreground mb-1">How to solve:</p>
            <p>{challenge.explanation}</p>
          </div>
        )}
      </div>

      {/* Achievements showcase */}
      {achievements.length > 0 && (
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
        </div>
      )}

      {/* Come back tomorrow */}
      {status === "correct" && (
        <p className="text-center text-sm text-muted-foreground">
          🌟 Come back tomorrow for a new challenge!
        </p>
      )}
    </div>
  );
}
