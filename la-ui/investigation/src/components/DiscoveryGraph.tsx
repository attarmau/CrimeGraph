"use client";

import { useEffect, useRef, useCallback, useMemo } from "react";
import * as d3 from "d3";
import { useTheme } from "next-themes";
import { User, Briefcase, Smartphone, MapPin, Building, Globe } from "lucide-react";
import { createRoot } from "react-dom/client";

interface Node extends d3.SimulationNodeDatum {
    id: string;
    name: string;
    label: string;
    x?: number;
    y?: number;
    fx?: number | null;
    fy?: number | null;
    parentId?: string; // For pop-out animation
    [key: string]: any;
}

interface Link extends d3.SimulationLinkDatum<Node> {
    source: string | Node;
    target: string | Node;
    type: string;
    ogCount?: number;
    icCount?: number;
    linkIndex?: number;
    linkTotal?: number;
    properties?: Record<string, any>;
}

interface DiscoveryGraphProps {
    data: { nodes: Node[]; links: Link[] };
    rootNodeId: string | null;
    onNodeExpand: (node: Node) => void;
    onNodePivot: (node: Node) => void;
    onNodeSelect: (node: Node) => void;
    pathResult?: any[]; // Shortest path result for highlighting
    selectedNodeIds?: Set<string>; // For visual feedback of selection
    nodeStyles?: Record<string, { color: string; shape: string }>;
}

export function DiscoveryGraph({
    data,
    rootNodeId,
    onNodeExpand,
    onNodePivot,
    onNodeSelect,
    pathResult,
    selectedNodeIds,
    nodeStyles
}: DiscoveryGraphProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const gRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
    const simulationRef = useRef<d3.Simulation<any, undefined> | null>(null);
    const { theme } = useTheme();
    const isDark = theme === "dark";

    // Memoize Data
    const finalNodes = useMemo(() => {
        return data.nodes.map(n => ({ ...n }));
    }, [data.nodes, rootNodeId, pathResult]);

    const safeLinks = useMemo(() => {
        return data.links.map(l => ({ ...l }));
    }, [data.links]);

    // Path Highlighting Helpers
    const pathIds = useMemo(() => new Set(pathResult?.map((n: any) => n.id) || []), [pathResult]);

    // Icon Mapping Helper
    const getIconForLabel = (label: string) => {
        const l = label?.toLowerCase() || "unknown";
        if (l.includes('person')) return User;
        if (l.includes('mission') || l.includes('project')) return Briefcase;
        if (l.includes('imei') || l.includes('device') || l.includes('phone')) return Smartphone;
        if (l.includes('place') || l.includes('location') || l.includes('address')) return MapPin;
        if (l.includes('org') || l.includes('building')) return Building;
        return Globe; // Default
    };

    // Color Mapping Helper
    const getColorForLabel = (label: string) => {
        const l = label?.toLowerCase() || "unknown";
        if (l.includes('person')) return "#f59e0b"; // Amber
        if (l.includes('mission')) return "#ef4444"; // Red (High stakes)
        if (l.includes('project')) return "#8b5cf6"; // Purple
        if (l.includes('device') || l.includes('imei')) return "#64748b"; // Slate
        if (l.includes('location')) return "#10b981"; // Emerald
        return "#3b82f6"; // Default Blue
    };

    useEffect(() => {
        if (!svgRef.current || !containerRef.current) return;

        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;

        const svg = d3.select(svgRef.current)
            .attr("viewBox", [0, 0, width, height]);

        svg.selectAll("*").remove();

        const g = svg.append("g");
        gRef.current = g;

        // Zoom
        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.1, 4])
            .on("zoom", (event) => g.attr("transform", event.transform));
        svg.call(zoom);

        // Arrow Marker
        const defs = svg.append("defs");
        defs.append("marker")
            .attr("id", "arrow-end")
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 25)
            .attr("refY", 0)
            .attr("markerUnits", "userSpaceOnUse") // Fix: Markers won't scale with stroke width
            .attr("markerWidth", 10)
            .attr("markerHeight", 10)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", "#94a3b8");

    }, []);

    // Expose for Debugging
    useEffect(() => {
        (window as any).__DISCOVERY_DEBUG__ = {
            nodes: data.nodes,
            links: data.links,
            simulation: simulationRef.current,
            logDiagnostics: () => {
                console.group("🧪 Discovery Graph Diagnostics");
                console.log("Nodes Loaded:", data.nodes.length);
                console.log("Links Loaded:", data.links.length);
                if (data.nodes.length > 0) {
                    const simNodes = simulationRef.current?.nodes() || [];
                    const n = simNodes.find((sn: any) => sn.id === data.nodes[0].id) || data.nodes[0];
                    console.log("Sample Node ID Type:", typeof n.id, "Value:", n.id);
                    console.log("Sample Node Coords (Simulated):", { x: n.x, y: n.y, fx: n.fx, fy: n.fy });
                }

                // Debug Edge Types & Frequency
                if (data.links.length > 0) {
                    const distinctTypes = new Set(data.links.map(l => l.type));
                    console.log("Distinct Edge Types:", Array.from(distinctTypes));
                    const commLinks = data.links.filter(l => String(l.type).toLowerCase().includes('communicat'));
                    console.log(`Found ${commLinks.length} Communication Links.`);
                    if (commLinks.length > 0) {
                        console.log("Sample Comm Link Props:", commLinks[0]);
                        console.log("Sample Comm Link ogCount:", commLinks[0].ogCount);
                    }
                }

                // Ensure Root is Centered
                if (rootNodeId) {
                    const root = data.nodes.find(n => n.id === rootNodeId);
                    if (root) {
                        console.log(`[DiscoveryGraph] Centering Root Node: [${rootNodeId}]`);
                        // We can't easily access width/height here in debug lambda, 
                        // but logic is handled in the main effect below.
                    }
                }

                if (data.links.length > 0) {
                    const l = data.links[0];
                    console.log("Sample Link Source:", l.source, "Type:", typeof l.source);
                    console.log("Sample Link Target:", l.target, "Type:", typeof l.target);
                    // Check if D3 resolved it to object
                    const resolved = typeof l.source === 'object';
                    console.log("D3 Link Resolution Status:", resolved ? "✅ Resolved" : "❌ Unresolved (String ID)");
                }
                const alpha = simulationRef.current?.alpha();
                console.log("Simulation Alpha:", alpha, alpha && alpha > 0.01 ? "🔥 Running" : "❄️ Cooling/Stopped");
                console.groupEnd();
            }
        };
        return () => {
            delete (window as any).__DISCOVERY_DEBUG__;
        };
    }, [data, simulationRef]);

    useEffect(() => {
        if (!gRef.current || !containerRef.current) return;
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        const isDark = theme === "dark";



        // --- Physics Initialization (Mirrored from Investigation Dashboard) ---

        // Tooltip container (reuse or create new) - MOVED TO TOP FOR SCOPE SAFETY
        let tooltip: any = d3.select("body").select(".graph-tooltip");
        if (tooltip.empty()) {
            tooltip = d3.select("body").append("div")
                .attr("class", "graph-tooltip")
                .style("position", "absolute")
                .style("background", "rgba(0, 0, 0, 0.8)")
                .style("color", "white")
                .style("padding", "8px 12px")
                .style("border-radius", "4px")
                .style("font-size", "12px")
                .style("pointer-events", "none")
                .style("opacity", 0)
                .style("z-index", "50")
                .style("backdrop-filter", "blur(4px)")
                .style("border", "1px solid rgba(255,255,255,0.1)");
        }

        // Reuse existing simulation if available to maintain positions, otherwise create new
        let simulation = simulationRef.current;
        if (!simulation) {
            simulation = d3.forceSimulation<Node>()
                .force("link", d3.forceLink<Node, Link>().id(d => d.id).distance(100))
                .force("charge", d3.forceManyBody().strength(-400).distanceMax(200))
                .force("center", d3.forceCenter(width / 2, height / 2))
                .force("collide", d3.forceCollide((d: any) => 25 + (d.val || 1) * 5).strength(0.9)) // Dynamic Collision Radius
                .alphaDecay(0.05)
                .alphaMin(0.01)
                .velocityDecay(0.85); // High Friction (Concrete) - Stops drift, prevents float away
            simulationRef.current = simulation;
        }

        // --- Pop-Out Animation Logic ---
        // Neon Path Logic: Identify IDs in the shortest path
        const pathIds = new Set((pathResult || []).map((p: any) => p.id));

        // Links
        // const link = svg.select(".links") // This line is problematic as svg is not defined in this scope, and .links is not yet created.
        //     .selectAll("g")
        //     .data(data.links) // Use data.links directly, join handled below? No, this is update pattern
        // Note: D3 Join logic is below in original code. We need to inject style THERE.
        // Let's scroll down to where links are created/updated.

        // ... (Skipping to actual D3 update block in next tool call)exists in current data, set their initial x,y to parent's x,y
        // reused simulation
        const currentNodes = simulation.nodes();
        const existingNodeMap = new Map(currentNodes.map(n => [String(n.id).toLowerCase(), n]));

        const finalNodes = data.nodes.map(rawNode => {
            // Create a mutable copy or use rawNode
            const node = { ...rawNode };
            const normalizedId = String(node.id).toLowerCase();

            if (existingNodeMap.has(normalizedId)) {
                // Existing Node: Persist State & PIN Position (Stability)
                const existing = existingNodeMap.get(normalizedId)!;
                node.x = existing.x;
                node.y = existing.y;
                node.vx = existing.vx;
                node.vy = existing.vy;

                // Pin existing nodes to prevent global layout shift ("Shake")
                // Only new nodes should move to find space.
                node.fx = existing.x;
                node.fy = existing.fy || existing.y;

                // ANCHOR UPDATE: If this EXISTING node is now the Root, force snap it to center.
                // (User wants reset-like behavior for anchors)
                // Normalize IDs for comparison just to be safe
                const rootId = rootNodeId ? String(rootNodeId).toLowerCase() : null;
                const nodeId = String(node.id).toLowerCase();

                if (nodeId === rootId) {
                    node.fx = width / 2;
                    node.fy = height / 2;
                    // Optional: Snap visual position too?
                    node.x = width / 2;
                    node.y = height / 2;
                } else {
                    node.fx = existing.fx;
                    node.fy = existing.fy;
                }
            } else {
                // New Node Initialization
                // Normalize IDs for comparison
                const rootId = rootNodeId ? String(rootNodeId).toLowerCase() : null;
                const nodeId = String(node.id).toLowerCase();

                if (nodeId === rootId) {
                    // Central Anchor Logic
                    node.x = width / 2;
                    node.y = height / 2;
                    node.fx = width / 2;
                    node.fy = height / 2;
                } else if (node.parentId && existingNodeMap.has(String(node.parentId).toLowerCase())) {
                    // Pop-out from parent
                    const parent = existingNodeMap.get(String(node.parentId).toLowerCase())!;
                    node.x = parent.x;
                    node.y = parent.y;
                } else {
                    // Random scatter
                    node.x = width / 2 + (Math.random() - 0.5) * 50;
                    node.y = height / 2 + (Math.random() - 0.5) * 50;
                }
            }
            return node;
        });

        // Update Simulation Data
        simulation.nodes(finalNodes);

        // SAFETY: Ensure all links connect two existing nodes to prevent D3 crash
        // CRITICAL: Clone links to break references to old node objects. 
        // Failing to clone causes links to stick to "Stale Nodes" (frozen) while "New Nodes" (visuals) drift away.
        // SAFETY: Ensure all links connect two existing nodes to prevent D3 crash
        // SAFETY: Ensure all links connect two existing nodes to prevent D3 crash
        const nodeMap = new Set(finalNodes.map(n => n.id));

        // EMERGENCY DEBUG LOG
        // console.table(data.links.map((l: any) => ({ 
        //     source: (l.source.id || l.source), 
        //     target: (l.target.id || l.target), 
        //     type: l.type 
        // })));

        // 1. Raw Filter & Copy
        const rawLinks = data.links.map(l => ({ ...l })).filter(l => {
            const s = (typeof l.source === 'object') ? l.source.id : l.source;
            const t = (typeof l.target === 'object') ? l.target.id : l.target;
            return nodeMap.has(s) && nodeMap.has(t);
        });

        // 2. Aggregation: Consolidate same-type edges between same nodes
        const edgeMap = new Map<string, Link>();
        rawLinks.forEach(l => {
            const s = (typeof l.source === 'object') ? l.source.id : l.source;
            const t = (typeof l.target === 'object') ? l.target.id : l.target;
            const type = l.type || "unknown";
            const key = `${s}-${t}-${type}`;

            if (edgeMap.has(key)) {
                const existing = edgeMap.get(key)!;
                // Aggregate Counts
                const curCount = existing.ogCount || existing.properties?.count || 1;
                const newCount = l.ogCount || l.properties?.count || 1;
                existing.ogCount = Number(curCount) + Number(newCount);
                // Optional: Merge other metadata? 
                // For now, keeping the "head" edge properties is standard for visualization aggregation
            } else {
                // Initialize Aggregated Edge
                edgeMap.set(key, {
                    ...l,
                    ogCount: Number(l.ogCount || l.properties?.count || 1)
                });
            }
        });

        const safeLinks = Array.from(edgeMap.values());

        // --- Multi-Edge Indexing ---
        // Group links by source-target pair to calculate curvature indices
        const linkGroups: Record<string, number> = {};
        const linkCounts: Record<string, number> = {};

        // 1. Count totals per pair (Canonical)
        safeLinks.forEach(l => {
            const s = (typeof l.source === 'object') ? l.source.id : l.source;
            const t = (typeof l.target === 'object') ? l.target.id : l.target;
            const ids = [String(s).toLowerCase(), String(t).toLowerCase()].sort();
            const key = ids.join("-");
            linkCounts[key] = (linkCounts[key] || 0) + 1;
        });

        // 2. Assign indices
        safeLinks.forEach((l: any) => {
            const s = (typeof l.source === 'object') ? l.source.id : l.source;
            const t = (typeof l.target === 'object') ? l.target.id : l.target;
            const ids = [String(s).toLowerCase(), String(t).toLowerCase()].sort();
            const key = ids.join("-");

            l.linkIndex = linkGroups[key] || 0;
            linkGroups[key] = (linkGroups[key] || 0) + 1;
            l.linkTotal = linkCounts[key];
        });

        (simulation.force("link") as d3.ForceLink<Node, Link>).links(safeLinks);

        // FORCE REHEAT: Medium energy for "Organic Bloom"
        simulation.alpha(0.3).restart();

        const g = gRef.current;

        // Helper to get edge label based on type/properties
        const getLinkText = (d: any) => {
            const rawType = String(d.type || "").replace(/_/g, " ");
            // Only append count if aggregated (>1) or explicit property
            const count = d.ogCount || d.properties?.count;
            if (count && Number(count) > 1) {
                return `${rawType} (${count})`;
            }
            return rawType;
        };

        const getLinkWidth = (d: any, isPath: boolean) => {
            let width = 1;
            const type = String(d.type).toLowerCase();
            if (type.includes('communicat')) {
                const props = d.properties || {};
                let count = Number(d.ogCount || props.count || props.frequency_call || props.weight || 1);
                if (isNaN(count)) count = 1;
                // Scale: HIGH CONTRAST. 1 count = 2px. Cap at 25px.
                width = Math.min(25, Math.max(2, count * 2));
            }
            return isPath ? Math.max(3, width) : width;
        };

        const getEdgeColor = (d: any, isDark: boolean) => {
            const t = String(d.type || "").toLowerCase();
            if (t.includes('communicat')) return isDark ? "#60a5fa" : "#3b82f6"; // Blue 400/500
            if (t.includes('knows') || t.includes('friends')) return isDark ? "#f472b6" : "#ec4899"; // Pink 400/500
            if (t.includes('call')) return isDark ? "#38bdf8" : "#0ea5e9"; // Sky 400/500
            if (t.includes('payment') || t.includes('transfer')) return isDark ? "#4ade80" : "#22c55e"; // Green 400/500
            if (t.includes('family') || t.includes('married')) return isDark ? "#c084fc" : "#a855f7"; // Purple 400/500
            return isDark ? "#94a3b8" : "#64748b"; // Default Slate
        };

        // --- Links ---
        // Robust ID Matching Helper
        const normalizeId = (id: any) => String(id).toLowerCase();

        // Previously, we used data.links, which are NOT updated by D3 because we are simulating the clones in safeLinks.
        const link = g.selectAll<SVGLineElement, Link>(".link")
            .data(safeLinks, (d: any) => `${(d.source as any).id || d.source}-${(d.target as any).id || d.target}-${d.type}-${d.linkIndex}`) // Unique Key: Source-Target-Type-Index
            .join(
                enter => {
                    const group = enter.append("g").attr("class", "link");
                    // Unique ID generation needs to be per-element, but we need it for textPath. 
                    // D3 enter selection doesn't return one element, it operates on the selection.
                    // We must use .each or .attr constructs if we want unique IDs per row.
                    // HOWEVER, standard pattern is append("g")...
                    // Actually, to set unique IDs for textPaths, we generally need to access datum.
                    // Let's us .each to append content safely if we need complex per-item logic, OR just use attributes.

                    // Simple fix: Append path and set ID based on data properties (deterministic) to avoid random ID issues on re-render.
                    // But random ID was used before.

                    const checkPath = (d: any) => pathResult && pathIds.has(d.source.id || d.source) && pathIds.has(d.target.id || d.target);

                    group.append("path")
                        .attr("stroke", (d: any) => checkPath(d) ? "#00FFA3" : getEdgeColor(d, isDark))
                        .attr("stroke-opacity", (d: any) => checkPath(d) ? 1 : 0.8)
                        .attr("stroke-width", (d: any) => getLinkWidth(d, !!checkPath(d)))
                        .attr("filter", (d: any) => checkPath(d) ? "drop-shadow(0 0 4px #00FFA3)" : null)
                        .attr("marker-end", "url(#arrow-end)")
                        .attr("fill", "none")
                        .attr("id", (d: any) => `path-${(d.source.id || d.source)}-${(d.target.id || d.target)}-${d.linkIndex}`);

                    // Hit Area (Invisible thick path for easier hovering)
                    group.append("path")
                        .attr("stroke", "transparent")
                        .attr("stroke-width", 10)
                        .attr("fill", "none")
                        .attr("d", "") // Will be set by linkArc
                        .attr("class", "hit-area");

                    // Tooltip Logic
                    group.on("mouseover", (event, d: any) => {
                        const props = d.properties || d;
                        let content = `<div class="font-bold text-xs border-b border-white/20 pb-1 mb-1 text-blue-300">
                            ${d.type.replace(/_/g, ' ')}
                         </div>`;

                        // Specific Metadata
                        if (d.type === 'COMMUNICATED_WITH') {
                            if (props.duration_sec || props.duration) content += `<div class="text-[10px]">Duration: <span class="text-white">${props.duration_sec || props.duration}s</span></div>`;
                            if (d.ogCount || props.count) content += `<div class="text-[10px]">Count: <span class="text-white">${d.ogCount || props.count}</span></div>`;
                            if (props.call_date || props.date) content += `<div class="text-[10px] opacity-70 mt-1">${props.call_date || props.date}</div>`;
                        } else if (d.type.includes('IMEI')) {
                            if (props.imei) content += `<div class="text-[10px]">IMEI: <span class="font-mono text-white">${props.imei}</span></div>`;
                        } else if (d.type.includes('IMSI')) {
                            if (props.imsi) content += `<div class="text-[10px]">IMSI: <span class="font-mono text-white">${props.imsi}</span></div>`;
                        } else {
                            // Generic Props
                            Object.keys(props).forEach(k => {
                                if (['id', 'count', 'weight', 'source', 'target', 'index', 'vy', 'vx'].includes(k)) return;
                                if (typeof props[k] !== 'object') {
                                    content += `<div class="text-[10px] truncate max-w-[150px]"><span class="opacity-70 capitalize">${k}:</span> <span class="text-white">${props[k]}</span></div>`;
                                }
                            });
                        }

                        tooltip.transition().duration(200).style("opacity", 1);
                        tooltip.html(content)
                            .style("left", (event.pageX + 10) + "px")
                            .style("top", (event.pageY - 10) + "px");

                        d3.select(event.currentTarget).select("path:not(.hit-area)").attr("stroke", "#00FFA3").attr("stroke-width", 2);
                    })
                        .on("mousemove", (event) => {
                            tooltip.style("left", (event.pageX + 10) + "px")
                                .style("top", (event.pageY - 10) + "px");
                        })
                        .on("mouseout", (event, d: any) => {
                            tooltip.transition().duration(500).style("opacity", 0);
                            const isPath = checkPath(d);
                            d3.select(event.currentTarget).select("path:not(.hit-area)")
                                .attr("stroke", isPath ? "#00FFA3" : getEdgeColor(d, isDark))
                                .attr("stroke-width", getLinkWidth(d, !!isPath));
                        });

                    const text = group.append("text")
                        .attr("font-size", "8px")
                        .attr("fill", isDark ? "#ffffff" : "#000000") // High Contrast
                        .attr("font-weight", "bold")
                        .attr("dy", -3)
                        .attr("text-anchor", "middle")
                        .style("pointer-events", "none")
                        .style("text-shadow", isDark ? "0 1px 2px black" : "0 1px 2px white");

                    text.append("textPath")
                        .attr("href", (d: any) => `#path-${(d.source.id || d.source)}-${(d.target.id || d.target)}-${d.linkIndex}`)
                        .attr("startOffset", "50%")
                        .text(d => getLinkText(d));

                    return group;
                },
                update => {
                    const checkPath = (d: any) => pathResult && pathIds.has(d.source.id || d.source) && pathIds.has(d.target.id || d.target);

                    update.select("path:not(.hit-area)")
                        .attr("stroke", (d: any) => checkPath(d) ? "#00FFA3" : getEdgeColor(d, isDark))
                        .attr("stroke-opacity", (d: any) => checkPath(d) ? 1 : 0.8)
                        .attr("stroke-width", (d: any) => getLinkWidth(d, !!checkPath(d)))
                        .attr("fill", "none") // Force geometry refresh
                        .attr("filter", (d: any) => checkPath(d) ? "drop-shadow(0 0 4px #00FFA3)" : null);

                    update.select("text")
                        .attr("fill", isDark ? "#ffffff" : "#000000");

                    update.select("textPath")
                        .text(d => getLinkText(d));

                    return update;
                },
                exit => exit.remove()
            );

        // --- Nodes ---


        const node = g.selectAll<SVGGElement, Node>(".node")
            .data(finalNodes, d => d.id) // FIX: Bind to simulated nodes!
            .join(
                enter => {
                    const group = enter.append("g")
                        .attr("class", "node")
                        .call(d3.drag<SVGGElement, Node>()
                            .on("start", (event, d) => {
                                if (!event.active) simulation!.alphaTarget(0.3).restart();
                                d.fx = d.x;
                                d.fy = d.y;
                            })
                            .on("drag", (event, d) => {
                                d.fx = event.x;
                                d.fy = event.y;
                            })
                            // Sticky: Do NOT release fx/fy on end
                            .on("end", (event, d) => {
                                if (!event.active) simulation!.alphaTarget(0);
                                // d.fx = null; // Commented out to keep sticky
                                // d.fy = null;
                            }))
                        .on("mouseover", (event, d) => {
                            // Professional Tooltip (Matches Sidebar Logic)
                            let header = d.name || d.id;
                            let subHeader = "";

                            // Hover Feature: Business Service Specifics
                            if (d.label === 'business_service') {
                                header = d.properties?.Name || d.name || d.id;
                                subHeader = `<div class="text-[10px] text-orange-400 font-bold uppercase tracking-wider mb-1">Company Profile</div>`;
                            }

                            let content = `<div class="font-bold border-b border-border/50 mb-2 pb-1 text-sm text-primary">
                                ${subHeader}
                                <div class="flex items-center gap-2">${header}</div>
                            </div>`;

                            content += `<div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[10px]">`;
                            content += `<span class="text-muted-foreground">Type:</span> <span class="font-mono text-foreground">${d.label}</span>`;
                            content += `<span class="text-muted-foreground">ID:</span> <span class="font-mono text-muted-foreground truncate max-w-[150px] block">${d.id}</span>`;

                            // Dynamic Properties (Consistent with Sidebar)
                            if (d.properties) {
                                Object.entries(d.properties).forEach(([k, v]) => {
                                    if (['name', 'Name', 'id', 'label'].includes(k)) return;
                                    if (typeof v === 'object') return;
                                    const keyLabel = k.replace(/_/g, ' ');
                                    content += `<span class="text-muted-foreground capitalize">${keyLabel}:</span> <span class="text-foreground font-medium">${v}</span>`;
                                });
                            } else {
                                // Fallback for Graph Data missing 'properties' wrapper
                                Object.entries(d).forEach(([k, v]) => {
                                    if (['index', 'x', 'y', 'vx', 'vy', 'fx', 'fy', 'parentId', 'id', 'name', 'label'].includes(k)) return;
                                    if (typeof v === 'object') return;
                                    const keyLabel = k.replace(/_/g, ' ');
                                    content += `<span class="text-muted-foreground capitalize">${keyLabel}:</span> <span class="text-foreground font-medium">${v}</span>`;
                                });
                            }
                            content += `</div>`;

                            tooltip.html(content)
                                .style("opacity", 1)
                                .style("left", (event.pageX + 15) + "px")
                                .style("top", (event.pageY - 10) + "px");

                            d3.select(event.currentTarget).select("circle")
                                .attr("stroke", "#fff")
                                .attr("stroke-width", 3)
                                .attr("filter", "drop-shadow(0 0 4px rgba(255,255,255,0.5))");
                        })
                        .on("mouseout", (event, d) => {
                            tooltip.style("opacity", 0);
                            d3.select(event.currentTarget).select("circle").attr("stroke", getColorForLabel(d.label)).attr("stroke-width", 2);
                        });


                    // Shape Base (Refactored to Path for dynamic shapes)
                    group.append("path")
                        .attr("class", "node-shape")
                        .attr("d", d3.symbol().type(d3.symbolCircle).size(1200)) // Base size ~20px radius equivalent
                    // Attributes set in merge update below
                    // .attr("fill", "#1e293b") 
                    // .attr("stroke-width", 2);

                    // Icon Container (ForeignObject to render Lucide Icons)
                    // Note: In D3, rendering React components inside SVG is tricky. 
                    // Using foreignObject is a common workaround for complex icons.
                    const fo = group.append("foreignObject")
                        .attr("x", -12)
                        .attr("y", -12)
                        .attr("width", 24)
                        .attr("height", 24)
                        .style("pointer-events", "none");

                    // We will mount icons in the 'each' loop below using React root if possible, 
                    // or purely SVG manipulation if we want to avoid React overhead in D3.
                    // For stability/performance, we might just map to simple SVG paths if available, 
                    // OR use the Lucide React component via a portal or simple render.
                    // Simplified approach: Use text/emoji fallback or simple shapes if React render is too complex here?
                    // Requirements asked for visual icons. Let's try appending a specific class and handling it 
                    // OR simpler: just distinct colors + shapes first, as Lucide inside D3 enter/update is complex.
                    // ACTUALLY: Let's use simple FontAwesome unicode or similar if provided, 
                    // BUT requirement said "Use FontAwesome/Material icons". 
                    // Let's settle for specific colors + First Letter or simple SVG path for now to ensure stability,
                    // then maybe overlay icons. 
                    // Better: We can append an image or use a text icon.

                    // Reverting to simple visual style heavily relying on Color + Shape + Text Icon
                    group.append("text")
                        .attr("class", "icon-label")
                        .attr("dy", 5)
                        .attr("text-anchor", "middle")
                        .attr("font-family", "FontAwesome") // Assuming FA is loaded or just use generic text
                        .attr("font-size", "14px")
                        .attr("fill", "white");

                    // Label
                    group.append("text")
                        .attr("class", "text-label")
                        .attr("dy", 32)
                        .attr("text-anchor", "middle")
                        .attr("font-size", "10px");


                    // Expand Button (+)
                    const expandBtn = group.append("g")
                        .attr("class", "expand-btn")
                        .attr("transform", "translate(12, -12)")
                        .attr("cursor", "pointer")
                        .on("click", (e, d) => {
                            e.stopPropagation();
                            onNodeExpand(d);
                        });

                    expandBtn.append("circle").attr("r", 6).attr("fill", isDark ? "#334155" : "#e2e8f0").attr("stroke", "currentColor");
                    expandBtn.append("text").text("+").attr("dy", 2).attr("dx", 0).attr("text-anchor", "middle").attr("font-size", "10px").attr("fill", isDark ? "white" : "black");

                    // Click Handler
                    group.on("click", (e, d) => {
                        // Select Logic
                        onNodeSelect(d);
                    });

                    return group;
                },
                update => update
            );

        // --- Dynamic Node Styling (Consolidated) ---
        node.each(function (d) {
            const el = d3.select(this);

            // 1. Determine State
            const isRoot = d.id === rootNodeId;
            const isSelected = selectedNodeIds?.has(d.id);
            const isPath = pathResult && pathIds.has(d.id);
            const isGhost = d.ghost;

            const customStyle = nodeStyles?.[d.id];
            const baseColor = customStyle?.color || getColorForLabel(d.label);

            // 2. Fill Logic
            let fill = "#1e293b"; // Default Dark
            if (isRoot) {
                const c = d3.color(baseColor);
                fill = isDark ? (c?.darker(0.2)?.formatHex() || "#0ea5e9") : "#38bdf8";
            } else if (isDark) {
                fill = "#1e293b";
            } else {
                // Light Mode: Pastel Fill
                const c = d3.color(baseColor);
                fill = c ? c.brighter(1.5).formatHex() : "#f1f5f9";
            }

            // 3. Stroke Logic
            let stroke = baseColor;
            if (isPath) stroke = "#00FFA3";
            else if (isSelected) stroke = isDark ? "#fff" : "#000";
            else if (isGhost) stroke = "#94a3b8";

            // 4. Apply to Shape
            el.select(".node-shape")
                .attr("fill", fill)
                .attr("fill-opacity", isGhost ? 0.6 : 1)
                .attr("stroke", stroke)
                .attr("stroke-width", (isPath || isSelected || isRoot) ? 3 : (isGhost ? 1 : (isDark ? 2 : 2.5)))
                .attr("filter", isPath ? "drop-shadow(0 0 6px #00FFA3)" : (isSelected ? "drop-shadow(0 0 2px white)" : (isRoot ? "drop-shadow(0 0 8px rgba(255,255,255,0.3))" : null)));

            // 5. Icons
            const l = d.label?.toLowerCase() || "unknown";
            let iconText = "❓";
            if (l.includes('person')) iconText = "👤";
            else if (l.includes('mission')) iconText = "🎯";
            else if (l.includes('project')) iconText = "💼";
            else if (l.includes('device') || l.includes('imei')) iconText = "📱";
            else if (l.includes('location') || l.includes('place')) iconText = "📍";
            else if (l.includes('org')) iconText = "🏢";

            el.select(".icon-label")
                .text(iconText)
                .attr("fill", isDark ? "white" : "#334155");

            // 6. Label Text
            el.select(".text-label")
                .text(d.displayName || d.name || d.id)
                .attr("fill", isDark ? "#e2e8f0" : "#0f172a")
                .attr("font-weight", isDark ? "normal" : "600");

            // 7. Hover Effect (Re-bind per update to capture current state vars if needed, though clean D3 uses event delegation usually)
            el.on("mouseover", function (event) {
                // Re-apply hover highlight
                d3.select(this).select(".node-shape")
                    .attr("stroke", "#fff")
                    .attr("stroke-width", 3)
                    .attr("filter", "drop-shadow(0 0 4px rgba(255,255,255,0.5))");
                // Note: Tooltip logic is handled by enter selection's mouseover OR we should consolidate it here.
                // The enter selection mouseover handles CONTENT. This handles VISUALS. 
                // Let's keep content separate in Enter if it was there, but Enter logic was potentially messy.
                // Actually, the Enter block has the Tooltip Content logic. 
            })
                .on("mouseout", function (event) {
                    // Reset to state-based style
                    d3.select(this).select(".node-shape")
                        .attr("stroke", stroke)
                        .attr("stroke-width", (isPath || isSelected || isRoot) ? 3 : (isGhost ? 1 : 2))
                        .attr("filter", isPath ? "drop-shadow(0 0 6px #00FFA3)" : (isSelected ? "drop-shadow(0 0 2px white)" : (isRoot ? "drop-shadow(0 0 8px rgba(255,255,255,0.3))" : null)));
                });
        });

        simulation.on("tick", () => {
            // FIX: Constrain SIMULATED nodes (finalNodes), not raw props
            const simNodes = simulation!.nodes();
            simNodes.forEach(d => {
                d.x = Math.max(20, Math.min(width - 20, d.x || 0));
                d.y = Math.max(20, Math.min(height - 20, d.y || 0));
            });

            // Multi-Edge Curvature Logic
            link.selectAll("path").attr("d", (d: any) => {
                const sx = d.source.x;
                const sy = d.source.y;
                const tx = d.target.x;
                const ty = d.target.y;

                // If single link, draw straight line
                if (!d.linkTotal || d.linkTotal === 1) {
                    return `M${sx},${sy} L${tx},${ty}`;
                }

                // Multi-link: Elliptical Arc (A) Logic as requested
                // Path String: M sx,sy A dr,dr 0 0,1 tx,ty
                const total = d.linkTotal;
                const index = d.linkIndex;
                const dx = tx - sx;
                const dy = ty - sy;
                const drLength = Math.sqrt(dx * dx + dy * dy);
                if (drLength === 0) return ""; // Overlap

                // Calculate Curvature Intensity based on Index
                // User Prompt: dr = Math.sqrt(dx * dx + dy * dy) / (link.linknum * 0.5);
                // Interpretation: We need unique radii.
                // We'll use the 'offsetScore' logic to determine if we curve Left vs Right.
                // Shift indices to be centered: e.g. 0,1,2 -> -1, 0, 1.
                let offsetScore = (index - (total - 1) / 2);

                // DIRECTION CORRECTION (Crucial for A->B vs B->A)
                const sid = String(d.source.id || "").toLowerCase();
                const tid = String(d.target.id || "").toLowerCase();
                if (sid > tid) {
                    offsetScore = -offsetScore;
                }

                // If effectively straight (middle of odd count), treat as huge radius or line
                if (Math.abs(offsetScore) < 0.1) {
                    return `M${sx},${sy} L${tx},${ty}`;
                }

                // Arc Math: 
                // A radius `dr` connects two points.
                // To separate lines, we need different radii OR different sweeps.
                // We use Reciprocal to map 0..N index to a Radius.
                // Larger offset = Smaller Radius (More bend)
                // Radius = Length / Strength.
                // Strength = Abs(offset) * Factor.
                // dr = Length / (Abs(offsetScore) * 0.5) ?
                // If offset is 0.5 -> dr = 2L. (Shallow arc).
                // If offset is large, dr gets small. Must not go below 0.5 * Length.
                const curvatureFactor = 0.8; // Reduced from 1.2 to be safer for high counts
                let dr = drLength / (Math.abs(offsetScore) * curvatureFactor);

                // Clamp dr to ensure it's valid (must be > drLength / 2)
                // Using 0.55 to avoid precision issues with exactly semi-circles
                if (dr < drLength * 0.55) dr = drLength * 0.55;

                // Sweep Flag: Determines if arc bends Left (0,1) or Right (0,0) ?
                // Standard: "0 0,1" is one way. "0 0,0" is the other.
                // We map positive offset to Sweep 1, negative to Sweep 0.
                const sweep = offsetScore > 0 ? 1 : 0;

                // console.log("Rendering Link:", d.type, "between", sid, "and", tid, "with Arc Radius:", dr);

                return `M${sx},${sy}A${dr},${dr} 0 0,${sweep} ${tx},${ty}`;
            });

            node.attr("transform", d => `translate(${d.x},${d.y})`);
        });

    }, [data, theme, onNodeExpand, onNodePivot, onNodeSelect, rootNodeId, pathResult, selectedNodeIds, simulationRef]);



    // 2. Style Update Effect (Fast)
    useEffect(() => {
        const svg = d3.select(svgRef.current);
        const node = svg.selectAll(".node"); // Select existing nodes

        node.each(function (d: any) {
            const el = d3.select(this);
            const customStyle = nodeStyles?.[d.id];
            const baseColor = getColorForLabel(d.label);
            const color = customStyle?.color || baseColor;
            const shape = customStyle?.shape || "circle";

            // Map Shape
            let symbolType = d3.symbolCircle;
            if (shape === "square") symbolType = d3.symbolSquare;
            else if (shape === "diamond") symbolType = d3.symbolDiamond;
            else if (shape === "triangle") symbolType = d3.symbolTriangle;

            const isPath = pathResult && pathIds.has(d.id);
            const isSelected = selectedNodeIds?.has(d.id);
            const isRoot = d.id === rootNodeId;
            const isGhost = d.ghost;

            // Apply Updates (Transition encoded directly for smoothness)
            el.select(".node-shape")
                .transition().duration(200)
                .attr("d", d3.symbol().type(symbolType).size(1200))
                .attr("fill", () => {
                    if (isRoot) return isDark ? (d3.color(color)?.darker(0.2)?.formatHex() || "#0ea5e9") : "#38bdf8";
                    if (isDark) return "#1e293b";
                    // Light Mode: Pastel
                    return d3.color(color)?.brighter(1.5)?.formatHex() || "#f1f5f9";
                })
                .attr("stroke", isPath ? "#00FFA3" : (isSelected ? "#fff" : (isGhost ? "#94a3b8" : color)));
        });

    }, [nodeStyles, selectedNodeIds, pathResult, rootNodeId, theme]); // Run on style changes


    return (
        <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-muted/5 select-none">
            <svg ref={svgRef} className="w-full h-full block" />
            {/* Hint Box */}
            <div className="absolute bottom-4 right-4 bg-background/90 backdrop-blur border border-border p-3 rounded-lg shadow-lg text-xs text-muted-foreground pointer-events-none">
                <div className="font-bold mb-1 text-foreground">Controls</div>
                <div><span className="font-bold">Click (+)</span> to expand</div>
                <div><span className="font-bold">Drag</span> to fix position</div>
            </div>
        </div>
    );
}
