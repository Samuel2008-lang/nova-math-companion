import { useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface FeedbackDialogProps {
  className?: string;
}

export function FeedbackDialog({ className }: FeedbackDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const sendFeedback = async () => {
    if (!message.trim()) return;
    setSending(true);

    try {
      const mailtoLink = `mailto:hopeegbon28@gmail.com?subject=${encodeURIComponent("NovaCalc Feedback")}&body=${encodeURIComponent(message)}`;
      // Use location.href for better compatibility in iframes/PWAs
      const link = document.createElement("a");
      link.href = mailtoLink;
      link.target = "_self";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Opening email client!");
      setMessage("");
      setIsOpen(false);
    } catch {
      // Fallback: copy feedback to clipboard
      try {
        await navigator.clipboard.writeText(`NovaCalc Feedback:\n${message}`);
        toast.success("Feedback copied! Email hopeegbon28@gmail.com to send it.");
      } catch {
        toast.error("Could not open email. Please email hopeegbon28@gmail.com directly.");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
        title="Send Feedback"
      >
        <MessageSquare className="w-4 h-4" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="fixed inset-x-3 bottom-20 sm:absolute sm:inset-auto sm:right-0 sm:bottom-full sm:mb-2 w-auto sm:w-80 max-w-sm glass-panel p-4 z-50 animate-fade-in space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Send Feedback</h3>
              <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-secondary rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              We'd love to hear from you! Share bugs, feature requests, or suggestions.
            </p>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Your feedback..."
              rows={4}
              className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none resize-none"
            />
            <button
              onClick={sendFeedback}
              disabled={!message.trim() || sending}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              Send Feedback
            </button>
          </div>
        </>
      )}
    </div>
  );
}
