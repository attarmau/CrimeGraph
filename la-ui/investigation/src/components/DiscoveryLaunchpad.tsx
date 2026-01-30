"use client";

import { useState } from "react";
import { SearchItem } from "./SmartSearch";
import { Briefcase, User, Shield, Smartphone, MapPin, ChevronRight, Star, ArrowRight } from "lucide-react";
import { Badge, Button } from "@/components/ui";

interface DiscoveryLaunchpadProps {
    index: SearchItem[];
    leads?: SearchItem[]; // Real high-risk targets
    onSelect: (item: SearchItem) => void;
}

export function DiscoveryLaunchpad({ index, leads = [], onSelect }: DiscoveryLaunchpadProps) {
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    // Derived Data
    const missions = index.filter(i => i.type === "mission");
    const projects = index.filter(i => i.type === "project");

    // Use Real Leads if provided, otherwise fallback to Audit Examples (for demo/mock purposes)
    const displayLeads: SearchItem[] = (leads && leads.length > 0) ? leads : [
        { id: "103", label: "Project 103", type: "project", score: 99 },
        { id: "M-20003", label: "Mission 20003", type: "mission", score: 95 },
        { id: "17", label: "Person 17 (Bridge)", type: "person", score: 90 }, // Bridge Node
        { id: "M-20005", label: "Mission 20005", type: "mission", score: 88 }
    ];

    const getIcon = (type: string) => {
        switch (type) {
            case "person": return <User size={16} className="text-amber-500" />;
            case "mission": return <Shield size={16} className="text-purple-500" />;
            case "project": return <Briefcase size={16} className="text-blue-500" />;
            case "device": return <Smartphone size={16} className="text-slate-500" />;
            default: return <MapPin size={16} className="text-emerald-500" />;
        }
    };

    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="w-full max-w-4xl space-y-12">

                {/* Header */}
                <div className="text-center space-y-2">
                    <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-500">
                        Discovery Launchpad
                    </h1>
                    <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                        Start your investigation. Select a high-value target or browse the full intelligence index.
                    </p>
                </div>

                {/* Top Leads Gallery */}
                <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-muted-foreground">
                        <Star size={14} className="text-yellow-500 fill-yellow-500" />
                        <span>Intelligence Leads</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {displayLeads.map((lead, idx) => (
                            <div
                                key={`${lead.id}-${idx}`}
                                onClick={() => onSelect(lead)}
                                className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 hover:shadow-md transition-all cursor-pointer hover:border-primary/50"
                            >
                                <div className="flex items-start justify-between mb-2">
                                    <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                                        {getIcon(lead.type)}
                                    </div>
                                    <Badge variant="outline" className="text-[10px] h-5">
                                        Score: {lead.score}
                                    </Badge>
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-bold text-foreground leading-tight group-hover:text-primary transition-colors">
                                        {lead.label}
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        High centrality detected.
                                    </p>
                                </div>
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent -translate-x-full group-hover:animate-shimmer" />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Dynamic Browse Shortcuts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Mission Control */}
                    <div className="space-y-3">
                        <div className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex justify-between items-center">
                            <span>Active Missions</span>
                            <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{missions.length}</span>
                        </div>
                        <div className="bg-muted/30 rounded-xl p-2 max-h-[300px] overflow-y-auto scrollbar-thin">
                            {missions.slice(0, 10).map((m) => (
                                <div
                                    key={m.id}
                                    onClick={() => onSelect(m)}
                                    className="flex items-center gap-3 p-2 hover:bg-background rounded-lg cursor-pointer transition-colors group"
                                >
                                    <Shield size={14} className="text-purple-500 opacity-70 group-hover:opacity-100" />
                                    <span className="text-sm font-medium flex-1 truncate">{m.label}</span>
                                    <ArrowRight size={14} className="opacity-0 group-hover:opacity-50 -translate-x-2 group-hover:translate-x-0 transition-all" />
                                </div>
                            ))}
                            {missions.length === 0 && <div className="p-4 text-center text-xs text-muted-foreground">No active missions found.</div>}
                        </div>
                    </div>

                    {/* Project Control */}
                    <div className="space-y-3">
                        <div className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex justify-between items-center">
                            <span>Key Projects</span>
                            <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{projects.length}</span>
                        </div>
                        <div className="bg-muted/30 rounded-xl p-2 max-h-[300px] overflow-y-auto scrollbar-thin">
                            {projects.slice(0, 10).map((p) => (
                                <div
                                    key={p.id}
                                    onClick={() => onSelect(p)}
                                    className="flex items-center gap-3 p-2 hover:bg-background rounded-lg cursor-pointer transition-colors group"
                                >
                                    <Briefcase size={14} className="text-blue-500 opacity-70 group-hover:opacity-100" />
                                    <span className="text-sm font-medium flex-1 truncate">{p.label}</span>
                                    <ArrowRight size={14} className="opacity-0 group-hover:opacity-50 -translate-x-2 group-hover:translate-x-0 transition-all" />
                                </div>
                            ))}
                            {projects.length === 0 && <div className="p-4 text-center text-xs text-muted-foreground">No projects indexed.</div>}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
