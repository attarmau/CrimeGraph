"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import * as d3 from "d3";
import { useTheme } from "next-themes";

interface Node extends d3.SimulationNodeDatum {
    id: string;
    name: string;
    label: string;
    [key: string]: any;
}

interface Link extends d3.SimulationLinkDatum<Node> {
    source: string | Node;
    target: string | Node;
    type: string;
    [key: string]: any;
}

interface AdvancedNetworkGraphProps {
    data: {
        nodes: Node[];
        links: Link[];
    };
    onPivot?: (node: Node) => void;
    onNodeExpand?: (node: Node) => void;
    onNodeCollapse?: (node: Node) => void;
    onNodeContextMenu?: (event: MouseEvent, node: Node) => void;
    onNodeShiftClick?: (node: Node) => void;
    onNodeClick?: (node: Node) => void;
    onNodeHover?: (node: Node | null) => void;
    nodeConfigs?: Record<string, any>;
    selectedNodeId?: string | null;
    highlightDepth?: number;
    minCalls?: number;
    seeds?: Set<string>;
    customNodeStyles?: Record<string, { color?: string; shape?: string }>;
}

export interface NetworkGraphRef {
    resetZoom: () => void;
}

export const AdvancedNetworkGraph = forwardRef<NetworkGraphRef, AdvancedNetworkGraphProps>(
    ({ data, onPivot, onNodeExpand, onNodeCollapse, onNodeContextMenu, nodeConfigs, customNodeStyles, onNodeClick, onNodeShiftClick, onNodeHover, selectedNodeId, highlightDepth = 1, minCalls = 0, seeds, path = [] }, ref) => {
        const svgRef = useRef<SVGSVGElement>(null);
        const containerRef = useRef<HTMLDivElement>(null);
        const gRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
        const { theme } = useTheme();
        const isDark = theme === "dark";



        // Draw shapes helper
        const drawShape = (selection: any, shape: string, size: number) => {
            selection.selectAll("*").remove();
            if (shape === "hexagon") {
                const r = size;
                const angle = (2 * Math.PI) / 6;
                const points = Array.from({ length: 6 }, (_, i) => {
                    const x = r * Math.cos(i * angle);
                    const y = r * Math.sin(i * angle);
                    return `${x},${y}`;
                }).join(" ");
                selection.append("polygon").attr("points", points);
            } else if (shape === "square") {
                selection.append("rect")
                    .attr("x", -size).attr("y", -size)
                    .attr("width", size * 2).attr("height", size * 2)
                    .attr("rx", 4);
            } else {
                selection.append("circle").attr("r", size);
            }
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

            const zoom = d3.zoom<SVGSVGElement, unknown>()
                .scaleExtent([0.1, 8])
                .on("zoom", (event) => g.attr("transform", event.transform));
            svg.call(zoom);

            const defs = svg.append("defs");
            defs.append("marker")
                .attr("id", "adv-arrow-end")
                .attr("viewBox", "0 -5 10 10")
                .attr("refX", 20)
                .attr("refY", 0)
                .attr("markerWidth", 6)
                .attr("markerHeight", 6)
                .attr("orient", "auto")
                .append("path")
                .attr("d", "M0,-5L10,0L0,5")
                .attr("fill", "#94a3b8");

        }, []);

        useEffect(() => {
            if (!gRef.current || !containerRef.current) return;
            const width = containerRef.current.clientWidth;
            const height = containerRef.current.clientHeight;

            const simulation = d3.forceSimulation<Node>(data.nodes)
                .force("link", d3.forceLink<Node, Link>(data.links).id(d => d.id).distance(100))
                .force("charge", d3.forceManyBody().strength(-400).distanceMax(200))
                .force("center", d3.forceCenter(width / 2, height / 2))
                .force("collide", d3.forceCollide(45))
                .alphaDecay(0.08)
                .alphaMin(0.01)
                .velocityDecay(0.6);

            // 1. The 2-Second Freeze (Hard Stop)
            setTimeout(() => {
                simulation.stop();
            }, 2000);

            const g = gRef.current;
            const isDark = theme === "dark";

            // Links
            const link = g.selectAll<SVGLineElement, Link>(".link")
                .data(data.links, d => `${(d.source as any).id || d.source}-${(d.target as any).id || d.target}`)
                .join(
                    enter => {
                        const group = enter.append("g").attr("class", "link");
                        group.append("path")
                            .attr("id", (d: any) => `edge-path-${d.index ?? `${(d.source.id || d.source)}-${(d.target.id || d.target)}`}`) // Use index for uniqueness
                            .attr("stroke", isDark ? "#475569" : "#cbd5e1")
                            .attr("stroke-opacity", 0.6)
                            .attr("marker-end", "url(#adv-arrow-end)")
                            .attr("fill", "none");

                        // Helper for Label Logic
                        const getLabel = (d: any) => {
                            const s = d.source;
                            const t = d.target;
                            const sLabel = (typeof s === 'object' ? s.label : '').toLowerCase();
                            const tLabel = (typeof t === 'object' ? t.label : '').toLowerCase();

                            // Logic-Based Labeling
                            if (sLabel === 'person' && tLabel === 'person') {
                                const og = Number(d.properties?.og_count) || 0;
                                const ic = Number(d.properties?.ic_count) || 0;
                                if ((og + ic) > 50) return "Frequent Contact";
                                return d.properties?.relationship || "Associate";
                            }
                            if ((sLabel === 'person' && tLabel === 'project') || (sLabel === 'project' && tLabel === 'person')) return "Assigned to";
                            if (sLabel === 'person' && ['imei', 'imsi', 'mobile_device'].includes(tLabel)) return "User of";
                            if (['imei', 'imsi', 'mobile_device'].includes(sLabel) && tLabel === 'person') return "Owner of";
                            if (sLabel === 'person' && ['place', 'location', 'building', 'carpark', 'base_station'].includes(tLabel)) return "Visited";
                            if (['place', 'location', 'building', 'carpark', 'base_station'].includes(sLabel) && tLabel === 'person') return "Located at";

                            return d.type || "";
                        };

                        const text = group.append("text")
                            .attr("font-size", "10px") // Optimized for visibility
                            .attr("font-weight", "500")
                            .attr("font-family", "Inter, sans-serif")
                            .attr("fill", isDark ? "#e2e8f0" : "#475569") // Higher contrast text
                            .attr("text-anchor", "middle")
                            .attr("dy", -3)
                            .style("pointer-events", "none")
                            .style("paint-order", "stroke")
                            .style("stroke", isDark ? "#020617" : "#ffffff")
                            .style("stroke-width", "3px")
                            .style("stroke-linecap", "butt")
                            .style("stroke-linejoin", "round");

                        text.append("textPath")
                            .attr("href", (d: any) => `#edge-path-${d.index ?? `${(d.source.id || d.source)}-${(d.target.id || d.target)}`}`)
                            .attr("startOffset", "50%")
                            .text((d: any) => getLabel(d));

                        return group as any;
                    },
                    update => update,
                    exit => exit.remove()
                );

            // Special Vis: Bi-Directional or Path Highlight
            link.select("path")
                .attr("stroke-width", (d: Link) => {
                    // Check regular property or if we have calculated og/ic
                    const og = Number(d.properties?.og_count) || 0;
                    const ic = Number(d.properties?.ic_count) || 0;
                    // Bi-directional check
                    if (og > 0 && ic > 0) return 4;

                    // Path highlight
                    if (Array.isArray(path) && path.length > 1) {
                        // Check if this link connects two nodes in the path
                        const s = typeof d.source === 'object' ? d.source.id : d.source;
                        const t = typeof d.target === 'object' ? d.target.id : d.target;

                        // We need to see if s and t are adjacent in the path array
                        const sIdx = path.indexOf(String(s));
                        const tIdx = path.indexOf(String(t));

                        if (sIdx !== -1 && tIdx !== -1 && Math.abs(sIdx - tIdx) === 1) {
                            return 4;
                        }
                    }

                    return 2;
                })
                .attr("stroke", (d: Link) => {
                    const og = Number(d.properties?.og_count) || 0;
                    const ic = Number(d.properties?.ic_count) || 0;
                    if (og > 0 && ic > 0) return isDark ? "#8b5cf6" : "#7c3aed"; // Purple for mutual

                    // Path highlight
                    if (Array.isArray(path) && path.length > 1) {
                        const s = typeof d.source === 'object' ? d.source.id : d.source;
                        const t = typeof d.target === 'object' ? d.target.id : d.target;
                        const sIdx = path.indexOf(String(s));
                        const tIdx = path.indexOf(String(t));
                        if (sIdx !== -1 && tIdx !== -1 && Math.abs(sIdx - tIdx) === 1) {
                            return "#d946ef"; // Magenta for path
                        }
                    }

                    return isDark ? "#475569" : "#cbd5e1";
                });

            link.select("text").text(d => d.type);

            // Nodes
            const node = g.selectAll<SVGGElement, Node>(".node")
                .data(data.nodes, d => d.id)
                .join(
                    enter => {
                        const isRoot = (d: any) => d.fx === width / 2 && d.fy === height / 2;
                        const group = enter.append("g")
                            .attr("class", d => `node ${d.fx ? 'root-node' : ''}`)

                        // 1. Invisible Interaction circle (30px radius) for stability
                        group.append("circle")
                            .attr("r", 30)
                            .attr("fill", "transparent")
                            .attr("stroke", "none");

                        group.call(d3.drag<SVGGElement, Node>()
                            .on("start", (event, d) => {
                                if (!event.active) simulation.alphaTarget(0.05).restart();
                                d.fx = d.x;
                                d.fy = d.y;
                            })
                            .on("drag", (event, d) => {
                                d.fx = event.x;
                                d.fy = event.y;
                            })
                            .on("end", (event, d) => {
                                if (!event.active) simulation.alphaTarget(0);
                            }));

                        group.append("g").attr("class", "shape");
                        group.append("text")
                            .attr("dy", 30)
                            .attr("text-anchor", "middle")
                            .attr("font-size", "10px")
                            .attr("fill", isDark ? "#fff" : "#000")
                            .style("pointer-events", "none");


                        // Events
                        group.on("contextmenu", (e, d) => {
                            e.preventDefault();
                            if (onNodeContextMenu) {
                                onNodeContextMenu(e, d);
                                return;
                            }
                            if (onPivot) {
                                data.nodes.forEach(n => {
                                    n.fx = null;
                                    n.fy = null;
                                });
                                d.fx = width / 2;
                                d.fy = height / 2;
                                simulation.alpha(1).restart();
                                onPivot(d);
                            }
                        });

                        group.on("click", (e, d) => {
                            // Check for Shift+Click
                            if (e.shiftKey && onNodeShiftClick) {
                                onNodeShiftClick(d);
                            } else if (onNodeClick) {
                                onNodeClick(d);
                            }
                        });

                        group.on("mouseover", (e, d) => {
                            d3.select(e.currentTarget).select(".shape")
                                .attr("stroke", "#0ea5e9")
                                .attr("stroke-width", 3);
                            if (onNodeHover) onNodeHover(d);
                        });

                        group.on("mouseout", (e) => {
                            // Check if this node is selected or path-highlighted? 
                            // For now, strict reset.
                            d3.select(e.currentTarget).select(".shape")
                                .attr("stroke", isDark ? "#fff" : "#000")
                                .attr("stroke-width", 1);
                            if (onNodeHover) onNodeHover(null);
                        });

                        return group as any;
                    },
                    update => update,
                    exit => exit.remove()
                );

            node.each(function (d) {
                const el = d3.select(this);
                const custom = customNodeStyles?.[d.id];
                const config = nodeConfigs?.[d.label];

                // Shape Logic: Custom -> Config -> Defaults (Bridge Entities)
                let shape = custom?.shape || config?.shape;
                if (!shape) {
                    const l = d.label?.toLowerCase() || "";
                    if (l === "person") shape = "circle";
                    else if (l === "imei" || l === "imsi" || l === "mobile_device") shape = "hexagon";
                    else if (l === "project" || l === "mission") shape = "diamond"; // Diamonds for Ops
                    else if (l === "place" || l === "location" || l === "building" || l === "carpark") shape = "square";
                    else shape = "circle"; // Fallback
                }

                // Color Logic: Custom -> Config -> Tailwind Map -> Defaults
                const tailwindColors: Record<string, string> = {
                    blue: "#3b82f6", red: "#ef4444", green: "#22c55e", emerald: "#10b981",
                    yellow: "#eab308", purple: "#a855f7", pink: "#ec4899", indigo: "#6366f1",
                    orange: "#f97316", cyan: "#06b6d4", teal: "#14b8a6", lime: "#84cc16",
                    fuchsia: "#d946ef", rose: "#f43f5e", amber: "#f59e0b", sky: "#0ea5e9"
                };

                let color = isDark ? "#94a3b8" : "#cbd5e1"; // Default Grey

                // 1. Determine Base Color
                if (custom?.color) {
                    color = tailwindColors[custom.color] || custom.color;
                } else if (config?.color) {
                    color = tailwindColors[config.color] || config.color;
                } else {
                    // Default Colors for Bridge Entities
                    const l = d.label?.toLowerCase() || "";
                    if (l === "person") color = "#38bdf8"; // Sky Blue
                    else if (l === "imei" || l === "imsi") color = "#f43f5e"; // Rose Red (Hardware)
                    else if (l === "project" || l === "mission") color = "#a855f7"; // Purple (Ops)
                    else if (l === "place" || l === "location") color = "#10b981"; // Emerald (Location)
                }

                // 2. Path Highlight Override (Highest Priority Visual Cue)
                if (path.includes(d.id)) {
                    color = "#d946ef"; // Magenta
                }

                // Support for Diamond Shape
                const draw = (sel: any) => {
                    sel.selectAll("*").remove(); // Clear previous shape
                    if (shape === "hexagon") {
                        const r = (config?.size || 15);
                        const points = Array.from({ length: 6 }, (_, i) => {
                            const angle = (2 * Math.PI) / 6;
                            return `${r * Math.cos(i * angle)},${r * Math.sin(i * angle)}`;
                        }).join(" ");
                        sel.append("polygon").attr("points", points);
                    } else if (shape === "diamond") {
                        const r = (config?.size || 15) * 1.2;
                        // Rhombus
                        sel.append("polygon").attr("points", `0,-${r} ${r},0 0,${r} -${r},0`);
                    } else if (shape === "square") {
                        const s = (config?.size || 15);
                        sel.append("rect").attr("x", -s).attr("y", -s).attr("width", s * 2).attr("height", s * 2).attr("rx", 3);
                    } else {
                        sel.append("circle").attr("r", (config?.size || 15));
                    }
                };

                el.select(".shape").call(draw)
                    .attr("fill", color)
                    .attr("stroke", isDark ? "#fff" : "#000");

                el.select("text").text(d.name || d.id);
            });

            simulation.on("tick", () => {
                if (simulation.alpha() < 0.01) {
                    data.nodes.forEach(d => {
                        d.fx = d.x;
                        d.fy = d.y;
                    });
                    simulation.stop();
                }

                link.select("path")
                    .attr("d", (d: any) => `M${d.source.x},${d.source.y} L${d.target.x},${d.target.y}`);

                // Update Midpoint Labels
                link.select(".label-group")
                    .attr("transform", (d: any) => {
                        const x1 = d.source.x, y1 = d.source.y;
                        const x2 = d.target.x, y2 = d.target.y;
                        const mx = (x1 + x2) / 2;
                        const my = (y1 + y2) / 2;

                        // Calculate angle
                        let angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
                        // Avoid upside down text
                        if (angle > 90) angle -= 180;
                        else if (angle < -90) angle += 180;

                        return `translate(${mx}, ${my}) rotate(${angle})`;
                    });

                // Dynamic sizing for background rect
                link.each(function (d: any) {
                    const g = d3.select(this).select(".label-group");
                    const txt = g.select("text");
                    const bbox = (txt.node() as SVGGraphicsElement)?.getBBox();
                    if (bbox) {
                        g.select("rect")
                            .attr("x", bbox.x - 4)
                            .attr("y", bbox.y - 2)
                            .attr("width", bbox.width + 8)
                            .attr("height", bbox.height + 4);
                    }
                });

                node.attr("transform", d => `translate(${d.x},${d.y})`);
            });

        }, [data, theme, onPivot, onNodeExpand, onNodeCollapse, nodeConfigs, onNodeClick, onNodeHover, selectedNodeId, minCalls, path]);



        useEffect(() => {
            const g = gRef.current;
            if (!g) return;

            const nodes = g.selectAll<SVGGElement, Node>(".node");
            const links = g.selectAll<SVGLineElement, Link>(".link");

            const getLinkFrequency = (d: Link) => {
                const candidates = ['count', 'weight', 'frequency', 'calls', 'call_count'];
                for (const key of candidates) {
                    if (typeof d[key] === 'number') return d[key];
                    if (d.properties && typeof d.properties[key] === 'number') return d.properties[key];
                }
                if (d.properties) {
                    const og = Number(d.properties.og_count) || 0;
                    const ic = Number(d.properties.ic_count) || 0;
                    if (og + ic > 0) return og + ic;
                }
                return 0;
            };

            links.transition().duration(300)
                .style("opacity", d => {
                    const count = getLinkFrequency(d);
                    return count >= minCalls ? 1 : 0;
                })
                .on("end", function (d) {
                    const count = getLinkFrequency(d);
                    d3.select(this)
                        .style("pointer-events", count >= minCalls ? "auto" : "none")
                        .attr("visibility", count >= minCalls ? "visible" : "hidden");
                });

            const startId = selectedNodeId;
            if (!startId) {
                nodes.transition().duration(400)
                    .style("opacity", 1)
                    .style("filter", "none");

                nodes.classed("node-dimmed", false)
                    .classed("node-highlight", true);

                links.transition().duration(400)
                    .style("opacity", d => getLinkFrequency(d) >= minCalls ? 1 : 0);
                return;
            }

            // BFS Initialization
            const distances = new Map<string, number>();
            distances.set(startId, 0);
            const queue: string[] = [startId];

            // Adjacency Map
            const adj: Record<string, string[]> = {};
            data.links.forEach(l => {
                const count = getLinkFrequency(l);
                if (count < minCalls) return;

                const s = typeof l.source === 'object' ? (l.source as any).id : l.source;
                const t = typeof l.target === 'object' ? (l.target as any).id : l.target;

                if (!adj[s]) adj[s] = [];
                if (!adj[t]) adj[t] = [];
                adj[s].push(t);
                adj[t].push(s);
            });

            // Traversal
            while (queue.length > 0) {
                const currentId = queue.shift()!;
                const currentDist = distances.get(currentId)!;

                if (currentDist >= highlightDepth) continue;

                const neighbors = adj[currentId] || [];
                neighbors.forEach(nid => {
                    if (!distances.has(nid)) {
                        distances.set(nid, currentDist + 1);
                        queue.push(nid);
                    }
                });
            }

            // Apply Styles
            nodes.transition().duration(400)
                .style("opacity", d => distances.has(d.id) ? 1 : 0.1)
                .style("filter", d => distances.has(d.id) ? "none" : "grayscale(100%) blur(1px)");

            nodes.classed("node-dimmed", d => !distances.has(d.id))
                .classed("node-highlight", d => distances.has(d.id));

            // Link Visibility
            links.transition().duration(400)
                .style("opacity", d => {
                    const count = getLinkFrequency(d);
                    if (count < minCalls) return 0;

                    const s = typeof d.source === 'object' ? (d.source as any).id : d.source;
                    const t = typeof d.target === 'object' ? (d.target as any).id : d.target;

                    return (distances.has(s) && distances.has(t)) ? 1 : 0.1;
                });

        }, [data, minCalls, selectedNodeId, highlightDepth]);

        const resetZoom = () => {
            if (!svgRef.current || !containerRef.current) return;
            const svg = d3.select(svgRef.current);
            // Re-create zoom behavior to call transform
            const zoom = d3.zoom<SVGSVGElement, unknown>().on("zoom", (event) => {
                if (gRef.current) gRef.current.attr("transform", event.transform);
            });
            svg.transition().duration(750).call(zoom.transform as any, d3.zoomIdentity);
        };

        useImperativeHandle(ref, () => ({
            resetZoom
        }));

        return (
            <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-muted/5">
                <style>{`
                    .root-node circle {
                        stroke: #38bdf8;
                        stroke-width: 3px;
                        filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.5));
                        animation: pulse 2s infinite;
                    }
                    @keyframes pulse {
                        0% { stroke-opacity: 1; stroke-width: 3px; }
                        50% { stroke-opacity: 0.5; stroke-width: 6px; }
                        100% { stroke-opacity: 1; stroke-width: 3px; }
                    }
                    .node-dimmed { 
                        opacity: 0.1 !important; 
                        filter: grayscale(100%) blur(1px) !important; 
                        transition: all 0.5s ease; 
                    }
                    .node-highlight { 
                        opacity: 1 !important; 
                        filter: none !important; 
                        transition: all 0.5s ease; 
                    }
                `}</style>
                <svg
                    ref={svgRef}
                    className="w-full h-full block"
                    onClick={(e) => {
                        if (e.target === svgRef.current && onNodeClick) {
                            onNodeClick(null as any);
                        }
                    }}
                />
            </div>
        );
    }
);

AdvancedNetworkGraph.displayName = "AdvancedNetworkGraph";
