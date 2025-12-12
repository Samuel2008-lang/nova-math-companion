import { useEffect, useState, useCallback } from "react";
import { Bell, BellOff, X, Trophy, Flame, Calculator, Clock } from "lucide-react";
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

export function useSmartNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    // Check permission
    if ("Notification" in window) {
      setPermission(Notification.permission);
    }

    // Load saved notifications
    const saved = localStorage.getItem("novacalc-notifications");
    if (saved) {
      setNotifications(JSON.parse(saved));
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if ("Notification" in window) {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        toast.success("Notifications enabled!");
      }
      return result;
    }
    return "denied" as NotificationPermission;
  }, []);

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

    // Send browser notification if permitted
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body: message,
        icon: "/favicon.ico",
        badge: "/favicon.ico",
      });
    }
  }, []);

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

  // Schedule daily challenge reminder
  useEffect(() => {
    const checkDailyReminder = () => {
      const lastReminder = localStorage.getItem("novacalc-last-reminder");
      const today = new Date().toDateString();
      const hour = new Date().getHours();

      // Send reminder at 9 AM if not done today
      if (lastReminder !== today && hour >= 9 && hour < 10) {
        const streak = localStorage.getItem("novacalc-streak") || "0";
        sendNotification(
          "Daily Challenge Awaits!",
          `Keep your ${streak}-day streak alive! Complete today's math challenge.`,
          "challenge"
        );
        localStorage.setItem("novacalc-last-reminder", today);
      }
    };

    checkDailyReminder();
    const interval = setInterval(checkDailyReminder, 1000 * 60 * 30); // Check every 30 min

    return () => clearInterval(interval);
  }, [sendNotification]);

  return {
    notifications,
    permission,
    unreadCount: notifications.filter(n => !n.read).length,
    requestPermission,
    sendNotification,
    markAsRead,
    clearAll,
  };
}

interface SmartNotificationsProps {
  className?: string;
}

export function SmartNotifications({ className }: SmartNotificationsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { 
    notifications, 
    permission, 
    unreadCount, 
    requestPermission, 
    markAsRead, 
    clearAll 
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
          <div className="absolute right-0 top-full mt-2 w-80 glass-panel max-h-96 overflow-auto z-50 animate-fade-in">
            <div className="sticky top-0 bg-background/90 backdrop-blur p-3 border-b border-border/30 flex items-center justify-between">
              <h3 className="font-semibold text-sm">Notifications</h3>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear all
                  </button>
                )}
                <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-secondary rounded">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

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
                        <div className={cn("p-2 rounded-lg bg-secondary/50", getColor(n.type))}>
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