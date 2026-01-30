"use client";

import { useEffect, useState, useRef } from "react";
import { Search, Command, User, Shield, Briefcase, Smartphone, MapPin } from "lucide-react";
import { Badge } from "@/components/ui";

export type SearchItem = {
    id: string;
    label: string;
    type: "person" | "mission" | "project" | "device" | "location" | "unknown";
    score?: number; // For relevance sorting
};

interface SmartSearchProps {
    data: SearchItem[]; // The "Index"
    onSelect: (item: SearchItem) => void;
    placeholder?: string;
    loading?: boolean;
    history?: string[];
}

export function SmartSearch({ data, onSelect, placeholder = "Search...", loading = false, history = [] }: SmartSearchProps) {
    const [query, setQuery] = useState("");
    const [suggestions, setSuggestions] = useState<SearchItem[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [highlightIndex, setHighlightIndex] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);

    // Filter Logic
    useEffect(() => {
        if (!query.trim()) {
            // Show History if available
            if (history.length > 0) {
                setSuggestions(history.map(label => ({ id: label, label, type: 'history' } as any)));
            } else {
            }
            return;
        }

        const lowerQ = query.toLowerCase();
        const filtered = data
            .filter(item =>
                item.label.toLowerCase().includes(lowerQ) ||
                item.id.toLowerCase().includes(lowerQ)
            )
            .sort((a, b) => {
                // Priority: Exact Match > Starts With > Includes
                const aStarts = a.label.toLowerCase().startsWith(lowerQ);
                const bStarts = b.label.toLowerCase().startsWith(lowerQ);
                if (aStarts && !bStarts) return -1;
                if (!aStarts && bStarts) return 1;
                return 0;
            })
            .slice(0, 10); // Limit results

        setSuggestions(filtered);
        setHighlightIndex(filtered.length > 0 ? 0 : -1);
    }, [query, data]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightIndex(prev => Math.min(prev + 1, suggestions.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightIndex(prev => Math.max(prev - 1, 0));
        } else if (e.key === "Enter") {
            if (highlightIndex >= 0 && suggestions[highlightIndex]) {
                handleSelect(suggestions[highlightIndex]);
            } else if (query) {
                // Allow free text search if no suggestion selected
                handleSelect({ id: query, label: query, type: "unknown" });
            }
        } else if (e.key === "Escape") {
            setIsOpen(false);
            inputRef.current?.blur();
        }
    };

    const handleSelect = (item: SearchItem) => {
        setQuery(item.label); // Or clear? Usually Search bars keep the text.
        setIsOpen(false);
        onSelect(item);
    };

    // Icons
    const getIcon = (type: string) => {
        switch (type) {
            case "person": return <User size={14} className="text-amber-500" />;
            case "mission": return <Shield size={14} className="text-purple-500" />;
            case "project": return <Briefcase size={14} className="text-blue-500" />;
            case "device": return <Smartphone size={14} className="text-slate-500" />;
            case "location": return <MapPin size={14} className="text-emerald-500" />;
            default: return <Search size={14} className="text-muted-foreground" />;
        }
    };

    return (
        <div className="relative w-full max-w-xl group">
            {/* Input Wrapper */}
            <div className="relative flex items-center">
                <Search className="absolute left-3 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="w-full h-10 pl-10 pr-4 rounded-xl border border-input bg-muted/20 hover:bg-muted/40 focus:bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all font-medium text-sm outline-none shadow-sm"
                />
                {loading && (
                    <div className="absolute right-3 animate-spin">
                        <div className="h-4 w-4 border-2 border-primary/30 border-t-primary rounded-full" />
                    </div>
                )}
            </div>

            {/* Dropdown */}
            {isOpen && (query || suggestions.length > 0) && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-card/95 backdrop-blur-sm border border-border/50 rounded-xl shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">

                    {suggestions.length > 0 ? (
                        <div className="py-1">
                            <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-muted-foreground tracking-wider bg-muted/20 flex justify-between">
                                <span>Suggestions</span>
                                <span>Press ↵ to select</span>
                            </div>
                            {suggestions.map((item, idx) => (
                                <div
                                    key={item.id + idx}
                                    onClick={() => handleSelect(item)}
                                    className={`px-3 py-2.5 flex items-center gap-3 cursor-pointer text-sm transition-colors ${idx === highlightIndex ? "bg-primary/10 text-primary" : "hover:bg-muted/50 text-foreground"
                                        }`}
                                >
                                    <div className={`flex items-center justify-center w-6 h-6 rounded-md bg-muted/50 ${idx === highlightIndex ? "bg-background shadow-sm" : ""}`}>
                                        {getIcon(item.type)}
                                    </div>
                                    <div className="flex-1 flex flex-col justify-center leading-tight">
                                        <span className="font-medium truncate">{item.label}</span>
                                        <span className="text-[10px] text-muted-foreground truncate opacity-70">
                                            {item.type.toUpperCase()} • {item.id}
                                        </span>
                                    </div>
                                    {idx === highlightIndex && <ArrowRight size={14} className="opacity-50" />}
                                </div>
                            ))}
                        </div>
                    ) : (
                        query && (
                            <div className="p-4 text-center text-muted-foreground">
                                <Search className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                <p className="text-sm">No exact matches found.</p>
                                <button
                                    onClick={() => handleSelect({ id: query, label: query, type: "unknown" })}
                                    className="mt-2 text-xs text-primary hover:underline font-medium"
                                >
                                    Search for "{query}" anyway
                                </button>
                            </div>
                        )
                    )}

                    {/* Launchpad / Quick Options (Only when query is empty) */}
                    {!query && (
                        <div className="p-3 bg-muted/10">
                            <div className="text-[10px] font-bold uppercase text-muted-foreground mb-2">Quick Start</div>
                            <div className="flex flex-wrap gap-2">
                                {data.slice(0, 5).map(item => (
                                    <Badge
                                        key={item.id}
                                        variant="outline"
                                        className="cursor-pointer hover:bg-background hover:shadow-sm hover:border-primary/30 transition-all py-1 pl-1 pr-2 gap-1.5"
                                        onClick={() => handleSelect(item)}
                                    >
                                        {getIcon(item.type)}
                                        <span className="truncate max-w-[100px]">{item.label}</span>
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Backdrop to close on click outside */}
            {isOpen && <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setIsOpen(false)} />}
        </div>
    );
}

function ArrowRight({ size, className }: { size?: number, className?: string }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size || 24}
            height={size || 24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
        </svg>
    )
}
