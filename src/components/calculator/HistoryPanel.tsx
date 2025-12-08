import { Clock, Trash2, Star, StarOff } from "lucide-react";
import { cn } from "@/lib/utils";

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
  className?: string;
}

export function HistoryPanel({
  history,
  onSelect,
  onDelete,
  onToggleFavorite,
  onClearAll,
  className,
}: HistoryPanelProps) {
  const favorites = history.filter((h) => h.isFavorite);
  const recent = history.filter((h) => !h.isFavorite);

  return (
    <div className={cn("glass-panel p-4 flex flex-col h-full", className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <h3 className="font-semibold text-sm">History</h3>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-xs text-muted-foreground hover:text-destructive transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin space-y-4">
        {/* Favorites Section */}
        {favorites.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-primary">
              <Star className="w-3 h-3 fill-primary" />
              <span>Favorites</span>
            </div>
            {favorites.map((item, index) => (
              <HistoryItemCard
                key={item.id}
                item={item}
                index={index}
                onSelect={onSelect}
                onDelete={onDelete}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}

        {/* Recent Section */}
        {recent.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Recent</div>
            {recent.map((item, index) => (
              <HistoryItemCard
                key={item.id}
                item={item}
                index={index}
                onSelect={onSelect}
                onDelete={onDelete}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}

        {history.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <Clock className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No calculations yet</p>
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryItemCard({
  item,
  index,
  onSelect,
  onDelete,
  onToggleFavorite,
}: {
  item: HistoryItem;
  index: number;
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}) {
  return (
    <div
      className="group p-3 rounded-lg bg-secondary/50 hover:bg-secondary cursor-pointer transition-all animate-slide-in"
      style={{ animationDelay: `${index * 50}ms` }}
      onClick={() => onSelect(item)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground truncate font-mono">
            {item.expression}
          </p>
          <p className="text-lg font-mono font-semibold text-foreground truncate">
            = {item.result}
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item.id);
            }}
            className="p-1.5 rounded-md hover:bg-accent transition-colors"
          >
            {item.isFavorite ? (
              <Star className="w-4 h-4 text-primary fill-primary" />
            ) : (
              <StarOff className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="p-1.5 rounded-md hover:bg-destructive/20 transition-colors"
          >
            <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
          </button>
        </div>
      </div>
    </div>
  );
}
