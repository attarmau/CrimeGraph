"use client";

import { useState, useCallback, useEffect } from "react";
import {
    Route,
    Search,
    User,
    ArrowRight,
    Info,
    AlertTriangle,
    RefreshCw,
    Network
} from "lucide-react";
import {
    Card,
    CardHeader,
    CardContent,
    Badge,
    SearchableSelect
} from "@/components/ui";
import { investigationApi } from "@/lib/api";
import { NetworkGraph } from "@/components/NetworkGraph";
import { cn } from "@/lib/utils";

export default function ShortestPathPage() {
    const [sourceId, setSourceId] = useState("");
    const [targetId, setTargetId] = useState("");
    const [persons, setPersons] = useState<any[]>([]);
    const [depth, setDepth] = useState(4);
    const [loading, setLoading] = useState(false);
    const [fetchingPersons, setFetchingPersons] = useState(true);
    const [pathData, setPathData] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchAllPersons = async () => {
            setFetchingPersons(true);
            try {
                const data = await investigationApi.getPersons(200);
                if (data) setPersons(data);
            } catch (e) {
                console.error(e);
            } finally {
                setFetchingPersons(false);
            }
        };
        fetchAllPersons();
    }, []);

    const calculatePath = useCallback(async () => {
        if (!sourceId || !targetId) return;

        setLoading(true);
        setError(null);
        try {
            const response = await investigationApi.getShortestPath(sourceId, targetId, depth);
            const results = response?.[0]?.value || [];

            if (results && results.length > 0) {
                const nodes: any[] = [];
                const links: any[] = [];
                const seenNodes = new Set();

                results.forEach((item: any) => {
                    if (item.type === 'vertex') {
                        if (!seenNodes.has(item.id)) {
                            nodes.push({
                                id: item.id,
                                name: item.properties?.Name || item.properties?.Telephone || item.properties?.reg_number || item.id,
                                label: item.label,
                                val: 0.5
                            });
                            seenNodes.add(item.id);
                        }
                    } else if (item.type === 'edge') {
                        links.push({
                            source: item.properties.from,
                            target: item.properties.to,
                            type: item.properties.edge_type
                        });
                    }
                });

                setPathData({ nodes, links });
            } else {
                setError("No path found between these entities within the search depth.");
                setPathData(null);
            }
        } catch (e: any) {
            setError(e.message || "Failed to calculate path. Ensure both IDs are valid.");
            setPathData(null);
        } finally {
            setLoading(false);
        }
    }, [sourceId, targetId, depth]);

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground mb-1 whitespace-nowrap overflow-hidden text-ellipsis">Shortest Path Analysis</h1>
                <p className="text-muted-foreground text-sm">Find and visualize the most direct link between any two entities in the network.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <Card className="lg:col-span-1 border-primary/20">
                    <CardHeader className="bg-muted/10 border-b border-border">
                        <h3 className="text-sm font-bold text-foreground uppercase tracking-widest flex items-center gap-2">
                            <Search size={16} className="text-primary" /> Configuration
                        </h3>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-6">
                        <SearchableSelect
                            label="Source Entity"
                            placeholder={fetchingPersons ? "Loading..." : "Select Source"}
                            options={persons.map(p => ({
                                id: p.properties?.pg_id || p.id,
                                name: p.properties?.Name || "Unnamed"
                            }))}
                            value={sourceId}
                            onChange={setSourceId}
                            disabled={fetchingPersons}
                        />

                        <div className="flex justify-center py-1">
                            <div className="w-px h-4 bg-border"></div>
                        </div>

                        <SearchableSelect
                            label="Target Entity"
                            placeholder={fetchingPersons ? "Loading..." : "Select Target"}
                            options={persons
                                .filter(p => (p.properties?.pg_id || p.id) !== sourceId)
                                .map(p => ({
                                    id: p.properties?.pg_id || p.id,
                                    name: p.properties?.Name || "Unnamed"
                                }))
                            }
                            value={targetId}
                            onChange={setTargetId}
                            disabled={fetchingPersons}
                        />

                        <div className="space-y-3 pt-4">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Search Depth ({depth})</label>
                            <input
                                type="range"
                                min="1"
                                max="5"
                                step="1"
                                value={depth}
                                onChange={(e) => setDepth(parseInt(e.target.value))}
                                className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary border border-border"
                            />
                            <div className="flex justify-between text-[10px] text-muted-foreground font-medium">
                                <span>Direct</span>
                                <span>Extended</span>
                            </div>
                        </div>

                        <button
                            onClick={calculatePath}
                            disabled={loading || !sourceId || !targetId}
                            className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-4 shadow-lg shadow-primary/20"
                        >
                            {loading ? <RefreshCw size={16} className="animate-spin" /> : <Route size={16} />}
                            Calculate Path
                        </button>

                        {error && (
                            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex gap-3 text-red-500">
                                <AlertTriangle size={18} className="shrink-0" />
                                <span className="text-xs leading-tight font-medium">{error}</span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-3 flex flex-col min-h-[600px] border-border relative bg-muted/5">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
                                <Network size={20} className="text-primary" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-foreground">Path Visualization</h3>
                                <p className="text-xs text-muted-foreground">Force-directed representation of the shortest connection.</p>
                            </div>
                        </div>
                        {pathData && (
                            <div className="flex gap-2">
                                <Badge variant="info">{pathData.nodes.length} Hops</Badge>
                                <Badge variant="default">{pathData.links.length} Relations</Badge>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="flex-1 p-0 relative">
                        {pathData ? (
                            <NetworkGraph
                                data={pathData}
                                highlightedNodes={new Set(pathData.nodes.map((n: any) => n.id))}
                                highlightedLinks={new Set(pathData.links.map((l: any) => `${typeof l.source === 'string' ? l.source : l.source.id}-${typeof l.target === 'string' ? l.target : l.target.id}`))}
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
                                <div className="p-6 bg-muted/50 rounded-full border border-border animate-pulse shadow-inner">
                                    <Route size={48} strokeWidth={1} className="text-muted-foreground/40" />
                                </div>
                                <div className="text-center">
                                    <p className="text-lg font-bold text-foreground/40 uppercase tracking-widest">Ready for Analysis</p>
                                    <p className="max-w-xs text-xs font-medium">Enter two entity IDs and click calculate to discover their connection path.</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {pathData && (
                <Card className="border-border">
                    <CardHeader className="bg-muted/10 border-b border-border">
                        <h3 className="text-sm font-bold text-foreground uppercase tracking-widest flex items-center gap-2">
                            <Info size={16} className="text-primary" /> Connection Step-by-Step
                        </h3>
                    </CardHeader>
                    <CardContent className="pt-8">
                        <div className="relative border-l-2 border-border ml-6 pl-10 space-y-8">
                            {pathData.nodes.map((node: any, i: number) => (
                                <div key={i} className="relative group">
                                    <div className="absolute -left-[43px] top-1.5 w-4 h-4 rounded-full bg-background border-2 border-primary z-10 group-hover:scale-125 transition-transform shadow-sm shadow-primary/50"></div>
                                    <div className="flex items-center justify-between bg-muted/20 p-4 rounded-xl border border-border hover:bg-muted/40 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className={cn(
                                                "w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs border border-border group-hover:border-primary/50 transition-all shadow-sm",
                                                node.label === 'person' ? "bg-blue-500/10 text-blue-500" : "bg-rose-500/10 text-rose-500"
                                            )}>
                                                {node.label === 'person' ? <User size={20} /> : <div className="text-[12px] font-bold">V</div>}
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{node.name}</div>
                                                <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{(node.label === 'business_service' ? 'Business Entity' : node.label)} • ID: {node.id}</div>
                                            </div>
                                        </div>
                                        {i < pathData.nodes.length - 1 && (
                                            <div className="flex flex-col items-center gap-1 mx-4">
                                                <div className="text-[9px] font-bold text-primary px-3 py-1 bg-primary/10 rounded-full border border-primary/20 uppercase tracking-widest">
                                                    {pathData.links[i]?.type || "LINKED"}
                                                </div>
                                                <ArrowRight size={14} className="text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
