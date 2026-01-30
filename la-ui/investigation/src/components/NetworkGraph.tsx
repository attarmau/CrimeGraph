"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import * as d3 from "d3";
import { useTheme } from "next-themes";
import { Home } from "lucide-react";

interface Node extends d3.SimulationNodeDatum {
    id: string;
    name: string;
    label: string;
    val?: number;
    properties?: Record<string, any>;
    x?: number;
    y?: number;
    fx?: number | null;
    fy?: number | null;
}

interface Link extends d3.SimulationLinkDatum<Node> {
    id: string;
    source: string | Node;
    target: string | Node;
    type: string;
    properties?: Record<string, any>;
}

interface NetworkGraphProps {
    data: {
        nodes: Node[];
        links: Link[];
    };
    onNodeClick?: (node: Node) => void;
    onNodeHover?: (node: Node | null) => void;
    onLinkHover?: (link: Link | null) => void;
    highlightedNodes?: Set<string>;
    highlightedLinks?: Set<string>;
    nodeConfigs?: Record<string, { color: string; shape: string; size: number }>;
}

export interface NetworkGraphRef {
    resetZoom: () => void;
}

export const NetworkGraph = forwardRef<NetworkGraphRef, NetworkGraphProps>(
    ({ data, onNodeClick, onNodeHover, onLinkHover, highlightedNodes, highlightedLinks, nodeConfigs }, ref) => {
        const svgRef = useRef<SVGSVGElement>(null);
        const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
        const { theme } = useTheme();

        const resetZoom = () => {
            if (svgRef.current && zoomBehaviorRef.current) {
                const svg = d3.select(svgRef.current);
                svg.transition()
                    .duration(750)
                    .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
            }
        };

        // Expose resetZoom to parent via ref
        useImperativeHandle(ref, () => ({
            resetZoom
        }));

        // Convert highlightedNodes to a stable string for dependency tracking
        const highlightedNodesKey = highlightedNodes ? Array.from(highlightedNodes).sort().join(',') : '';

        const gRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
        const simulationRef = useRef<d3.Simulation<Node, Link> | null>(null);
        const linkGroupRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
        const nodeGroupRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);

        // Initialize SVG and Simulation once
        useEffect(() => {
            if (!svgRef.current) return;

            const width = svgRef.current.clientWidth;
            const height = svgRef.current.clientHeight;
            const svg = d3.select(svgRef.current);
            svg.selectAll("*").remove();

            const g = svg.append("g");
            gRef.current = g;

            linkGroupRef.current = g.append("g").attr("class", "links");
            nodeGroupRef.current = g.append("g").attr("class", "nodes");

            // Arrowhead marker
            svg.append("defs").append("marker")
                .attr("id", "arrowhead")
                .attr("viewBox", "-0 -5 10 10")
                .attr("refX", 25)
                .attr("refY", 0)
                .attr("orient", "auto")
                .attr("markerWidth", 6)
                .attr("markerHeight", 6)
                .attr("xoverflow", "visible")
                .append("svg:path")
                .attr("d", "M 0,-5 L 10 ,0 L 0,5")
                .attr("fill", theme === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)")
                .style("stroke", "none");

            const zoom = d3.zoom<SVGSVGElement, unknown>()
                .scaleExtent([0.1, 4])
                .on("zoom", (event) => {
                    g.attr("transform", event.transform);
                });

            zoomBehaviorRef.current = zoom;
            svg.call(zoom);

            const simulation = d3.forceSimulation<Node>()
                .force("link", d3.forceLink<Node, Link>().id(d => d.id).distance(150))
                .force("charge", d3.forceManyBody().strength(-300))
                .force("center", d3.forceCenter(width / 2, height / 2))
                .force("collision", d3.forceCollide().radius(50));

            simulationRef.current = simulation;

            return () => {
                simulation.stop();
            };
        }, []); // Only on mount

        // Handle window resize
        useEffect(() => {
            const handleResize = () => {
                if (svgRef.current && simulationRef.current) {
                    const width = svgRef.current.clientWidth;
                    const height = svgRef.current.clientHeight;
                    simulationRef.current.force("center", d3.forceCenter(width / 2, height / 2));
                    simulationRef.current.alpha(0.3).restart();
                }
            };
            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }, []);

        // Update data and appearance
        useEffect(() => {
            if (!simulationRef.current || !nodeGroupRef.current || !linkGroupRef.current || !gRef.current) return;

            const isDark = theme === "dark";
            const simulation = simulationRef.current;

            // Update simulation data
            simulation.nodes(data.nodes);
            (simulation.force("link") as d3.ForceLink<Node, Link>).links(data.links);

            // Update arrow color based on theme
            d3.select("#arrowhead path").attr("fill", isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)");

            // Links
            const link = linkGroupRef.current
                .selectAll<SVGGElement, Link>("g.link-group")
                .data(data.links, (d: any) => `${(d.source as any).id || d.source}-${(d.target as any).id || d.target}`)
                .join(
                    enter => {
                        const group = enter.append("g").attr("class", "link-group");

                        // Invisible wider line for easier hover
                        group.append("line")
                            .attr("class", "hover-bridge")
                            .attr("stroke", "transparent")
                            .attr("stroke-width", 15)
                            .attr("cursor", "pointer")
                            .on("mouseenter", (event, d) => onLinkHover && onLinkHover(d))
                            .on("mouseleave", (event, d) => onLinkHover && onLinkHover(null));

                        group.append("line")
                            .attr("class", "visible-link")
                            .attr("marker-end", "url(#arrowhead)")
                            .attr("stroke-width", 1.5)
                            .style("pointer-events", "none"); // Let the hover-bridge handle events

                        return group;
                    },
                    update => update,
                    exit => exit.remove()
                );

            link.select("line.visible-link")
                .attr("stroke", (d: any) => {
                    if (highlightedLinks) {
                        const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
                        const targetId = typeof d.target === 'object' ? d.target.id : d.target;
                        if (highlightedLinks.has(`${sourceId}-${targetId}`) || highlightedLinks.has(`${targetId}-${sourceId}`)) {
                            return "#38bdf8";
                        }
                    }
                    return isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)";
                })
                .attr("stroke-width", (d: any) => {
                    if (highlightedLinks) {
                        const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
                        const targetId = typeof d.target === 'object' ? d.target.id : d.target;
                        if (highlightedLinks.has(`${sourceId}-${targetId}`) || highlightedLinks.has(`${targetId}-${sourceId}`)) {
                            return 3;
                        }
                    }
                    return 1.5;
                })
                .attr("stroke-opacity", (d: any) => {
                    if (highlightedLinks && highlightedLinks.size > 0) {
                        const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
                        const targetId = typeof d.target === 'object' ? d.target.id : d.target;
                        return (highlightedLinks.has(`${sourceId}-${targetId}`) || highlightedLinks.has(`${targetId}-${sourceId}`)) ? 1 : 0.2;
                    }
                    return 1;
                });

            // Nodes
            const node = nodeGroupRef.current
                .selectAll<SVGGElement, Node>("g")
                .data(data.nodes, (d: any) => d.id)
                .join(
                    enter => {
                        const cell = enter.append("g")
                            .attr("cursor", "pointer")
                            .on("click", (event, d) => {
                                if (event.button !== 0) return;
                                if (onNodeClick) onNodeClick(d);
                            })
                            .on("contextmenu", (event) => {
                                event.preventDefault();
                            })
                            .on("mouseenter", (event, d) => onNodeHover && onNodeHover(d))
                            .on("mouseleave", (event, d) => onNodeHover && onNodeHover(null))
                            .call(d3.drag<SVGGElement, Node>()
                                .on("start", (event, d) => {
                                    if (!event.active) simulation.alphaTarget(0.3).restart();
                                    d.fx = d.x;
                                    d.fy = d.y;
                                })
                                .on("drag", (event, d) => {
                                    d.fx = event.x;
                                    d.fy = event.y;
                                })
                                .on("end", (event, d) => {
                                    if (!event.active) simulation.alphaTarget(0);
                                    d.fx = null;
                                    d.fy = null;
                                }) as any);

                        cell.append("circle")
                            .attr("class", "main-circle");

                        cell.append("text")
                            .attr("dx", 18)
                            .attr("dy", 4)
                            .attr("font-size", "10px")
                            .attr("font-weight", "600");

                        return cell;
                    },
                    update => update,
                    exit => exit.remove()
                );

            // Helper function to get node color from config or default
            const getNodeColor = (label: string) => {
                const normalizedLabel = label?.toLowerCase();
                if (nodeConfigs?.[normalizedLabel]?.color) {
                    return nodeConfigs[normalizedLabel].color;
                }
                // Default colors
                switch (normalizedLabel) {
                    case 'person': return "#38bdf8";
                    case 'vehicle': return "#fb7185";
                    case 'place': return "#34d399";
                    case 'carpark': return "#fbbf24";
                    case 'building': return "#a78bfa";
                    case 'project': return "#22d3ee";
                    case 'mission': return "#818cf8";
                    case 'imei': return "#f472b6";
                    case 'imsi': return "#2dd4bf";
                    case 'msisdn':
                    case 'mobile_number': return "#a3e635";
                    case 'business_entity': return "#fb923c";
                    case 'mobile_device': return "#e879f9";
                    default: return "#94a3b8";
                }
            };

            // Update circles appearance
            (node as any).select("circle.main-circle")
                .attr("r", (d: any) => d.label === 'person' ? 12 : 8)
                .attr("fill", (d: any) => getNodeColor(d.label))
                .attr("fill-opacity", (d: any) => (highlightedNodes && highlightedNodes.size > 0 && !highlightedNodes.has(d.id)) ? 0.2 : 1)
                .attr("stroke", (d: any) => (highlightedNodes && highlightedNodes.has(d.id)) ? (isDark ? "#fff" : "#000") : (isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)"))
                .attr("stroke-width", (d: any) => (highlightedNodes && highlightedNodes.has(d.id)) ? 3 : 2);

            // Manage Glow (pulse effect on high risk nodes or highlighted)
            node.each(function (d: any) {
                const el = d3.select(this as any);
                const isHighRisk = (d.val || 0) > 0.7;
                const isHighlighted = highlightedNodes && highlightedNodes.has(d.id);

                let pulse = el.select("circle.pulse-circle");
                if (isHighRisk || isHighlighted) {
                    if (pulse.empty()) {
                        pulse = el.insert("circle", ":first-child")
                            .attr("class", "pulse-circle animate-pulse")
                            .attr("r", 15)
                            .attr("fill", "none")
                            .attr("stroke-width", 2) as any;
                    }
                    pulse.attr("stroke", isHighlighted ? "#38bdf8" : "#ef4444");
                } else {
                    pulse.remove();
                }
            });

            node.select("text")
                .text(d => d.name)
                .attr("fill", isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)");

            simulation.on("tick", () => {
                link.selectAll("line")
                    .attr("x1", (d: any) => (d.source as any).x)
                    .attr("y1", (d: any) => (d.source as any).y)
                    .attr("x2", (d: any) => (d.target as any).x)
                    .attr("y2", (d: any) => (d.target as any).y);

                node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
            });

            // If new nodes were added, restart the simulation gently
            simulation.alpha(0.3).restart();

        }, [data, theme, highlightedNodesKey, highlightedLinks, onLinkHover]);

        return (
            <div className="w-full h-full relative overflow-hidden bg-muted/10 rounded-xl border border-border">
                <svg ref={svgRef} className="w-full h-full" />
            </div>
        );
    });

NetworkGraph.displayName = 'NetworkGraph';
