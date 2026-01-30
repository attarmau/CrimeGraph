"use client";

import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";
import { Download, Users, ArrowRight } from "lucide-react";

interface Node {
    id: string;
    name: string;
    label: string;
    [key: string]: any;
}

interface InvestigationSidebarProps {
    selectedNode: Node | null;
    targetNode?: Node | null; // For pathfinding
    neighbors: Node[];
    path: Node[]; // Shortest path nodes
    onExport: () => void;
}

export function InvestigationSidebar({ selectedNode, targetNode, neighbors, path, onExport }: InvestigationSidebarProps) {
    if (!selectedNode) {
        return (
            <div className="h-full w-full flex items-center justify-center p-4 text-center text-muted-foreground">
                <p>Select a node to view details.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 p-4 h-full">

            <div className="flex-1 overflow-y-auto pr-4 scrollbar-thin">
                <div className="space-y-6">


                    {/* Path Discovery (If Target Selected) */}
                    {targetNode && path.length > 0 && (
                        <Card className="border-primary/50 bg-primary/5">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-primary">Connection Path</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-xs text-muted-foreground mb-2">
                                    Path from <span className="font-bold">{selectedNode.name}</span> to <span className="font-bold">{targetNode.name}</span>
                                </div>
                                <div className="flex flex-col gap-2">
                                    {path.map((node, i) => (
                                        <div key={node.id} className="flex items-center text-xs">
                                            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold mr-2">
                                                {i + 1}
                                            </div>
                                            <div className="flex-1 truncate font-medium">{node.name || node.id}</div>
                                            {i < path.length - 1 && <ArrowRight size={12} className="ml-2 text-muted-foreground" />}
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    )}


                </div>
            </div>
        </div>
    );
}
