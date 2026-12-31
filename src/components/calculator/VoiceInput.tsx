import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Mic, MicOff, Edit2 } from "lucide-react";
import { toast } from "sonner";
import { solve } from "@/engine";
import { getStoredAngleUnit } from "@/engine/angleSetting";

interface VoiceInputProps {
  onResult: (text: string, calculatedResult?: string) => void;
  className?: string;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

// Calculate the spoken expression with the shared offline engine (never eval / new Function).
const safeCalculate = (expression: string): string | null => {
  try {
    // Keep only characters that make sense in a spoken sum. The engine understands × ÷ √ ^ and %.
    let sanitized = expression
      .replace(/[^0-9+\-*/.()%\s×÷√^xX]/g, "")
      .trim();

    // Handle algebraic expressions (like 5x + 2x)
    const algebraMatch = sanitized.match(/^(\d+)\s*[xX]\s*([+\-])\s*(\d+)\s*[xX]$/);
    if (algebraMatch) {
      const a = parseInt(algebraMatch[1]);
      const op = algebraMatch[2];
      const b = parseInt(algebraMatch[3]);
      const result = op === "+" ? a + b : a - b;
      return `${result}x`;
    }

    // "3 x 4" spoken as a times sign
    sanitized = sanitized.replace(/(\d)\s*[xX]\s*(\d)/g, "$1*$2").replace(/[xX]/g, "");

    if (!sanitized || !/\d/.test(sanitized)) return null;
    // Two numbers with only a space between them ("3 4") are not a sum; do not join them into 34.
    if (/\d\s+\d/.test(sanitized)) return null;

    const r = solve(sanitized, { angleUnit: getStoredAngleUnit() });
    if (!r.ok || !Number.isFinite(r.values[0])) return null;
    const result = r.values[0];
    return Number.isInteger(result) ? String(result) : result.toFixed(6).replace(/\.?0+$/, "");
  } catch {
    return null;
  }
};

export function VoiceInput({ onResult, className }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [displayExpression, setDisplayExpression] = useState("");
  const [calculatedResult, setCalculatedResult] = useState<string | null>(null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctedExpression, setCorrectedExpression] = useState("");

  useEffect(() => {
    const supported = "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
    setIsSupported(supported);
  }, []);

  const parseSpokenMath = (text: string): string => {
    const parsed = text.toLowerCase()
      // Remove question prefixes
      .replace(/what\s+is\s*/gi, "")
      .replace(/calculate\s*/gi, "")
      .replace(/compute\s*/gi, "")
      .replace(/solve\s*/gi, "")
      .replace(/the\s+result\s+of\s*/gi, "")
      // Percentage patterns
      .replace(/(\d+)\s*percent\s*of\s*(\d+)/gi, "$1% × $2")
      .replace(/(\d+)\s*%\s*of\s*(\d+)/gi, "$1% × $2")
      // Operators - with proper symbols
      .replace(/\bplus\b/gi, " + ")
      .replace(/\badded?\s*to\b/gi, " + ")
      .replace(/\badd\b/gi, " + ")
      .replace(/\band\b/gi, " + ")
      .replace(/\bminus\b/gi, " - ")
      .replace(/\bsubtract\b/gi, " - ")
      .replace(/\bsubtracted\s*(from|by)\b/gi, " - ")
      .replace(/\btake\s*away\b/gi, " - ")
      .replace(/\btimes\b/gi, " × ")
      .replace(/\bmultiplied\s*by\b/gi, " × ")
      .replace(/\bmultiply\s*by?\b/gi, " × ")
      .replace(/\bdivided\s*by\b/gi, " ÷ ")
      .replace(/\bdivide\s*by?\b/gi, " ÷ ")
      .replace(/\bover\b/gi, " ÷ ")
      .replace(/\bequals?\b/gi, " = ")
      .replace(/\bpoint\b/gi, ".")
      .replace(/\bdecimal\b/gi, ".")
      .replace(/\bpercent\b/gi, "%")
      // Handle "x" as variable when preceded/followed by number
      .replace(/(\d)\s*x\s*(\d)/gi, "$1x + $2")  // 5x2 -> 5x + 2
      .replace(/(\d)\s*x\b/gi, "$1x")  // 5x -> 5x (keep as is for algebra)
      // Numbers - largest first
      .replace(/\bone\s*thousand\b/gi, "1000")
      .replace(/\btwo\s*thousand\b/gi, "2000")
      .replace(/\bthree\s*thousand\b/gi, "3000")
      .replace(/\bfour\s*thousand\b/gi, "4000")
      .replace(/\bfive\s*thousand\b/gi, "5000")
      .replace(/\bone\s*hundred\b/gi, "100")
      .replace(/\btwo\s*hundred\b/gi, "200")
      .replace(/\bthree\s*hundred\b/gi, "300")
      .replace(/\bfour\s*hundred\b/gi, "400")
      .replace(/\bfive\s*hundred\b/gi, "500")
      .replace(/\bninety/gi, "90")
      .replace(/\beighty/gi, "80")
      .replace(/\bseventy/gi, "70")
      .replace(/\bsixty/gi, "60")
      .replace(/\bfifty/gi, "50")
      .replace(/\bforty/gi, "40")
      .replace(/\bthirty/gi, "30")
      .replace(/\btwenty/gi, "20")
      .replace(/\bnineteen\b/gi, "19")
      .replace(/\beighteen\b/gi, "18")
      .replace(/\bseventeen\b/gi, "17")
      .replace(/\bsixteen\b/gi, "16")
      .replace(/\bfifteen\b/gi, "15")
      .replace(/\bfourteen\b/gi, "14")
      .replace(/\bthirteen\b/gi, "13")
      .replace(/\btwelve\b/gi, "12")
      .replace(/\beleven\b/gi, "11")
      .replace(/\bten\b/gi, "10")
      .replace(/\bnine\b/gi, "9")
      .replace(/\beight\b/gi, "8")
      .replace(/\bseven\b/gi, "7")
      .replace(/\bsix\b/gi, "6")
      .replace(/\bfive\b/gi, "5")
      .replace(/\bfour\b/gi, "4")
      .replace(/\bthree\b/gi, "3")
      .replace(/\btwo\b/gi, "2")
      .replace(/\bone\b/gi, "1")
      .replace(/\bzero\b/gi, "0")
      // Scientific
      .replace(/\bsquared\b/gi, "²")
      .replace(/\bcubed\b/gi, "³")
      .replace(/\bto\s*the\s*power\s*of\b/gi, "^")
      .replace(/\bsquare\s*root\s*of\b/gi, "√")
      .replace(/\bsqrt\s*of\b/gi, "√")
      .replace(/\bsqrt\b/gi, "√")
      .replace(/\bpi\b/gi, "π")
      // Clean up multiple spaces
      .replace(/\s+/g, " ")
      .trim();

    return parsed;
  };

  const handleCorrection = () => {
    if (correctedExpression) {
      const result = safeCalculate(correctedExpression);
      if (result) {
        setDisplayExpression(correctedExpression);
        setCalculatedResult(result);
        toast.success(`${correctedExpression} = ${result}`);
        onResult(result, correctedExpression);
      } else {
        toast.error("Could not calculate. Please check the expression.");
      }
    }
    setShowCorrection(false);
  };

  const startListening = useCallback(() => {
    if (!isSupported) {
      toast.error("Voice input is not supported in your browser");
      return;
    }

    setCalculatedResult(null);
    setDisplayExpression("");
    setShowCorrection(false);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const current = event.resultIndex;
      const transcriptText = event.results[current][0].transcript;
      setTranscript(transcriptText);

      if (event.results[current].isFinal) {
        const parsed = parseSpokenMath(transcriptText);
        setDisplayExpression(parsed);
        setCorrectedExpression(parsed);
        
        // Calculate the result
        const result = safeCalculate(parsed);
        
        if (result) {
          setCalculatedResult(result);
          toast.success(`${parsed} = ${result}`);
          onResult(result, parsed);
        } else {
          toast.info(`Recognized: ${parsed}. Tap edit to correct if needed.`);
          onResult(parsed);
        }
        
        setTranscript("");
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error === "not-allowed") {
        toast.error("Microphone access denied. Please allow microphone access.");
      } else {
        toast.error("Voice recognition error. Please try again.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    setIsListening(true);
    toast.info("Listening... Say something like 'five times seven' or '5x plus 2x'");
  }, [isSupported, onResult]);

  if (!isSupported) {
    return null;
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button
        onClick={startListening}
        disabled={isListening}
        className={cn(
          "p-2.5 sm:p-3 rounded-full transition-all",
          isListening
            ? "bg-destructive text-destructive-foreground animate-pulse"
            : "bg-primary/20 text-primary hover:bg-primary/30"
        )}
        title={isListening ? "Listening..." : "Voice input"}
      >
        {isListening ? (
          <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />
        ) : (
          <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
        )}
      </button>

      {(transcript || displayExpression || calculatedResult) && (
        <div className="flex flex-col text-sm max-w-[180px] sm:max-w-[250px]">
          {transcript && (
            <span className="text-muted-foreground animate-pulse truncate">{transcript}</span>
          )}
          {displayExpression && !transcript && (
            <div className="flex items-center gap-1">
              <span className="text-foreground font-mono truncate">{displayExpression}</span>
              <button
                onClick={() => setShowCorrection(true)}
                className="p-1 rounded hover:bg-secondary/50 text-muted-foreground hover:text-foreground"
                title="Edit/Correct"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            </div>
          )}
          {calculatedResult && (
            <span className="text-primary font-mono font-bold">= {calculatedResult}</span>
          )}
        </div>
      )}

      {/* Correction modal */}
      {showCorrection && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowCorrection(false)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 glass-panel p-4 w-[90vw] max-w-sm space-y-3">
            <p className="text-sm font-medium">Correct the expression:</p>
            <input
              type="text"
              value={correctedExpression}
              onChange={(e) => setCorrectedExpression(e.target.value)}
              className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 font-mono focus:ring-2 focus:ring-primary focus:outline-none"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowCorrection(false)}
                className="flex-1 px-3 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleCorrection}
                className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm"
              >
                Calculate
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function useSpeakResult() {
  const speak = useCallback((text: string) => {
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  }, []);

  return speak;
}
