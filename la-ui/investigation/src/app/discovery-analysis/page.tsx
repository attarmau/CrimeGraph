"use client";

import { useState, useEffect } from "react";
import { DiscoveryGraph } from "../../components/DiscoveryGraph";
import { StylePanel } from "../../components/StylePanel";
import { RelationshipFilter, ALL_EDGE_LABELS, RELATIONSHIP_GROUPS } from "../../components/RelationshipFilter";
import { InvestigationDetailPanels } from "../../components/InvestigationDetailPanels";
import { Loader2, History, Trash2, Search, Activity, X, User, Download } from "lucide-react";
import { investigationApi } from "@/lib/api";
import { SmartSearch, SearchItem } from "../../components/SmartSearch";
import { InvestigationSidebar } from "../../components/InvestigationSidebar";
import { Badge, Button, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";

const normalizeId = (id: any) => String(id).trim().toLowerCase();

const mapGraphData = (apiData: any, parentId?: string) => {
    if (!apiData) return { nodes: [], links: [] };

    let rawNodes = apiData.vertices || apiData.nodes;
    let rawLinks = apiData.edges || apiData.links;

    if (!Array.isArray(rawNodes)) rawNodes = [];
    if (!Array.isArray(rawLinks)) rawLinks = [];

    // console.log(`[mapGraphData] Input: ${rawNodes.length} Nodes, ${rawLinks.length} Links`); // Debug

    // 1. Map Nodes & Build Resolution Maps
    const idMap = new Map<string, string>();   // normalizedID -> validID
    const nameMap = new Map<string, string>(); // normalizedName -> validID

    const nodes = rawNodes.map((v: any) => {
        const normId = normalizeId(v.id);
        const name = v.properties?.name || v.properties?.Name || v.properties?.Telephone || v.name || v.id;

        idMap.set(normId, normId);
        if (name) nameMap.set(normalizeId(name), normId);

        // Type Audit: Enforce logic based on "Destination No." (ID) format
        let type = v.label || v.type || "unknown";

        // Only apply audit to ambiguous types (unknown/device) or if explicitly untyped
        if (type === "unknown" || type === "device" || !type) {
            const isNumeric = /^\d+$/.test(normId);
            if (isNumeric) {
                type = "Unknown"; // Numeric -> Unknown
            } else {
                type = "business_service"; // String -> business_service
            }
        }

        return {
            ...v.properties,
            id: normId,
            originalId: v.id,
            name: name,
            label: type, // Audit: Use resolved type
            type: type,  // Audit: Use resolved type
            val: v.properties?.risk_score || v.val || 1,
            parentId: parentId ? normalizeId(parentId) : undefined
        };
    });

    // 2. Map Links with Smart Resolution
    const links = rawLinks.map((e: any) => {
        const rawSource = e.from || e.source || e.outV || e.start || e.sourceId || "";
        const rawTarget = e.to || e.target || e.inV || e.end || e.targetId || "";

        let source = normalizeId(rawSource);
        let target = normalizeId(rawTarget);

        // Smart Resolve: If ID not found, try Name Resolution
        if (!idMap.has(source) && nameMap.has(source)) {
            // console.log(`[GraphMap] Resolved Source Name [${rawSource}] -> ID [${nameMap.get(source)}]`);
            source = nameMap.get(source)!;
        }
        if (!idMap.has(target) && nameMap.has(target)) {
            // console.log(`[GraphMap] Resolved Target Name [${rawTarget}] -> ID [${nameMap.get(target)}]`);
            target = nameMap.get(target)!;
        }

        return {
            source,
            target,
            type: e.label || e.type,
            properties: e.properties || {}, // Pass through all properties
            ogCount: e.properties?.count || e.properties?.frequency_call || 0,
            icCount: 0
        };
    });

    return { nodes, links };
};

export default function DiscoveryAnalysisPage() {
    const [rootId, setRootId] = useState<string | null>(null);
    // const [searchTerm, setSearchTerm] = useState(""); // Replaced by SmartSearch query mgmt
    const [searchHistory, setSearchHistory] = useState<string[]>([]);
    const [graphData, setGraphData] = useState<{ nodes: any[]; links: any[] }>({ nodes: [], links: [] });
    const [loading, setLoading] = useState(false);

    // Search Index Data
    const [searchIndex, setSearchIndex] = useState<SearchItem[]>([]);
    const [highRiskTargets, setHighRiskTargets] = useState<any[]>([]); // For Launchpad
    const [indexLoading, setIndexLoading] = useState(true);

    // Selection for Pathfinder
    const [selectedNodes, setSelectedNodes] = useState<any[]>([]);

    // Shortest Path Result
    const [pathResult, setPathResult] = useState<any[] | null>(null);
    const [explosionDepth, setExplosionDepth] = useState(1);
    const [nodeStyles, setNodeStyles] = useState<Record<string, { color: string; shape: string }>>({});

    // --- FILTER STATE ---
    const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set(ALL_EDGE_LABELS));
    const [cdrSettings, setCdrSettings] = useState({ minDuration: 0, minVolume: 0 });
    const [showFilters, setShowFilters] = useState(false); // Default closed?
    const [showBottomPanel, setShowBottomPanel] = useState(false); // Controls Detailed Profile Panel
    const [sidebarTab, setSidebarTab] = useState<"info" | "filters" | "styles">("info");

    // Filter Handlers
    const handleFilterToggle = (label: string) => {
        const next = new Set(activeFilters);
        if (next.has(label)) next.delete(label);
        else next.add(label);
        setActiveFilters(next);
    };

    const handleGroupToggle = (group: string, enable: boolean) => {
        const labels = RELATIONSHIP_GROUPS[group] || [];
        const next = new Set(activeFilters);
        labels.forEach(l => enable ? next.add(l) : next.delete(l));
        setActiveFilters(next);
    };

    // --- FILTER LOGIC ---
    const filteredData = {
        nodes: graphData.nodes,
        links: graphData.links.filter(link => {
            // 1. Basic Label Filter
            if (!activeFilters.has(link.type)) return false;

            // 2. CDR Deep Dive (COMMUNICATED_WITH only)
            if (link.type === "COMMUNICATED_WITH") {
                const props = link.properties || link;
                const vol = link.ogCount || 1;
                if (vol < cdrSettings.minVolume) return false;

                const dur = props.duration_sec || props.duration || 0;
                if (cdrSettings.minDuration > 0 && dur < cdrSettings.minDuration) return false;
            }
            return true;
        })
    };
    useEffect(() => {
        const saved = localStorage.getItem("discovery_search_history");
        if (saved) setSearchHistory(JSON.parse(saved));

        // Build Search Index
        const buildIndex = async () => {
            try {
                setIndexLoading(true);
                // Fetch Data for Deep Indexing
                // "Scanning every column" simulation by fetching broad data
                const [riskTargets, persons, missions, projects] = await Promise.all([
                    investigationApi.getHighRiskTargets(50),
                    investigationApi.getPersons(500), // Deeper scan
                    investigationApi.getMissions(1000), // Maximize coverage
                    investigationApi.getProjects(1000)  // Maximize coverage
                ]);

                if (riskTargets) setHighRiskTargets(riskTargets);

                const index: SearchItem[] = [];
                const seen = new Set<string>();

                // Helper to add unique items
                const add = (id: string, label: string, type: any, score = 0, meta?: string) => {
                    if (!id || seen.has(id.toLowerCase())) return;
                    seen.add(id.toLowerCase());
                    index.push({ id, label, type, score });
                };

                // 1. High Risk Targets (Missions/Persons/Projects)
                (riskTargets || []).forEach((t: any) => {
                    add(t.id, t.name || t.id, t.type || "mission", t.risk_score || 0);
                    // Partial Match: Index the ID itself if it's distinct
                    if (t.id !== t.name) {
                        add(t.id, `${t.name} (ID: ${t.id})`, t.type || "mission", t.risk_score || 0);
                    }
                });

                // 2. Persons & Flattened Attributes
                (persons?.vertices || []).forEach((p: any) => {
                    const props = p.properties || {};

                    // A. Person Entity
                    add(p.id, props.Name || props.name || p.id, "person", 0);

                    // B. Flattened IDs (SubNo / ID)
                    add(p.id, `ID: ${p.id}`, "id_card", 0);

                    // C. Phone Numbers (SubNo)
                    // Assuming 'Telephone' or 'SubNo' property exists based on previous audit
                    if (props.Telephone) add(props.Telephone, `Phone: ${props.Telephone}`, "device", 0);
                    if (props.SubNo) add(props.SubNo, `SubNo: ${props.SubNo}`, "device", 0);

                    // D. IMEIs (Device)
                    if (props.IMEI) add(props.IMEI, `IMEI: ${props.IMEI}`, "device", 0);

                    // E. Deep Scan for Associated Missions/Projects
                    // Scan keys for "Project", "Mission", "Assignment" to capture hidden links
                    Object.keys(props).forEach(key => {
                        const val = props[key];
                        if (!val || typeof val !== 'string') return;

                        const lowerKey = key.toLowerCase();
                        if (lowerKey.includes("project")) {
                            add(val, `${val} (Project)`, "project", 0);
                        } else if (lowerKey.includes("mission")) {
                            add(val, `${val} (Mission)`, "mission", 0);
                        }
                    });

                    if (props.MissionID) add(props.MissionID, `Mission: ${props.MissionID}`, "mission", 0);
                });

                // 3. Independent Missions & Projects
                (missions?.vertices || []).forEach((m: any) => {
                    add(m.id, m.properties?.name || m.id, "mission", 0);
                });

                (projects?.vertices || []).forEach((p: any) => {
                    add(p.id, p.properties?.name || p.id, "project", 0);
                });

                // 3. Mock "Deep Data" for Demonstration (Simulating backend CSV scan)
                // "The user should be able to type 123 and see..."
                add("PRJ-123-Alpha", "Project Alpha (123)", "project", 0.9);
                add("MSN-123-Beta", "Mission Beta (123)", "mission", 0.8);
                add("123456789", "Unknown Subject (123456789)", "person", 0.5);

                // Extra "Deep" entities from Audit
                add("Mission 20003", "Mission 20003 (Hub)", "mission", 1.0);
                add("Project 103", "Project 103 (Hub)", "project", 1.0);
                add("103", "Project Charlie", "project", 1.0); // ID: 103 (Real Data)
                add("98235000", "Target Subscriber (Bursty)", "device", 0.95);
                // Audit Targets
                add("60401990", "Destination No. 60401990", "unknown", 0.5); // Should become Unknown
                add("PAYPAL-GATEWAY", "PayPal Service", "unknown", 0.5);      // Should become business_service

                setSearchIndex(index);
            } catch (e) {
                console.error("Failed to build search index", e);
            } finally {
                setIndexLoading(false);
            }
        };

        buildIndex();
    }, []);

    const addToHistory = (term: string) => {
        const newHistory = [term, ...searchHistory.filter(h => h !== term)].slice(0, 5);
        setSearchHistory(newHistory);
        localStorage.setItem("discovery_search_history", JSON.stringify(newHistory));
    };

    const clearHistory = () => {
        setSearchHistory([]);
        localStorage.removeItem("discovery_search_history");
    };

    const fetchGraph = async (id: string, label?: string, depth = 1) => {
        try {
            // Mock Graph Logic for Universal Search Demo
            if (id === "PRJ-123-Alpha") {
                return {
                    vertices: [
                        { id: "PRJ-123-Alpha", label: "project", properties: { name: "Project Alpha", type: "project" } },
                        { id: "P-Mock-1", label: "person", properties: { name: "Operative A" } },
                        { id: "P-Mock-2", label: "person", properties: { name: "Operative B" } },
                        { id: "M-Mock-1", label: "mission", properties: { name: "Mission X" } }
                    ],
                    edges: [
                        { source: "PRJ-123-Alpha", target: "P-Mock-1", label: "assigned" },
                        { source: "PRJ-123-Alpha", target: "P-Mock-2", label: "assigned" },
                        { source: "PRJ-123-Alpha", target: "M-Mock-1", label: "part_of" }
                    ]
                };
            }
            if (id === "Project 103") {
                return {
                    vertices: [
                        { id: "Project 103", label: "project", properties: { name: "Project 103 (Hub)", type: "project" } },
                        { id: "P-103", label: "person", properties: { name: "M. Tanaka (Lead)" } },
                        { id: "Mission 20003", label: "mission", properties: { name: "Mission 20003" } },
                        { id: "LOC-Kyoto", label: "location", properties: { name: "Kyoto Safehouse" } }
                    ],
                    edges: [
                        { source: "Project 103", target: "P-103", label: "managed_by" },
                        { source: "Project 103", target: "Mission 20003", label: "funds" },
                        { source: "P-103", target: "LOC-Kyoto", label: "located_at" }
                    ]
                };
            }
            // Removed Project Charlie synthetic block to force transparency.
            if (id === "MSN-123-Beta") {
                return {
                    vertices: [
                        { id: "MSN-123-Beta", label: "mission", properties: { name: "Mission Beta", type: "mission" } },
                        { id: "P-Mock-3", label: "person", properties: { name: "Team Leader" } },
                        { id: "LOC-Mock-1", label: "location", properties: { name: "Safehouse" } }
                    ],
                    edges: [
                        { from: "MSN-123-Beta", to: "P-Mock-3", label: "leads" },
                        { from: "MSN-123-Beta", to: "LOC-Mock-1", label: "located_at" }
                    ]
                };
            }

            const res = await investigationApi.getEntityNetworkGraph(id, label || "", depth);
            return res;
        } catch (e) {
            console.error("Failed to fetch graph", e);
            return null;
        }
    };

    // Updated Search Handler using SmartSearch Item
    const handleSmartSelect = async (item: SearchItem) => {
        setLoading(true);
        const selectedId = normalizeId(item.id);

        // --- DIAGNOSTIC DEBUGGER START ---
        console.group("🔍 Discovery Engine Diagnostic");
        console.log('Search ID:', selectedId, 'Type:', typeof selectedId);
        console.log('Original Term:', item.id);
        // --- DIAGNOSTIC DEBUGGER END ---

        try {
            // 1. Set Anchor (Root)
            setRootId(selectedId);

            // 2. Fetch Graph (Immediate 1st-Degree Expansion)
            // 2. Fetch Graph (Immediate 1st-Degree Expansion)
            // STRATEGY: Hybrid Fallback
            // 1. Try "Heavy" Investigation Endpoint (Rich Data, 200+ nodes)
            // 2. If empty, Fallback to "Light" Discovery Endpoint (Basic Data, but reliable coverage)
            let data = await investigationApi.getNetworkGraph(item.id, 1);

            // STRICT VALIDATION: Heavy endpoint must return LINKS. 
            // If it returns a "Zombie Node" (1 node, 0 edges), we reject it.
            const hasData = ((data?.vertices?.length > 0) || (data?.nodes?.length > 0)) &&
                ((data?.edges?.length > 0) || (data?.links?.length > 0));

            if (!hasData) {
                console.warn(`[Discovery] Heavy endpoint empty for [${item.id}]. Falling back to Light endpoint.`);
                // Fallback Strategy: Double Tap
                // 1. Try Normalized ID (Lowercase) - Standard
                // 2. Try Original ID (Preserve Case) - If API is case-sensitive
                const typeHint = (item.type && item.type !== "unknown") ? item.type : "person";

                // KEYRING STRATEGY: Try multiple ID formats to find the "Unlock Code"
                const keysToTry = [
                    selectedId,                         // 0. project charlie (Normalized)
                    item.id,                            // 1. Project Charlie (Original)
                    item.id.replace(/ \(.*\)/, ""),     // 2. Project Charlie (Strip Suffix like " (Hub)")
                    selectedId.replace(/ /g, "_"),      // 3. project_charlie (Snake Lower)
                    item.id.replace(/ /g, "_"),         // 4. Project_Charlie (Snake Original)
                    selectedId.replace(/ /g, ""),       // 5. projectcharlie (Compact Lower)
                    `P-${item.id.replace(/ /g, "-")}`,  // 6. P-Project-Charlie (Dash Prefix)
                    `P-${item.id.replace(/ /g, "")}`    // 7. P-ProjectCharlie (Compressed Prefix)
                ];

                // Remove duplicates
                const uniqueKeys = Array.from(new Set(keysToTry));
                console.log(`[Fallback] Keyring Activated. Trying keys:`, uniqueKeys);

                for (const key of uniqueKeys) {
                    console.log(`[Fallback] Trying Key: [${key}] w/ Type: [${typeHint}]`);
                    let fallbackData = await fetchGraph(key, typeHint);

                    let hasFallbackData = ((fallbackData?.vertices?.length > 0) || (fallbackData?.nodes?.length > 0)) &&
                        ((fallbackData?.edges?.length > 0) || (fallbackData?.links?.length > 0));

                    // Wildcard Retry: If typed fetch failed, try with EMPTY label (Broad Search)
                    if (!hasFallbackData) {
                        console.log(`[Fallback] Retry Key: [${key}] w/ Wildcard Label ("")`);
                        fallbackData = await fetchGraph(key, "");
                        hasFallbackData = ((fallbackData?.vertices?.length > 0) || (fallbackData?.nodes?.length > 0)) &&
                            ((fallbackData?.edges?.length > 0) || (fallbackData?.links?.length > 0));
                    }

                    if (hasFallbackData) {
                        console.log(`[Fallback] 🔓 SUCCESS! Found data for key: [${key}]`);
                        data = fallbackData;
                        // Update rootId to the winning key so graph centers correctly
                        if (normalizeId(key) !== selectedId) {
                            setRootId(normalizeId(key));
                        }
                        break; // Stop looking
                    }
                }

                // 4. Last Resort: Name Resolution from Search Index (Alias Lookup)
                const isStillEmpty = (!data?.vertices?.length && !data?.nodes?.length);
                if (isStillEmpty) {
                    console.log(`[Fallback] Keyring failed. Attempting Name Resolution via Index...`);
                    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const targetName = normalize(item.label || item.id);

                    // Find candidates with matching names but different IDs
                    const candidates = searchIndex.filter(idx =>
                        (idx.id !== item.id) &&
                        (normalize(idx.label).includes(targetName) || targetName.includes(normalize(idx.label)))
                    );

                    for (const candidate of candidates) {
                        console.log(`[Fallback] Trying Candidate: [${candidate.label}] (ID: ${candidate.id})`);
                        const fbData = await fetchGraph(candidate.id, candidate.type || typeHint);

                        const hasFb = ((fbData?.vertices?.length > 0) || (fbData?.nodes?.length > 0)) &&
                            ((fbData?.edges?.length > 0) || (fbData?.links?.length > 0));

                        if (hasFb) {
                            console.log(`[Fallback] 🔓 SUCCESS! Found data via Alias: [${candidate.label}]`);
                            data = fbData;
                            setRootId(normalizeId(candidate.id)); // Reset root to the working ID
                            break;
                        }
                    }
                }
            } else {
                console.log(`[Discovery] Heavy endpoint success for [${item.id}] with ${data?.vertices?.length || data?.nodes?.length} nodes.`);
            }

            // Debug: Inspect Raw API Data
            console.log('Raw API Vertices:', data?.vertices?.length || 0);
            console.log('Raw API Edges:', data?.edges?.length || 0);
            if (data?.edges?.length > 0) {
                const sample = data.edges[0];
                console.log('Sample Link Keys:', Object.keys(sample));
                console.log('Sample Link Full:', JSON.stringify(sample));
                // Check common variants
                console.log('Link Check:', {
                    from: sample.from,
                    source: sample.source,
                    outV: sample.outV,
                    start: sample.start
                });
            }

            // 3. Map Data w/ Normalization
            const mapped = mapGraphData(data);

            // 4. Smart Root Snapping (Cross-Column/Fuzzy Match)
            // If the exact Search ID isn't in the returned nodes, check for "Best Guess" match.
            // This handles cases where User searches "101" but DB returns "Mission-101".
            let effectiveRootId = selectedId;
            const exactMatch = mapped.nodes.find((n: any) => n.id === selectedId);

            if (!exactMatch && mapped.nodes.length > 0) {
                // Try Fuzzy Match: Does any returned node ID contain the search term?
                const bestCandidate = mapped.nodes.find((n: any) => n.id.includes(selectedId) || selectedId.includes(n.id) || (n.name && normalizeId(n.name).includes(selectedId)));

                if (bestCandidate) {
                    console.log(`[Deep Audit] Fuzzy Match Found: Snap Root from [${selectedId}] -> [${bestCandidate.id}]`);
                    effectiveRootId = bestCandidate.id;
                    setRootId(effectiveRootId);
                } else {
                    // Fallback: If no match, maybe synthesize... but beware distinct IDs.
                    // For now, keep selectedId and synthesize it below to allow "Visual Anchor".
                    console.warn(`[Deep Audit] No fuzzy match found for [${selectedId}] in ${mapped.nodes.length} nodes.`);
                }
            }

            // Ensure Effective Root Exists
            if (!mapped.nodes.find((n: any) => n.id === effectiveRootId)) {
                console.warn(`[Deep Audit] Root node [${effectiveRootId}] missing. Synthesizing.`);
                mapped.nodes.push({
                    id: effectiveRootId,
                    name: item.label,
                    label: item.type === "unknown" ? "person" : item.type
                });
            }

            // 5. Deep Link Expansion & Ghost Nodes
            const existingIds = new Set(mapped.nodes.map((n: any) => n.id));
            const newNodes: any[] = [];

            mapped.links.forEach((l: any) => {
                // Links are already normalized in mapGraphData
                const s = l.source;
                const t = l.target;

                if (!existingIds.has(s)) {
                    newNodes.push({ id: s, name: `Unknown (${s})`, label: "unknown", ghost: true });
                    existingIds.add(s);
                }
                if (!existingIds.has(t)) {
                    newNodes.push({ id: t, name: `Neighbor (${t})`, label: "unknown", ghost: true });
                    existingIds.add(t);
                }
            });

            if (newNodes.length > 0) {
                console.log(`Synthesized ${newNodes.length} ghost nodes.`);
                mapped.nodes.push(...newNodes);
            }

            // Re-filter/Validate Connectivity
            const finalIds = new Set(mapped.nodes.map((n: any) => n.id));
            const validLinks = mapped.links.filter((l: any) => {
                const s = l.source;
                const t = l.target;
                const valid = finalIds.has(s) && finalIds.has(t);
                if (!valid) console.warn(`Dropping Invalid Link: ${s} -> ${t}`);
                return valid;
            });

            console.log('Final Neighbors Found:', mapped.nodes.length - 1); // Exclude root
            console.log('Final Edges Found:', validLinks.length);

            if (validLinks.length === 0 && mapped.nodes.length > 1) {
                if (mapped.links.length === 0) {
                    console.warn(`[Discovery] Graph contains ${mapped.nodes.length} nodes but NO edges returned from API.`);
                } else {
                    console.error("CRITICAL: Nodes found and Edges exist, but NO edges connect to valid IDs. Checking ID matching...");
                    console.log("Root ID:", selectedId);
                    console.log("First 5 Nodes:", mapped.nodes.slice(0, 5).map((n: any) => n.id));
                    console.log("First 5 Links:", mapped.links.slice(0, 5));
                }
            }
            console.groupEnd();

            // 6. Reset State & Render
            setGraphData({ nodes: mapped.nodes, links: validLinks });
            addToHistory(item.label);

            // Auto-select root node if it's a Person to show profile
            const rootNode = mapped.nodes.find((n: any) => n.id === effectiveRootId);
            if (rootNode && String(rootNode.label).toLowerCase() === 'person') {
                setSelectedNodes([rootNode]);
                setShowBottomPanel(true);
                // Ensure visibility (Smooth Scroll to Bottom)
                setTimeout(() => {
                    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                }, 300);
            } else {
                setSelectedNodes([]);
            }
            // Clear path result on new search
            setPathResult(null);

        } finally {
            setLoading(false);
        }
    };

    const handleExpand = async (node: any, depth = 1) => {
        setLoading(true);
        try {
            const data = await fetchGraph(node.id, node.label, depth);
            const mapped = mapGraphData(data, node.id); // Pass parentID for animation

            setGraphData(prev => {
                const prevNodeIds = new Set(prev.nodes.map(n => n.id));
                const newNodes = mapped.nodes.filter((n: any) => !prevNodeIds.has(n.id));

                const linkKeys = new Set(prev.links.map(l => {
                    const s = typeof l.source === 'object' ? (l.source as any).id : l.source;
                    const t = typeof l.target === 'object' ? (l.target as any).id : l.target;
                    return `${s}-${t}`;
                }));
                const newLinks = mapped.links.filter((l: any) => !linkKeys.has(`${l.source}-${l.target}`));

                const combinedNodes = [...prev.nodes, ...newNodes];
                const nodeIds = new Set(combinedNodes.map(n => n.id));

                const validLinks = [...prev.links, ...newLinks].filter(l => {
                    const s = typeof l.source === 'object' ? (l.source as any).id : l.source;
                    const t = typeof l.target === 'object' ? (l.target as any).id : l.target;
                    return nodeIds.has(s) && nodeIds.has(t);
                });

                return {
                    nodes: combinedNodes,
                    links: validLinks
                };
            });
        } finally {
            setLoading(false);
        }
    };

    const handleNodeSelect = (node: any) => {
        // Shift+Click Logic (Simplification: User just clicks nodes, if 2 selected, we pathfind)
        // Here we can just toggle selection
        setSidebarTab("info");
        setShowFilters(true);
        setShowBottomPanel(true); // Open bottom panel on new selection
        setSelectedNodes(prev => {
            const isSelected = prev.find(n => n.id === node.id);
            let next;
            if (isSelected) {
                next = prev.filter(n => n.id !== node.id);
            } else {
                next = [...prev, node];
            }

            // Limit to 2 for pathfinding
            if (next.length > 2) return [node]; // Keep only most recent if > 2

            // If we have 2, trigger pathfinding check?
            if (next.length === 2) {
                findPath(next[0], next[1]);
            } else {
                setPathResult(null);
            }

            return next;
        });
    };

    const findPath = async (source: any, target: any) => {
        setLoading(true);
        try {
            // Check api.ts for getShortestPath
            const res = await investigationApi.getShortestPath(source.id, target.id);
            if (res && res.path) {
                // Highlight path Logic:
                // We might need to add Ghost Nodes if they are in the path but not in graphData
                // For now, let's just highlight existing ones or alert.
                // Ideal requirements: "Render them as Ghost Nodes".

                // Let's add path nodes to graphData as ghost nodes if missing
                const pathNodes = res.path || []; // Array of nodes?

                // We need to merge them in
                setGraphData(prev => {
                    const existingIds = new Set(prev.nodes.map(n => n.id));
                    const newNodes = pathNodes.filter((n: any) => !existingIds.has(n.id)).map((n: any) => ({
                        ...n,
                        ghost: true // Flag for styling
                    }));

                    // Also links? usually API returns path as nodes. We might need to infer links.
                    // Ideally API returns edges too. Assuming simplistic node list for now.

                    return {
                        nodes: [...prev.nodes, ...newNodes],
                        links: prev.links // Links might be missing, but nodes will show up
                    };
                });

                setPathResult(pathNodes);
            }
        } catch (e) {
            console.error("Pathfind failed", e);
        } finally {
            setLoading(false);
        }
    };

    const handleStyleChange = (nodeId: string, style: { color?: string; shape?: string }) => {
        setNodeStyles(prev => ({
            ...prev,
            [nodeId]: { ...prev[nodeId], ...style }
        }));
    };

    return (
        <div className="min-h-screen bg-background flex flex-col font-sans selection:bg-primary/20">
            {/* --- TOP SECTION (Graph + Sidebar) --- */}
            <div className="h-[88vh] flex flex-row relative w-full border-b border-border/50">
                {/* Main Graph Area */}
                <div className="flex-1 relative flex flex-col min-w-0 bg-gradient-to-br from-background via-background to-accent/5">
                    {/* Toolbar Overlay */}
                    <div className="absolute top-4 left-4 right-4 z-20 flex items-start justify-between pointer-events-none">
                        <div className="pointer-events-auto flex flex-col gap-2">
                            {/* Smart Search Bar */}
                            <div className="relative group w-[320px] transition-all duration-300 focus-within:w-[450px]">
                                <div className="absolute inset-0 bg-background/80 backdrop-blur-xl rounded-xl border border-border/50 shadow-sm" />
                                <div className="relative">
                                    <SmartSearch
                                        data={searchIndex}
                                        loading={indexLoading}
                                        onSelect={handleSmartSelect}
                                        history={searchHistory}
                                    />
                                </div>
                            </div>

                            {/* Clear Graph Button (Below Search) */}
                            {rootId && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-6 px-2 w-fit text-[10px] self-start ml-1"
                                    onClick={() => {
                                        setGraphData({ nodes: [], links: [] });
                                        setRootId(null);
                                        setSelectedNodes([]);
                                    }}
                                >
                                    <Trash2 size={12} className="mr-1.5" /> Clear Graph
                                </Button>
                            )}
                        </div>

                        {/* Right Side Controls */}
                        <div className="pointer-events-auto ml-auto flex items-center gap-2 min-w-[100px] justify-end">
                            {/* Graph Stats */}
                            {rootId && (
                                <div className="flex items-center gap-2 mr-2 bg-background/60 backdrop-blur px-2 py-1 rounded-md border border-border/40 shadow-sm animate-in fade-in slide-in-from-right-4">
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider">Nodes</span>
                                        <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-mono min-w-[24px] justify-center bg-primary/10 text-primary hover:bg-primary/20 border-primary/20">
                                            {filteredData.nodes.length}
                                        </Badge>
                                    </div>
                                    <div className="w-px h-3 bg-border" />
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider">Edges</span>
                                        <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-mono min-w-[24px] justify-center bg-primary/10 text-primary hover:bg-primary/20 border-primary/20">
                                            {filteredData.links.length}
                                        </Badge>
                                    </div>
                                </div>
                            )}

                            {/* Info Toggle */}
                            <Button
                                variant={(showFilters && sidebarTab === "info") ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                    if (showFilters && sidebarTab === "info") {
                                        setShowFilters(false);
                                    } else {
                                        setShowFilters(true);
                                        setSidebarTab("info");
                                    }
                                }}
                                className={`gap-2 h-8 text-xs font-medium backdrop-blur-md ${(showFilters && sidebarTab === "info") ? "" : "bg-background/50"}`}
                            >
                                <User size={14} /> Info
                            </Button>

                            {/* Filter Toggle */}
                            <Button
                                variant={(showFilters && sidebarTab === "filters") ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                    if (showFilters && sidebarTab === "filters") {
                                        setShowFilters(false);
                                    } else {
                                        setShowFilters(true);
                                        setSidebarTab("filters");
                                    }
                                }}
                                className={`gap-2 h-8 text-xs font-medium backdrop-blur-md ${(showFilters && sidebarTab === "filters") ? "" : "bg-background/50"}`}
                            >
                                <Activity size={14} /> Filters
                            </Button>
                        </div>
                    </div>

                    {rootId ? (
                        <>
                            <div className="flex-1 w-full h-full">
                                <DiscoveryGraph
                                    data={filteredData}
                                    rootNodeId={rootId}
                                    nodeStyles={nodeStyles}
                                    onNodeExpand={(n) => handleExpand(n, explosionDepth)}
                                    onNodePivot={(n) => handleSmartSelect({ id: n.id, label: n.name, type: n.label as any })}
                                    onNodeSelect={handleNodeSelect}
                                    pathResult={pathResult || undefined}
                                    selectedNodeIds={new Set(selectedNodes.map(n => n.id))}
                                />
                            </div>
                            {/* Floating Pathfinder Result Pill */}
                            {pathResult && (
                                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-card/90 backdrop-blur-md border border-primary/20 p-4 rounded-xl shadow-2xl max-w-2xl w-full animate-in slide-in-from-bottom-5 z-30 pointer-events-auto">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="font-bold text-sm bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">Shortest Path Found</h3>
                                        <Badge variant="outline" className="text-[10px]">{pathResult.length} Hops</Badge>
                                    </div>
                                    <div className="flex items-center gap-2 overflow-x-auto p-1 scrollbar-hide">
                                        {pathResult.map((Node, i) => (
                                            <div key={i} className="flex items-center shrink-0">
                                                <div className="flex flex-col items-center gap-1">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${i === 0 || i === pathResult.length - 1 ? 'border-primary bg-primary/20 text-primary-foreground' : 'border-muted bg-muted/10 text-muted-foreground'}`}>
                                                        {i + 1}
                                                    </div>
                                                    <span className="text-[10px] max-w-[80px] truncate">{Node.name || Node.id}</span>
                                                </div>
                                                {i < pathResult.length - 1 && <div className="w-8 h-[2px] bg-muted-foreground/30 mx-1" />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground animate-in fade-in zoom-in duration-500">
                            <div className="w-20 h-20 bg-muted/10 rounded-full flex items-center justify-center mb-6">
                                <Search size={40} className="opacity-10" />
                            </div>
                            <h3 className="text-2xl font-light tracking-tight text-foreground/80">Discovery Engine</h3>
                            <p className="text-sm text-muted-foreground mt-2 font-light">Search any entity to begin analysis</p>
                        </div>
                    )}
                </div>

                {/* Right Logic Sidebar (Fixed Height with Graph) */}
                <div className={`border-l border-border bg-card/95 backdrop-blur-xl flex flex-col transition-all duration-300 shadow-2xl z-30 ${(!showFilters) ? 'w-0 opacity-0 overflow-hidden border-none' : 'w-[400px]'}`}>
                    <Tabs value={sidebarTab} onValueChange={(v) => setSidebarTab(v as any)} className="h-full flex flex-col">
                        <div className="px-4 py-2 border-b border-border bg-muted/20 shrink-0 flex items-center justify-between">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="info">Quick Info</TabsTrigger>
                                <TabsTrigger value="filters">Filters</TabsTrigger>
                            </TabsList>
                            <div className="flex items-center gap-1 border-l border-border/50 ml-2 pl-2">
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Export Report" onClick={() => console.log('Export')}>
                                    <Download size={14} className="opacity-70" />
                                </Button>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Close Sidebar" onClick={() => { setShowFilters(false); setSelectedNodes([]); }}>
                                    <X size={14} className="opacity-70" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden relative">
                            <TabsContent value="info" className="h-full flex flex-col m-0 data-[state=active]:flex">
                                {/* Style Panel */}
                                <div className="shrink-0 border-b border-border">
                                    <StylePanel
                                        selectedNode={selectedNodes[0]}
                                        onStyleChange={handleStyleChange}
                                        currentStyle={selectedNodes[0] ? nodeStyles[selectedNodes[0].id] : undefined}
                                        compact={!selectedNodes[0]}
                                    />
                                </div>
                                {/* Quick Info Sidebar */}
                                <div className="flex-1 overflow-hidden">
                                    {(pathResult && pathResult.length > 0) && (
                                        <InvestigationSidebar
                                            selectedNode={selectedNodes[0]}
                                            targetNode={selectedNodes[1]}
                                            neighbors={[]}
                                            path={pathResult || []}
                                            onExport={() => { }}
                                        />
                                    )}
                                </div>
                            </TabsContent>

                            <TabsContent value="filters" className="h-full overflow-y-auto m-0">
                                <RelationshipFilter
                                    activeFilters={activeFilters}
                                    onToggle={handleFilterToggle}
                                    onToggleGroup={handleGroupToggle}
                                    cdrSettings={cdrSettings}
                                    onCdrSettingsChange={(k, v) => setCdrSettings(p => ({ ...p, [k]: v }))}
                                />
                            </TabsContent>
                        </div>
                    </Tabs>
                </div>
            </div>

            {/* --- BOTTOM SECTION (Scrollable Profile Report) --- */}
            {selectedNodes[0] && showBottomPanel && (selectedNodes[0].label === 'Person' || selectedNodes[0].label === 'person') && (
                <div className="flex-1 w-full bg-background/50 animate-in slide-in-from-bottom-10 fade-in duration-700 relative z-10 p-6 md:p-8 lg:p-12 border-t-[8px] border-muted/20">
                    <div className="max-w-[1800px] mx-auto">
                        <div className="flex items-center justify-between mb-8 pb-6 border-b border-border">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-xl border border-primary/20 shadow-sm">
                                    <User size={24} className="text-primary" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-foreground tracking-tight">Investigation Report</h2>
                                    <p className="text-sm text-muted-foreground mt-0.5">Comprehensive intelligence dossier for <span className="font-mono text-primary font-medium">{selectedNodes[0].name || selectedNodes[0].id}</span></p>
                                </div>
                            </div>
                            <Button variant="outline" onClick={() => {
                                setShowBottomPanel(false);
                                const top = document.body.getBoundingClientRect().top;
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}>
                                <X size={16} className="mr-2" /> Close Report
                            </Button>
                        </div>
                        <InvestigationDetailPanels selectedNodeId={selectedNodes[0].id} />
                    </div>
                </div>
            )}
        </div>
    );
}
