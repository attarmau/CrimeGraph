"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, Badge, Switch, Slider, Label } from "@/components/ui";
import { ChevronDown, ChevronRight, Activity, Globe, Share2, Smartphone, Building, Briefcase } from "lucide-react";

export const RELATIONSHIP_GROUPS: Record<string, string[]> = {
    "CDR Data": ["COMMUNICATED_WITH"],
    "Social": ["KNOWS"],
    "Telecom Core": ["HAS_MSISDN", "HAS_IMEI", "HAS_IMSI", "ASSOCIATED_TO_IMSI", "ASSOCIATED_TO_IMEI", "USED", "ISSUED_BY"],
    "Geo/Physical": ["VISITED", "LOCATED_AT", "BELONGS_TO", "BELONGS_TO_BUILDING"],
    "Assets": ["OWNS_VEHICLE", "PARKED_AT"],
    "Organizational": ["WORKS_ON", "PART_OF", "ASSOCIATES"],
    "Social Structure": ["DIRECT_RELATIONSHIP"]
};

// Flattened list of all labels for initial state
export const ALL_EDGE_LABELS = Object.values(RELATIONSHIP_GROUPS).flat();

interface RelationshipFilterProps {
    activeFilters: Set<string>;
    onToggle: (label: string) => void;
    onToggleGroup: (groupName: string, enable: boolean) => void;
    cdrSettings: { minDuration: number; minVolume: number };
    onCdrSettingsChange: (key: 'minDuration' | 'minVolume', val: number) => void;
    expanded?: boolean;
}

const GroupIcon = ({ name }: { name: string }) => {
    switch (name) {
        case "CDR Data": return <Activity size={14} className="text-blue-400" />;
        case "Social": return <Share2 size={14} className="text-pink-400" />;
        case "Telecom Core": return <Smartphone size={14} className="text-purple-400" />;
        case "Geo/Physical": return <Globe size={14} className="text-green-400" />;
        case "Assets": return <Building size={14} className="text-orange-400" />;
        case "Organizational": return <Briefcase size={14} className="text-yellow-400" />;
        default: return <Share2 size={14} />;
    }
};

export function RelationshipFilter({
    activeFilters,
    onToggle,
    onToggleGroup,
    cdrSettings,
    onCdrSettingsChange,
    expanded = true
}: RelationshipFilterProps) {
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ "CDR Data": true, "Social": true });

    const toggleGroup = (group: string) => {
        setOpenGroups(prev => ({ ...prev, [group]: !prev[group] }));
    };

    if (!expanded) return null;

    return (
        <Card className="border-none bg-transparent shadow-none">
            <CardHeader className="pb-2 pt-2 px-4">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Activity size={16} /> Relationship Intelligence
                </CardTitle>
            </CardHeader>
            <CardContent className="px-4 space-y-4 max-h-[60vh] overflow-y-auto scrollbar-thin">
                {Object.entries(RELATIONSHIP_GROUPS).map(([groupName, labels]) => {
                    const isOpen = openGroups[groupName];
                    const activeCount = labels.filter(l => activeFilters.has(l)).length;
                    const isAllActive = activeCount === labels.length;
                    const isSomeActive = activeCount > 0 && activeCount < labels.length;

                    return (
                        <div key={groupName} className="border border-border/50 rounded-lg overflow-hidden bg-card/20">
                            {/* Group Header */}
                            <div className="flex items-center justify-between p-2 hover:bg-white/5 transition-colors cursor-pointer select-none"
                                onClick={() => toggleGroup(groupName)}>
                                <div className="flex items-center gap-2">
                                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                    <GroupIcon name={groupName} />
                                    <span className="text-xs font-medium">{groupName}</span>
                                    <Badge variant="secondary" className="text-[10px] h-4 px-1">{activeCount}/{labels.length}</Badge>
                                </div>
                                <div onClick={(e) => e.stopPropagation()}>
                                    <Switch
                                        checked={isAllActive}
                                        onCheckedChange={(checked) => onToggleGroup(groupName, checked)}
                                        className="scale-75"
                                    />
                                </div>
                            </div>

                            {/* Group Content */}
                            {isOpen && (
                                <div className="p-2 pt-0 space-y-1 bg-black/10">
                                    {labels.map(label => {
                                        const isActive = activeFilters.has(label);
                                        return (
                                            <div key={label} className="flex flex-col gap-2">
                                                <div className="flex items-center justify-between pl-6 py-1 pr-1 hover:bg-white/5 rounded">
                                                    <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px]" title={label}>
                                                        {label}
                                                    </span>
                                                    <Switch
                                                        checked={isActive}
                                                        onCheckedChange={() => onToggle(label)}
                                                        className="scale-50"
                                                    />
                                                </div>

                                                {/* Deep Dive Filter for COMMUNICATED_WITH */}
                                                {label === "COMMUNICATED_WITH" && isActive && (
                                                    <div className="pl-6 pr-2 py-2 space-y-3 bg-white/5 rounded border-l-2 border-blue-500/30 ml-6">
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between text-[10px] text-blue-700 dark:text-blue-300">
                                                                <span>Min Duration</span>
                                                                <span>{cdrSettings.minDuration}s</span>
                                                            </div>
                                                            <Slider
                                                                value={[cdrSettings.minDuration]}
                                                                max={600}
                                                                step={10}
                                                                onValueChange={(v) => onCdrSettingsChange('minDuration', v[0])}
                                                                className="py-1"
                                                            />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between text-[10px] text-blue-700 dark:text-blue-300">
                                                                <span>Min. Call Frequency</span>
                                                                <span>{cdrSettings.minVolume}</span>
                                                            </div>
                                                            <Slider
                                                                value={[cdrSettings.minVolume]}
                                                                max={20}
                                                                step={1}
                                                                onValueChange={(v) => onCdrSettingsChange('minVolume', v[0])}
                                                                className="py-1"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
}
