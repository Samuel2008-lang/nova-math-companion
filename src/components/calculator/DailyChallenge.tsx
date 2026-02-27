import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Trophy, Flame, Star, CheckCircle, XCircle, Sparkles, ChevronLeft, ChevronRight, RefreshCw, Share2 } from "lucide-react";
import { toast } from "sonner";

interface DailyChallengeProps {
  className?: string;
  onCalculation?: (expression: string, result: string) => void;
}

interface Challenge {
  id: string;
  question: string;
  answer: number;
  hint: string;
  difficulty: "easy" | "medium" | "hard";
  explanation: string;
  eli5Explanation: string;
  category: string;
}

interface AnsweredChallenge {
  challengeKey: string;
  userAnswer: string;
  isCorrect: boolean;
  correctAnswer: number;
  question: string;
  explanation: string;
  eli5Explanation: string;
  timestamp: number;
}

const ALL_CHALLENGES: ((seed: number) => Challenge)[] = [
  // Simple equations
  (seed) => {
    const b = (seed % 10) + 5;
    const answer = (seed % 15) + 5;
    const a = answer + b;
    return {
      id: "eq-simple",
      question: `Solve: x + ${b} = ${a}`,
      answer,
      hint: "Subtract the constant from both sides",
      difficulty: "easy",
      category: "Simple Equations",
      explanation: `x + ${b} = ${a}\nx = ${a} - ${b}\nx = ${answer}`,
      eli5Explanation: `Think of it like this: You have some candies (x), plus ${b} more candies, and together you have ${a} candies.\n\nSo how many did you start with? Take away the ${b} from ${a}:\n${a} - ${b} = ${answer} candies!\n\nSo x = ${answer}! 🍬`,
    };
  },
  (seed) => {
    const coef = (seed % 4) + 2;
    const answer = (seed % 10) + 3;
    const result = coef * answer;
    return {
      id: "eq-mult",
      question: `Solve: ${coef}x = ${result}`,
      answer,
      hint: "Divide both sides by the coefficient",
      difficulty: "easy",
      category: "Simple Equations",
      explanation: `${coef}x = ${result}\nx = ${result} ÷ ${coef}\nx = ${answer}`,
      eli5Explanation: `Imagine you have ${coef} bags, each with the same number of marbles (that's x).\nAll together you have ${result} marbles.\n\nTo find how many in each bag, divide:\n${result} ÷ ${coef} = ${answer}\n\nSo x = ${answer} marbles per bag! 🔵`,
    };
  },
  // Linear equations
  (seed) => {
    const a = (seed % 3) + 2;
    const b = (seed % 10) + 3;
    const answer = (seed % 8) + 2;
    const result = a * answer + b;
    return {
      id: "linear-1",
      question: `Solve: ${a}x + ${b} = ${result}`,
      answer,
      hint: "First subtract the constant, then divide",
      difficulty: "medium",
      category: "Linear Equations",
      explanation: `${a}x + ${b} = ${result}\nStep 1: Subtract ${b} from both sides\n${a}x = ${result} - ${b} = ${result - b}\nStep 2: Divide by ${a}\nx = ${result - b} ÷ ${a} = ${answer}`,
      eli5Explanation: `Let's solve this step by step!\n\n1. We have ${a}x + ${b} = ${result}\n2. First, let's get rid of the ${b} by taking it away from both sides:\n   ${a}x = ${result - b}\n3. Now we have ${a} groups of x. To find one x, divide by ${a}:\n   x = ${answer}\n\nCheck: ${a} × ${answer} + ${b} = ${result} ✓`,
    };
  },
  (seed) => {
    const answer = (seed % 6) + 2;
    const leftCoef = (seed % 3) + 3;
    const leftConst = (seed % 5) + 2;
    const rightCoef = (seed % 2) + 1;
    const rightConst = leftCoef * answer + leftConst - rightCoef * answer;
    return {
      id: "linear-both",
      question: `Solve: ${leftCoef}x + ${leftConst} = ${rightCoef}x + ${rightConst}`,
      answer,
      hint: "Move all x terms to one side, constants to the other",
      difficulty: "hard",
      category: "Linear Equations",
      explanation: `${leftCoef}x + ${leftConst} = ${rightCoef}x + ${rightConst}\nStep 1: Subtract ${rightCoef}x from both sides\n${leftCoef - rightCoef}x + ${leftConst} = ${rightConst}\nStep 2: Subtract ${leftConst} from both sides\n${leftCoef - rightCoef}x = ${rightConst - leftConst}\nStep 3: Divide by ${leftCoef - rightCoef}\nx = ${answer}`,
      eli5Explanation: `This looks tricky, but let's break it down!\n\n1. We have x's on BOTH sides. Let's move them together!\n2. Take away ${rightCoef}x from both sides:\n   ${leftCoef - rightCoef}x + ${leftConst} = ${rightConst}\n3. Now move the ${leftConst} to the right:\n   ${leftCoef - rightCoef}x = ${rightConst - leftConst}\n4. Divide by ${leftCoef - rightCoef}:\n   x = ${answer}\n\nYou did it! 🎉`,
    };
  },
  // Quadratic equations
  (seed) => {
    const root = (seed % 6) + 2;
    const val = root * root;
    return {
      id: "quad-simple",
      question: `Solve: x² = ${val}`,
      answer: root,
      hint: "Take the square root of both sides",
      difficulty: "easy",
      category: "Quadratic Equations",
      explanation: `x² = ${val}\nx = ±√${val}\nx = ±${root}\n\nPositive solution: x = ${root}`,
      eli5Explanation: `What number times itself equals ${val}?\n\n${root} × ${root} = ${val} ✓\n\nSo x = ${root}!\n\n(Also -${root} works because -${root} × -${root} = ${val} too!)`,
    };
  },
  (seed) => {
    const root1 = (seed % 5) + 2;
    const root2 = ((seed * 3) % 5) + 3;
    const b = -(root1 + root2);
    const c = root1 * root2;
    return {
      id: "quad-factor",
      question: `Solve: x² ${b >= 0 ? '+' : ''}${b}x + ${c} = 0`,
      answer: root1,
      hint: "Try to factor or use the quadratic formula",
      difficulty: "hard",
      category: "Quadratic Equations",
      explanation: `x² ${b >= 0 ? '+' : ''}${b}x + ${c} = 0\nFactor: (x - ${root1})(x - ${root2}) = 0\nx = ${root1} or x = ${root2}`,
      eli5Explanation: `This is a quadratic equation! We need to factor it.\n\nWe're looking for two numbers that:\n• Multiply to give ${c}\n• Add to give ${-b}\n\nThose numbers are ${root1} and ${root2}!\n\nSo: (x - ${root1})(x - ${root2}) = 0\n\nEither x = ${root1} or x = ${root2}`,
    };
  },
  // Perfect square
  (seed) => {
    const root = (seed % 5) + 2;
    const b = 2 * root;
    const c = root * root;
    return {
      id: "perfect-sq",
      question: `Solve: x² + ${b}x + ${c} = 0`,
      answer: -root,
      hint: "This is a perfect square trinomial!",
      difficulty: "medium",
      category: "Perfect Square",
      explanation: `x² + ${b}x + ${c} = 0\n(x + ${root})² = 0\nx + ${root} = 0\nx = -${root}`,
      eli5Explanation: `This is special - it's a perfect square!\n\nNotice: ${b} = 2 × ${root} and ${c} = ${root}²\n\nSo x² + ${b}x + ${c} = (x + ${root})²\n\n(x + ${root})² = 0 means x + ${root} = 0\n\nSo x = -${root}! 🎯`,
    };
  },
  // Difference of squares
  (seed) => {
    const root = (seed % 6) + 2;
    const c = root * root;
    return {
      id: "diff-sq",
      question: `Solve: x² - ${c} = 0`,
      answer: root,
      hint: "Difference of squares: a² - b² = (a+b)(a-b)",
      difficulty: "medium",
      category: "Difference of Squares",
      explanation: `x² - ${c} = 0\nx² = ${c}\nx = ±${root}`,
      eli5Explanation: `This is the difference of squares pattern!\n\nx² - ${c} = 0\n\n${c} = ${root}²\n\nSo x² - ${root}² = (x + ${root})(x - ${root}) = 0\n\nEither x = ${root} or x = -${root}\n\nBoth work! Try: ${root}² - ${c} = ${c} - ${c} = 0 ✓`,
    };
  },
  // Percentage problems
  (seed) => {
    const pct = ((seed % 4) + 1) * 10;
    const val = ((seed * 3) % 10 + 1) * 50;
    return {
      id: "perc-med",
      question: `What is ${pct}% of ${val}?`,
      answer: (pct / 100) * val,
      hint: "Convert percentage to decimal, then multiply",
      difficulty: "medium",
      category: "Percentages",
      explanation: `Step 1: Convert ${pct}% to decimal: ${pct}/100 = ${pct / 100}\nStep 2: Multiply: ${pct / 100} × ${val} = ${(pct / 100) * val}`,
      eli5Explanation: `Percent means "out of 100"!\n\n${pct}% means ${pct} out of every 100\n\nSo ${pct}% of ${val}:\n= ${pct}/100 × ${val}\n= ${pct / 100} × ${val}\n= ${(pct / 100) * val}\n\nThat's it! 🎉`,
    };
  },
  // Word problems
  (seed) => {
    const n = (seed % 10) + 5;
    return {
      id: "square-med",
      question: `${n}² = ?`,
      answer: n * n,
      hint: "Square the number (multiply by itself)",
      difficulty: "medium",
      category: "Powers",
      explanation: `${n}² means ${n} × ${n}\n= ${n * n}`,
      eli5Explanation: `${n}² means "${n} squared"\n\nThat's just ${n} times itself!\n\n${n} × ${n} = ${n * n}\n\nImagine a square with sides of length ${n}. Its area is ${n * n}! 🟦`,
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
      category: "Order of Operations",
      explanation: `Step 1: Solve parentheses: ${a} + ${b} = ${a + b}\nStep 2: Multiply: ${a + b} × ${c} = ${(a + b) * c}`,
      eli5Explanation: `PEMDAS tells us: do Parentheses first!\n\n1. First, add what's inside: ${a} + ${b} = ${a + b}\n2. Then multiply: ${a + b} × ${c} = ${(a + b) * c}\n\nThe answer is ${(a + b) * c}! 🧮`,
    };
  },
  (seed) => {
    const base = (seed % 5) + 2;
    const exp = 3;
    return {
      id: "power-hard",
      question: `${base}³ = ?`,
      answer: Math.pow(base, exp),
      hint: `Multiply ${base} by itself 3 times`,
      difficulty: "hard",
      category: "Powers",
      explanation: `${base}³ = ${base} × ${base} × ${base}\n= ${base * base} × ${base}\n= ${Math.pow(base, exp)}`,
      eli5Explanation: `${base}³ means "${base} cubed"\n\nThat's ${base} × ${base} × ${base}!\n\nLet's go step by step:\n${base} × ${base} = ${base * base}\n${base * base} × ${base} = ${Math.pow(base, exp)}\n\nImagine a cube with sides of length ${base}. Its volume is ${Math.pow(base, exp)}! 📦`,
    };
  },
];

const generateDailyChallenge = (date: Date, offset: number = 0): Challenge => {
  const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate() + offset * 31;
  const idx = seed % ALL_CHALLENGES.length;
  return ALL_CHALLENGES[idx](seed);
};

export function DailyChallenge({ className, onCalculation }: DailyChallengeProps) {
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [status, setStatus] = useState<"pending" | "correct" | "incorrect">("pending");
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showEli5, setShowEli5] = useState(true);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [answeredChallenges, setAnsweredChallenges] = useState<AnsweredChallenge[]>([]);
  const [totalSolved, setTotalSolved] = useState(0);
  const [viewingPrevious, setViewingPrevious] = useState(false);

  useEffect(() => {
    // Load all saved data
    const savedStreak = localStorage.getItem("novacalc-streak");
    const savedLastDate = localStorage.getItem("novacalc-last-challenge-date");
    const savedAchievements = localStorage.getItem("novacalc-achievements");
    const savedAnswered = localStorage.getItem("novacalc-answered-challenges");
    const savedTotalSolved = localStorage.getItem("novacalc-total-solved");

    // Load streak - check if it's still valid
    if (savedStreak && savedLastDate) {
      const lastDate = new Date(savedLastDate);
      const daysDiff = Math.floor((new Date().getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff <= 1) {
        setStreak(parseInt(savedStreak));
      } else {
        setStreak(0);
        localStorage.setItem("novacalc-streak", "0");
      }
    }

    if (savedAchievements) setAchievements(JSON.parse(savedAchievements));
    if (savedTotalSolved) setTotalSolved(parseInt(savedTotalSolved));
    if (savedAnswered) setAnsweredChallenges(JSON.parse(savedAnswered));

    // Generate today's challenge
    setChallenge(generateDailyChallenge(new Date(), 0));
  }, []);

  useEffect(() => {
    const newChallenge = generateDailyChallenge(new Date(), challengeIndex);
    setChallenge(newChallenge);
    setUserAnswer("");
    setShowHint(false);
    
    // Check if already answered
    const challengeKey = newChallenge.id + "-" + challengeIndex;
    const previousAnswer = answeredChallenges.find(a => a.challengeKey === challengeKey);
    
    if (previousAnswer) {
      setStatus(previousAnswer.isCorrect ? "correct" : "incorrect");
      setViewingPrevious(true);
    } else {
      setStatus("pending");
      setViewingPrevious(false);
    }
  }, [challengeIndex, answeredChallenges]);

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

    const challengeKey = challenge.id + "-" + challengeIndex;
    
    // Save this answer
    const newAnswered: AnsweredChallenge = {
      challengeKey,
      userAnswer,
      isCorrect,
      correctAnswer: challenge.answer,
      question: challenge.question,
      explanation: challenge.explanation,
      eli5Explanation: challenge.eli5Explanation,
      timestamp: Date.now()
    };
    
    const updatedAnswered = [...answeredChallenges.filter(a => a.challengeKey !== challengeKey), newAnswered];
    setAnsweredChallenges(updatedAnswered);
    localStorage.setItem("novacalc-answered-challenges", JSON.stringify(updatedAnswered.slice(-100)));

    if (isCorrect) {
      setStatus("correct");
      
      const today = new Date().toDateString();
      const lastDate = localStorage.getItem("novacalc-last-challenge-date");
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      let newStreak = streak;
      if (lastDate !== today) {
        if (!lastDate) {
          newStreak = 1;
        } else if (lastDate === yesterday.toDateString()) {
          newStreak = streak + 1;
        } else {
          // Check if it's still the same day or consecutive
          const lastD = new Date(lastDate);
          const todayD = new Date(today);
          const diffDays = Math.round((todayD.getTime() - lastD.getTime()) / (1000 * 60 * 60 * 24));
          newStreak = diffDays <= 1 ? streak + 1 : 1;
        }
        setStreak(newStreak);
        localStorage.setItem("novacalc-streak", String(newStreak));
        localStorage.setItem("novacalc-last-challenge-date", today);
      }
      
      // Update total solved
      const newTotal = totalSolved + 1;
      setTotalSolved(newTotal);
      localStorage.setItem("novacalc-total-solved", String(newTotal));
      
      checkAchievements(newStreak, challenge.difficulty, newTotal);
      onCalculation?.(challenge.question, String(challenge.answer));
      toast.success(`Correct! 🎉`);
    } else {
      setStatus("incorrect");
      onCalculation?.(challenge.question, `Incorrect (answer: ${challenge.answer})`);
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

  const retakeChallenge = () => {
    if (!challenge) return;
    const challengeKey = challenge.id + "-" + challengeIndex;
    const updatedAnswered = answeredChallenges.filter(a => a.challengeKey !== challengeKey);
    setAnsweredChallenges(updatedAnswered);
    localStorage.setItem("novacalc-answered-challenges", JSON.stringify(updatedAnswered));
    setUserAnswer("");
    setStatus("pending");
    setViewingPrevious(false);
    setShowHint(false);
  };

  const shareResult = () => {
    if (!challenge) return;
    const text = `NovaCalc Daily Challenge #${challengeIndex + 1}\n${challenge.question}\nAnswer: ${challenge.answer}\n${status === "correct" ? "✅ Solved!" : "❌ Attempted"}\n\nStreak: ${streak} 🔥`;
    
    if (navigator.share) {
      navigator.share({ title: "NovaCalc Challenge", text });
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard!");
    }
  };

  if (!challenge) return null;

  const previousAnswer = answeredChallenges.find(a => a.challengeKey === challenge.id + "-" + challengeIndex);

  return (
    <div className={cn("space-y-4 h-full flex flex-col", className)}>
      {/* Header with stats */}
      <div className="flex items-center justify-between flex-wrap gap-2 flex-shrink-0">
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
      <div className="flex items-center justify-between flex-shrink-0">
        <button
          onClick={prevChallenge}
          disabled={challengeIndex === 0}
          className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <span className="text-sm text-muted-foreground">
            Challenge #{challengeIndex + 1}
          </span>
          <span className="text-xs block text-primary">{challenge.category}</span>
        </div>
        <button
          onClick={nextChallenge}
          className="p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          title="Next Question"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Challenge card */}
      <div className="glass-panel p-4 sm:p-6 space-y-4 flex-1 overflow-auto">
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
          <div className="flex gap-2">
            {status !== "pending" && (
              <>
                <button
                  onClick={retakeChallenge}
                  className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
                  title="Retake challenge"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={shareResult}
                  className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
                  title="Share result"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Question */}
        <div className="text-center py-4">
          <p className="text-xl sm:text-2xl font-mono font-bold break-words">{challenge.question}</p>
        </div>

        {/* Answer input - only show if not answered or retaking */}
        {status === "pending" && !viewingPrevious && (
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
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2 text-red-500">
                  <XCircle className="w-6 h-6" />
                  <span className="font-bold text-lg">Incorrect</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Correct answer: <span className="font-mono font-bold text-foreground">{challenge.answer}</span>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Always show explanation after answering */}
        {status !== "pending" && (
          <div className="space-y-3">
            {/* ELI5 Toggle */}
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">📖 Solution:</p>
              <button
                onClick={() => setShowEli5(!showEli5)}
                className={cn(
                  "px-2 py-1 rounded-lg text-xs font-medium transition-colors",
                  showEli5 ? "bg-primary text-primary-foreground" : "bg-secondary/50 text-muted-foreground"
                )}
              >
                {showEli5 ? "Simple Mode" : "Normal Mode"}
              </button>
            </div>
            
            <div className="text-sm bg-secondary/30 px-4 py-3 rounded-lg animate-fade-in">
              <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                {showEli5 ? challenge.eli5Explanation : challenge.explanation}
              </p>
            </div>

            {/* Next button after answering */}
            <button
              onClick={nextChallenge}
              className="w-full py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-colors flex items-center justify-center gap-2"
            >
              Next Question <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Achievements showcase */}
      {achievements.length > 0 && (
        <div className="space-y-2 flex-shrink-0">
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
