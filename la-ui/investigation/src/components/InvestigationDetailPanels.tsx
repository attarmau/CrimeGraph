"use client";

import { useState, useEffect, useMemo } from "react";
import {
    MapPin,
    Phone,
    Calendar,
    AlertTriangle,
    ChevronRight,
    ExternalLink,
    Briefcase,
    Target,
    MessageSquare,
    Globe,
    Users,
    User,
    Search,
    SortDesc,
    SortAsc
} from "lucide-react";
import {
    Card,
    CardHeader,
    CardContent,
    Badge,
    Modal
} from "@/components/ui";
import { investigationApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface InvestigationDetailPanelsProps {
    selectedNodeId: string | null;
    selectedNodeData?: any; // Optional initial data if available
}

export function InvestigationDetailPanels({ selectedNodeId, selectedNodeData }: InvestigationDetailPanelsProps) {
    const [person, setPerson] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [dynList, setDynList] = useState<any[]>([]);

    // Filter/Sort States
    const [parkingSort, setParkingSort] = useState<'asc' | 'desc'>('desc');
    const [parkingPeriod, setParkingPeriod] = useState<string>('all');
    const [parkingSearch, setParkingSearch] = useState('');

    const [commsSort, setCommsSort] = useState<'asc' | 'desc'>('desc');
    const [commsPeriod, setCommsPeriod] = useState<string>('all');
    const [commsSearch, setCommsSearch] = useState('');

    const [relSearch, setRelSearch] = useState('');

    const [mapModal, setMapModal] = useState<{ isOpen: boolean, location: string }>({ isOpen: false, location: "" });

    // Fetch DynList (for vehicle models, etc.) once
    useEffect(() => {
        const fetchDynList = async () => {
            try {
                const data = await investigationApi.getDynList();
                if (data) setDynList(data);
            } catch (e) {
                console.error("Failed to fetch Dyn List", e);
            }
        };
        fetchDynList();
    }, []);

    // Fetch Person Data on ID Change
    useEffect(() => {
        if (!selectedNodeId) {
            setPerson(null);
            return;
        }

        const fetchData = async () => {
            setLoading(true);
            try {
                // Fetch all detailed data in parallel
                const [overview, vehicles, history, msisdn, projects, calls, relationships, missions, imei, imsi] = await Promise.all([
                    investigationApi.getPersonOverview(selectedNodeId),
                    investigationApi.getPersonVehicles(selectedNodeId),
                    investigationApi.getParkingHistory(selectedNodeId),
                    investigationApi.getPersonMSISDN(selectedNodeId),
                    investigationApi.getPersonProjects(selectedNodeId),
                    investigationApi.getCalls(selectedNodeId),
                    investigationApi.getPersonRelationships(selectedNodeId),
                    investigationApi.getPersonMissions(selectedNodeId),
                    investigationApi.getPersonIMEI(selectedNodeId),
                    investigationApi.getPersonIMSI(selectedNodeId)
                ]);

                if (overview) {
                    console.log("DEBUG: Person Data Loaded:", overview);
                    setPerson({
                        ...overview,
                        vehicles_list: vehicles || [],
                        parking_history: history || [],
                        phones: msisdn || [],
                        projects: projects || [],
                        missions: missions?.missions || [],
                        calls: calls || [],
                        relationships: relationships || [],
                        imeis: imei || [],
                        imsis: imsi || []
                    });
                }
            } catch (error) {
                console.error("Failed to fetch person details:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [selectedNodeId]);


    // --- Processing Logic (Extracted from investigation/page.tsx) ---

    // 1. Parking History Processing
    const processedParkingHistory = useMemo(() => {
        if (!person?.parking_history) return [];

        let filtered = [...person.parking_history];

        if (parkingPeriod !== 'all') {
            const now = new Date();
            const threshold = new Date();
            if (parkingPeriod === '24h') threshold.setHours(now.getHours() - 24);
            if (parkingPeriod === '7d') threshold.setDate(now.getDate() - 7);
            if (parkingPeriod === '30d') threshold.setDate(now.getDate() - 30);

            filtered = filtered.filter(event => {
                const eventDate = new Date(event.e?.Entry_DateTime || 0);
                return eventDate >= threshold;
            });
        }

        if (parkingSearch.trim()) {
            const query = parkingSearch.toLowerCase();
            filtered = filtered.filter(event => {
                const carparkName = (event.c?.properties?.Name || "").toLowerCase();
                const buildingName = (event.b?.properties?.Building_Name || "").toLowerCase();
                const regNumber = (event.v?.properties?.Registration_Number || "").toLowerCase();
                return carparkName.includes(query) || buildingName.includes(query) || regNumber.includes(query);
            });
        }

        filtered.sort((a, b) => {
            const dateA = new Date(a.e?.Entry_DateTime || 0).getTime();
            const dateB = new Date(b.e?.Entry_DateTime || 0).getTime();
            return parkingSort === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return filtered;
    }, [person?.parking_history, parkingPeriod, parkingSort, parkingSearch]);

    // 2. Communication Logs Processing
    const processedCalls = useMemo(() => {
        if (!person?.calls) return [];

        let filtered = [...person.calls];

        if (commsPeriod !== 'all') {
            const now = new Date();
            const threshold = new Date();
            if (commsPeriod === '24h') threshold.setHours(now.getHours() - 24);
            if (commsPeriod === '7d') threshold.setDate(now.getDate() - 7);
            if (commsPeriod === '30d') threshold.setDate(now.getDate() - 30);

            filtered = filtered.filter(call => {
                const callDate = new Date(call.edge_props?.date_of_call || 0);
                return callDate >= threshold;
            });
        }

        if (commsSearch.trim()) {
            const query = commsSearch.toLowerCase();
            filtered = filtered.filter(call => {
                const contactName = (call.target_props?.properties?.Name || "").toLowerCase();
                const telephone = (call.target_props?.properties?.Telephone || "").toLowerCase();
                return contactName.includes(query) || telephone.includes(query);
            });
        }

        filtered.sort((a, b) => {
            const dateA = new Date(a.edge_props?.date_of_call || 0).getTime();
            const dateB = new Date(b.edge_props?.date_of_call || 0).getTime();
            return commsSort === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return filtered;
    }, [person?.calls, commsPeriod, commsSort, commsSearch]);

    // 3. Relationships Processing
    const processedRelationships = useMemo(() => {
        if (!person?.relationships) return [];

        let filtered = [...person.relationships];
        const seen = new Set();
        filtered = filtered.filter(rel => {
            const targetId = rel.target?.properties?.pg_id || rel.target?.id;
            if (!targetId || seen.has(targetId)) return false;
            seen.add(targetId);
            return true;
        });

        if (relSearch.trim()) {
            const query = relSearch.toLowerCase();
            filtered = filtered.filter(rel => {
                const name = (rel.target?.properties?.Name || "").toLowerCase();
                const type = (rel.rule?.properties?.Remarks || "").toLowerCase();
                const remarks = (rel.bridge?.properties?.remarks || "").toLowerCase();
                return name.includes(query) || type.includes(query) || remarks.includes(query);
            });
        }

        return filtered;
    }, [person?.relationships, relSearch]);

    // 4. Group Projects
    const groupedProjects = useMemo(() => {
        if (!person?.projects) return [];

        return person.projects.map((proj: any) => {
            const projectId = proj.t?.properties?.pg_id;
            const associatedMissions = (person.missions || []).filter((m: any) =>
                String(m.via_project?.project_id) === String(projectId)
            );
            return {
                ...proj,
                associatedMissions
            };
        });
    }, [person?.projects, person?.missions]);

    // 5. Consolidate Phones
    const allPhones = useMemo(() => {
        const list = [];
        const seen = new Set();

        const primary = person?.person?.properties?.Telephone;
        if (primary && primary !== "Unknown" && primary !== "None") {
            list.push({
                number: primary,
                provider: "Primary Line (Registered)",
                isPrimary: true
            });
            seen.add(primary);
        }

        if (person?.phones) {
            person.phones.forEach((p: any) => {
                const num = p.t?.properties?.Number || p.number;
                if (num && !seen.has(num)) {
                    list.push({
                        number: num,
                        provider: p.t?.properties?.Provider || "Supplementary Line",
                        isPrimary: false
                    });
                    seen.add(num);
                }
            });
        }

        return list;
    }, [person?.person?.properties?.Telephone, person?.phones]);


    if (!selectedNodeId) return null;
    if (loading && !person) return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading detailed entity profile...</div>;
    // Show partial data if we have it? No, better wait for full fetch or show what we have.

    return (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 w-full animate-in fade-in duration-500 pb-12">
            {/* Left Sidebar: Profile & Assets */}
            <div className="lg:col-span-1 space-y-6 min-w-0">
                {/* Profile Overview */}
                <Card className="bg-gradient-to-br from-card to-muted border-primary/20">
                    <CardContent className="pt-6">
                        <div className="flex flex-col items-center text-center mb-6">
                            <div className="w-20 h-20 rounded-2xl bg-muted border-2 border-border flex items-center justify-center mb-4 relative">
                                <User size={40} className="text-muted-foreground" />
                                {((person?.risk_score || 0) > 0.6) && (
                                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center border-2 border-card">
                                        <AlertTriangle size={14} className="text-white" />
                                    </div>
                                )}
                            </div>
                            <h3 className="text-xl font-bold text-foreground line-clamp-1">
                                {person?.person?.properties?.Name || person?.name || "Unknown Entity"}
                            </h3>
                            <p className="text-xs text-muted-foreground uppercase tracking-widest px-2 py-0.5 bg-primary/5 rounded-full mt-1">
                                {person?.person?.label || "Person"}
                            </p>
                        </div>

                        <div className="space-y-4">

                            <div className="flex justify-between text-xs border-b border-border/50 pb-1">
                                <span className="text-muted-foreground">Date of Birth</span>
                                <span className="font-medium">{
                                    // 1. Detailed API Data
                                    person?.person?.properties?.date_of_birth ||
                                    person?.person?.properties?.DOB ||
                                    person?.person?.properties?.dob ||
                                    person?.person?.properties?.birthDate ||
                                    person?.person?.properties?.birth_date ||
                                    person?.person?.properties?.dateOfBirth ||
                                    // 2. Graph Node Data (Fallback)
                                    selectedNodeData?.properties?.date_of_birth ||
                                    selectedNodeData?.properties?.DOB ||
                                    selectedNodeData?.properties?.dob ||
                                    selectedNodeData?.properties?.birthDate ||
                                    selectedNodeData?.properties?.birth_date ||
                                    selectedNodeData?.properties?.dateOfBirth ||
                                    "N/A"
                                }</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Passport</span>
                                <span className="font-mono">{person?.person?.properties?.["Passport Number"] || "N/A"}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Vehicles Panel */}
                <Card>
                    <CardHeader className="py-3 px-4 border-b border-border bg-muted/10 flex flex-row items-center justify-between">
                        <h4 className="text-xs font-bold text-foreground flex items-center gap-2">
                            Vehicles & Assets
                        </h4>
                        <div className="text-[10px] font-bold text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                            {person?.vehicles_list?.length || 0}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 max-h-[200px] overflow-y-auto custom-scrollbar">
                        {person?.vehicles_list?.length > 0 ? (
                            <div className="divide-y divide-border">
                                {person.vehicles_list.map((v: any, i: number) => {
                                    const modelId = String(v.t?.properties?.Model || v.v?.properties?.Model || v.properties?.Model || "");
                                    const mapping = dynList.find(d => String(d.properties?.Value || d.id) === modelId);
                                    const modelName = mapping?.properties?.Name || modelId || "Unknown Model";

                                    return (
                                        <div key={i} className="flex items-center gap-3 p-3 hover:bg-muted/20">
                                            <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary text-[10px] font-bold border border-primary/20">V</div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-xs font-bold truncate">{v.t?.properties?.Registration_Number || v.v?.properties?.Registration_Number || "Unknown Reg"}</div>
                                                <div className="text-[10px] text-muted-foreground truncate">{modelName}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-4 text-center text-xs text-muted-foreground italic">No vehicles found.</div>
                        )}
                    </CardContent>
                </Card>

                {/* Mobile Panel */}
                <Card>
                    <CardHeader className="py-3 px-4 border-b border-border bg-muted/10 flex flex-row items-center justify-between">
                        <h4 className="text-xs font-bold text-foreground flex items-center gap-2">
                            Mobile Communication
                        </h4>
                        <div className="text-[10px] font-bold text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                            {allPhones.length}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 max-h-[200px] overflow-y-auto custom-scrollbar">
                        {allPhones.length > 0 ? (
                            <div className="divide-y divide-border">
                                {allPhones.map((phone, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3 hover:bg-muted/20">
                                        <div className={cn("w-8 h-8 rounded flex items-center justify-center border",
                                            phone.isPrimary ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border")}>
                                            <Phone size={14} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className={cn("text-xs font-mono", phone.isPrimary && "font-bold text-primary")}>{phone.number}</div>
                                            <div className="text-[10px] text-muted-foreground truncate">{phone.provider}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-4 text-center text-xs text-muted-foreground italic">No mobile records.</div>
                        )}
                    </CardContent>
                </Card>

                {/* Digital Forensics Panel (Sidebar Placement) */}
                <Card>
                    <CardHeader className="py-3 px-4 border-b border-border bg-muted/10 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-2">
                            <AlertTriangle size={14} className="text-amber-500" />
                            <h4 className="text-xs font-bold text-foreground">Digital Forensics</h4>
                        </div>
                        <div className="text-[10px] font-bold text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                            {(person?.imeis?.length || 0) + (person?.imsis?.length || 0)}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 max-h-[200px] overflow-y-auto custom-scrollbar">
                        {((person?.imeis?.length || 0) + (person?.imsis?.length || 0)) > 0 ? (
                            <div className="divide-y divide-border">
                                {person?.imsis?.map((item: any, i: number) => (
                                    <div key={`imsi-${i}`} className="flex items-center gap-3 p-3 hover:bg-muted/20">
                                        <div className="w-8 h-8 rounded bg-teal-500/10 flex items-center justify-center text-teal-500 text-[10px] font-bold border border-teal-500/20">SIM</div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-mono font-bold truncate text-teal-600 dark:text-teal-400">{item.t?.properties?.Value || item.v?.properties?.Value || "Unknown IMSI"}</div>
                                            <div className="text-[10px] text-muted-foreground truncate">{item.t?.properties?.Provider || "Unknown Provider"}</div>
                                        </div>
                                    </div>
                                ))}
                                {person?.imeis?.map((item: any, i: number) => (
                                    <div key={`imei-${i}`} className="flex items-center gap-3 p-3 hover:bg-muted/20">
                                        <div className="w-8 h-8 rounded bg-purple-500/10 flex items-center justify-center text-purple-500 text-[10px] font-bold border border-purple-500/20">DEV</div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-mono font-bold truncate text-purple-600 dark:text-purple-400">{item.t?.properties?.Value || item.v?.properties?.Value || "Unknown IMEI"}</div>
                                            <div className="text-[10px] text-muted-foreground truncate">{item.t?.properties?.Model || "Unknown Device"}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-4 text-center text-xs text-muted-foreground italic">No forensics data.</div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Right Main Content: Activity & Relationships */}
            <div className="lg:col-span-3 space-y-6 min-w-0">
                {/* Parking History Panel */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10 py-3">
                        <div>
                            <h3 className="text-sm font-semibold text-foreground">Mobility & Parking History</h3>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative w-40">
                                <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    className="w-full bg-background border border-border rounded px-2 pl-6 py-1 text-[10px]"
                                    placeholder="Search logs..."
                                    value={parkingSearch}
                                    onChange={e => setParkingSearch(e.target.value)}
                                />
                            </div>
                            <MapPin size={16} className="text-primary" />
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 max-h-[300px] overflow-y-auto custom-scrollbar">
                        {processedParkingHistory.length > 0 ? (
                            <div className="divide-y divide-border">
                                {processedParkingHistory.map((event: any, i: number) => (
                                    <div key={i} className="p-3 hover:bg-muted/20 text-xs text-foreground/90">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-start gap-3">
                                                <div className="mt-0.5 w-6 h-6 rounded bg-muted flex items-center justify-center border border-border">
                                                    <MapPin size={12} className="text-muted-foreground" />
                                                </div>
                                                <div>
                                                    <div className="font-bold flex items-center gap-2">
                                                        {event.c?.properties?.Name || "Unknown Carpark"}
                                                        <button
                                                            onClick={() => setMapModal({
                                                                isOpen: true,
                                                                location: `${event.c?.properties?.Name || ""} ${event.b?.properties?.Building_Name || ""}`.trim()
                                                            })}
                                                            className="opacity-50 hover:opacity-100 hover:text-primary transition-opacity"
                                                        >
                                                            <ExternalLink size={10} />
                                                        </button>
                                                    </div>
                                                    <div className="text-[10px] text-muted-foreground">{event.b?.properties?.Building_Name || "No Building Info"}</div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-mono">{event.e?.Entry_DateTime}</div>
                                                <div className="text-[10px] text-muted-foreground font-bold">{event.v?.properties?.Registration_Number}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-8 text-center text-xs text-muted-foreground italic">No parking history available.</div>
                        )}
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Operations & Projects */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10 py-3">
                            <h3 className="text-sm font-semibold text-foreground">Operations & Projects</h3>
                            <Briefcase size={16} className="text-primary" />
                        </CardHeader>
                        <CardContent className="p-0 max-h-[300px] overflow-y-auto custom-scrollbar">
                            {groupedProjects.length > 0 ? (
                                <div className="divide-y divide-border">
                                    {groupedProjects.map((proj: any, i: number) => (
                                        <div key={i} className="p-3 hover:bg-muted/20">
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="text-xs font-bold text-foreground">{proj.t?.properties?.Name || "Unnamed Project"}</span>
                                                <Badge variant="outline" className="text-[9px] h-4">{proj.t?.properties?.Status || "Active"}</Badge>
                                            </div>
                                            <p className="text-[10px] text-muted-foreground line-clamp-2 mb-2">{proj.t?.properties?.Brief_Details}</p>

                                            {proj.associatedMissions?.length > 0 && (
                                                <div className="pl-3 border-l-2 border-primary/20 space-y-1 bg-muted/20 p-2 rounded">
                                                    {proj.associatedMissions.map((m: any, idx: number) => (
                                                        <div key={idx} className="text-[10px] flex justify-between">
                                                            <span>{m.mission_name}</span>
                                                            <span className="text-muted-foreground">{m.status}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center text-xs text-muted-foreground italic">No active project assignments.</div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Communication Logs */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10 py-3">
                            <h3 className="text-sm font-semibold text-foreground">Communication Logs</h3>
                            <MessageSquare size={16} className="text-primary" />
                        </CardHeader>
                        <CardContent className="p-0 max-h-[300px] overflow-y-auto custom-scrollbar">
                            {processedCalls.length > 0 ? (
                                <div className="divide-y divide-border">
                                    {processedCalls.map((call: any, i: number) => (
                                        <div key={i} className="p-3 hover:bg-muted/20 flex justify-between items-center text-xs">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center border border-border">
                                                    <Globe size={14} className="text-muted-foreground" />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-foreground">{call.target_props?.properties?.Name || call.target_props?.properties?.Telephone || "External Contact"}</div>
                                                    <div className="text-[10px] text-muted-foreground">{call.edge_props?.date_of_call}</div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-mono font-bold text-foreground">{call.edge_props?.duration_sec}s</div>
                                                <div className={cn("text-[9px] font-bold",
                                                    call.edge_props?.call_direction === 'OG' ? "text-emerald-500" :
                                                        call.edge_props?.call_direction === 'IC' ? "text-blue-500" : "text-amber-500"
                                                )}>{call.edge_props?.call_direction}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center text-xs text-muted-foreground italic">No communication logs found.</div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Relationships */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10 py-3">
                        <h3 className="text-sm font-semibold text-foreground">Social Network & Top Relationships</h3>
                        <Users size={16} className="text-primary" />
                    </CardHeader>
                    <CardContent className="p-4">
                        {processedRelationships.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {processedRelationships.slice(0, 12).map((rel: any, i: number) => (
                                    <div key={i} className="flex items-center gap-3 p-2 rounded border border-border bg-muted/20 text-xs hover:bg-muted/40 transition-colors cursor-pointer group">
                                        <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center border border-border group-hover:border-primary/50 transition-colors">
                                            <User size={14} className="text-muted-foreground group-hover:text-primary" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="font-bold truncate group-hover:text-primary transition-colors text-foreground">{rel.target?.properties?.Name || "Unnamed"}</div>
                                            <div className="text-[10px] text-muted-foreground truncate">{rel.rule?.properties?.Remarks || "Associate"}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-8 text-center text-xs text-muted-foreground italic">No relationships found.</div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Map Modal */}
            {mapModal.isOpen && (
                <Modal
                    isOpen={mapModal.isOpen}
                    onClose={() => setMapModal({ isOpen: false, location: "" })}
                    title={`Location: ${mapModal.location}`}
                >
                    <div className="p-4 flex items-center justify-center min-h-[300px] bg-muted/20">
                        <p className="text-muted-foreground">Map rendering is currently disabled in this preview.</p>
                    </div>
                </Modal>
            )}
        </div>
    );
}
