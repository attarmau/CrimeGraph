"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
    Search,
    Network,
    Maximize2,
    Minimize2,
    RefreshCw,
    Layers,
    Filter,
    Plus,
    Minus
} from "lucide-react";
import {
    Card,
    CardHeader,
    CardContent,
    Badge,
    SearchableSelect,
    Button,
    Input
} from "@/components/ui";
import { investigationApi } from "@/lib/api";
import { AdvancedNetworkGraph, NetworkGraphRef } from "@/components/AdvancedNetworkGraph";
import { cn } from "@/lib/utils";

export default function NetworkGraphPage() {
    const [centerId, setCenterId] = useState("");
    const [rootNode, setRootNode] = useState<any>(null);
    const [graphData, setGraphData] = useState<{ nodes: any[]; links: any[] }>({ nodes: [], links: [] });
    const [loading, setLoading] = useState(false);
    const [entities, setEntities] = useState<any[]>([]);
    const [fetchingEntities, setFetchingEntities] = useState(true);
    const [depth, setDepth] = useState(1);
    const graphRef = useRef<NetworkGraphRef>(null);

    // Initial load of potential search targets (Persons for now, can be expanded)
    useEffect(() => {
        const fetchEntities = async () => {
            setFetchingEntities(true);
            try {
                // Fetch persons and maybe others?
                const persons = await investigationApi.getPersons(200);
                if (persons) {
                    setEntities(persons.map((p: any) => ({
                        id: p.properties?.pg_id || p.id,
                        name: p.properties?.Name || "Unnamed",
                        label: "person"
                    })));
                }
            } catch (e) {
                console.error(e);
            } finally {
                setFetchingEntities(false);
            }
        };
        fetchEntities();
    }, []);

    const fetchGraph = useCallback(async (id: string, label: string = "", isExpansion = false, expansionDepth = 1) => {
        if (!id) return;
        setLoading(true);
        try {
            const data = await investigationApi.getEntityNetworkGraph(id, label, expansionDepth);

            if (data && data.vertices) {
                const newNodes = data.vertices.map((v: any) => ({
                    id: v.id,
                    name: v.properties?.Name || v.properties?.Telephone || v.properties?.Building_Name || v.properties?.Registration_Number || v.properties?.MSISDN || v.properties?.IMEI || v.properties?.IMSI || `ID: ${v.id}`,
                    label: v.label,
                    properties: v.properties,
                    expanded: isExpansion ? false : (v.id === id) // Should the new center be marked expanded?
                }));

                const newLinks = (data.edges || []).map((e: any) => ({
                    id: `${e.source}-${e.target}-${e.label}`, // Unique ID for link
                    source: e.source,
                    target: e.target,
                    type: e.label,
                    properties: e.properties
                }));

                if (isExpansion) {
                    setGraphData(prev => {
                        const existingNodeIds = new Set(prev.nodes.map(n => n.id));
                        const existingLinkIds = new Set(prev.links.map(l => l.id));

                        // Merge nodes
                        const uniqueNewNodes = newNodes.filter((n: any) => !existingNodeIds.has(n.id));
                        // Mark the expander node as expanded
                        const updatedPrevNodes = prev.nodes.map(n => n.id === id ? { ...n, expanded: true } : n);

                        // Merge links
                        const uniqueNewLinks = newLinks.filter((l: any) => !existingLinkIds.has(l.id));

                        return {
                            nodes: [...updatedPrevNodes, ...uniqueNewNodes],
                            links: [...prev.links, ...uniqueNewLinks]
                        };
                    });
                } else {
                    // Reset (Pivot)
                    setRootNode(newNodes.find((n: any) => n.id === id));
                    setGraphData({ nodes: newNodes, links: newLinks });
                    // Center view
                    if (graphRef.current) graphRef.current.resetZoom();
                }
            }
        } catch (e) {
            console.error("Failed to fetch graph", e);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleSearch = () => {
        const entity = entities.find(e => e.id === centerId);
        if (entity) {
            fetchGraph(entity.id, entity.label, false, depth);
        }
    };

    const handlePivot = (node: any) => {
        setCenterId(node.id); // Update search bar
        setRootNode(node);
        fetchGraph(node.id, node.label, false, 1); // Reset with depth 1 for new center
    };

    const handleExpand = (node: any) => {
        fetchGraph(node.id, node.label, true, 1);
    };

    const handleCollapse = (node: any) => {
        // Collapse logic: hide nodes that are leaf nodes of this node? 
        // This is complex because nodes might be connected to others.
        // For now, maybe just toggle the expanded flag visually?
        // Or remove nodes that are ONLY connected to this one.
        // Simplified: just update state to not expanded, but keep nodes? No, that's confusing.
        // Let's implement true collapse if time permits.
        // For now, toggle flag.
        setGraphData(prev => ({
            ...prev,
            nodes: prev.nodes.map(n => n.id === node.id ? { ...n, expanded: false } : n)
        }));
    };

    return (
        <div className="h-[calc(100vh-2rem)] flex flex-col gap-4 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <Network className="text-primary" /> Network Explorer
                    </h1>
                    <p className="text-muted-foreground text-sm">Interactive graph analysis with dynamic pivoting and logical layering.</p>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto bg-card p-1.5 rounded-lg border border-border shadow-sm">
                    <div className="w-[300px]">
                        <SearchableSelect
                            label="Search Object"
                            placeholder="Search Entity (Person)..."
                            options={entities}
                            value={centerId}
                            onChange={(val) => {
                                setCenterId(val);
                                // Optional: Auto-search on select?
                            }}
                            disabled={fetchingEntities}
                        />
                    </div>
                    <Button
                        size="sm"
                        onClick={handleSearch}
                        disabled={loading || !centerId}
                        className="h-9 px-4 font-bold"
                    >
                        {loading ? <RefreshCw className="animate-spin" size={16} /> : "Visualize"}
                    </Button>
                </div>
            </div>

            <Card className="flex-1 border-border overflow-hidden flex flex-col relative shadow-lg">
                <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-none">
                    {/* Legend or Info Overlay */}
                    <div className="bg-background/80 backdrop-blur border border-border rounded-lg p-3 shadow-sm pointer-events-auto">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Layering</div>
                        <div className="flex flex-col gap-1.5 text-xs font-medium">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-blue-500"></span> Identity (Center)
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-pink-500"></span> Technical (Left)
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Spatial (Right)
                            </div>
                        </div>
                    </div>
                </div>

                <div className="absolute top-4 right-4 z-10 flex gap-2 pointer-events-auto">
                    <Button variant="outline" size="icon" onClick={() => graphRef.current?.resetZoom()} title="Reset View">
                        <Minimize2 size={16} />
                    </Button>
                    {/* Add more controls: Layout toggle? */}
                </div>

                <div className="flex-1 bg-muted/5 relative">
                    {graphData.nodes.length > 0 ? (
                        <AdvancedNetworkGraph
                            ref={graphRef}
                            data={graphData}
                            onPivot={handlePivot}
                            onNodeExpand={handleExpand}
                            onNodeCollapse={handleCollapse}
                            onNodeContextMenu={(e, d) => { /* Optional: custom menu logic here if not handled in component */ }}
                        />
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                            <div className="mb-4 p-4 rounded-full bg-muted/50 border border-border animate-pulse">
                                <Search size={48} className="opacity-20" />
                            </div>
                            <p className="font-medium">Select an entity to begin exploration</p>
                        </div>
                    )}
                </div>

                <div className="bg-card border-t border-border p-2 px-4 flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex gap-4">
                        <span>Nodes: <strong className="text-foreground">{graphData.nodes.length}</strong></span>
                        <span>Links: <strong className="text-foreground">{graphData.links.length}</strong></span>
                    </div>
                    <div>
                        {rootNode && <span>Current Root: <strong className="text-foreground">{rootNode.name}</strong></span>}
                    </div>
                </div>
            </Card>
        </div>
    );
}
