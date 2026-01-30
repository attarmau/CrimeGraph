"use client";

import { useState } from "react";
import { Settings2 } from "lucide-react";

interface StylePanelProps {
    selectedNode: { id: string; label: string;[key: string]: any } | null;
    onStyleChange: (nodeId: string, style: { color?: string; shape?: string }) => void;
    currentStyle?: { color: string; shape: string };
    compact?: boolean;
}

export function StylePanel({ selectedNode, onStyleChange, currentStyle, compact = false }: StylePanelProps) {
    if (!selectedNode) {
        if (compact) {
            return (
                <div className="text-center py-4">
                    <p className="text-xs text-muted-foreground italic">Select a node to customize</p>
                </div>
            )
        }
        return (
            <div className="w-64 border-l border-border bg-card p-4 h-full">
                <div className="flex items-center gap-2 mb-4 text-muted-foreground">
                    <Settings2 className="w-4 h-4" />
                    <h3 className="font-semibold text-sm">Style Panel</h3>
                </div>
                <p className="text-sm text-muted-foreground">Select a node to customize its appearance.</p>
            </div>
        );
    }

    return (
        <div className={`${compact ? 'w-full p-2' : 'w-64 border-l border-border bg-card p-4 h-full'}`}>
            {!compact && (
                <div className="flex items-center gap-2 mb-6">
                    <Settings2 className="w-4 h-4" />
                    <h3 className="font-semibold text-sm">Style Panel</h3>
                </div>
            )}

            <div className={`space-y-${compact ? '3' : '6'}`}>
                <div>
                    {!compact && <h4 className="text-xs font-medium text-muted-foreground uppercase mb-2">Selected Node</h4>}
                    {!compact && (
                        <div className="p-2 bg-muted rounded-md text-sm mb-4">
                            <p className="font-medium truncate">{selectedNode.name || selectedNode.id}</p>
                            <p className="text-xs text-muted-foreground capitalize">{selectedNode.label === 'business_service' ? 'Business Entity' : selectedNode.label}</p>
                        </div>
                    )}

                    {/* In compact mode, we might skip the detailed properties list since InvestigationSidebar shows them. 
                        Let's just show the styling controls to avoid redundancy.
                    */}
                    {!compact && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-medium text-muted-foreground uppercase">Properties</h4>
                            <div className="text-xs space-y-1 bg-muted/50 p-2 rounded-md max-h-40 overflow-y-auto">
                                {Object.entries(selectedNode)
                                    .filter(([key]) => !['id', 'name', 'label', 'x', 'y', 'fx', 'fy', 'vx', 'vy', 'index', 'color', 'shape'].includes(key))
                                    .map(([key, value]) => (
                                        <div key={key} className="flex justify-between border-b border-border/50 pb-1 last:border-0 last:pb-0">
                                            <span className="font-semibold text-muted-foreground capitalize">{key}:</span>
                                            <span className="text-foreground text-right truncate pl-2 max-w-[120px]" title={String(value)}>
                                                {String(value)}
                                            </span>
                                        </div>
                                    ))
                                }
                                {Object.entries(selectedNode).filter(([key]) => !['id', 'name', 'label', 'x', 'y', 'fx', 'fy', 'vx', 'vy', 'index', 'color', 'shape'].includes(key)).length === 0 && (
                                    <span className="text-muted-foreground italic">No additional properties</span>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className={`grid ${compact ? 'grid-cols-2 gap-2' : 'space-y-4'}`}>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground">Color</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                value={currentStyle?.color || "#38bdf8"}
                                onChange={(e) => onStyleChange(selectedNode.id, { color: e.target.value })}
                                className="w-8 h-8 rounded cursor-pointer border border-border p-0.5"
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground">Shape</label>
                        <select
                            value={currentStyle?.shape || "circle"}
                            onChange={(e) => onStyleChange(selectedNode.id, { shape: e.target.value })}
                            className="w-full text-xs rounded-md border border-border bg-background px-2 py-1.5 h-8"
                        >
                            <option value="circle">Circle</option>
                            <option value="diamond">Diamond</option>
                            <option value="square">Square</option>
                            <option value="triangle">Triangle</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    );
}
