import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Mic, MicOff, Volume2 } from "lucide-react";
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

export function VoiceInput({ onResult, className }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [transcript, setTranscript] = useState("");

  useEffect(() => {
    // Check if Web Speech API is supported
    const supported = "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
    setIsSupported(supported);
  }, []);

  const parseSpokenMath = (text: string): string => {
    // Convert spoken math to calculator input
    let parsed = text.toLowerCase()
      .replace(/plus/g, "+")
      .replace(/add/g, "+")
      .replace(/minus/g, "-")
      .replace(/subtract/g, "-")
      .replace(/times/g, "×")
      .replace(/multiplied by/g, "×")
      .replace(/multiply/g, "×")
      .replace(/divided by/g, "÷")
      .replace(/divide/g, "÷")
      .replace(/over/g, "÷")
      .replace(/equals/g, "=")
      .replace(/point/g, ".")
      .replace(/decimal/g, ".")
      .replace(/percent/g, "%")
      .replace(/percentage/g, "%")
      .replace(/squared/g, "^2")
      .replace(/cubed/g, "^3")
      .replace(/to the power of/g, "^")
      .replace(/square root of/g, "√")
      .replace(/sqrt/g, "√")
      .replace(/pi/g, "π")
      .replace(/sine/g, "sin")
      .replace(/cosine/g, "cos")
      .replace(/tangent/g, "tan")
      .replace(/logarithm/g, "log")
      .replace(/natural log/g, "ln")
      .replace(/one/g, "1")
      .replace(/two/g, "2")
      .replace(/three/g, "3")
      .replace(/four/g, "4")
      .replace(/five/g, "5")
      .replace(/six/g, "6")
      .replace(/seven/g, "7")
      .replace(/eight/g, "8")
      .replace(/nine/g, "9")
      .replace(/zero/g, "0")
      .replace(/ten/g, "10")
      .replace(/eleven/g, "11")
      .replace(/twelve/g, "12")
      .replace(/thirteen/g, "13")
      .replace(/fourteen/g, "14")
      .replace(/fifteen/g, "15")
      .replace(/sixteen/g, "16")
      .replace(/seventeen/g, "17")
      .replace(/eighteen/g, "18")
      .replace(/nineteen/g, "19")
      .replace(/twenty/g, "20")
      .replace(/thirty/g, "30")
      .replace(/forty/g, "40")
      .replace(/fifty/g, "50")
      .replace(/sixty/g, "60")
      .replace(/seventy/g, "70")
      .replace(/eighty/g, "80")
      .replace(/ninety/g, "90")
      .replace(/hundred/g, "00")
      .replace(/thousand/g, "000")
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
        onResult(parsed);
        setTranscript("");
        toast.success(`Recognized: ${parsed}`);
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
    toast.info("Listening... Say a calculation!");
  }, [isSupported, onResult]);

  const speakResult = useCallback((text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  }, []);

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
        <div className="text-sm text-muted-foreground animate-pulse">
          {transcript}
        </div>
      )}
    </div>
  );
}

export function useSpeakResult() {
  const speak = useCallback((text: string) => {
    if ("speechSynthesis" in window) {
      // Cancel any ongoing speech
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  }, []);

  return speak;
}
