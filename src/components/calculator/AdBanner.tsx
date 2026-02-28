import { cn } from "@/lib/utils";

interface AdBannerProps {
  type: "banner" | "native" | "app-open";
  className?: string;
}

// AdMob Configuration - Ready for native app conversion
// App ID: ca-app-pub-1017007756363897~9852135321
// App Open ID: ca-app-pub-1017007756363897/9819259938
// Banner ID: ca-app-pub-1017007756363897/5031053486
// Native Advanced ID: ca-app-pub-1017007756363897/2681234076
//
// Test Device: Samsung Galaxy S20 Ultra 5G (Android)
// Device ID: cf4709bf-3238-466b-9a7a-cf622db060c2
// Shake to show ad inspector

const AD_UNITS = {
  "app-open": "ca-app-pub-1017007756363897/9819259938",
  "banner": "ca-app-pub-1017007756363897/5031053486",
  "native": "ca-app-pub-1017007756363897/2681234076",
};

const APP_ID = "ca-app-pub-1017007756363897~9852135321";
const TEST_DEVICE_ID = "cf4709bf-3238-466b-9a7a-cf622db060c2";

export function AdBanner({ type, className }: AdBannerProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center text-xs text-muted-foreground/50 select-none",
        type === "banner" && "h-[50px] bg-secondary/20 border-t border-border/20",
        type === "native" && "p-4 bg-secondary/10 rounded-lg border border-border/10 min-h-[80px]",
        type === "app-open" && "hidden",
        className
      )}
      data-ad-type={type}
      data-ad-unit={AD_UNITS[type]}
      data-app-id={APP_ID}
      data-test-device-id={TEST_DEVICE_ID}
    >
      {type !== "app-open" && <span className="opacity-30">Ad Space</span>}
    </div>
  );
}
