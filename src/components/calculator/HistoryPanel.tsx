import { useState } from "react";
import { Clock, Trash2, Star, StarOff, Copy, X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { AdBanner } from "./AdBanner";

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: Date;
  isFavorite: boolean;
}

interface HistoryPanelProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onClearAll: () => void;
  onClose?: () => void;
  fullScreen?: boolean;
  className?: string;
}

export function HistoryPanel({
  history,
  onSelect,
  onDelete,
  onToggleFavorite,
  onClearAll,
  onClose,
  fullScreen = false,
  className,
}: HistoryPanelProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const favorites = history.filter((h) => h.isFavorite);
  const recent = history.filter((h) => !h.isFavorite);

  const copyToClipboard = (item: HistoryItem) => {
    navigator.clipboard.writeText(`${item.expression} = ${item.result}`);
    toast.success("Copied to clipboard!");
  };

  const handleClearAll = () => {
    setShowConfirm(true);
  };

  const confirmClear = () => {
    onClearAll();
    setShowConfirm(false);
    toast.success("History cleared!");
  };

  return (
    <div className={cn(
      "glass-panel p-4 flex flex-col",
      fullScreen ? "fixed inset-0 z-50 rounded-none" : "h-full",
      className
    )}>
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-muted-foreground" />
          <h3 className="font-semibold text-lg">Calculation History</h3>
          <span className="text-xs text-muted-foreground">({history.length}/100)</span>
        </div>
        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-xs text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded-lg hover:bg-destructive/10"
            >
              Clear all
            </button>
          )}
          {fullScreen && onClose && (
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-secondary transition-colors">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Clear confirmation */}
      {showConfirm && (
        <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex-shrink-0 animate-fade-in">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            <p className="text-sm font-medium">Clear all calculations?</p>
          </div>
          <p className="text-xs text-muted-foreground mb-3">This action cannot be undone.</p>
          <div className="flex gap-2">
            <button onClick={confirmClear} className="flex-1 py-1.5 rounded-lg bg-destructive text-destructive-foreground text-sm font-medium">
              Yes, Clear All
            </button>
            <button onClick={() => setShowConfirm(false)} className="flex-1 py-1.5 rounded-lg bg-secondary text-foreground text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollbar-thin space-y-4">
        {favorites.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-primary sticky top-0 bg-card/90 py-1">
              <Star className="w-3 h-3 fill-primary" />
              <span>Favorites ({favorites.length})</span>
            </div>
            {favorites.map((item, index) => (
              <HistoryItemCard key={item.id} item={item} index={index} onSelect={onSelect} onDelete={onDelete} onToggleFavorite={onToggleFavorite} onCopy={copyToClipboard} />
            ))}
          </div>
        )}

        {recent.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground sticky top-0 bg-card/90 py-1">
              Recent ({recent.length})
            </div>
            {recent.map((item, index) => (
              <HistoryItemCard key={item.id} item={item} index={index} onSelect={onSelect} onDelete={onDelete} onToggleFavorite={onToggleFavorite} onCopy={copyToClipboard} />
            ))}
          </div>
        )}

        {history.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <Clock className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No calculations yet</p>
            <p className="text-xs">Your history will appear here</p>
          </div>
        )}
      </div>

      {/* Native ad at bottom of history */}
      {fullScreen && <AdBanner type="native" className="mt-4 flex-shrink-0" />}
    </div>
  );
}

function HistoryItemCard({ item, index, onSelect, onDelete, onToggleFavorite, onCopy }: {
  item: HistoryItem;
  index: number;
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onCopy: (item: HistoryItem) => void;
}) {
  return (
    <div
      className="group p-3 rounded-lg bg-secondary/50 hover:bg-secondary cursor-pointer transition-all animate-slide-in"
      style={{ animationDelay: `${index * 50}ms` }}
      onClick={() => onSelect(item)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground truncate font-mono">{item.expression}</p>
          <p className="text-lg font-mono font-semibold text-foreground truncate">= {item.result}</p>
          <p className="text-xs text-muted-foreground mt-1">{new Date(item.timestamp).toLocaleString()}</p>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={(e) => { e.stopPropagation(); onCopy(item); }} className="p-1.5 rounded-md hover:bg-accent transition-colors" title="Copy">
            <Copy className="w-4 h-4 text-muted-foreground hover:text-foreground" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(item.id); }} className="p-1.5 rounded-md hover:bg-accent transition-colors" title={item.isFavorite ? "Remove from favorites" : "Add to favorites"}>
            {item.isFavorite ? <Star className="w-4 h-4 text-primary fill-primary" /> : <StarOff className="w-4 h-4 text-muted-foreground" />}
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(item.id); }} className="p-1.5 rounded-md hover:bg-destructive/20 transition-colors" title="Delete">
            <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
          </button>
        </div>
      </div>
    </div>
  );
}
