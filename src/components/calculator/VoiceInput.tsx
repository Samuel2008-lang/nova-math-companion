import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Mic, MicOff } from "lucide-react";
import { toast } from "sonner";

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

// Calculate the expression safely
const safeCalculate = (expression: string): string | null => {
  try {
    // Normalize operators for calculation
    let sanitized = expression
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/\^/g, "**")
      .replace(/√(\d+)/g, "Math.sqrt($1)")
      .replace(/[^0-9+\-*/.()%\s]/g, "")
      .trim();
    
    if (!sanitized || !/\d/.test(sanitized)) return null;
    
    // Handle percentage patterns
    sanitized = sanitized.replace(/(\d+(?:\.\d+)?)\s*%\s*\*?\s*(\d+(?:\.\d+)?)/g, (_, pct, val) => {
      return `(${pct}/100*${val})`;
    });
    
    const result = new Function(`return ${sanitized}`)();
    
    if (typeof result === "number" && isFinite(result)) {
      return Number.isInteger(result) ? String(result) : result.toFixed(6).replace(/\.?0+$/, "");
    }
    return null;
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

  useEffect(() => {
    const supported = "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
    setIsSupported(supported);
  }, []);

  const parseSpokenMath = (text: string): string => {
    let parsed = text.toLowerCase()
      // Remove question prefixes
      .replace(/what\s+is\s*/gi, "")
      .replace(/calculate\s*/gi, "")
      .replace(/compute\s*/gi, "")
      .replace(/solve\s*/gi, "")
      .replace(/the\s+result\s+of\s*/gi, "")
      // Percentage patterns
      .replace(/(\d+)\s*percent\s*of\s*(\d+)/gi, "$1%*$2")
      .replace(/(\d+)\s*%\s*of\s*(\d+)/gi, "$1%*$2")
      // Operators - with spaces around them for display
      .replace(/\bplus\b/gi, " + ")
      .replace(/\badded\s*to\b/gi, " + ")
      .replace(/\badd\b/gi, " + ")
      .replace(/\bminus\b/gi, " - ")
      .replace(/\bsubtract\b/gi, " - ")
      .replace(/\bsubtracted\s*(from|by)\b/gi, " - ")
      .replace(/\btake\s*away\b/gi, " - ")
      .replace(/\btimes\b/gi, " × ")
      .replace(/\bmultiplied\s*by\b/gi, " × ")
      .replace(/\bmultiply\s*by\b/gi, " × ")
      .replace(/\bmultiply\b/gi, " × ")
      .replace(/\bdivided\s*by\b/gi, " ÷ ")
      .replace(/\bdivide\s*by\b/gi, " ÷ ")
      .replace(/\bdivide\b/gi, " ÷ ")
      .replace(/\bover\b/gi, " ÷ ")
      .replace(/\bequals?\b/gi, " = ")
      .replace(/\bpoint\b/gi, ".")
      .replace(/\bdecimal\b/gi, ".")
      .replace(/\bpercent\b/gi, "%")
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
      .replace(/\bsquared\b/gi, "^2")
      .replace(/\bcubed\b/gi, "^3")
      .replace(/\bto\s*the\s*power\s*of\b/gi, "^")
      .replace(/\bsquare\s*root\s*of\b/gi, "√")
      .replace(/\bsqrt\s*of\b/gi, "√")
      .replace(/\bsqrt\b/gi, "√")
      .replace(/\bpi\b/gi, "π")
      // Handle standalone "x" as multiplication
      .replace(/\s+x\s+/gi, " × ")
      // Combine adjacent numbers
      .replace(/(\d)0\s+(\d)\b/g, (_, tens, ones) => `${parseInt(tens) * 10 + parseInt(ones)}`)
      // Clean up multiple spaces
      .replace(/\s+/g, " ")
      .trim();

    return parsed;
  };

  const startListening = useCallback(() => {
    if (!isSupported) {
      toast.error("Voice input is not supported in your browser");
      return;
    }

    setCalculatedResult(null);
    setDisplayExpression("");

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
        
        // Calculate the result
        const result = safeCalculate(parsed);
        
        if (result) {
          setCalculatedResult(result);
          toast.success(`${parsed} = ${result}`);
          // Pass both expression and result to parent
          onResult(result, parsed);
        } else {
          toast.success(`Recognized: ${parsed}`);
          // Pass just the expression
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
    toast.info("Listening... Say something like 'five times seven'");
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
            <span className="text-foreground font-mono truncate">{displayExpression}</span>
          )}
          {calculatedResult && (
            <span className="text-primary font-mono font-bold">= {calculatedResult}</span>
          )}
        </div>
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
