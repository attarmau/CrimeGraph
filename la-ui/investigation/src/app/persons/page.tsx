"use client";

import { useState, useEffect } from "react";
import {
    Search,
    User,
    MoreHorizontal,
    ArrowRight,
    Filter,
    Download,
    ChevronUp,
    ChevronDown,
    ArrowUpDown
} from "lucide-react";
import Link from "next/link";
import {
    Card,
    CardHeader,
    CardContent,
    Badge
} from "@/components/ui";
import { investigationApi } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function PersonsPage() {
    const [persons, setPersons] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>({ key: 'Name', direction: 'asc' });

    useEffect(() => {
        const fetchPersons = async () => {
            setLoading(true);
            try {
                const data = await investigationApi.getPersons(100);
                if (data) {
                    setPersons(data);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchPersons();
    }, []);

    const filteredPersons = persons.filter(p => {
        const name = p.properties?.Name || "";
        const id = p.properties?.pg_id || p.id;
        const tel = p.properties?.Telephone || "";
        const query = searchQuery.toLowerCase();
        return name.toLowerCase().includes(query) ||
            id.toString().includes(query) ||
            tel.includes(query);
    });

    const sortedPersons = [...filteredPersons].sort((a, b) => {
        if (!sortConfig) return 0;

        const aProps = a.properties || {};
        const bProps = b.properties || {};

        let aValue: any;
        let bValue: any;

        switch (sortConfig.key) {
            case 'Name':
                aValue = (aProps.Name || "").toLowerCase();
                bValue = (bProps.Name || "").toLowerCase();
                break;
            case 'Risk':
                aValue = Number(aProps.centrality_total) || 0;
                bValue = Number(bProps.centrality_total) || 0;
                break;
            case 'Nationality':
                aValue = (aProps.Nationality || "").toLowerCase();
                bValue = (bProps.Nationality || "").toLowerCase();
                break;
            case 'Contact':
                aValue = (aProps.Telephone || "").toLowerCase();
                bValue = (bProps.Telephone || "").toLowerCase();
                break;
            case 'Suspect':
                aValue = aProps.is_suspect ? 1 : 0;
                bValue = bProps.is_suspect ? 1 : 0;
                break;
            default:
                return 0;
        }

        if (aValue < bValue) {
            return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
            return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
    });

    const requestSort = (key: string) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const SortIcon = ({ column }: { column: string }) => {
        if (!sortConfig || sortConfig.key !== column) {
            return <ArrowUpDown size={12} className="ml-1 opacity-20" />;
        }
        return sortConfig.direction === 'asc' ?
            <ChevronUp size={12} className="ml-1 text-primary" /> :
            <ChevronDown size={12} className="ml-1 text-primary" />;
    };

    const handleExportCSV = () => {
        if (!persons.length) return;

        // Define CSV headers
        const headers = ["ID", "Name", "Nationality", "Gender", "Telephone", "Risk_Score", "Is_Suspect", "Passport_Number", "ID_No"];

        // Map data to CSV rows
        const rows = persons.map(p => {
            const props = p.properties || {};
            const riskScore = props.centrality_total ? Math.min(100, (Number(props.centrality_total) / 1000) * 100) : 0;

            return [
                props.pg_id || p.id,
                `"${(props.Name || "").replace(/"/g, '""')}"`, // Handle commas/quotes in names
                props.Nationality || "",
                props.Gender || "",
                props.Telephone || "",
                riskScore.toFixed(2),
                props.is_suspect ? "Yes" : "No",
                props["Passport Number"] || "",
                props["ID No"] || ""
            ].join(",");
        });

        // Combine headers and rows
        const csvContent = [headers.join(","), ...rows].join("\n");

        // Create Blob and download link
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `persons_export_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground mb-1">Persons of Interest</h1>
                    <p className="text-muted-foreground text-sm">Directory of all identified entities within the intelligence network.</p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleExportCSV}
                        className="flex items-center gap-2 px-3 py-2 bg-muted hover:bg-card border border-border rounded-lg text-xs font-semibold text-foreground transition-all shadow-sm"
                    >
                        <Download size={14} /> Export CSV
                    </button>
                    <div className="relative group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={16} />
                        <input
                            type="text"
                            placeholder="Search by name, ID, or tel..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-muted/50 border border-border rounded-lg pl-9 pr-4 py-2 w-64 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-foreground"
                        />
                    </div>
                </div>
            </div>

            <Card className="overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between py-4 border-b border-border bg-muted/10">
                    <div className="flex items-center gap-4">
                        <span className="text-sm font-bold text-foreground uppercase tracking-wider">Entity Directory</span>
                        <div className="w-px h-4 bg-border"></div>
                        <Badge variant="info">{filteredPersons.length} Results</Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-border bg-muted/30">
                                <th
                                    className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest cursor-pointer hover:text-foreground transition-colors group/h"
                                    onClick={() => requestSort('Name')}
                                >
                                    <div className="flex items-center">
                                        Entity <SortIcon column="Name" />
                                    </div>
                                </th>
                                <th
                                    className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-center cursor-pointer hover:text-foreground transition-colors group/h"
                                    onClick={() => requestSort('Suspect')}
                                >
                                    <div className="flex items-center justify-center">
                                        Status <SortIcon column="Suspect" />
                                    </div>
                                </th>
                                <th
                                    className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-center cursor-pointer hover:text-foreground transition-colors group/h"
                                    onClick={() => requestSort('Risk')}
                                >
                                    <div className="flex items-center justify-center">
                                        Risk Index <SortIcon column="Risk" />
                                    </div>
                                </th>
                                <th
                                    className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest cursor-pointer hover:text-foreground transition-colors group/h"
                                    onClick={() => requestSort('Nationality')}
                                >
                                    <div className="flex items-center">
                                        Nationality <SortIcon column="Nationality" />
                                    </div>
                                </th>
                                <th
                                    className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest cursor-pointer hover:text-foreground transition-colors group/h"
                                    onClick={() => requestSort('Contact')}
                                >
                                    <div className="flex items-center">
                                        Contact <SortIcon column="Contact" />
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                Array(5).fill(0).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan={6} className="px-6 py-8">
                                            <div className="h-4 bg-muted rounded w-full"></div>
                                        </td>
                                    </tr>
                                ))
                            ) : sortedPersons.length > 0 ? (
                                sortedPersons.map((p) => {
                                    const props = p.properties || {};
                                    const riskScore = props.centrality_total ? Math.min(100, (Number(props.centrality_total) / 1000) * 100) : (Math.random() * 40 + 20);

                                    return (
                                        <tr key={p.id} className="group hover:bg-muted/10 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground font-bold group-hover:border-primary/50 transition-colors shadow-sm">
                                                        <User size={20} />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                                                            {props.Name || "Unknown Name"}
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground font-mono">
                                                            ID: {props.pg_id || p.id}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {props.is_suspect ? (
                                                    <Badge variant="danger" className="text-[10px] uppercase tracking-wider px-2 py-0.5">Suspect</Badge>
                                                ) : (
                                                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider opacity-30">Clear</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden border border-border">
                                                        <div
                                                            className={cn(
                                                                "h-full rounded-full",
                                                                riskScore > 80 ? "bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]" : riskScore > 50 ? "bg-amber-500 shadow-[0_0_5px_rgba(245,158,11,0.5)]" : "bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]"
                                                            )}
                                                            style={{ width: `${riskScore}%` }}
                                                        ></div>
                                                    </div>
                                                    <span className={cn(
                                                        "text-[10px] font-bold uppercase tracking-wider",
                                                        riskScore > 80 ? "text-red-500" : riskScore > 50 ? "text-amber-500" : "text-emerald-500"
                                                    )}>
                                                        {riskScore > 80 ? "Critical" : riskScore > 50 ? "Elevated" : "Normal"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-foreground/80">
                                                    {props.Nationality || "N/A"}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground uppercase">{props.Gender || "-"}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-foreground font-medium">{props.Telephone || "No Data"}</div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link
                                                        href={`/investigation?id=${props.pg_id || p.id}`}
                                                        className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-all border border-primary/20"
                                                        title="Launch Investigation"
                                                    >
                                                        <ArrowRight size={16} />
                                                    </Link>
                                                    <button className="p-2 bg-muted text-muted-foreground rounded-lg hover:text-foreground hover:bg-card transition-all border border-border">
                                                        <MoreHorizontal size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={6} className="px-6 py-20 text-center text-muted-foreground">
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="p-4 bg-muted rounded-full mb-2">
                                                <Search size={32} strokeWidth={1} />
                                            </div>
                                            <p className="text-lg font-medium text-foreground">No entities found</p>
                                            <p className="text-sm">Try adjusting your search filters or browse the full directory.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
        </div>
    );
}
