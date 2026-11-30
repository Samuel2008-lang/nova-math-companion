import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Coins,
  FlaskConical,
  History,
  Menu,
  LineChart,
  Sparkles,
  Variable,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CalculatorMode } from "./ModeToggle";

export type Workspace = "mathematics" | "physics";

interface WorkspaceNavigationProps {
  activeMode: CalculatorMode;
  activeWorkspace: Workspace;
  collapsed: boolean;
  mobileOpen: boolean;
  onModeChange: (mode: CalculatorMode) => void;
  onWorkspaceChange: (workspace: Workspace) => void;
  onCollapsedChange: (collapsed: boolean) => void;
  onMobileOpenChange: (open: boolean) => void;
}

const mathTools: { mode: CalculatorMode; label: string; icon: LucideIcon }[] = [
  { mode: "basic", label: "Basic calculator", icon: Calculator },
  { mode: "scientific", label: "Scientific calculator", icon: FlaskConical },
  { mode: "algebra", label: "Algebra solver", icon: Variable },
  { mode: "graphing", label: "Graphing calculator", icon: LineChart },
  { mode: "assistant", label: "Nova Math Assistant", icon: Sparkles },
];

const generalTools: { mode: CalculatorMode; label: string; icon: LucideIcon }[] = [
  { mode: "converter", label: "Unit converter", icon: ArrowLeftRight },
  { mode: "currency", label: "Currency converter", icon: Coins },
  { mode: "challenge", label: "Daily challenge", icon: Sparkles },
  { mode: "packs", label: "Calculator packs", icon: FlaskConical },
];

function NavItem({
  label,
  icon: Icon,
  active,
  collapsed,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      title={collapsed ? label : undefined}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "min-h-10 w-full text-left",
        collapsed ? "justify-center px-0" : "justify-start px-3",
        active
          ? "bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Button>
  );
}

function NavigationContent({
  activeMode,
  activeWorkspace,
  collapsed,
  mobile = false,
  onModeChange,
  onWorkspaceChange,
  onCollapsedChange,
  onClose,
}: Omit<WorkspaceNavigationProps, "mobileOpen" | "onMobileOpenChange"> & {
  mobile?: boolean;
  onClose?: () => void;
}) {
  const chooseWorkspace = (workspace: Workspace) => {
    onWorkspaceChange(workspace);
    onClose?.();
  };

  const chooseMode = (mode: CalculatorMode) => {
    onModeChange(mode);
    onClose?.();
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-5 p-3">
      <div className={cn("flex min-h-11 items-center", collapsed && !mobile ? "justify-center" : "justify-between gap-2")}>
        <div className={cn("flex min-w-0 items-center gap-2.5", collapsed && !mobile && "justify-center")}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 font-mono text-lg font-bold text-primary">
            N
          </div>
          {(!collapsed || mobile) && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">NovaCalc</p>
              <p className="truncate text-[11px] text-muted-foreground">STEM Calculator</p>
            </div>
          )}
        </div>
        {mobile && onClose && (
          <Button type="button" variant="ghost" size="icon" aria-label="Close menu" onClick={onClose}>
            <X aria-hidden="true" className="h-5 w-5" />
          </Button>
        )}
      </div>

      {!mobile && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
          onClick={() => onCollapsedChange(!collapsed)}
          className={cn("min-h-9 w-full text-muted-foreground", collapsed ? "justify-center px-0" : "justify-start px-3")}
        >
          {collapsed ? <ChevronRight aria-hidden="true" className="h-4 w-4" /> : <ChevronLeft aria-hidden="true" className="h-4 w-4" />}
          {!collapsed && <span>Collapse navigation</span>}
        </Button>
      )}

      <nav aria-label="Workspaces and tools" className="scrollbar-thin min-h-0 flex-1 space-y-5 overflow-y-auto">
        <section className="space-y-1">
          {(!collapsed || mobile) && <p className="px-3 text-[10px] font-semibold uppercase text-muted-foreground">Workspaces</p>}
          <NavItem label="Mathematics" icon={Calculator} active={activeWorkspace === "mathematics"} collapsed={collapsed && !mobile} onClick={() => chooseWorkspace("mathematics")} />
          <NavItem label="Physics" icon={FlaskConical} active={activeWorkspace === "physics"} collapsed={collapsed && !mobile} onClick={() => chooseWorkspace("physics")} />
        </section>

        <section className="space-y-1">
          {(!collapsed || mobile) && <p className="px-3 text-[10px] font-semibold uppercase text-muted-foreground">Mathematics</p>}
          {mathTools.map((item) => (
            <NavItem
              key={item.mode}
              label={item.label}
              icon={item.icon}
              active={activeWorkspace === "mathematics" && activeMode === item.mode}
              collapsed={collapsed && !mobile}
              onClick={() => chooseMode(item.mode)}
            />
          ))}
        </section>

        <section className="space-y-1">
          {(!collapsed || mobile) && <p className="px-3 text-[10px] font-semibold uppercase text-muted-foreground">General tools</p>}
          {generalTools.map((item) => (
            <NavItem
              key={item.mode}
              label={item.label}
              icon={item.icon}
              active={activeWorkspace === "mathematics" && activeMode === item.mode}
              collapsed={collapsed && !mobile}
              onClick={() => chooseMode(item.mode)}
            />
          ))}
        </section>

        <section className="space-y-1">
          {(!collapsed || mobile) && <p className="px-3 text-[10px] font-semibold uppercase text-muted-foreground">Personal</p>}
          <NavItem
            label="History"
            icon={History}
            active={activeWorkspace === "mathematics" && activeMode === "history"}
            collapsed={collapsed && !mobile}
            onClick={() => chooseMode("history")}
          />
        </section>
      </nav>

    </div>
  );
}

export function WorkspaceNavigation({
  activeMode,
  activeWorkspace,
  collapsed,
  mobileOpen,
  onModeChange,
  onWorkspaceChange,
  onCollapsedChange,
  onMobileOpenChange,
}: WorkspaceNavigationProps) {
  return (
    <>
      <aside
        aria-label="Main navigation"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-border/70 bg-background/95 md:block",
          collapsed ? "w-[4.5rem]" : "w-60",
        )}
      >
        <NavigationContent
          activeMode={activeMode}
          activeWorkspace={activeWorkspace}
          collapsed={collapsed}
          onModeChange={onModeChange}
          onWorkspaceChange={onWorkspaceChange}
          onCollapsedChange={onCollapsedChange}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="presentation">
          <Button
            type="button"
            variant="ghost"
            aria-label="Close menu"
            onClick={() => onMobileOpenChange(false)}
            className="absolute inset-0 h-full w-full rounded-none bg-background/75 p-0 backdrop-blur-sm"
          />
          <aside
            aria-label="Mobile navigation"
            aria-modal="true"
            role="dialog"
            className="absolute inset-y-0 left-0 w-[min(19rem,88vw)] border-r border-border bg-background shadow-2xl"
          >
            <NavigationContent
              activeMode={activeMode}
              activeWorkspace={activeWorkspace}
              collapsed={false}
              mobile
              onModeChange={onModeChange}
              onWorkspaceChange={onWorkspaceChange}
              onCollapsedChange={onCollapsedChange}
              onClose={() => onMobileOpenChange(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}

export function NavigationMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="icon" aria-label="Open menu" title="Open menu" onClick={onClick} className="md:hidden">
      <Menu aria-hidden="true" className="h-5 w-5" />
    </Button>
  );
}