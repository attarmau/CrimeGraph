import { ReactNode, useState, useRef, useEffect } from "react";
import { Search, ChevronDown, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import * as React from "react";

interface CardProps {
    children: ReactNode;
    className?: string;
}

export function Card({ children, className }: CardProps) {
    return (
        <div className={cn("glass rounded-xl overflow-hidden bg-card text-card-foreground border border-border", className)}>
            {children}
        </div>
    );
}

export function CardHeader({ children, className }: CardProps) {
    return (
        <div className={cn("px-6 py-4 border-b border-border", className)}>
            {children}
        </div>
    );
}

export function CardTitle({ children, className }: CardProps) {
    return (
        <h3 className={cn("font-semibold leading-none tracking-tight", className)}>
            {children}
        </h3>
    );
}

export function CardContent({ children, className }: CardProps) {
    return (
        <div className={cn("p-6", className)}>
            {children}
        </div>
    );
}

export function Badge({ children, variant = "default", className, ...props }: { children: ReactNode; variant?: "default" | "outline" | "risk" | "success" | "info" | "warning" | "danger" | "secondary"; className?: string } & React.HTMLAttributes<HTMLSpanElement>) {
    const variants = {
        default: "bg-muted text-muted-foreground border border-border",
        outline: "bg-transparent text-foreground border border-border hover:bg-muted/50",
        risk: "bg-red-500/10 text-red-500 border border-red-500/20",
        success: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
        info: "bg-sky-500/10 text-sky-500 border border-sky-500/20",
        warning: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
        danger: "bg-red-500/10 text-red-500 border border-red-500/20",
        secondary: "bg-secondary text-secondary-foreground border-secondary/20",
    };

    return (
        <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider", variants[variant] || variants.default, className)} {...props}>
            {children}
        </span>
    );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            className={cn(
                "flex h-10 w-full rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all text-foreground",
                className
            )}
            {...props}
        />
    );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "default" | "outline" | "ghost" | "link";
    size?: "default" | "sm" | "lg" | "icon";
}

export function Button({ className, variant = "default", size = "default", ...props }: ButtonProps) {
    return (
        <button
            className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                {
                    "bg-primary text-primary-foreground shadow hover:bg-primary/90": variant === "default",
                    "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground": variant === "outline",
                    "hover:bg-accent hover:text-accent-foreground": variant === "ghost",
                    "text-primary underline-offset-4 hover:underline": variant === "link",
                    "h-9 px-4 py-2": size === "default",
                    "h-8 rounded-md px-3 text-xs": size === "sm",
                    "h-10 rounded-md px-8": size === "lg",
                    "h-9 w-9": size === "icon",
                },
                className
            )}
            {...props}
        />
    );
}

export function Switch({ checked, onCheckedChange, className, ...props }: { checked?: boolean; onCheckedChange?: (c: boolean) => void; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                "w-9 h-5 rounded-full relative cursor-pointer transition-colors border border-transparent shadow-sm",
                checked ? "bg-primary" : "bg-input",
                className
            )}
            onClick={() => onCheckedChange?.(!checked)}
            {...props}
        >
            <div className={cn(
                "absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-background shadow-sm transition-transform",
                checked ? "translate-x-4" : "translate-x-0"
            )} />
        </div>
    );
}

export function Slider({ value, min = 0, max = 100, step = 1, onValueChange, className, ...props }: { value: number[]; min?: number; max?: number; step?: number; onValueChange?: (val: number[]) => void; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div className={cn("relative flex items-center select-none touch-none w-full", className)} {...props}>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value[0]}
                onChange={(e) => onValueChange?.([parseFloat(e.target.value)])}
                className="w-full h-1.5 bg-secondary rounded-full appearance-none cursor-pointer accent-primary"
            />
        </div>
    );
}

export function Label({ children, className, ...props }: { children: ReactNode; className?: string } & React.LabelHTMLAttributes<HTMLLabelElement>) {
    return (
        <label className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70", className)} {...props}>
            {children}
        </label>
    );
}

interface SearchableSelectProps {
    options: { id: string; name: string }[];
    value?: string;
    onSelect?: (id: string) => void;
    onChange?: (id: string) => void; // Legacy support
    placeholder?: string;
    label?: string;
    disabled?: boolean;
}

export function SearchableSelect({ options, value, onSelect, onChange, placeholder = "Select...", label, disabled }: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const ref = useRef<HTMLDivElement>(null);

    const filtered = options.filter(o => o.name.toLowerCase().includes(search.toLowerCase()));

    const handleSelect = (id: string) => {
        if (onSelect) onSelect(id);
        if (onChange) onChange(id);
        setIsOpen(false);
        setSearch("");
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative w-full" ref={ref}>
            {label && <label className="text-xs font-medium text-muted-foreground mb-1 block">{label}</label>}
            <div
                className={cn(
                    "flex items-center justify-between w-full px-3 py-2 text-sm border rounded-md bg-background transition-colors",
                    disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:bg-accent/50",
                    isOpen && "ring-2 ring-primary/20"
                )}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={value ? "text-foreground" : "text-muted-foreground"}>
                    {value ? options.find(o => o.id === value)?.name || value : placeholder}
                </span>
                <ChevronDown size={14} className="opacity-50" />
            </div>

            {isOpen && (
                <div className="absolute z-50 w-full mt-1 overflow-hidden border rounded-md shadow-lg bg-popover text-popover-foreground animate-in fade-in-0 zoom-in-95">
                    <div className="flex items-center px-2 py-2 border-b">
                        <Search size={14} className="mr-2 opacity-50" />
                        <input
                            className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground text-xs"
                            placeholder="Search..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="max-h-[200px] overflow-auto p-1">
                        {filtered.length === 0 ? (
                            <div className="px-2 py-2 text-xs text-muted-foreground text-center">No results.</div>
                        ) : (
                            filtered.map(option => (
                                <div
                                    key={option.id}
                                    className={cn(
                                        "px-2 py-1.5 text-sm rounded-sm cursor-pointer hover:bg-accent hover:text-accent-foreground flex items-center gap-2",
                                        value === option.id && "bg-accent"
                                    )}
                                    onClick={() => handleSelect(option.id)}
                                >
                                    <div className="w-1 h-1 rounded-full bg-primary/50" />
                                    {option.name}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export function Modal({ isOpen, onClose, title, children, className }: { isOpen: boolean; onClose: () => void; title?: string; children: ReactNode; className?: string }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="absolute inset-0" onClick={onClose} />
            <div className={cn("bg-card text-card-foreground w-full max-w-lg rounded-lg shadow-xl border border-border relative z-10 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200", className)}>
                <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                    <h3 className="text-lg font-semibold">{title || "Details"}</h3>
                    <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-full hover:bg-muted">
                        <X size={18} />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto">
                    {children}
                </div>
            </div>
        </div>
    );
}

// --- TABS (Context-Based) ---
const TabsContext = React.createContext<{ activeTab: string; onTabChange: (v: string) => void } | null>(null);

export function Tabs({ defaultValue, value, onValueChange, children, className }: { defaultValue?: string, value?: string, onValueChange?: (v: string) => void, children: ReactNode, className?: string }) {
    const [stateTab, setStateTab] = useState(defaultValue || "");
    const activeTab = value !== undefined ? value : stateTab;
    const onTabChange = onValueChange || setStateTab;

    return (
        <TabsContext.Provider value={{ activeTab, onTabChange }}>
            <div className={cn("w-full", className)}>
                {children}
            </div>
        </TabsContext.Provider>
    );
}

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div className={cn("inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground", className)}>
            {children}
        </div>
    );
}

export function TabsTrigger({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
    const context = React.useContext(TabsContext);
    if (!context) throw new Error("TabsTrigger must be used within Tabs");

    const isActive = context.activeTab === value;
    return (
        <button
            className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                isActive ? "bg-background text-foreground shadow" : "hover:bg-background/50 hover:text-foreground",
                className
            )}
            onClick={() => context.onTabChange(value)}
        >
            {children}
        </button>
    );
}

export function TabsContent({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
    const context = React.useContext(TabsContext);
    if (!context) throw new Error("TabsContent must be used within Tabs");

    if (context.activeTab !== value) return null;
    return (
        <div className={cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 animate-in fade-in zoom-in-95 duration-200", className)}>
            {children}
        </div>
    );
}

