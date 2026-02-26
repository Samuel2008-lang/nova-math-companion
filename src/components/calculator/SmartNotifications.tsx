import { useEffect, useState, useCallback } from "react";
import { Bell, BellOff, X, Trophy, Flame, Calculator, Clock, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: "reminder" | "achievement" | "tip" | "challenge";
  timestamp: number;
  read: boolean;
}

interface NotificationSettings {
  dailyReminder: boolean;
  reminderTime: string;
  achievementAlerts: boolean;
  mathTips: boolean;
}

export function useSmartNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [settings, setSettings] = useState<NotificationSettings>(() => {
    const saved = localStorage.getItem("novacalc-notification-settings");
    return saved ? JSON.parse(saved) : {
      dailyReminder: true,
      reminderTime: "09:00",
      achievementAlerts: true,
      mathTips: true,
    };
  });

  useEffect(() => {
    if ("Notification" in window) {
      setPermission(Notification.permission);
    }
    const saved = localStorage.getItem("novacalc-notifications");
    if (saved) setNotifications(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("novacalc-notification-settings", JSON.stringify(settings));
  }, [settings]);

  const showNativeNotification = useCallback(async (title: string, body: string) => {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) {
        await reg.showNotification(title, { body, icon: "/favicon.ico" });
      }
    } catch {
      // silently fail
    }
  }, []);

  const requestPermission = useCallback(async () => {
    try {
      if ("Notification" in window) {
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result === "granted") {
          toast.success("Notifications enabled!");
          showNativeNotification("NovaCalc", "You'll now receive reminders and achievement notifications!");
        } else if (result === "denied") {
          toast.error("Notifications blocked. Check browser settings.");
        }
        return result;
      }
      // Fallback for environments where Notification API is not available
      toast.info("Notifications are not supported in this browser.");
      return "denied" as NotificationPermission;
    } catch (err) {
      console.error("Notification permission error:", err);
      toast.error("Could not request notification permission. Try from the browser directly.");
      return "denied" as NotificationPermission;
    }
  }, [showNativeNotification]);

  const sendNotification = useCallback((title: string, message: string, type: Notification["type"] = "tip") => {
    const notification: Notification = {
      id: Date.now().toString(),
      title,
      message,
      type,
      timestamp: Date.now(),
      read: false,
    };

    setNotifications(prev => {
      const updated = [notification, ...prev].slice(0, 50);
      localStorage.setItem("novacalc-notifications", JSON.stringify(updated));
      return updated;
    });

    // Only send native notification if permission was granted
    if ("Notification" in window && Notification.permission === "granted") {
      showNativeNotification(title, message);
    }
  }, [showNativeNotification]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, read: true } : n);
      localStorage.setItem("novacalc-notifications", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
    localStorage.removeItem("novacalc-notifications");
  }, []);

  const updateSettings = useCallback((newSettings: Partial<NotificationSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  // Daily challenge reminder - ONLY if user granted permission
  useEffect(() => {
    if (!settings.dailyReminder || permission !== "granted") return;
    
    const checkDailyReminder = () => {
      const lastReminder = localStorage.getItem("novacalc-last-reminder");
      const today = new Date().toDateString();
      const now = new Date();
      const [hours, minutes] = settings.reminderTime.split(":").map(Number);
      const reminderPassed = now.getHours() > hours || (now.getHours() === hours && now.getMinutes() >= minutes);

      if (lastReminder !== today && reminderPassed) {
        const streak = localStorage.getItem("novacalc-streak") || "0";
        sendNotification(
          "Daily Challenge Awaits! 🧠",
          `Keep your ${streak}-day streak alive! Complete today's math challenge.`,
          "challenge"
        );
        localStorage.setItem("novacalc-last-reminder", today);
      }
    };

    checkDailyReminder();
    const interval = setInterval(checkDailyReminder, 1000 * 60 * 5);
    return () => clearInterval(interval);
  }, [sendNotification, settings.dailyReminder, settings.reminderTime, permission]);

  // Random math tips - ONLY if user granted permission
  useEffect(() => {
    if (!settings.mathTips || permission !== "granted") return;
    
    const tips = [
      "Tip: Use parentheses to control order of operations!",
      "Tip: The ELI5 mode explains solutions in simple terms!",
      "Tip: Use voice input for hands-free calculations!",
      "Tip: Save frequently used calculations to favorites!",
    ];

    const sendRandomTip = () => {
      const lastTip = localStorage.getItem("novacalc-last-tip");
      const now = Date.now();
      if (!lastTip || now - parseInt(lastTip) > 24 * 60 * 60 * 1000) {
        const tip = tips[Math.floor(Math.random() * tips.length)];
        sendNotification("💡 Math Tip", tip, "tip");
        localStorage.setItem("novacalc-last-tip", String(now));
      }
    };

    const timeout = setTimeout(sendRandomTip, 120000); // 2 min delay
    return () => clearTimeout(timeout);
  }, [sendNotification, settings.mathTips, permission]);

  return {
    notifications,
    permission,
    settings,
    unreadCount: notifications.filter(n => !n.read).length,
    requestPermission,
    sendNotification,
    markAsRead,
    clearAll,
    updateSettings,
  };
}

interface SmartNotificationsProps {
  className?: string;
}

export function SmartNotifications({ className }: SmartNotificationsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { 
    notifications, 
    permission, 
    settings,
    unreadCount, 
    requestPermission, 
    markAsRead, 
    clearAll,
    updateSettings,
  } = useSmartNotifications();

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "achievement": return Trophy;
      case "challenge": return Flame;
      case "reminder": return Clock;
      default: return Calculator;
    }
  };

  const getColor = (type: Notification["type"]) => {
    switch (type) {
      case "achievement": return "text-yellow-500";
      case "challenge": return "text-orange-500";
      case "reminder": return "text-blue-500";
      default: return "text-primary";
    }
  };

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
        title="Notifications"
      >
        {permission === "granted" ? (
          <Bell className="w-4 h-4 text-muted-foreground" />
        ) : (
          <BellOff className="w-4 h-4 text-muted-foreground" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="fixed inset-x-3 top-16 bottom-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 sm:max-w-sm sm:max-h-[70vh] glass-panel overflow-auto z-50 animate-fade-in rounded-xl">
            <div className="sticky top-0 bg-background/95 backdrop-blur p-3 border-b border-border/30 flex items-center justify-between">
              <h3 className="font-semibold text-sm">Notifications</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="p-1 hover:bg-secondary rounded text-muted-foreground hover:text-foreground"
                >
                  <Settings className="w-4 h-4" />
                </button>
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                )}
                <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-secondary rounded">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showSettings && (
              <div className="p-3 bg-secondary/30 border-b border-border/30 space-y-3">
                <p className="text-xs font-medium">Notification Settings</p>
                <label className="flex items-center justify-between">
                  <span className="text-xs">Daily Challenge Reminder</span>
                  <input type="checkbox" checked={settings.dailyReminder} onChange={(e) => updateSettings({ dailyReminder: e.target.checked })} className="w-4 h-4 rounded accent-primary" />
                </label>
                {settings.dailyReminder && (
                  <label className="flex items-center justify-between">
                    <span className="text-xs">Reminder Time</span>
                    <input type="time" value={settings.reminderTime} onChange={(e) => updateSettings({ reminderTime: e.target.value })} className="bg-secondary/50 rounded px-2 py-1 text-xs" />
                  </label>
                )}
                <label className="flex items-center justify-between">
                  <span className="text-xs">Achievement Alerts</span>
                  <input type="checkbox" checked={settings.achievementAlerts} onChange={(e) => updateSettings({ achievementAlerts: e.target.checked })} className="w-4 h-4 rounded accent-primary" />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-xs">Math Tips</span>
                  <input type="checkbox" checked={settings.mathTips} onChange={(e) => updateSettings({ mathTips: e.target.checked })} className="w-4 h-4 rounded accent-primary" />
                </label>
              </div>
            )}

            {permission !== "granted" && (
              <div className="p-3 bg-primary/10 border-b border-border/30">
                <p className="text-xs text-muted-foreground mb-2">
                  Enable notifications for daily challenge reminders and achievements.
                </p>
                <button
                  onClick={requestPermission}
                  className="w-full py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
                >
                  Enable Notifications
                </button>
              </div>
            )}

            {notifications.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground text-sm">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {notifications.map(n => {
                  const Icon = getIcon(n.type);
                  return (
                    <div
                      key={n.id}
                      onClick={() => markAsRead(n.id)}
                      className={cn(
                        "p-3 cursor-pointer hover:bg-secondary/30 transition-colors",
                        !n.read && "bg-primary/5"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn("p-2 rounded-lg bg-secondary/50 flex-shrink-0", getColor(n.type))}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{n.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(n.timestamp).toLocaleString()}
                          </p>
                        </div>
                        {!n.read && (
                          <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-2" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
