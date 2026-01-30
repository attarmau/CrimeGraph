"use client";

import { useState, useEffect } from "react";
import { ShieldAlert, Info, TrendingUp, AlertTriangle, ShieldCheck, Users, Play, Settings, Activity } from "lucide-react";
import { Card, CardHeader, CardContent, Badge } from "@/components/ui";
import { investigationApi } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function RiskAnalysisPage() {
    const [stalkingAlerts, setStalkingAlerts] = useState<any[]>([]);
    const [coconspiratorAlerts, setCoconspiratorAlerts] = useState<any[]>([]);
    const [cellAlerts, setCellAlerts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [runningRule, setRunningRule] = useState<string | null>(null);

    const fetchStalkingPatterns = async () => {
        try {
            const stalkingResults = await investigationApi.getStalkingPatterns();
            if (stalkingResults && Array.isArray(stalkingResults)) {
                setStalkingAlerts(stalkingResults.map((r: any) => ({
                    type: "Safety",
                    message: `Stalking pattern detected: Person ${r.stalker?.name} co-located with protected target ${r.stalker?.target_name} (${r.co_location_count} times)`,
                    severity: "critical",
                    time: "Detected now",
                    color: "border-l-red-500",
                    stalkerId: r.stalker?.id
                })));
            }
        } catch (e) {
            console.error("Failed to fetch stalking patterns", e);
        }
    };

    const fetchCoConspirators = async () => {
        try {
            const coconspiratorResults = await investigationApi.getCoConspirators();
            if (coconspiratorResults && Array.isArray(coconspiratorResults)) {
                setCoconspiratorAlerts(coconspiratorResults.map((r: any) => ({
                    type: "Co-conspirator",
                    message: `High-risk node identified: ${r.person?.properties?.Name || r.person?.id} is connected to ${r.suspect_count} known suspects. Potential bridge node.`,
                    severity: "high",
                    time: "Network analysis",
                    color: "border-l-indigo-500",
                    id: r.person?.id,
                    icon: <Users size={20} />
                })));
            }
        } catch (e) {
            console.error("Failed to fetch co-conspirators", e);
        }
    };

    const fetchConnectedCells = async () => {
        try {
            const cellResults = await investigationApi.getConnectedCells();
            if (cellResults && Array.isArray(cellResults)) {
                setCellAlerts(cellResults.map((r: any, idx: number) => ({
                    type: "Community",
                    message: `Tight-knit cell identified with ${r.size} members: ${r.members?.map((m: any) => m.name).join(", ")}. High density operational clique.`,
                    severity: "high",
                    time: "Graph Discovery",
                    color: "border-l-teal-500",
                    icon: <Activity size={20} />,
                    id: `cell-${idx}`
                })));
            }
        } catch (e) {
            console.error("Failed to fetch connected cells", e);
        }
    };

    const runRuleManual = async (ruleId: string) => {
        setRunningRule(ruleId);
        if (ruleId === 'stalking') {
            await fetchStalkingPatterns();
        } else if (ruleId === 'coconspirator') {
            await fetchCoConspirators();
        } else if (ruleId === 'cell') {
            await fetchConnectedCells();
        }
        setRunningRule(null);
    };

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            await Promise.all([
                fetchStalkingPatterns(),
                fetchCoConspirators(),
                fetchConnectedCells()
            ]);
            setLoading(false);
        };
        fetchData();
    }, []);

    const alerts = [...stalkingAlerts, ...coconspiratorAlerts, ...cellAlerts];

    return (
        <div className="space-y-8 animate-in slide-in-from-left-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Predictive Risk Analysis</h1>
                <p className="text-muted-foreground">Automated threat detection using centrality metrics and behavioral patterns.</p>
            </div>

            <div className="space-y-6">
                <Card className="border-border overflow-hidden">
                    <CardHeader className="bg-muted/10 border-b border-border flex flex-row items-center justify-between">
                        <div>
                            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                                <Settings size={20} className="text-primary" /> Risk Rules Configuration
                            </h2>
                            <p className="text-sm text-muted-foreground font-medium">Define and execute investigative heuristics</p>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="divide-y divide-border">
                            <div className="p-4 grid grid-cols-1 md:grid-cols-4 items-center gap-4 bg-primary/5">
                                <div className="md:col-span-1">
                                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 uppercase tracking-widest">
                                        <Activity size={14} className="text-red-500" /> Stalking Detection
                                    </h3>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-xs text-muted-foreground font-medium bg-background/50 p-2 rounded border border-border italic">
                                        "Flag individuals who visited the same locations as a protected target multiple times."
                                    </p>
                                </div>
                                <div className="md:col-span-1 flex justify-end">
                                    <button
                                        onClick={() => runRuleManual('stalking')}
                                        disabled={runningRule === 'stalking'}
                                        className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
                                    >
                                        <Play size={14} fill="currentColor" /> {runningRule === 'stalking' ? 'Running...' : 'Run Manual'}
                                    </button>
                                </div>
                            </div>

                            <div className="p-4 grid grid-cols-1 md:grid-cols-4 items-center gap-4">
                                <div className="md:col-span-1">
                                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 uppercase tracking-widest">
                                        <Users size={14} className="text-indigo-500" /> Co-conspirator
                                    </h3>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-xs text-muted-foreground font-medium bg-background/50 p-2 rounded border border-border italic">
                                        "Flag any individual with a direct social or communication connection to at least one known suspect."
                                    </p>
                                </div>
                                <div className="md:col-span-1 flex justify-end">
                                    <button
                                        onClick={() => runRuleManual('coconspirator')}
                                        disabled={runningRule === 'coconspirator'}
                                        className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
                                    >
                                        <Play size={14} fill="currentColor" /> {runningRule === 'coconspirator' ? 'Running...' : 'Run Manual'}
                                    </button>
                                </div>
                            </div>
                            <div className="p-4 grid grid-cols-1 md:grid-cols-4 items-center gap-4">
                                <div className="md:col-span-1">
                                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 uppercase tracking-widest">
                                        <TrendingUp size={14} className="text-teal-500" /> Community Discovery
                                    </h3>
                                </div>
                                <div className="md:col-span-2">
                                    <p className="text-xs text-muted-foreground font-medium bg-background/50 p-2 rounded border border-border italic">
                                        "Identify tightly-knit groups (cells) where members are interconnected through multiple relationship types."
                                    </p>
                                </div>
                                <div className="md:col-span-1 flex justify-end">
                                    <button
                                        onClick={() => runRuleManual('cell')}
                                        disabled={runningRule === 'cell'}
                                        className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
                                    >
                                        <Play size={14} fill="currentColor" /> {runningRule === 'cell' ? 'Running...' : 'Run Manual'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border">
                    <CardHeader className="bg-muted/10 border-b border-border">
                        <h2 className="text-xl font-semibold text-foreground">Consolidated Risk Feed</h2>
                        <p className="text-sm text-muted-foreground">Real-time alerts based on JanusGraph pattern matching</p>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="space-y-4">
                            {loading && stalkingAlerts.length === 0 && coconspiratorAlerts.length === 0 && (
                                <div className="text-center py-10">
                                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                                    <p className="text-sm text-muted-foreground uppercase tracking-widest font-bold">Matching Graph Patterns...</p>
                                </div>
                            )}

                            {!loading && alerts.length === 0 && (
                                <div className="text-center py-10 bg-muted/20 rounded-xl border border-dashed border-border">
                                    <ShieldCheck size={40} className="text-emerald-500 mx-auto mb-4 opacity-50" />
                                    <p className="text-sm text-muted-foreground">No critical threats identified in current cycle.</p>
                                </div>
                            )}

                            {alerts.map((alert, i) => (
                                <div key={i} className={cn("flex items-start gap-4 p-4 bg-muted/20 rounded-xl border-l-4 hover:bg-muted/40 transition-colors shadow-sm", alert.color)}>
                                    <div className={cn("p-2 rounded-lg border",
                                        alert.type === 'Co-conspirator' ? "bg-indigo-500/10 text-indigo-500 border-indigo-500/10" : "bg-red-500/10 text-red-500 border-red-500/10"
                                    )}>
                                        {alert.icon || <ShieldAlert size={20} />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-sm font-bold text-foreground">{alert.type} Alert</span>
                                            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">{alert.time}</span>
                                        </div>
                                        <p className="text-sm text-muted-foreground font-medium">{alert.message}</p>
                                        <div className="mt-3 flex items-center gap-3">
                                            <Badge variant={alert.severity === 'critical' ? 'danger' : alert.severity === 'high' ? 'risk' : 'warning' as any}>{alert.severity}</Badge>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
