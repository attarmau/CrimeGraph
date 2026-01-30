"use client";

import { useState, useEffect } from "react";
import {
    History,
    Search,
    User,
    Share2,
    Phone,
    Clock,
    Calendar,
    RefreshCw,
    Shield,
    Target,
    ChevronLeft,
    ChevronRight
} from "lucide-react";
import { Card, CardHeader, CardContent, Badge, Button } from "@/components/ui";
import { investigationApi } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function ActivityPage() {
    const [activities, setActivities] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const fetchActivities = async () => {
        setLoading(true);
        try {
            const data = await investigationApi.getActivityLogs(currentPage, itemsPerPage);
            if (data) setActivities(data);
        } catch (e) {
            console.error("Failed to fetch activities", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchActivities();
        const interval = setInterval(fetchActivities, 10000); // Polling every 10s

        const handleRefresh = () => fetchActivities();
        window.addEventListener("refreshActivityLogs", handleRefresh);

        return () => {
            clearInterval(interval);
            window.removeEventListener("refreshActivityLogs", handleRefresh);
        };
    }, [currentPage]); // Re-fetch when page changes

    const handlePrevious = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    const handleNext = () => {
        if (activities.length === itemsPerPage) {
            setCurrentPage(prev => prev + 1);
        }
    };

    const getActionIcon = (action: string) => {
        if (action.includes("call logs")) return <Phone size={16} className="text-blue-500" />;
        if (action.includes("overview")) return <User size={16} className="text-emerald-500" />;
        if (action.includes("network graph")) return <Share2 size={16} className="text-purple-500" />;
        if (action.includes("relationships")) return <Share2 size={16} className="text-amber-500" />;
        return <Search size={16} className="text-muted-foreground" />;
    };

    const formatDateTime = (timestamp: string) => {
        const date = new Date(timestamp);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return {
            date: `${yyyy}-${mm}-${dd}`,
            clock: `${hours}:${minutes}:${seconds}`
        };
    };

    return (
        <div className="h-full flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground mb-1 flex items-center gap-3">
                        <History className="text-primary" />
                        Investigation Activity Logs
                    </h1>
                    <p className="text-muted-foreground text-sm">Real-time tracking of investigator actions and intelligence retrieval (Database Storage).</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-lg border border-border">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={handlePrevious}
                            disabled={currentPage === 1 || loading}
                        >
                            <ChevronLeft size={16} />
                        </Button>
                        <span className="text-xs font-medium min-w-[3rem] text-center">
                            Page {currentPage}
                        </span>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={handleNext}
                            disabled={activities.length < itemsPerPage || loading}
                        >
                            <ChevronRight size={16} />
                        </Button>
                    </div>

                    <button
                        onClick={fetchActivities}
                        className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg border border-border transition-all text-sm font-medium shadow-sm"
                    >
                        <RefreshCw size={16} className={cn(loading && "animate-spin")} />
                        Refresh Logs
                    </button>
                </div>
            </div>

            <Card className="flex-1 overflow-hidden flex flex-col">
                <CardHeader className="border-b border-border bg-muted/30">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Badge variant="info">
                                Displaying {activities.length} Events
                            </Badge>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock size={12} />
                                Auto-refreshing every 10s
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Shield size={14} className="text-emerald-500" />
                            <span className="text-[10px] uppercase tracking-widest text-emerald-500 font-bold">SQL Storage Active</span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto custom-scrollbar p-0 pr-2">
                    {activities.length > 0 ? (
                        <div className="divide-y divide-border">
                            {activities.map((log, i) => {
                                const { date, clock } = formatDateTime(log.timestamp);

                                return (
                                    <div key={log.id || i} className="p-4 hover:bg-muted/10 transition-colors group">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            <div className="flex items-start gap-4">
                                                <div className="mt-1 w-10 h-10 rounded-lg bg-muted flex items-center justify-center border border-border shadow-sm group-hover:scale-110 transition-transform">
                                                    {getActionIcon(log.action)}
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-bold text-foreground mb-1 group-hover:text-primary transition-colors capitalize">
                                                        {log.action}
                                                    </h4>
                                                    <div className="flex flex-wrap items-center gap-4 text-[10px] text-muted-foreground">
                                                        <span className="flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md border border-border">
                                                            <Calendar size={10} className="text-primary" />
                                                            {date}
                                                        </span>
                                                        <span className="flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md border border-border">
                                                            <Clock size={10} className="text-primary" />
                                                            {clock}
                                                        </span>
                                                        {log.person_id && (
                                                            <span className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded-md border border-primary/20">
                                                                <Target size={10} />
                                                                ID: {log.person_id}
                                                            </span>
                                                        )}
                                                        {log.details && (
                                                            <span className="text-muted-foreground italic truncate max-w-[200px]">{log.details}</span>
                                                        )}
                                                        <Badge variant="success" className="ml-2">RECORDED</Badge>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="hidden md:block">
                                                <div className="text-[10px] text-muted-foreground font-mono">
                                                    EVENT_UID: {log.id || 'N/A'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-12">
                            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground border border-border">
                                <History size={32} />
                            </div>
                            <h3 className="text-lg font-bold text-foreground mb-2">No logs found</h3>
                            <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                                No activity logs found for this page. Try navigating back or performing new actions.
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
