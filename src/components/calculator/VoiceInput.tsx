import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Mic, MicOff } from "lucide-react";
import { toast } from "sonner";

interface VoiceInputProps {
  onResult: (text: string) => void;
  className?: string;
}

// Declare SpeechRecognition types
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

// Safe calculation function
const safeCalculate = (expression: string): string | null => {
  try {
    // Parse and calculate safely
    const sanitized = expression
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/[^0-9+\-*/.()%\s]/g, "");
    
    if (!sanitized.trim()) return null;
    
    // Use Function for safer evaluation
    const result = new Function(`return ${sanitized}`)();
    
    if (typeof result === "number" && isFinite(result)) {
      return result.toString();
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

  useEffect(() => {
    const supported = "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
    setIsSupported(supported);
  }, []);

  const parseSpokenMath = (text: string): string => {
    let parsed = text.toLowerCase()
      // Handle "what is" questions
      .replace(/what is\s*/gi, "")
      .replace(/calculate\s*/gi, "")
      .replace(/compute\s*/gi, "")
      .replace(/solve\s*/gi, "")
      // Operators
      .replace(/\bplus\b/g, "+")
      .replace(/\badd\b/g, "+")
      .replace(/\baddition\b/g, "+")
      .replace(/\bminus\b/g, "-")
      .replace(/\bsubtract\b/g, "-")
      .replace(/\bsubtracted by\b/g, "-")
      .replace(/\btake away\b/g, "-")
      .replace(/\btimes\b/g, "×")
      .replace(/\bmultiplied by\b/g, "×")
      .replace(/\bmultiply\b/g, "×")
      .replace(/\bdivided by\b/g, "÷")
      .replace(/\bdivide\b/g, "÷")
      .replace(/\bover\b/g, "÷")
      .replace(/\bequals\b/g, "=")
      .replace(/\bpoint\b/g, ".")
      .replace(/\bdecimal\b/g, ".")
      .replace(/\bpercent\b/g, "%")
      .replace(/\bpercentage\b/g, "%")
      // Numbers - order matters (longer words first)
      .replace(/\btwenty[\s-]?one\b/g, "21")
      .replace(/\btwenty[\s-]?two\b/g, "22")
      .replace(/\btwenty[\s-]?three\b/g, "23")
      .replace(/\btwenty[\s-]?four\b/g, "24")
      .replace(/\btwenty[\s-]?five\b/g, "25")
      .replace(/\btwenty[\s-]?six\b/g, "26")
      .replace(/\btwenty[\s-]?seven\b/g, "27")
      .replace(/\btwenty[\s-]?eight\b/g, "28")
      .replace(/\btwenty[\s-]?nine\b/g, "29")
      .replace(/\bthirty[\s-]?one\b/g, "31")
      .replace(/\bthirty[\s-]?two\b/g, "32")
      .replace(/\bthirty[\s-]?three\b/g, "33")
      .replace(/\bthirty[\s-]?four\b/g, "34")
      .replace(/\bthirty[\s-]?five\b/g, "35")
      .replace(/\bthirty[\s-]?six\b/g, "36")
      .replace(/\bthirty[\s-]?seven\b/g, "37")
      .replace(/\bthirty[\s-]?eight\b/g, "38")
      .replace(/\bthirty[\s-]?nine\b/g, "39")
      .replace(/\bforty[\s-]?one\b/g, "41")
      .replace(/\bforty[\s-]?two\b/g, "42")
      .replace(/\bforty[\s-]?three\b/g, "43")
      .replace(/\bforty[\s-]?four\b/g, "44")
      .replace(/\bforty[\s-]?five\b/g, "45")
      .replace(/\bforty[\s-]?six\b/g, "46")
      .replace(/\bforty[\s-]?seven\b/g, "47")
      .replace(/\bforty[\s-]?eight\b/g, "48")
      .replace(/\bforty[\s-]?nine\b/g, "49")
      .replace(/\bfifty[\s-]?one\b/g, "51")
      .replace(/\bhundred\b/g, "00")
      .replace(/\bthousand\b/g, "000")
      .replace(/\bmillion\b/g, "000000")
      .replace(/\bninety\b/g, "90")
      .replace(/\beighty\b/g, "80")
      .replace(/\bseventy\b/g, "70")
      .replace(/\bsixty\b/g, "60")
      .replace(/\bfifty\b/g, "50")
      .replace(/\bforty\b/g, "40")
      .replace(/\bthirty\b/g, "30")
      .replace(/\btwenty\b/g, "20")
      .replace(/\bnineteen\b/g, "19")
      .replace(/\beighteen\b/g, "18")
      .replace(/\bseventeen\b/g, "17")
      .replace(/\bsixteen\b/g, "16")
      .replace(/\bfifteen\b/g, "15")
      .replace(/\bfourteen\b/g, "14")
      .replace(/\bthirteen\b/g, "13")
      .replace(/\btwelve\b/g, "12")
      .replace(/\beleven\b/g, "11")
      .replace(/\bten\b/g, "10")
      .replace(/\bnine\b/g, "9")
      .replace(/\beight\b/g, "8")
      .replace(/\bseven\b/g, "7")
      .replace(/\bsix\b/g, "6")
      .replace(/\bfive\b/g, "5")
      .replace(/\bfour\b/g, "4")
      .replace(/\bthree\b/g, "3")
      .replace(/\btwo\b/g, "2")
      .replace(/\bone\b/g, "1")
      .replace(/\bzero\b/g, "0")
      // Scientific
      .replace(/\bsquared\b/g, "^2")
      .replace(/\bcubed\b/g, "^3")
      .replace(/\bto the power of\b/g, "^")
      .replace(/\bsquare root of\b/g, "√")
      .replace(/\bsqrt\b/g, "√")
      .replace(/\bpi\b/g, "π")
      .replace(/\bsine of\b/g, "sin")
      .replace(/\bsine\b/g, "sin")
      .replace(/\bcosine of\b/g, "cos")
      .replace(/\bcosine\b/g, "cos")
      .replace(/\btangent of\b/g, "tan")
      .replace(/\btangent\b/g, "tan")
      .replace(/\blogarithm of\b/g, "log")
      .replace(/\blog\b/g, "log")
      .replace(/\bnatural log of\b/g, "ln")
      .replace(/\bln\b/g, "ln")
      // Clean up
      .replace(/\s+/g, " ")
      .trim();

    return parsed;
  };

  const startListening = useCallback(() => {
    if (!isSupported) {
      toast.error("Voice input is not supported in your browser");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const current = event.resultIndex;
      const transcript = event.results[current][0].transcript;
      setTranscript(transcript);

      if (event.results[current].isFinal) {
        const parsed = parseSpokenMath(transcript);
        
        // Try to calculate if it's a complete expression
        const calculationResult = safeCalculate(parsed);
        
        if (calculationResult) {
          toast.success(`"${transcript}" = ${calculationResult}`);
          // Send the parsed expression to calculator
          onResult(parsed);
        } else {
          toast.success(`Recognized: ${parsed}`);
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
    toast.info("Listening... Say something like 'twenty plus thirty'");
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
          "p-3 rounded-full transition-all",
          isListening
            ? "bg-destructive text-destructive-foreground animate-pulse"
            : "bg-primary/20 text-primary hover:bg-primary/30"
        )}
        title={isListening ? "Listening..." : "Voice input"}
      >
        {isListening ? (
          <MicOff className="w-5 h-5" />
        ) : (
          <Mic className="w-5 h-5" />
        )}
      </button>

      {transcript && (
        <div className="text-sm text-muted-foreground animate-pulse max-w-[200px] truncate">
          {transcript}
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
