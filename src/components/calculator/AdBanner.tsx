import { cn } from "@/lib/utils";

interface AdBannerProps {
  type: "banner" | "native";
  className?: string;
}

// AdMob placeholder - will be replaced with real ads when wrapped as native app
// App ID: ca-app-pub-1017007756363897~9852135321
// Banner ID: ca-app-pub-1017007756363897/5031053486
// Native Advanced ID: ca-app-pub-1017007756363897/2681234076

export function AdBanner({ type, className }: AdBannerProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center text-xs text-muted-foreground/50 select-none",
        type === "banner" && "h-[50px] bg-secondary/20 border-t border-border/20",
        type === "native" && "p-4 bg-secondary/10 rounded-lg border border-border/10 min-h-[80px]",
        className
      )}
      data-ad-type={type}
      data-ad-unit={type === "banner" ? "ca-app-pub-1017007756363897/5031053486" : "ca-app-pub-1017007756363897/2681234076"}
    >
      <span className="opacity-30">Ad Space</span>
    </div>
  );
}
