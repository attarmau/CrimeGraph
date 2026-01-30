"use client";

import { useState, useEffect, useCallback, Suspense, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
    Search,
    Filter,
    User,
    MapPin,
    Phone,
    Calendar,
    AlertTriangle,
    ChevronRight,
    ChevronLeft,
    RefreshCw,
    ExternalLink,
    Smartphone,
    Briefcase,
    Target,
    MessageSquare,
    Globe,
    Users,
    Eye,
    EyeOff,
    SortAsc,
    SortDesc,
    Cpu,
    Sigma,
    Maximize2,
    Minimize2,
    GripVertical,
    Home,
    Info,
    ChevronDown,
    ChevronUp,
    X
} from "lucide-react";
import {
    Card,
    CardHeader,
    CardContent,
    Badge,
    SearchableSelect,
    Modal
} from "@/components/ui";
import { NetworkGraph } from "@/components/NetworkGraph";
import { AdvancedNetworkGraph, NetworkGraphRef } from "@/components/AdvancedNetworkGraph";
import { investigationApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/contexts/SidebarContext";

type NodeVisibility = {
    person: boolean;
    vehicle: boolean;
    place: boolean;
    carpark: boolean;
    building: boolean;
    project: boolean;
    mission: boolean;
    imei: boolean;
    imsi: boolean;
    msisdn: boolean;
    business_entity: boolean;
    mobile_device: boolean;
};

function InvestigationContent() {
    const searchParams = useSearchParams();
    const initialId = searchParams.get("id") || "1";

    const [searchId, setSearchId] = useState(initialId);
    const [person, setPerson] = useState<any>(null);
    const [graphData, setGraphData] = useState<any>({ nodes: [], links: [] });
    const [loading, setLoading] = useState(false);
    const [persons, setPersons] = useState<any[]>([]);
    const [fetchingPersons, setFetchingPersons] = useState(true);
    const [depth, setDepth] = useState(1);
    const [visibleDepth, setVisibleDepth] = useState(1);
    const [minCalls, setMinCalls] = useState(0); // Frequency Filter
    const [seeds, setSeeds] = useState<Set<string>>(new Set()); // Explored Nodes
    const [hiddenNodeIds, setHiddenNodeIds] = useState<Set<string>>(new Set());
    const [contextMenu, setContextMenu] = useState<{ visible: boolean, x: number, y: number, node: any | null }>({ visible: false, x: 0, y: 0, node: null });
    const [selectedNode, setSelectedNode] = useState<any>(null);
    const [mapModal, setMapModal] = useState<{ isOpen: boolean, location: string }>({ isOpen: false, location: "" });
    const [dynList, setDynList] = useState<any[]>([]);
    const [telcos, setTelcos] = useState<any[]>([]);

    // Visibility Toggle State
    const [nodeVisibility, setNodeVisibility] = useState<NodeVisibility>({
        person: true,
        vehicle: true,
        place: true,
        carpark: true,
        building: true,
        project: true,
        mission: true,
        imei: true,
        imsi: true,
        msisdn: true,
        business_entity: true,
        mobile_device: true
    });

    // Sorting and Filtering State
    const [parkingSort, setParkingSort] = useState<'asc' | 'desc'>('desc');
    const [parkingPeriod, setParkingPeriod] = useState<string>('all'); // 'all', '24h', '7d', '30d'
    const [parkingSearch, setParkingSearch] = useState('');

    // Node Configuration State (loaded from Settings API)
    const [nodeConfigs, setNodeConfigs] = useState<Record<string, { color: string; shape: string; size: number }>>({});

    // Load node configurations from API
    useEffect(() => {
        async function loadNodeConfigs() {
            try {
                const configs = await investigationApi.getNodeConfigs();
                if (configs && configs.length > 0) {
                    const configMap: Record<string, { color: string; shape: string; size: number }> = {};
                    configs.forEach((config: any) => {
                        configMap[config.node_type] = {
                            color: config.color,
                            shape: config.shape,
                            size: config.size
                        };
                    });
                    setNodeConfigs(configMap);
                }
            } catch (error) {
                console.error("Failed to load node configs:", error);
            }
        }
        loadNodeConfigs();

        // Listen for config updates from Settings page
        const handleConfigUpdate = (event: CustomEvent) => {
            const updatedConfigs = event.detail;
            const configMap: Record<string, { color: string; shape: string; size: number }> = {};
            Object.entries(updatedConfigs).forEach(([nodeType, config]: [string, any]) => {
                configMap[nodeType] = {
                    color: config.color,
                    shape: config.shape,
                    size: config.size
                };
            });
            setNodeConfigs(configMap);
        };

        window.addEventListener('nodeConfigsUpdated', handleConfigUpdate as EventListener);
        return () => window.removeEventListener('nodeConfigsUpdated', handleConfigUpdate as EventListener);
    }, []);

    const [commsSort, setCommsSort] = useState<'asc' | 'desc'>('desc');
    const [commsPeriod, setCommsPeriod] = useState<string>('all');
    const [commsSearch, setCommsSearch] = useState('');

    const [relSearch, setRelSearch] = useState('');

    // Highlighted vertex type for graph highlighting
    const [highlightedVertexType, setHighlightedVertexType] = useState<string | null>(null);

    // Hovered node state for properties panel
    const [hoveredNode, setHoveredNode] = useState<any>(null);
    const [hoveredLink, setHoveredLink] = useState<any>(null);

    // Graph maximization state (hides investigation sidebar when true)
    const [isGraphMaximized, setIsGraphMaximized] = useState(false);

    // Access sidebar context to collapse/expand navigation sidebar
    const { isCollapsed, toggleSidebar } = useSidebar();

    // Store the sidebar state before maximizing so we can restore it
    const [sidebarStateBeforeMaximize, setSidebarStateBeforeMaximize] = useState(false);

    // Ref for NetworkGraph to access resetZoom function
    const networkGraphRef = useRef<{ resetZoom: () => void }>(null);

    // Graph Control panel collapse state (default: collapsed)
    const [isGraphControlCollapsed, setIsGraphControlCollapsed] = useState(true);

    // Legend position for draggable floating legend when maximized (below page header)
    const [legendPosition, setLegendPosition] = useState({ x: typeof window !== 'undefined' ? window.innerWidth - 430 : 1000, y: 270 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    // Handle maximize toggle - also collapses/expands the navigation sidebar
    const handleMaximizeToggle = () => {
        if (!isGraphMaximized) {
            // Maximizing: save current sidebar state and collapse it
            setSidebarStateBeforeMaximize(isCollapsed);
            if (!isCollapsed) {
                toggleSidebar();
            }
            // Reset legend position below page header
            setLegendPosition({ x: window.innerWidth - 430, y: 270 });
        } else {
            // Minimizing: restore previous sidebar state
            if (!sidebarStateBeforeMaximize && isCollapsed) {
                toggleSidebar();
            }
        }
        setIsGraphMaximized(!isGraphMaximized);
    };

    // Toggle All Visibility
    const areAllNodesVisible = Object.values(nodeVisibility).every(v => v);
    const toggleAllVisibility = () => {
        const nextState = !areAllNodesVisible;
        setNodeVisibility({
            person: nextState,
            vehicle: nextState,
            place: nextState,
            carpark: nextState,
            building: nextState,
            project: nextState,
            mission: nextState,
            imei: nextState,
            imsi: nextState,
            msisdn: nextState,
            business_entity: nextState,
            mobile_device: nextState
        });
    };

    // Handle legend drag start
    const handleLegendDragStart = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        setIsDragging(true);
        setDragOffset({
            x: e.clientX - legendPosition.x,
            y: e.clientY - legendPosition.y
        });
    }, [legendPosition]);

    // Handle legend drag
    useEffect(() => {
        const handleLegendDrag = (e: MouseEvent) => {
            if (isDragging) {
                setLegendPosition({
                    x: e.clientX - dragOffset.x,
                    y: e.clientY - dragOffset.y
                });
            }
        };

        const handleLegendDragEnd = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleLegendDrag);
            window.addEventListener('mouseup', handleLegendDragEnd);
            return () => {
                window.removeEventListener('mousemove', handleLegendDrag);
                window.removeEventListener('mouseup', handleLegendDragEnd);
            };
        }
    }, [isDragging, dragOffset]);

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

        const fetchDynList = async () => {
            try {
                const data = await investigationApi.getDynList();
                if (data) setDynList(data);
            } catch (e) {
                console.error("Failed to fetch Dyn List", e);
            }
        };
        fetchDynList();

        const fetchTelcos = async () => {
            try {
                const data = await investigationApi.getTelcos();
                if (data) setTelcos(data);
            } catch (e) {
                console.error("Failed to fetch Telcos", e);
            }
        };
        fetchTelcos();
    }, []);

    // Custom Node Styles State
    const [customNodeStyles, setCustomNodeStyles] = useState<Record<string, { color?: string; shape?: string }>>({});

    const handleStyleUpdate = (nodeId: string, style: { color?: string; shape?: string }) => {
        setCustomNodeStyles(prev => ({
            ...prev,
            [nodeId]: { ...(prev[nodeId] || {}), ...style }
        }));
    };

    const handleStyleReset = (nodeId: string) => {
        setCustomNodeStyles(prev => {
            const next = { ...prev };
            delete next[nodeId];
            return next;
        });
    };

    const performSearch = useCallback(async (id: string = searchId) => {
        setLoading(true);
        // Clear hover states when a new search starts to prevent stale data
        setHoveredNode(null);
        setHoveredLink(null);
        try {
            // First check if person exists before doing deep graph or relationship searches
            const overview = await investigationApi.getPersonOverview(id);

            if (!overview) {
                console.warn("No overview found for ID:", id);
                // Do not clear the state; stay on the previous UI state as per user request
                setLoading(false);
                return;
            }

            // Person found, proceed with fetching detailed data
            const [network, vehicles, history, msisdn, projects, calls, relationships, missions, imei, imsi] = await Promise.all([
                investigationApi.getNetworkGraph(id, depth),
                investigationApi.getPersonVehicles(id),
                investigationApi.getParkingHistory(id),
                investigationApi.getPersonMSISDN(id),
                investigationApi.getPersonProjects(id),
                investigationApi.getCalls(id),
                investigationApi.getPersonRelationships(id),
                investigationApi.getPersonMissions(id),
                investigationApi.getPersonIMEI(id),
                investigationApi.getPersonIMSI(id)
            ]);

            console.log("Fetched Overview:", overview);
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

            const nodesArr = network?.nodes || network?.vertices;
            const linksArr = network?.links || network?.edges;

            if (nodesArr && Array.isArray(nodesArr)) {
                // Deduplication Helper
                const uniqueNodes = new Map<string, any>();
                const uniqueLinks = new Map<string, any>();

                const processNodes = (nodes: any[]) => {
                    nodes.forEach(n => {
                        const id = String(n.id || n.pg_id);
                        if (!uniqueNodes.has(id)) {
                            uniqueNodes.set(id, {
                                id: id,
                                name: n.name || n.properties?.Name || n.properties?.name || n.properties?.Telephone || n.properties?.reg_number || `ID: ${id}`,
                                label: n.label,
                                val: n.properties?.risk_score || 0,
                                properties: n.properties || {}
                            });
                        }
                    });
                };

                const processLinks = (links: any[]) => {
                    links.forEach(l => {
                        const id = String(l.id || `${l.source}-${l.target}`);
                        if (!uniqueLinks.has(id)) {
                            uniqueLinks.set(id, {
                                id: id,
                                source: String(l.source),
                                target: String(l.target),
                                type: l.type || l.label || "RELATIONSHIP",
                                properties: l.properties || {}
                            });
                        }
                    });
                }

                if (nodesArr) processNodes(nodesArr);
                if (linksArr) processLinks(linksArr);

                setGraphData({
                    nodes: Array.from(uniqueNodes.values()),
                    links: Array.from(uniqueLinks.values())
                });
            } else {
                // Clear graph if network fetch fails
                setGraphData({ nodes: [], links: [] });
            }
        } catch (e) {
            console.error("Investigation Search Error:", e);
            // Stay at previous UI state on error
        } finally {
            setLoading(false);
        }
    }, [searchId, depth]);

    useEffect(() => {
        performSearch();
    }, [performSearch]);

    const handleNodeClick = (node: any) => {
        setSearchId(node.id);
        performSearch(node.id);
    };

    // --- Discovery Analysis Handlers ---

    const handleExpand = async (node: any) => {
        if (!node || !node.id) return;
        setLoading(true);
        try {
            // Fetch 1-hop neighbors
            const data = await investigationApi.getEntityNetworkGraph(node.id, "", 1);
            if (data && data.vertices) {
                // Add to seeds (Explored)
                setSeeds(prev => {
                    const next = new Set(prev);
                    next.add(node.id);
                    return next;
                });

                setGraphData((prev: any) => {
                    // Deduplication Logic
                    const nodeMap = new Map<string, any>();
                    const linkMap = new Map<string, any>();

                    // 1. Add Existing
                    if (prev.nodes) prev.nodes.forEach((n: any) => nodeMap.set(String(n.id), n));
                    if (prev.links) prev.links.forEach((l: any) => linkMap.set(String(l.id), l));

                    // 2. Mark Epander as Expanded
                    const expander = nodeMap.get(String(node.id));
                    if (expander) {
                        nodeMap.set(String(node.id), { ...expander, expanded: true });
                    }

                    // 3. Add New Nodes (Merge strategy: keep existing if present to preserve state, or overwrite? user wants dedupe)
                    // We keep existing to preserve position/state.
                    const vertices = Array.isArray(data.vertices) ? data.vertices : [];
                    vertices.forEach((v: any) => {
                        const id = String(v.id);
                        if (!nodeMap.has(id)) {
                            nodeMap.set(id, {
                                id: id,
                                name: v.properties?.Name || v.properties?.name || v.properties?.Telephone || v.id,
                                label: v.label,
                                val: v.properties?.risk_score || 0,
                                properties: v.properties || {},
                            });
                        }
                    });

                    // 4. Add New Links
                    const edges = Array.isArray(data.edges) ? data.edges : [];
                    edges.forEach((e: any) => {
                        const id = `${e.source}-${e.target}-${e.label}`;
                        if (!linkMap.has(id)) {
                            linkMap.set(id, {
                                id: id,
                                source: String(e.source),
                                target: String(e.target),
                                type: e.label,
                                properties: e.properties
                            });
                        }
                    });

                    return {
                        nodes: Array.from(nodeMap.values()),
                        links: Array.from(linkMap.values())
                    };
                });

            }
        } catch (e) {
            console.error("Expand Error:", e);
        } finally {
            setLoading(false);
        }
    };

    const handlePivot = (node: any) => {
        if (!node || !node.id) return;
        // Set new search ID and trigger search, which acts as a pivot (resets graph)
        setSearchId(node.id);
        performSearch(node.id);
    };

    const handleHide = (node: any) => {
        setHiddenNodeIds(prev => {
            const next = new Set(prev);
            next.add(node.id);
            return next;
        });
    };

    // Filter Logic for Graph (Visibility Toggles)
    const filteredGraphData = useMemo(() => {
        const visibleNodes = graphData.nodes.filter((n: any) => {
            const label = n.label?.toLowerCase();
            if (label === 'person') return nodeVisibility.person;
            if (label === 'vehicle') return nodeVisibility.vehicle;
            if (label === 'place') return nodeVisibility.place;
            if (label === 'carpark') return nodeVisibility.carpark;
            if (label === 'building') return nodeVisibility.building;
            if (label === 'project') return nodeVisibility.project;
            if (label === 'mission') return nodeVisibility.mission;
            if (label === 'imei') return nodeVisibility.imei;
            if (label === 'imsi') return nodeVisibility.imsi;
            if (label === 'msisdn') return nodeVisibility.msisdn;
            if (label === 'business_entity') return nodeVisibility.business_entity;
            if (label === 'mobile_device') return nodeVisibility.mobile_device;
            return true;
        });

        const visibleNodeIds = new Set(visibleNodes.map((n: any) => n.id));
        const visibleLinks = graphData.links.filter((l: any) =>
            visibleNodeIds.has(l.source) && visibleNodeIds.has(l.target)
        );

        return { nodes: visibleNodes, links: visibleLinks };
    }, [graphData, nodeVisibility]);

    // Active Graph Data (Filtered + Hidden Nodes)
    const activeGraphData = useMemo(() => {
        return {
            nodes: filteredGraphData.nodes.filter((n: any) => !hiddenNodeIds.has(n.id)),
            links: filteredGraphData.links.filter((l: any) => !hiddenNodeIds.has(l.source) && !hiddenNodeIds.has(l.target))
        };
    }, [filteredGraphData, hiddenNodeIds]);


    // Calculate counts for each vertex type
    const vertexCounts = useMemo(() => {
        const counts: Record<string, number> = {
            person: 0,
            vehicle: 0,
            place: 0,
            carpark: 0,
            building: 0,
            project: 0,
            mission: 0,
            imei: 0,
            imsi: 0,
            msisdn: 0,
            business_entity: 0,
            mobile_device: 0
        };

        graphData.nodes.forEach((n: any) => {
            const label = n.label?.toLowerCase();
            if (label === 'person') counts.person++;
            else if (label === 'vehicle') counts.vehicle++;
            else if (label === 'place') counts.place++;
            else if (label === 'carpark') counts.carpark++;
            else if (label === 'building') counts.building++;
            else if (label === 'project') counts.project++;
            else if (label === 'mission') counts.mission++;
            else if (label === 'imei') counts.imei++;
            else if (label === 'imsi') counts.imsi++;
            else if (label === 'msisdn' || label === 'mobile_number') counts.msisdn++;
            else if (label === 'business_entity') counts.business_entity++;
            else if (label === 'mobile_device') counts.mobile_device++;
        });

        return counts;
    }, [graphData]);

    // Calculate highlighted nodes based on selected vertex type
    const highlightedNodeIds = useMemo(() => {
        if (!highlightedVertexType) return undefined;

        const nodeIds = new Set<string>();
        graphData.nodes.forEach((n: any) => {
            const label = n.label?.toLowerCase();
            if (label === highlightedVertexType.toLowerCase() ||
                (highlightedVertexType === 'msisdn' && (label === 'msisdn' || label === 'mobile_number'))) {
                nodeIds.add(n.id);
            }
        });

        return nodeIds.size > 0 ? nodeIds : undefined;
    }, [graphData, highlightedVertexType]);

    // Filter and Sort Logic for Parking History
    const processedParkingHistory = useMemo(() => {
        if (!person?.parking_history) return [];

        let filtered = [...person.parking_history];

        // Period Filtering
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

        // Text Search Filtering
        if (parkingSearch.trim()) {
            const query = parkingSearch.toLowerCase();
            filtered = filtered.filter(event => {
                const carparkName = (event.c?.properties?.Name || "").toLowerCase();
                const buildingName = (event.b?.properties?.Building_Name || "").toLowerCase();
                const regNumber = (event.v?.properties?.Registration_Number || "").toLowerCase();
                return carparkName.includes(query) || buildingName.includes(query) || regNumber.includes(query);
            });
        }

        // Sorting
        filtered.sort((a, b) => {
            const dateA = new Date(a.e?.Entry_DateTime || 0).getTime();
            const dateB = new Date(b.e?.Entry_DateTime || 0).getTime();
            return parkingSort === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return filtered;
    }, [person?.parking_history, parkingPeriod, parkingSort, parkingSearch]);

    // Filter and Sort Logic for Communication Logs
    const processedCalls = useMemo(() => {
        if (!person?.calls) return [];

        let filtered = [...person.calls];

        // Period Filtering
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

        // Text Search Filtering
        if (commsSearch.trim()) {
            const query = commsSearch.toLowerCase();
            filtered = filtered.filter(call => {
                const contactName = (call.target_props?.properties?.Name || "").toLowerCase();
                const telephone = (call.target_props?.properties?.Telephone || "").toLowerCase();
                return contactName.includes(query) || telephone.includes(query);
            });
        }

        // Sorting
        filtered.sort((a, b) => {
            const dateA = new Date(a.edge_props?.date_of_call || 0).getTime();
            const dateB = new Date(b.edge_props?.date_of_call || 0).getTime();
            return commsSort === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return filtered;
    }, [person?.calls, commsPeriod, commsSort, commsSearch]);

    // Filter Logic for Social Relationships
    const processedRelationships = useMemo(() => {
        if (!person?.relationships) return [];

        let filtered = [...person.relationships];

        // Deduplicate targets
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

    // Group Missions by Project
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

    // Consolidate mobile records (Primary Telephone + MSISDNs)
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

    // Consolidate Technical IDs (IMEI, IMSI)
    const technicalIdentifiers = useMemo(() => {
        const imeis = new Set();
        const imsis = new Set();

        // 1. From Person Properties
        if (person?.person?.properties?.IMEI) imeis.add(person.person.properties.IMEI);
        if (person?.person?.properties?.IMSI) imsis.add(person.person.properties.IMSI);

        // 2. From Dedicated APIs
        if (person?.imeis) {
            person.imeis.forEach((i: any) => {
                const val = i.t?.properties?.IMEI || i.t?.properties?.imei || i.imei;
                if (val && val !== "None") imeis.add(val);
            });
        }
        if (person?.imsis) {
            person.imsis.forEach((i: any) => {
                const val = i.t?.properties?.IMSI || i.t?.properties?.imsi || i.imsi;
                if (val && val !== "None") {
                    // Store as string if no telco info, or object if we have it.
                    // Let's store objects in a Map keyed by IMSI
                    imsis.add({
                        imsi: val,
                        telcoId: i.t?.properties?.Telco_ID,
                        // Capture the full telco object from the new backend response (if present)
                        telcoName: i.telco?.properties?.Name
                    });
                }
            });
        }

        // Convert the IMSI set (which might contain strings from person properties or objects from API)
        const processedImsis = Array.from(imsis).map(item => {
            if (typeof item === 'string') return { imsi: item, telcoId: null, telcoName: null };
            return item;
        });
        // Deduplicate by IMSI string
        const uniqueImsis = Array.from(new Map(processedImsis.map((item: any) => [item.imsi, item])).values());

        return {
            imeis: Array.from(imeis) as string[],
            imsis: uniqueImsis
        };
    }, [person?.person?.properties, person?.imeis, person?.imsis]);

    return (
        <div className="h-full flex flex-col gap-6 animate-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground mb-1">Target Investigation</h1>
                    <p className="text-muted-foreground text-sm">Analyze entity relationships, behavior patterns, and network structural risks.</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="w-80">
                        <SearchableSelect
                            label=""
                            placeholder={fetchingPersons ? "Loading entities..." : "Select entity to investigate..."}
                            options={persons.map(p => ({
                                id: p.properties?.pg_id || p.id,
                                name: p.properties?.Name || "Unnamed"
                            }))}
                            value={searchId}
                            onChange={(val) => {
                                setSearchId(val);
                                performSearch(val);
                            }}
                            disabled={fetchingPersons}
                        />
                    </div>
                </div>
            </div>

            <div className={cn("flex-1 grid grid-cols-1 gap-6 min-h-0 transition-all duration-300",
                !isGraphMaximized ? "lg:grid-cols-4" : "lg:grid-cols-1")}>
                {!isGraphMaximized && (
                    <aside className="lg:col-span-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                        <Card className="bg-gradient-to-br from-card to-muted border-primary/20">
                            <CardContent className="pt-6">
                                <div className="flex flex-col items-center text-center mb-6">
                                    <div className="w-20 h-20 rounded-2xl bg-muted border-2 border-border flex items-center justify-center mb-4 relative">
                                        <User size={40} className="text-muted-foreground" />
                                        {person?.risk_score > 0.6 && (
                                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center border-2 border-card">
                                                <AlertTriangle size={14} className="text-white" />
                                            </div>
                                        )}
                                    </div>
                                    <h3 className="text-xl font-bold text-foreground line-clamp-1">
                                        {person?.person?.properties?.Name || person?.name || (loading ? "Initializing..." : "Entity Not Found")}
                                    </h3>
                                    <p className="text-xs text-muted-foreground uppercase tracking-widest px-2 py-0.5 bg-primary/5 rounded-full mt-1">
                                        ID: {person?.person?.properties?.pg_id || person?.pg_id || (loading ? "..." : "Unknown")}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 text-sm">
                                        <Phone size={16} className="text-primary" />
                                        <span className="text-muted-foreground w-20">Tel:</span>
                                        <span className="text-foreground font-medium ml-auto truncate">
                                            {person?.person?.properties?.Telephone || person?.telephone || "Unknown"}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-2 text-sm justify-center">
                                        <Badge variant="info" className="text-[10px] h-5">
                                            {person?.person?.properties?.Nationality || "Unknown"}
                                        </Badge>
                                        <Badge variant="info" className="text-[10px] h-5">
                                            {person?.person?.properties?.Gender || person?.gender || "Unknown"}
                                        </Badge>
                                        <Badge variant="info" className="text-[10px] h-5">
                                            {person?.person?.properties?.Race || "Unknown"}
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 pt-2 border-t border-border">
                                        <div className="flex justify-between text-[11px]">
                                            <span className="text-muted-foreground uppercase tracking-wider">Passport</span>
                                            <span className="text-foreground font-mono">{person?.person?.properties?.["Passport Number"] || "N/A"}</span>
                                        </div>
                                        <div className="flex justify-between text-[11px]">
                                            <span className="text-muted-foreground uppercase tracking-wider">National ID</span>
                                            <span className="text-foreground font-mono">{person?.person?.properties?.["ID No"] || "N/A"}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-8 pt-6 border-t border-border">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Risk Score</span>
                                        <span className="text-sm font-bold text-red-500">{(person?.risk_score * 100 || 82).toFixed(1)}%</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-amber-500 to-red-600 rounded-full"
                                            style={{ width: `${person?.risk_score * 100 || 82}%` }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <button
                                        onClick={async () => {
                                            const currentStatus = !!person?.person?.properties?.is_suspect;
                                            const newStatus = !currentStatus;
                                            const id = person?.person?.properties?.pg_id || person?.pg_id;

                                            console.log("Button Clicked. ID:", id, "New Status:", newStatus);

                                            if (id) {
                                                try {
                                                    console.log("Calling API...is_suspect=" + newStatus);

                                                    // Optimistic Update
                                                    setPerson((prev: any) => ({
                                                        ...prev,
                                                        person: {
                                                            ...prev.person,
                                                            properties: {
                                                                ...prev.person.properties,
                                                                is_suspect: newStatus
                                                            }
                                                        }
                                                    }));

                                                    let result = await investigationApi.updatePersonProperty(id, 'is_suspect', newStatus);
                                                    console.log("API Result:", result);

                                                    // Refresh page data
                                                    performSearch(id);
                                                    // Trigger refresh of Activity Logs
                                                    window.dispatchEvent(new Event("refreshActivityLogs"));
                                                } catch (e) {
                                                    console.error("Failed to update suspect status", e);
                                                    // Revert optimistic update on error
                                                    setPerson((prev: any) => ({
                                                        ...prev,
                                                        person: {
                                                            ...prev.person,
                                                            properties: {
                                                                ...prev.person.properties,
                                                                is_suspect: currentStatus
                                                            }
                                                        }
                                                    }));
                                                }
                                            } else {
                                                console.warn("No ID found for person, cannot update property.");
                                            }
                                        }}
                                        className={cn(
                                            "w-full py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all border",
                                            person?.person?.properties?.is_suspect
                                                ? "bg-red-500/10 text-red-500 border-red-500/30 hover:bg-red-500/20"
                                                : "bg-primary/10 text-primary border-primary/30 hover:bg-primary/20"
                                        )}
                                    >
                                        {person?.person?.properties?.is_suspect ? "Unmark as Suspect" : "Mark as Suspect"}
                                    </button>
                                </div>

                                <div className="mt-6 space-y-3">
                                    <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-center">Graph Intelligence</h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="bg-muted/30 rounded-lg p-2 border border-border">
                                            <div className="text-[10px] text-muted-foreground leading-none mb-1 text-center">Comm</div>
                                            <div className="text-sm font-bold text-primary text-center">{person?.person?.properties?.centrality_comm || 0}</div>
                                        </div>
                                        <div className="bg-muted/30 rounded-lg p-2 border border-border">
                                            <div className="text-[10px] text-muted-foreground leading-none mb-1 text-center">Social</div>
                                            <div className="text-sm font-bold text-emerald-500 text-center">{person?.person?.properties?.centrality_social || 0}</div>
                                        </div>
                                        <div className="bg-muted/30 rounded-lg p-2 border border-border">
                                            <div className="text-[10px] text-muted-foreground leading-none mb-1 text-center">Activity</div>
                                            <div className="text-sm font-bold text-amber-500 text-center">{person?.person?.properties?.centrality_activity || 0}</div>
                                        </div>
                                        <div className="bg-muted/30 rounded-lg p-2 border border-border">
                                            <div className="text-[10px] text-muted-foreground leading-none mb-1 text-center">Cluster</div>
                                            <div className="text-sm font-bold text-rose-500 text-center">
                                                {Number(person?.person?.properties?.clustering_coeff || 0).toFixed(2)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 px-1">
                                Vehicles & Assets <ChevronRight size={14} />
                            </h4>
                            {person?.vehicles_list?.length > 0 ? (
                                person.vehicles_list.map((v: any, i: number) => {
                                    // Backend optimization: 'model' and 'make' keys now contain the resolved string names
                                    const backendModel = v.model;
                                    const backendMake = v.make;

                                    // Fallback: Client-side DynList lookup
                                    const modelId = String(v.t?.properties?.Model || v.v?.properties?.Model || v.properties?.Model || "");
                                    const mapping = dynList.find(d => String(d.properties?.Value || d.id) === modelId);
                                    const fallbackModel = mapping?.properties?.Name || modelId;

                                    const displayModel = backendModel || fallbackModel || "Unknown Model";
                                    const registration = v.t?.properties?.Registration_Number || v.v?.properties?.Registration_Number || v.registration || "Unknown Plate";
                                    const year = v.t?.properties?.Year_Made || v.v?.properties?.Year_Made || "N/A";

                                    return (
                                        <div key={i} className="flex items-center gap-3 p-3 glass-dark rounded-xl border border-border hover:bg-muted/50 transition-colors group">
                                            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground group-hover:text-primary transition-colors border border-border">V{i + 1}</div>
                                            <div className="flex-1">
                                                <div className="text-xs font-bold text-foreground">
                                                    {registration}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    {backendMake ? `${backendMake} ` : ''}{displayModel} • {year}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })
                            ) : (
                                <div className="text-[10px] text-muted-foreground italic px-2 py-4 bg-muted/20 rounded-xl text-center border border-dashed border-border">
                                    No registered vehicles found.
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 px-1">
                                Mobile Communication <ChevronRight size={14} />
                            </h4>
                            {allPhones.length > 0 ? (
                                allPhones.map((p, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3 glass-dark rounded-xl border border-border hover:bg-muted/50 transition-colors group">
                                        <div className={cn("w-8 h-8 rounded-lg bg-muted flex items-center justify-center border border-border transition-colors",
                                            p.isPrimary ? "text-primary border-primary/30" : "text-muted-foreground group-hover:text-primary")}>
                                            <Smartphone size={16} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-xs font-bold text-foreground">{p.number}</div>
                                            <div className="text-[10px] text-muted-foreground">{p.provider}</div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-[10px] text-muted-foreground italic px-2 py-4 bg-muted/20 rounded-xl text-center border border-dashed border-border">
                                    No mobile records discovered.
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 px-1">
                                Digital Forensics & Hardware <ChevronRight size={14} />
                            </h4>
                            <div className="space-y-2">
                                {technicalIdentifiers.imeis.map((imei, i) => (
                                    <div key={`imei-${i}`} className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl border border-border">
                                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-rose-500 border border-border">
                                            <Cpu size={16} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">IMEI (Hardware ID)</div>
                                            <div className="text-xs font-mono font-bold text-foreground">{imei}</div>
                                        </div>
                                    </div>
                                ))}
                                {technicalIdentifiers.imsis.map((val, i) => {
                                    const imsi = typeof val === 'string' ? val : (val as any).imsi;
                                    // Use the pre-joined telco name if available (backend optimization),
                                    // otherwise fall back to the client-side lookup (or null).
                                    const backendTelcoName = typeof val === 'object' && (val as any).telcoName ? (val as any).telcoName : null;

                                    // Client-side fallback (if backend join wasn't present, though it is now)
                                    const relatedTelcoId = typeof val === 'object' ? (val as any).telcoId : null;
                                    const lookupTelco = relatedTelcoId ? telcos.find(t => String(t.properties?.pg_id) === String(relatedTelcoId)) : null;
                                    const displayTelcoName = backendTelcoName || lookupTelco?.properties?.Name;

                                    return (
                                        <div key={`imsi-${i}`} className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl border border-border">
                                            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-blue-500 border border-border">
                                                <Sigma size={16} />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                                                    IMSI (SIM ID) {displayTelcoName && <span className="text-primary">• {displayTelcoName}</span>}
                                                </div>
                                                <div className="text-xs font-mono font-bold text-foreground">{imsi}</div>
                                            </div>
                                        </div>
                                    )
                                })}

                                {/* NEW: MSISDN Subscriptions */}
                                {person?.phones?.map((p: any, i: number) => {
                                    const country = p.t?.properties?.Sub_Country;
                                    const startDate = p.e?.StartDate;
                                    // Only show here if it doesn't look like a standard phone number (which goes in Mobile Comm)
                                    // or if we want to show the subscription details explicitly.
                                    // The user asked specifically about placing this data.
                                    return (
                                        <div key={`sub-${i}`} className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl border border-border">
                                            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-emerald-500 border border-border">
                                                <Globe size={16} />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                                                    Subscription {country ? `(${country})` : ''}
                                                </div>
                                                <div className="text-xs font-mono font-bold text-foreground">
                                                    Since: {startDate || "Unknown"}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}

                                {technicalIdentifiers.imeis.length === 0 && technicalIdentifiers.imsis.length === 0 && (!person?.phones || person.phones.length === 0) && (
                                    <div className="text-[10px] text-muted-foreground italic px-2 py-4 bg-muted/20 rounded-xl text-center border border-dashed border-border">
                                        No hardware or subscription identifiers detected.
                                    </div>
                                )}
                            </div>
                        </div>
                    </aside>
                )}

                <section className={cn("flex flex-col gap-6",
                    !isGraphMaximized ? "lg:col-span-3" : "lg:col-span-1")}>
                    <Card className="flex-1 flex flex-col min-h-[500px]">
                        <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-border bg-muted/10">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2 flex-wrap">
                                    {[1, 2, 3, 4, 5].map((d) => (
                                        <button
                                            key={d}
                                            className={cn("px-3 py-1 text-[10px] uppercase font-bold tracking-widest rounded-full border transition-all",
                                                depth === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-muted")}
                                            onClick={() => setDepth(d)}
                                        >
                                            {d === 1 ? '1st' : d === 2 ? '2nd' : d === 3 ? '3rd' : d + 'th'} Degree
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant="info">{loading ? '...' : filteredGraphData.nodes.length} Nodes</Badge>
                                <Badge variant="default">{loading ? '...' : filteredGraphData.links.length} Edges</Badge>
                                <div className="w-px h-4 bg-border mx-2"></div>
                                <button
                                    onClick={handleMaximizeToggle}
                                    className="p-2 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                    title={isGraphMaximized ? "Restore view" : "Maximize graph"}
                                >
                                    {isGraphMaximized ? (
                                        <Minimize2 size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                    ) : (
                                        <Maximize2 size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                    )}
                                </button>
                                <div className="flex items-center gap-2 mr-4 border-l border-border pl-4">
                                    <span className="text-[10px] uppercase font-bold text-muted-foreground w-12">Focus: {visibleDepth}</span>
                                    <input
                                        type="range"
                                        min="1" max="3" step="1"
                                        value={visibleDepth}
                                        onChange={(e) => setVisibleDepth(Number(e.target.value))}
                                        className="w-20 h-1 bg-muted rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                                    />
                                </div>

                                <div className="flex items-center gap-2 mr-4 border-l border-border pl-4">
                                    <span className="text-[10px] uppercase font-bold text-muted-foreground w-20">Min. Calls: {minCalls === 0 ? 'All' : minCalls + '+'}</span>
                                    <input
                                        type="range"
                                        min="0" max="10" step="1"
                                        value={minCalls}
                                        onChange={(e) => setMinCalls(Number(e.target.value))}
                                        className="w-20 h-1 bg-muted rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                                        title="Filter by connection frequency"
                                    />
                                </div>
                                <Filter size={16} className="text-muted-foreground cursor-pointer hover:text-foreground" />
                            </div>
                        </CardHeader>

                        <CardContent className="flex-1 p-0 relative">

                            <AdvancedNetworkGraph
                                ref={networkGraphRef}
                                data={activeGraphData}
                                onNodeClick={(node) => {
                                    if (!node) {
                                        setSelectedNode(null);
                                        return;
                                    }
                                    handleNodeClick(node);
                                    setSelectedNode(node); // Track for highlighting
                                }}
                                onNodeHover={setHoveredNode}
                                onPivot={handlePivot}
                                onNodeExpand={handleExpand}
                                onNodeCollapse={handleHide}
                                nodeConfigs={nodeConfigs}
                                customNodeStyles={customNodeStyles}
                                selectedNodeId={selectedNode ? selectedNode.id : null}
                                highlightDepth={visibleDepth}
                                minCalls={minCalls}
                                seeds={seeds}
                                onNodeContextMenu={(e, node) => {
                                    e.preventDefault();
                                    // Use clientX/Y for viewport-relative coords suitable for fixed positioning
                                    setContextMenu({
                                        visible: true,
                                        x: e.clientX + 5, // Slight offset
                                        y: e.clientY + 5,
                                        node
                                    });
                                }}
                            />

                            {/* Context Menu */}
                            {contextMenu.visible && contextMenu.node && (
                                <>
                                    {/* Overlay to close menu on outside click */}
                                    <div
                                        className="fixed inset-0 z-40 bg-transparent"
                                        onClick={() => setContextMenu({ ...contextMenu, visible: false })}
                                        onContextMenu={(e) => { e.preventDefault(); setContextMenu({ ...contextMenu, visible: false }); }}
                                    />
                                    <div
                                        className="fixed z-50 bg-popover text-popover-foreground border rounded-md shadow-md p-1 min-w-[180px]"
                                        ref={(el) => {
                                            if (el) {
                                                // Viewport Boundary Awareness
                                                const rect = el.getBoundingClientRect();
                                                const viewportWidth = window.innerWidth;
                                                const viewportHeight = window.innerHeight;

                                                let top = contextMenu.y;
                                                let left = contextMenu.x;

                                                // Right edge check
                                                if (left + rect.width > viewportWidth) {
                                                    left = contextMenu.x - rect.width - 5;
                                                }
                                                // Bottom edge check
                                                if (top + rect.height > viewportHeight) {
                                                    top = contextMenu.y - rect.height - 5;
                                                }

                                                el.style.top = `${top}px`;
                                                el.style.left = `${left}px`;
                                            }
                                        }}
                                        style={{ top: contextMenu.y, left: contextMenu.x, visibility: 'visible' }} // Initial pos, corrected by ref ref low
                                    >
                                        <div className="text-xs font-semibold px-2 py-1.5 border-b mb-1 opacity-50">
                                            {contextMenu.node.type || 'Entity'} actions
                                        </div>

                                        {/* Styling Controls */}
                                        <div className="px-2 py-2 border-b mb-1">
                                            <div className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Flagging</div>
                                            <div className="flex gap-1 mb-2">
                                                {['red', 'blue', 'green', 'yellow', 'purple'].map(color => (
                                                    <div
                                                        key={color}
                                                        className={`w-4 h-4 rounded-full cursor-pointer hover:scale-110 transition-transform bg-${color}-500 border border-white/20`}
                                                        style={{ backgroundColor: color === 'red' ? '#ef4444' : color === 'blue' ? '#3b82f6' : color === 'green' ? '#22c55e' : color === 'yellow' ? '#eab308' : '#a855f7' }}
                                                        onClick={() => {
                                                            if (contextMenu.node) handleStyleUpdate(contextMenu.node.id, { color });
                                                        }}
                                                    />
                                                ))}
                                            </div>
                                            <div className="flex gap-2">
                                                {['circle', 'square', 'hexagon'].map(shape => (
                                                    <div
                                                        key={shape}
                                                        className="w-4 h-4 border border-muted-foreground/50 flex items-center justify-center cursor-pointer hover:bg-muted"
                                                        title={shape}
                                                        onClick={() => {
                                                            if (contextMenu.node) handleStyleUpdate(contextMenu.node.id, { shape });
                                                        }}
                                                    >
                                                        <div className={`w-2 h-2 bg-foreground ${shape === 'circle' ? 'rounded-full' : shape === 'square' ? 'rounded-sm' : 'rotate-45'}`} />
                                                    </div>
                                                ))}
                                                <div
                                                    className="w-4 h-4 flex items-center justify-center cursor-pointer hover:text-red-500"
                                                    title="Reset Style"
                                                    onClick={() => {
                                                        if (contextMenu.node) handleStyleReset(contextMenu.node.id);
                                                    }}
                                                >
                                                    <X size={10} />
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            className="w-full text-left px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground rounded-sm flex items-center gap-2 cursor-pointer transition-colors"
                                            onClick={() => {
                                                if (contextMenu.node) {
                                                    handleExpand(contextMenu.node);
                                                }
                                                setContextMenu({ ...contextMenu, visible: false });
                                            }}
                                        >
                                            <Maximize2 size={14} /> Expand Connections
                                        </button>
                                        <button
                                            className="w-full text-left px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground rounded-sm flex items-center gap-2 cursor-pointer transition-colors"
                                            onClick={() => {
                                                if (contextMenu.node) {
                                                    setSelectedNode(contextMenu.node); // "Set as Investigation Root"
                                                }
                                                setContextMenu({ ...contextMenu, visible: false });
                                            }}
                                        >
                                            <Filter size={14} /> Set as Investigation Root
                                        </button>
                                        <button
                                            className="w-full text-left px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground rounded-sm flex items-center gap-2 cursor-pointer transition-colors"
                                            onClick={() => {
                                                setSelectedNode(null);
                                                setMinCalls(0); // "Clear All Filters"
                                                setContextMenu({ ...contextMenu, visible: false });
                                            }}
                                        >
                                            <X size={14} /> Clear All Filters
                                        </button>
                                    </div>
                                </>
                            )}

                            {/* Click-away listener to close context menu */}
                            {contextMenu.visible && (
                                <div
                                    className="fixed inset-0 z-40 bg-transparent"
                                    onClick={() => setContextMenu({ ...contextMenu, visible: false })}
                                    onContextMenu={(e) => { e.preventDefault(); setContextMenu({ ...contextMenu, visible: false }); }}
                                />
                            )}

                            {/* Node Properties Hover Panel */}
                            {hoveredNode && (() => {
                                const getLabelColor = (label: string) => {
                                    const l = label?.toLowerCase();
                                    switch (l) {
                                        case 'person': return { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-500/80', dot: 'bg-blue-500', glassBorder: 'border-blue-500/30', accent: 'bg-blue-500/40' };
                                        case 'vehicle': return { bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-500/80', dot: 'bg-rose-500', glassBorder: 'border-rose-500/30', accent: 'bg-rose-500/40' };
                                        case 'place': return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-500/80', dot: 'bg-emerald-500', glassBorder: 'border-emerald-500/30', accent: 'bg-emerald-500/40' };
                                        case 'carpark': return { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-500/80', dot: 'bg-amber-500', glassBorder: 'border-amber-500/30', accent: 'bg-amber-500/40' };
                                        case 'building': return { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-500/80', dot: 'bg-purple-500', glassBorder: 'border-purple-500/30', accent: 'bg-purple-500/40' };
                                        case 'project': return { bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', text: 'text-cyan-500/80', dot: 'bg-cyan-500', glassBorder: 'border-cyan-500/30', accent: 'bg-cyan-500/40' };
                                        case 'mission': return { bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', text: 'text-indigo-500/80', dot: 'bg-indigo-500', glassBorder: 'border-indigo-500/30', accent: 'bg-indigo-500/40' };
                                        case 'imei': return { bg: 'bg-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-500/80', dot: 'bg-pink-500', glassBorder: 'border-pink-500/30', accent: 'bg-pink-500/40' };
                                        case 'imsi': return { bg: 'bg-teal-500/10', border: 'border-teal-500/20', text: 'text-teal-500/80', dot: 'bg-teal-500', glassBorder: 'border-teal-500/30', accent: 'bg-teal-500/40' };
                                        case 'msisdn':
                                        case 'mobile_number': return { bg: 'bg-lime-500/10', border: 'border-lime-500/20', text: 'text-lime-500/80', dot: 'bg-lime-500', glassBorder: 'border-lime-500/30', accent: 'bg-lime-500/40' };
                                        case 'business_entity': return { bg: 'bg-orange-500/10', border: 'border-orange-500/20', text: 'text-orange-500/80', dot: 'bg-orange-500', glassBorder: 'border-orange-500/30', accent: 'bg-orange-500/40' };
                                        case 'mobile_device': return { bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/20', text: 'text-fuchsia-500/80', dot: 'bg-fuchsia-500', glassBorder: 'border-fuchsia-500/30', accent: 'bg-fuchsia-500/40' };
                                        default: return { bg: 'bg-primary/10', border: 'border-primary/20', text: 'text-primary/80', dot: 'bg-primary', glassBorder: 'border-primary/30', accent: 'bg-primary/40' };
                                    }
                                };
                                const colors = getLabelColor(hoveredNode.label);
                                return (
                                    <div className="absolute bottom-4 left-4 z-20 max-w-[300px] animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-none">
                                        <div className={cn("bg-card/95 backdrop-blur-xl border rounded-2xl shadow-2xl overflow-hidden overflow-y-auto max-h-[400px]", colors.glassBorder)}>
                                            <div className={cn("px-4 py-3 border-b flex items-center justify-between", colors.bg, colors.border)}>
                                                <div className="flex items-center gap-2">
                                                    <div className={cn("w-2 h-2 rounded-full", hoveredNode.val > 0.7 ? "bg-red-500 animate-pulse" : colors.dot)}></div>
                                                    <span className={cn("text-[10px] font-black uppercase tracking-widest", colors.text)}>{hoveredNode.label}</span>
                                                </div>
                                                <Badge variant="default" className={cn("text-[9px] capitalize font-bold", colors.bg, colors.text, colors.border)}>{hoveredNode.id}</Badge>
                                            </div>
                                            <div className="p-4 space-y-4">
                                                <div>
                                                    <h4 className="text-sm font-black text-foreground mb-1 leading-tight">{hoveredNode.name}</h4>
                                                    <div className={cn("h-0.5 w-8 rounded-full", colors.accent)}></div>
                                                </div>

                                                <div className="space-y-2">
                                                    {Object.entries(hoveredNode.properties || {}).map(([key, value]: [string, any]) => {
                                                        if (key === 'risk_score' || key === 'id' || key === 'pg_id' || key === 'name') return null;
                                                        const displayValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
                                                        if (displayValue === 'null' || displayValue === 'undefined' || displayValue === '') return null;

                                                        return (
                                                            <div key={key} className="flex flex-col gap-0.5 p-2 rounded-lg bg-muted/30 border border-border/50 group/prop hover:bg-muted/50 transition-colors">
                                                                <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider group-hover/prop:text-primary transition-colors">{key.replace(/_/g, ' ')}</div>
                                                                <div className="text-[11px] font-semibold text-foreground break-all">{displayValue}</div>
                                                            </div>
                                                        );
                                                    })}
                                                    {hoveredNode.val > 0 && (
                                                        <div className="flex flex-col gap-0.5 p-2 rounded-lg bg-red-500/5 border border-red-500/20">
                                                            <div className="text-[9px] font-bold text-red-500/70 uppercase tracking-wider">Risk Score</div>
                                                            <div className="text-xs font-black text-red-500">{hoveredNode.val.toFixed(2)}</div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Link Properties Hover Panel */}
                            {hoveredLink && (() => {
                                return (
                                    <div className="absolute bottom-4 right-4 z-20 max-w-[300px] animate-in fade-in slide-in-from-right-2 duration-200 pointer-events-none">
                                        <div className="bg-card/95 backdrop-blur-xl border border-sky-500/30 rounded-2xl shadow-2xl overflow-hidden overflow-y-auto max-h-[400px]">
                                            <div className="px-4 py-3 border-b border-sky-500/20 bg-sky-500/10 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-sky-500"></div>
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-sky-500/80">{hoveredLink.type}</span>
                                                </div>
                                                <Badge variant="default" className="text-[9px] capitalize font-bold bg-sky-500/10 text-sky-500/80 border-sky-500/20">EDGE</Badge>
                                            </div>
                                            <div className="p-4 space-y-4">
                                                <div>
                                                    <h4 className="text-xs font-bold text-muted-foreground mb-1 uppercase tracking-tight">Relationship Details</h4>
                                                    <div className="h-0.5 w-8 rounded-full bg-sky-500/40"></div>
                                                </div>

                                                <div className="space-y-2">
                                                    <div className="flex flex-col gap-0.5 p-2 rounded-lg bg-muted/30 border border-border/50">
                                                        <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Source Node</div>
                                                        <div className="text-[11px] font-semibold text-foreground break-all">{typeof hoveredLink.source === 'object' ? hoveredLink.source.id : hoveredLink.source}</div>
                                                    </div>
                                                    <div className="flex flex-col gap-0.5 p-2 rounded-lg bg-muted/30 border border-border/50">
                                                        <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Target Node</div>
                                                        <div className="text-[11px] font-semibold text-foreground break-all">{typeof hoveredLink.target === 'object' ? hoveredLink.target.id : hoveredLink.target}</div>
                                                    </div>

                                                    {Object.entries(hoveredLink.properties || {}).map(([key, value]: [string, any]) => {
                                                        const displayValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
                                                        if (displayValue === 'null' || displayValue === 'undefined' || displayValue === '') return null;

                                                        return (
                                                            <div key={key} className="flex flex-col gap-0.5 p-2 rounded-lg bg-muted/30 border border-border/50 group/prop hover:bg-muted/50 transition-colors">
                                                                <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider group-hover/prop:text-sky-500 transition-colors">{key.replace(/_/g, ' ')}</div>
                                                                <div className="text-[11px] font-semibold text-foreground break-all">{displayValue}</div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Graph Control - Vertex Type Controls */}
                            {!isGraphMaximized && (
                                // Normal mode: floating panel in top-right corner of graph
                                <div className="absolute top-4 right-4 z-10">
                                    <Card className="shadow-xl w-96 bg-card/95 backdrop-blur-sm">
                                        <CardHeader className="py-2 border-b border-border bg-muted/10">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="text-sm font-bold text-foreground">Graph Control</h3>
                                                    <div className="relative group/info">
                                                        <Info size={14} className="text-muted-foreground cursor-help" />
                                                        <div className="absolute left-0 top-6 hidden group-hover/info:block z-10 w-64 p-2 bg-popover border border-border rounded-lg shadow-lg text-xs text-popover-foreground">
                                                            Drag to reposition • Click vertex type to highlight • Toggle eye icon to show/hide
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setIsGraphControlCollapsed(!isGraphControlCollapsed);
                                                        }}
                                                        className="p-1.5 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                                        title={isGraphControlCollapsed ? "Expand Graph Control" : "Collapse Graph Control"}
                                                    >
                                                        {isGraphControlCollapsed ? (
                                                            <ChevronDown size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                        ) : (
                                                            <ChevronUp size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleAllVisibility();
                                                        }}
                                                        className="p-1.5 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                                        title={areAllNodesVisible ? "Hide All Vertex Types" : "Show All Vertex Types"}
                                                    >
                                                        {areAllNodesVisible ? (
                                                            <EyeOff size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                        ) : (
                                                            <Eye size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            networkGraphRef.current?.resetZoom();
                                                        }}
                                                        className="p-1.5 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                                        title="Reset Zoom to Default View"
                                                    >
                                                        <Home size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                    </button>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        {!isGraphControlCollapsed && (
                                            <CardContent className="pt-4">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    {(() => {
                                                        // Helper to get node color from configs or fall back to defaults
                                                        const getNodeColor = (nodeType: string) => {
                                                            return nodeConfigs[nodeType]?.color || '#6366f1'; // Default indigo
                                                        };

                                                        const vertexTypes = [
                                                            { key: 'person', label: 'Person' },
                                                            { key: 'vehicle', label: 'Vehicle' },
                                                            { key: 'place', label: 'Place' },
                                                            { key: 'carpark', label: 'Carpark' },
                                                            { key: 'building', label: 'Building' },
                                                            { key: 'project', label: 'Project' },
                                                            { key: 'mission', label: 'Mission' },
                                                            { key: 'imei', label: 'IMEI' },
                                                            { key: 'imsi', label: 'IMSI' },
                                                            { key: 'msisdn', label: 'MSISDN' },
                                                            { key: 'business_entity', label: 'Business' },
                                                            { key: 'mobile_device', label: 'Mobile Device' }
                                                        ];

                                                        // Helper function to get color classes - Tailwind needs complete class names at build time
                                                        const getColorClasses = (color: string, isHighlighted: boolean, isVisible: boolean) => {
                                                            const colorMap: Record<string, { highlighted: string, visible: string, dot: string, hover: string }> = {
                                                                blue: {
                                                                    highlighted: 'bg-blue-500/20 text-blue-500 border-blue-500/50 shadow-lg shadow-blue-500/20',
                                                                    visible: 'bg-blue-500/10 text-blue-500 border-blue-500/30 hover:bg-blue-500/15',
                                                                    dot: 'bg-blue-400 border-blue-600',
                                                                    hover: 'hover:bg-blue-500/20'
                                                                },
                                                                rose: {
                                                                    highlighted: 'bg-rose-500/20 text-rose-500 border-rose-500/50 shadow-lg shadow-rose-500/20',
                                                                    visible: 'bg-rose-500/10 text-rose-500 border-rose-500/30 hover:bg-rose-500/15',
                                                                    dot: 'bg-rose-400 border-rose-600',
                                                                    hover: 'hover:bg-rose-500/20'
                                                                },
                                                                emerald: {
                                                                    highlighted: 'bg-emerald-500/20 text-emerald-500 border-emerald-500/50 shadow-lg shadow-emerald-500/20',
                                                                    visible: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/15',
                                                                    dot: 'bg-emerald-400 border-emerald-600',
                                                                    hover: 'hover:bg-emerald-500/20'
                                                                },
                                                                amber: {
                                                                    highlighted: 'bg-amber-500/20 text-amber-500 border-amber-500/50 shadow-lg shadow-amber-500/20',
                                                                    visible: 'bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/15',
                                                                    dot: 'bg-amber-400 border-amber-600',
                                                                    hover: 'hover:bg-amber-500/20'
                                                                },
                                                                purple: {
                                                                    highlighted: 'bg-purple-500/20 text-purple-500 border-purple-500/50 shadow-lg shadow-purple-500/20',
                                                                    visible: 'bg-purple-500/10 text-purple-500 border-purple-500/30 hover:bg-purple-500/15',
                                                                    dot: 'bg-purple-400 border-purple-600',
                                                                    hover: 'hover:bg-purple-500/20'
                                                                },
                                                                cyan: {
                                                                    highlighted: 'bg-cyan-500/20 text-cyan-500 border-cyan-500/50 shadow-lg shadow-cyan-500/20',
                                                                    visible: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/30 hover:bg-cyan-500/15',
                                                                    dot: 'bg-cyan-400 border-cyan-600',
                                                                    hover: 'hover:bg-cyan-500/20'
                                                                },
                                                                indigo: {
                                                                    highlighted: 'bg-indigo-500/20 text-indigo-500 border-indigo-500/50 shadow-lg shadow-indigo-500/20',
                                                                    visible: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30 hover:bg-indigo-500/15',
                                                                    dot: 'bg-indigo-400 border-indigo-600',
                                                                    hover: 'hover:bg-indigo-500/20'
                                                                },
                                                                pink: {
                                                                    highlighted: 'bg-pink-500/20 text-pink-500 border-pink-500/50 shadow-lg shadow-pink-500/20',
                                                                    visible: 'bg-pink-500/10 text-pink-500 border-pink-500/30 hover:bg-pink-500/15',
                                                                    dot: 'bg-pink-400 border-pink-600',
                                                                    hover: 'hover:bg-pink-500/20'
                                                                },
                                                                teal: {
                                                                    highlighted: 'bg-teal-500/20 text-teal-500 border-teal-500/50 shadow-lg shadow-teal-500/20',
                                                                    visible: 'bg-teal-500/10 text-teal-500 border-teal-500/30 hover:bg-teal-500/15',
                                                                    dot: 'bg-teal-400 border-teal-600',
                                                                    hover: 'hover:bg-teal-500/20'
                                                                },
                                                                lime: {
                                                                    highlighted: 'bg-lime-500/20 text-lime-500 border-lime-500/50 shadow-lg shadow-lime-500/20',
                                                                    visible: 'bg-lime-500/10 text-lime-500 border-lime-500/30 hover:bg-lime-500/15',
                                                                    dot: 'bg-lime-400 border-lime-600',
                                                                    hover: 'hover:bg-lime-500/20'
                                                                },
                                                                orange: {
                                                                    highlighted: 'bg-orange-500/20 text-orange-500 border-orange-500/50 shadow-lg shadow-orange-500/20',
                                                                    visible: 'bg-orange-500/10 text-orange-500 border-orange-500/30 hover:bg-orange-500/15',
                                                                    dot: 'bg-orange-400 border-orange-600',
                                                                    hover: 'hover:bg-orange-500/20'
                                                                },
                                                                fuchsia: {
                                                                    highlighted: 'bg-fuchsia-500/20 text-fuchsia-500 border-fuchsia-500/50 shadow-lg shadow-fuchsia-500/20',
                                                                    visible: 'bg-fuchsia-500/10 text-fuchsia-500 border-fuchsia-500/30 hover:bg-fuchsia-500/15',
                                                                    dot: 'bg-fuchsia-400 border-fuchsia-600',
                                                                    hover: 'hover:bg-fuchsia-500/20'
                                                                }
                                                            };

                                                            const classes = colorMap[color] || colorMap.blue;

                                                            if (isHighlighted) {
                                                                return { button: classes.highlighted, dot: classes.dot, hover: classes.hover };
                                                            } else if (isVisible) {
                                                                return { button: classes.visible, dot: classes.dot, hover: classes.hover };
                                                            } else {
                                                                return { button: 'bg-muted text-muted-foreground border-border opacity-50 hover:opacity-70', dot: 'bg-muted-foreground border-muted', hover: 'hover:bg-muted' };
                                                            }
                                                        };

                                                        const sortedTypes = [...vertexTypes].sort((a, b) => {
                                                            const countA = vertexCounts[a.key as keyof typeof vertexCounts] || 0;
                                                            const countB = vertexCounts[b.key as keyof typeof vertexCounts] || 0;

                                                            if (countA > 0 && countB === 0) return -1;
                                                            if (countA === 0 && countB > 0) return 1;

                                                            return countB - countA;
                                                        });

                                                        return sortedTypes.map(({ key, label }) => {
                                                            const count = vertexCounts[key as keyof typeof vertexCounts] || 0;
                                                            const isVisible = nodeVisibility[key as keyof NodeVisibility];
                                                            const isHighlighted = highlightedVertexType === key;
                                                            const hexColor = getNodeColor(key);

                                                            // Convert hex to RGB for opacity
                                                            const hexToRgb = (hex: string) => {
                                                                const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
                                                                return result ? {
                                                                    r: parseInt(result[1], 16),
                                                                    g: parseInt(result[2], 16),
                                                                    b: parseInt(result[3], 16)
                                                                } : { r: 99, g: 102, b: 241 }; // Default indigo
                                                            };

                                                            const rgb = hexToRgb(hexColor);
                                                            const bgColor = isHighlighted
                                                                ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.2)`
                                                                : isVisible
                                                                    ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.1)`
                                                                    : 'rgba(128, 128, 128, 0.1)';
                                                            const textColor = isVisible ? hexColor : '#9ca3af';
                                                            const borderColor = isHighlighted
                                                                ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)`
                                                                : isVisible
                                                                    ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.3)`
                                                                    : 'rgba(128, 128, 128, 0.2)';

                                                            return (
                                                                <button
                                                                    key={key}
                                                                    onClick={() => setHighlightedVertexType(isHighlighted ? null : key)}
                                                                    className={cn(
                                                                        "flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-bold uppercase transition-all border group relative",
                                                                        isHighlighted && "ring-2 ring-offset-2 ring-offset-card animate-pulse"
                                                                    )}
                                                                    style={{
                                                                        backgroundColor: bgColor,
                                                                        color: textColor,
                                                                        borderColor: borderColor,
                                                                        opacity: isVisible ? 1 : 0.5
                                                                    }}
                                                                    title={isHighlighted ? `Click to unhighlight ${label}` : `Click to highlight ${label}`}
                                                                >
                                                                    {isHighlighted && (
                                                                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full animate-ping"></div>
                                                                    )}
                                                                    <div
                                                                        className="w-3 h-3 rounded-full border-2"
                                                                        style={{
                                                                            backgroundColor: hexColor,
                                                                            borderColor: isVisible ? hexColor : '#9ca3af'
                                                                        }}
                                                                    ></div>
                                                                    <span>{label} ({count})</span>
                                                                    <div
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            setNodeVisibility(prev => ({ ...prev, [key]: !prev[key as keyof NodeVisibility] }));
                                                                        }}
                                                                        className="ml-1 p-0.5 rounded transition-colors cursor-pointer hover:opacity-80"
                                                                        style={{ backgroundColor: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.1)` }}
                                                                        role="button"
                                                                        tabIndex={0}
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter' || e.key === ' ') {
                                                                                e.preventDefault();
                                                                                e.stopPropagation();
                                                                                setNodeVisibility(prev => ({ ...prev, [key]: !prev[key as keyof NodeVisibility] }));
                                                                            }
                                                                        }}
                                                                        aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
                                                                        title={isVisible ? `Hide ${label} nodes` : `Show ${label} nodes`}
                                                                    >
                                                                        {isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                                                                    </div>
                                                                </button>
                                                            );
                                                        });
                                                    })()}
                                                </div>
                                            </CardContent>
                                        )}
                                    </Card>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Graph Control - Maximized Mode */}
                    {isGraphMaximized && (
                        // Maximized mode: floating draggable panel
                        <div
                            className="fixed z-50"
                            style={{
                                left: `${legendPosition.x}px`,
                                top: `${legendPosition.y}px`,
                            }}
                        >
                            <Card className="shadow-2xl w-96">
                                <div
                                    className="cursor-move"
                                    onMouseDown={handleLegendDragStart}
                                >
                                    <CardHeader className={cn(
                                        "py-2 border-b border-border bg-muted/10",
                                        "cursor-grab active:cursor-grabbing select-none"
                                    )}>
                                        <div className="flex items-center justify-between w-full">
                                            <div className="flex items-center gap-2">
                                                <GripVertical size={14} className="text-muted-foreground" />
                                                <h3 className="text-sm font-bold text-foreground">Graph Control</h3>
                                                <div className="relative group/info">
                                                    <Info size={14} className="text-muted-foreground cursor-help" />
                                                    <div className="absolute left-0 top-6 hidden group-hover/info:block z-10 w-72 p-2 bg-popover border border-border rounded-lg shadow-lg text-xs text-popover-foreground">
                                                        Drag to reposition • Click vertex type to highlight • Toggle eye icon to show/hide
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setIsGraphControlCollapsed(!isGraphControlCollapsed);
                                                    }}
                                                    className="p-1.5 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                                    title={isGraphControlCollapsed ? "Expand Graph Control" : "Collapse Graph Control"}
                                                >
                                                    {isGraphControlCollapsed ? (
                                                        <ChevronDown size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                    ) : (
                                                        <ChevronUp size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                    )}
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleAllVisibility();
                                                    }}
                                                    className="p-1.5 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                                    title={areAllNodesVisible ? "Hide All Vertex Types" : "Show All Vertex Types"}
                                                >
                                                    {areAllNodesVisible ? (
                                                        <EyeOff size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                    ) : (
                                                        <Eye size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                    )}
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        networkGraphRef.current?.resetZoom();
                                                    }}
                                                    className="p-1.5 rounded-lg bg-muted border border-border hover:bg-primary/20 hover:border-primary/30 transition-all group"
                                                    title="Reset Zoom to Default View"
                                                >
                                                    <Home size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                                </button>
                                            </div>
                                        </div>
                                    </CardHeader>
                                </div>
                                {!isGraphControlCollapsed && (
                                    <CardContent className="pt-4">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {(() => {
                                                const vertexTypes = [
                                                    { key: 'person', label: 'Person', color: 'blue' },
                                                    { key: 'vehicle', label: 'Vehicle', color: 'rose' },
                                                    { key: 'place', label: 'Place', color: 'emerald' },
                                                    { key: 'carpark', label: 'Carpark', color: 'amber' },
                                                    { key: 'building', label: 'Building', color: 'purple' },
                                                    { key: 'project', label: 'Project', color: 'cyan' },
                                                    { key: 'mission', label: 'Mission', color: 'indigo' },
                                                    { key: 'imei', label: 'IMEI', color: 'pink' },
                                                    { key: 'imsi', label: 'IMSI', color: 'teal' },
                                                    { key: 'msisdn', label: 'MSISDN', color: 'lime' },
                                                    { key: 'business_entity', label: 'Business', color: 'orange' },
                                                    { key: 'mobile_device', label: 'Mobile Device', color: 'fuchsia' }
                                                ];

                                                // Helper function to get color classes - Tailwind needs complete class names at build time
                                                const getColorClasses = (color: string, isHighlighted: boolean, isVisible: boolean) => {
                                                    const colorMap: Record<string, { highlighted: string, visible: string, dot: string, hover: string }> = {
                                                        blue: {
                                                            highlighted: 'bg-blue-500/20 text-blue-500 border-blue-500/50 shadow-lg shadow-blue-500/20',
                                                            visible: 'bg-blue-500/10 text-blue-500 border-blue-500/30 hover:bg-blue-500/15',
                                                            dot: 'bg-blue-400 border-blue-600',
                                                            hover: 'hover:bg-blue-500/20'
                                                        },
                                                        rose: {
                                                            highlighted: 'bg-rose-500/20 text-rose-500 border-rose-500/50 shadow-lg shadow-rose-500/20',
                                                            visible: 'bg-rose-500/10 text-rose-500 border-rose-500/30 hover:bg-rose-500/15',
                                                            dot: 'bg-rose-400 border-rose-600',
                                                            hover: 'hover:bg-rose-500/20'
                                                        },
                                                        emerald: {
                                                            highlighted: 'bg-emerald-500/20 text-emerald-500 border-emerald-500/50 shadow-lg shadow-emerald-500/20',
                                                            visible: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/15',
                                                            dot: 'bg-emerald-400 border-emerald-600',
                                                            hover: 'hover:bg-emerald-500/20'
                                                        },
                                                        amber: {
                                                            highlighted: 'bg-amber-500/20 text-amber-500 border-amber-500/50 shadow-lg shadow-amber-500/20',
                                                            visible: 'bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/15',
                                                            dot: 'bg-amber-400 border-amber-600',
                                                            hover: 'hover:bg-amber-500/20'
                                                        },
                                                        purple: {
                                                            highlighted: 'bg-purple-500/20 text-purple-500 border-purple-500/50 shadow-lg shadow-purple-500/20',
                                                            visible: 'bg-purple-500/10 text-purple-500 border-purple-500/30 hover:bg-purple-500/15',
                                                            dot: 'bg-purple-400 border-purple-600',
                                                            hover: 'hover:bg-purple-500/20'
                                                        },
                                                        cyan: {
                                                            highlighted: 'bg-cyan-500/20 text-cyan-500 border-cyan-500/50 shadow-lg shadow-cyan-500/20',
                                                            visible: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/30 hover:bg-cyan-500/15',
                                                            dot: 'bg-cyan-400 border-cyan-600',
                                                            hover: 'hover:bg-cyan-500/20'
                                                        },
                                                        indigo: {
                                                            highlighted: 'bg-indigo-500/20 text-indigo-500 border-indigo-500/50 shadow-lg shadow-indigo-500/20',
                                                            visible: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30 hover:bg-indigo-500/15',
                                                            dot: 'bg-indigo-400 border-indigo-600',
                                                            hover: 'hover:bg-indigo-500/20'
                                                        },
                                                        pink: {
                                                            highlighted: 'bg-pink-500/20 text-pink-500 border-pink-500/50 shadow-lg shadow-pink-500/20',
                                                            visible: 'bg-pink-500/10 text-pink-500 border-pink-500/30 hover:bg-pink-500/15',
                                                            dot: 'bg-pink-400 border-pink-600',
                                                            hover: 'hover:bg-pink-500/20'
                                                        },
                                                        teal: {
                                                            highlighted: 'bg-teal-500/20 text-teal-500 border-teal-500/50 shadow-lg shadow-teal-500/20',
                                                            visible: 'bg-teal-500/10 text-teal-500 border-teal-500/30 hover:bg-teal-500/15',
                                                            dot: 'bg-teal-400 border-teal-600',
                                                            hover: 'hover:bg-teal-500/20'
                                                        },
                                                        lime: {
                                                            highlighted: 'bg-lime-500/20 text-lime-500 border-lime-500/50 shadow-lg shadow-lime-500/20',
                                                            visible: 'bg-lime-500/10 text-lime-500 border-lime-500/30 hover:bg-lime-500/15',
                                                            dot: 'bg-lime-400 border-lime-600',
                                                            hover: 'hover:bg-lime-500/20'
                                                        },
                                                        orange: {
                                                            highlighted: 'bg-orange-500/20 text-orange-500 border-orange-500/50 shadow-lg shadow-orange-500/20',
                                                            visible: 'bg-orange-500/10 text-orange-500 border-orange-500/30 hover:bg-orange-500/15',
                                                            dot: 'bg-orange-400 border-orange-600',
                                                            hover: 'hover:bg-orange-500/20'
                                                        },
                                                        fuchsia: {
                                                            highlighted: 'bg-fuchsia-500/20 text-fuchsia-500 border-fuchsia-500/50 shadow-lg shadow-fuchsia-500/20',
                                                            visible: 'bg-fuchsia-500/10 text-fuchsia-500 border-fuchsia-500/30 hover:bg-fuchsia-500/15',
                                                            dot: 'bg-fuchsia-400 border-fuchsia-600',
                                                            hover: 'hover:bg-fuchsia-500/20'
                                                        }
                                                    };

                                                    const classes = colorMap[color] || colorMap.blue;

                                                    if (isHighlighted) {
                                                        return { button: classes.highlighted, dot: classes.dot, hover: classes.hover };
                                                    } else if (isVisible) {
                                                        return { button: classes.visible, dot: classes.dot, hover: classes.hover };
                                                    } else {
                                                        return { button: 'bg-muted text-muted-foreground border-border opacity-50 hover:opacity-70', dot: 'bg-muted-foreground border-muted', hover: 'hover:bg-muted' };
                                                    }
                                                };

                                                const sortedTypes = [...vertexTypes].sort((a, b) => {
                                                    const countA = vertexCounts[a.key as keyof typeof vertexCounts] || 0;
                                                    const countB = vertexCounts[b.key as keyof typeof vertexCounts] || 0;

                                                    if (countA > 0 && countB === 0) return -1;
                                                    if (countA === 0 && countB > 0) return 1;

                                                    return countB - countA;
                                                });

                                                return sortedTypes.map(({ key, label, color }) => {
                                                    const count = vertexCounts[key as keyof typeof vertexCounts] || 0;
                                                    const isVisible = nodeVisibility[key as keyof NodeVisibility];
                                                    const isHighlighted = highlightedVertexType === key;
                                                    const colorClasses = getColorClasses(color, isHighlighted, isVisible);

                                                    return (
                                                        <button
                                                            key={key}
                                                            onClick={() => setHighlightedVertexType(isHighlighted ? null : key)}
                                                            className={cn(
                                                                "flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-bold uppercase transition-all border group relative",
                                                                colorClasses.button,
                                                                isHighlighted && "ring-2 ring-offset-2 ring-offset-card animate-pulse"
                                                            )}
                                                            title={isHighlighted ? `Click to unhighlight ${label}` : `Click to highlight ${label}`}
                                                        >
                                                            {isHighlighted && (
                                                                <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full animate-ping"></div>
                                                            )}
                                                            <div className={cn("w-3 h-3 rounded-full border-2", colorClasses.dot)}></div>
                                                            <span>{label} ({count})</span>
                                                            <div
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setNodeVisibility(prev => ({ ...prev, [key]: !prev[key as keyof NodeVisibility] }));
                                                                }}
                                                                className={cn("ml-1 p-0.5 rounded transition-colors cursor-pointer", colorClasses.hover)}
                                                                role="button"
                                                                tabIndex={0}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        setNodeVisibility(prev => ({ ...prev, [key]: !prev[key as keyof NodeVisibility] }));
                                                                    }
                                                                }}
                                                                aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
                                                                title={isVisible ? `Hide ${label} nodes` : `Show ${label} nodes`}
                                                            >
                                                                {isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                                                            </div>
                                                        </button>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </CardContent>
                                )}
                            </Card>
                        </div>
                    )}


                    {/* Hide all other sections when graph is maximized */}
                    {!isGraphMaximized && (
                        <>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10">
                                    <div>
                                        <h3 className="text-xl font-semibold text-foreground">Mobility & Parking History</h3>
                                        <p className="text-xs text-muted-foreground">Chronological log of vehicle-to-carpark events.</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="relative">
                                                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                <input
                                                    type="text"
                                                    placeholder="Search logs..."
                                                    value={parkingSearch}
                                                    onChange={(e) => setParkingSearch(e.target.value)}
                                                    className="bg-muted border border-border rounded-lg pl-8 pr-3 py-1 text-[10px] font-medium text-foreground outline-none focus:ring-1 focus:ring-primary/50 w-40 transition-all placeholder:text-muted-foreground/50"
                                                />
                                            </div>
                                            <select
                                                className="bg-muted border border-border rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-foreground outline-none focus:ring-1 focus:ring-primary/50"
                                                value={parkingPeriod}
                                                onChange={(e) => setParkingPeriod(e.target.value)}
                                            >
                                                <option value="all">All Time</option>
                                                <option value="24h">Last 24h</option>
                                                <option value="7d">Last 7 Days</option>
                                                <option value="30d">Last 30 Days</option>
                                            </select>
                                            <button
                                                onClick={() => setParkingSort(prev => prev === 'desc' ? 'asc' : 'desc')}
                                                className="p-1.5 rounded-lg bg-muted border border-border text-muted-foreground hover:text-primary transition-colors"
                                                title={parkingSort === 'desc' ? "Newest First" : "Oldest First"}
                                            >
                                                {parkingSort === 'desc' ? <SortDesc size={14} /> : <SortAsc size={14} />}
                                            </button>
                                        </div>
                                        <MapPin size={20} className="text-primary" />
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0 max-h-[400px] overflow-y-auto custom-scrollbar">
                                    <div className="divide-y divide-border">
                                        {processedParkingHistory.length > 0 ? (
                                            processedParkingHistory.map((event: any, i: number) => (
                                                <div key={i} className="p-4 hover:bg-muted/20 transition-colors group">
                                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                        <div className="flex items-start gap-4">
                                                            <div className="mt-1 w-8 h-8 rounded-lg bg-muted flex items-center justify-center border border-border">
                                                                <MapPin size={16} className="text-primary" />
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2 mb-1 group/link">
                                                                    <div className="text-sm font-bold text-foreground group-hover/link:text-primary transition-colors">
                                                                        {event.c?.properties?.Name || "Unknown Carpark"}
                                                                    </div>
                                                                    <button
                                                                        onClick={() => setMapModal({
                                                                            isOpen: true,
                                                                            location: `${event.c?.properties?.Name || ""} ${event.b?.properties?.Building_Name || ""}`.trim()
                                                                        })}
                                                                        className="p-1 rounded-md bg-muted hover:bg-primary/20 text-muted-foreground hover:text-primary transition-all border border-border"
                                                                    >
                                                                        <ExternalLink size={10} />
                                                                    </button>
                                                                </div>
                                                                <div className="text-[11px] text-muted-foreground flex items-center gap-4">
                                                                    <span className="flex items-center gap-1">
                                                                        <Calendar size={12} className="text-primary" />
                                                                        {event.e?.Entry_DateTime || "Unknown Entry"}
                                                                    </span>
                                                                    <span className="text-border">|</span>
                                                                    <span className="truncate max-w-[200px]">
                                                                        {event.b?.properties?.Building_Name || "No Building Info"}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-right">
                                                                <div className="text-xs font-bold text-foreground">{event.v?.properties?.Registration_Number}</div>
                                                            </div>
                                                            <Badge variant="success" className="text-[10px]">Active</Badge>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="py-12 text-center text-muted-foreground text-sm italic">
                                                No geolocation/parking events found for selected filters.
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10">
                                        <div>
                                            <h3 className="text-xl font-semibold text-foreground">Operations & Projects</h3>
                                            <p className="text-xs text-muted-foreground">Assigned missions and operational involvement.</p>
                                        </div>
                                        <Briefcase size={20} className="text-primary" />
                                    </CardHeader>
                                    <CardContent className="space-y-4 pt-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                                        {groupedProjects.length > 0 ? (
                                            groupedProjects.map((proj: any, i: number) => (
                                                <div key={i} className="flex flex-col gap-3 p-4 bg-muted/20 rounded-xl border border-border hover:bg-muted/40 transition-colors group">
                                                    <div className="flex items-start gap-4">
                                                        <div className="mt-1 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform border border-primary/20">
                                                            <Target size={16} />
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex items-center justify-between mb-1">
                                                                <span className="text-sm font-bold text-foreground">{proj.t?.properties?.Name || "Unnamed Project"}</span>
                                                                <Badge variant={
                                                                    proj.t?.properties?.Status === 'Active' ? 'success' :
                                                                        proj.t?.properties?.Status === 'New' ? 'info' :
                                                                            proj.t?.properties?.Status === 'Cancelled' ? 'danger' : 'default'
                                                                } className="text-[9px]">{proj.t?.properties?.Status || "Active"}</Badge>
                                                            </div>
                                                            <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{proj.t?.properties?.Brief_Details || "No operational description available."}</p>

                                                            <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground bg-muted/30 p-2 rounded-lg border border-border/50">
                                                                <div>
                                                                    <span className="font-bold text-foreground/70 block">Start Date</span>
                                                                    {proj.t?.properties?.Start_Date || "N/A"}
                                                                </div>
                                                                <div>
                                                                    <span className="font-bold text-foreground/70 block">End Date</span>
                                                                    {proj.t?.properties?.End_Date || "Ongoing"}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {proj.associatedMissions?.length > 0 && (
                                                        <div className="ml-12 space-y-2 border-l-2 border-border/50 pl-4 pt-1">
                                                            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2 flex items-center gap-2">
                                                                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
                                                                Associated Missions
                                                            </div>
                                                            {proj.associatedMissions.map((mission: any, idx: number) => (
                                                                <div key={idx} className="flex flex-col gap-1 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-xs font-bold text-foreground flex items-center gap-2">
                                                                            {mission.mission_name}
                                                                        </span>
                                                                        <Badge variant="default" className="text-[9px] h-4 px-1 border border-border bg-transparent text-muted-foreground">{mission.status || "Active"}</Badge>
                                                                    </div>
                                                                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground/80">
                                                                        <span>Ref: {mission.job_number || "N/A"}</span>
                                                                        <span>•</span>
                                                                        <span>{mission.start_date || "N/A"} — {mission.end_date || "Ongoing"}</span>
                                                                    </div>
                                                                    {mission.description && (
                                                                        <div className="text-[10px] text-muted-foreground italic border-l-2 border-primary/20 pl-2 mt-1">
                                                                            "{mission.description}"
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            <div className="py-8 text-center text-muted-foreground text-sm italic">
                                                No active project assignments.
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10">
                                        <div>
                                            <h3 className="text-xl font-semibold text-foreground">Communication Logs</h3>
                                            <p className="text-xs text-muted-foreground">Recent call records and signal analysis.</p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-2">
                                                <div className="relative">
                                                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                                    <input
                                                        type="text"
                                                        placeholder="Filter contacts..."
                                                        value={commsSearch}
                                                        onChange={(e) => setCommsSearch(e.target.value)}
                                                        className="bg-muted border border-border rounded-lg pl-8 pr-3 py-1 text-[10px] font-medium text-foreground outline-none focus:ring-1 focus:ring-primary/50 w-40 transition-all placeholder:text-muted-foreground/50"
                                                    />
                                                </div>
                                                <select
                                                    className="bg-muted border border-border rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-foreground outline-none focus:ring-1 focus:ring-primary/50"
                                                    value={commsPeriod}
                                                    onChange={(e) => setCommsPeriod(e.target.value)}
                                                >
                                                    <option value="all">All Time</option>
                                                    <option value="24h">Last 24h</option>
                                                    <option value="7d">Last 7 Days</option>
                                                    <option value="30d">Last 30 Days</option>
                                                </select>
                                                <button
                                                    onClick={() => setCommsSort(prev => prev === 'desc' ? 'asc' : 'desc')}
                                                    className="p-1.5 rounded-lg bg-muted border border-border text-muted-foreground hover:text-primary transition-colors"
                                                    title={commsSort === 'desc' ? "Newest First" : "Oldest First"}
                                                >
                                                    {commsSort === 'desc' ? <SortDesc size={14} /> : <SortAsc size={14} />}
                                                </button>
                                            </div>
                                            <MessageSquare size={20} className="text-primary" />
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-4 pt-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                                        {processedCalls.length > 0 ? (
                                            processedCalls.map((call: any, i: number) => (
                                                <div key={i} className="flex items-center justify-between p-3 bg-muted/20 rounded-xl border border-border hover:bg-muted/40 transition-colors group">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center border border-border text-muted-foreground group-hover:text-primary transition-colors">
                                                            <Globe size={14} />
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-bold text-foreground">
                                                                {call.target_props?.properties?.Name || call.target_props?.properties?.Telephone || "External Contact"}
                                                            </div>
                                                            <div className="text-[10px] text-muted-foreground">
                                                                {call.edge_props?.date_of_call || "Recent"} {call.edge_props?.ans_time || ""}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right text-[10px]">
                                                        <div className="text-foreground font-mono font-bold">{call.edge_props?.duration_sec || "0"}s</div>
                                                        <div className={cn("uppercase tracking-widest font-bold text-[9px]",
                                                            call.edge_props?.call_direction === 'OG' ? "text-emerald-500" :
                                                                call.edge_props?.call_direction === 'IC' ? "text-blue-500" : "text-amber-500")}>
                                                            {call.edge_props?.call_direction || 'CONNECTED'}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="py-8 text-center text-muted-foreground text-sm italic">
                                                No recent communication metadata found for selected filters.
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/10">
                                    <div>
                                        <h3 className="text-xl font-semibold text-foreground">Social Network & Top Relationships</h3>
                                        <p className="text-xs text-muted-foreground">List of direct associates discovered through link analysis.</p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                type="text"
                                                placeholder="Search associates..."
                                                value={relSearch}
                                                onChange={(e) => setRelSearch(e.target.value)}
                                                className="bg-muted border border-border rounded-lg pl-8 pr-3 py-1 text-[10px] font-medium text-foreground outline-none focus:ring-1 focus:ring-primary/50 w-48 transition-all placeholder:text-muted-foreground/50"
                                            />
                                        </div>
                                        <Users size={20} className="text-primary" />
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        {processedRelationships.length > 0 ? (
                                            processedRelationships.slice(0, 12).map((rel: any, i: number) => {
                                                const target = rel.target?.properties || {};
                                                const rule = rel.rule?.properties || {};
                                                const bridge = rel.bridge?.properties || {};
                                                const targetId = target.pg_id || rel.target?.id;

                                                return (
                                                    <div
                                                        key={i}
                                                        className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/20 transition-all group cursor-pointer"
                                                        onClick={() => handleNodeClick({ id: targetId })}
                                                    >
                                                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground group-hover:bg-primary/20 group-hover:text-primary transition-colors border border-border shadow-inner relative">
                                                            <User size={18} />
                                                            {target.centrality_total > 500 && (
                                                                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-card" title="High Centrality Node"></div>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                                                                {target.Name || "Unnamed Associate"}
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest truncate">
                                                                    {rule.Remarks || rel.edge_label || "Associate"}
                                                                </div>
                                                                {bridge.remarks && bridge.remarks !== "None" && (
                                                                    <>
                                                                        <span className="text-[8px] text-border">•</span>
                                                                        <div className="text-[9px] text-primary/70 font-medium italic truncate">
                                                                            {bridge.remarks}
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <ChevronRight size={14} className="text-muted-foreground group-hover:text-primary" />
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="col-span-full py-8 text-center text-muted-foreground text-sm italic">
                                                {relSearch ? "No associates match your search." : "No direct social relationships established."}
                                            </div>
                                        )}
                                    </div>
                                    {processedRelationships.length > 12 && (
                                        <div className="mt-4 text-center">
                                            <button className="text-[10px] font-bold text-primary uppercase tracking-widest hover:underline decoration-2 underline-offset-4">
                                                View All {processedRelationships.length} Relationships
                                            </button>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </>
                    )}
                </section>
            </div>

            <Modal
                isOpen={mapModal.isOpen}
                onClose={() => setMapModal({ ...mapModal, isOpen: false })}
                title={`LOCATION: ${mapModal.location}`}
            >
                <div className="w-full h-[600px] bg-slate-950">
                    <iframe
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        loading="lazy"
                        allowFullScreen
                        src={`https://www.google.com/maps?q=${encodeURIComponent(mapModal.location)}&output=embed`}
                    ></iframe>
                </div>
            </Modal>
        </div >
    );
}

export default function InvestigationPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-full text-foreground uppercase tracking-widest font-bold">Initializing Analysis Engine...</div>}>
            <InvestigationContent />
        </Suspense>
    );
}
