"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardContent, Badge } from "@/components/ui";
import { Save, RotateCcw, Circle, Square, Triangle, Diamond, Star, Hexagon, CheckCircle, XCircle, X } from "lucide-react";
import { investigationApi } from "@/lib/api";

interface NodeConfig {
    label: string;
    color: string;
    shape: string;
    size: number;
}

interface ToastMessage {
    type: "success" | "error";
    message: string;
}

const DEFAULT_NODE_CONFIGS: Record<string, NodeConfig> = {
    person: { label: "Person", color: "#3b82f6", shape: "circle", size: 20 },
    building: { label: "Building", color: "#10b981", shape: "square", size: 18 },
    vehicle: { label: "Vehicle", color: "#f59e0b", shape: "diamond", size: 16 },
    place: { label: "Place", color: "#8b5cf6", shape: "hexagon", size: 18 },
    carpark: { label: "Carpark", color: "#06b6d4", shape: "square", size: 16 },
    project: { label: "Project", color: "#ec4899", shape: "star", size: 18 },
    mission: { label: "Mission", color: "#ef4444", shape: "triangle", size: 16 },
    mobile_device: { label: "Mobile Device", color: "#6366f1", shape: "circle", size: 14 },
    imei: { label: "IMEI", color: "#14b8a6", shape: "circle", size: 12 },
    imsi: { label: "IMSI", color: "#0ea5e9", shape: "circle", size: 12 },
    msisdn: { label: "MSISDN", color: "#8b5cf6", shape: "circle", size: 12 },
    business_entity: { label: "Business Entity", color: "#f97316", shape: "square", size: 16 },
};

const SHAPE_OPTIONS = [
    { value: "circle", icon: Circle, label: "Circle" },
    { value: "square", icon: Square, label: "Square" },
    { value: "triangle", icon: Triangle, label: "Triangle" },
    { value: "diamond", icon: Diamond, label: "Diamond" },
    { value: "star", icon: Star, label: "Star" },
    { value: "hexagon", icon: Hexagon, label: "Hexagon" },
];

export default function SettingsPage() {
    const [nodeConfigs, setNodeConfigs] = useState<Record<string, NodeConfig>>(DEFAULT_NODE_CONFIGS);
    const [hasChanges, setHasChanges] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState<ToastMessage | null>(null);

    useEffect(() => {
        // Load configurations from API
        async function loadConfigs() {
            try {
                const configs = await investigationApi.getNodeConfigs();
                if (configs && configs.length > 0) {
                    const configMap: Record<string, NodeConfig> = {};
                    configs.forEach((config: any) => {
                        configMap[config.node_type] = {
                            label: config.label,
                            color: config.color,
                            shape: config.shape,
                            size: config.size
                        };
                    });
                    setNodeConfigs({ ...DEFAULT_NODE_CONFIGS, ...configMap });
                }
            } catch (error) {
                console.error("Failed to load node configs from API:", error);
            } finally {
                setLoading(false);
            }
        }
        loadConfigs();

        // Listen for config updates from Settings page
        const handleConfigUpdate = (event: CustomEvent) => {
            const updatedConfigs = event.detail;
            const configMap: Record<string, NodeConfig> = {};
            Object.entries(updatedConfigs).forEach(([nodeType, config]: [string, any]) => {
                configMap[nodeType] = {
                    label: config.label,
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

    useEffect(() => {
        // Auto-dismiss toast after 5 seconds
        if (toast) {
            const timer = setTimeout(() => setToast(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const handleColorChange = (nodeType: string, color: string) => {
        setNodeConfigs(prev => ({
            ...prev,
            [nodeType]: { ...prev[nodeType], color }
        }));
        setHasChanges(true);
    };

    const handleShapeChange = (nodeType: string, shape: string) => {
        setNodeConfigs(prev => ({
            ...prev,
            [nodeType]: { ...prev[nodeType], shape }
        }));
        setHasChanges(true);
    };

    const handleSizeChange = (nodeType: string, size: number) => {
        setNodeConfigs(prev => ({
            ...prev,
            [nodeType]: { ...prev[nodeType], size }
        }));
        setHasChanges(true);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Convert to array format for API
            const configsArray = Object.entries(nodeConfigs).map(([nodeType, config]) => ({
                node_type: nodeType,
                label: config.label,
                color: config.color,
                shape: config.shape,
                size: config.size
            }));

            await investigationApi.saveNodeConfigs(configsArray);
            setHasChanges(false);

            // Dispatch event to notify other components
            window.dispatchEvent(new CustomEvent("nodeConfigsUpdated", { detail: nodeConfigs }));

            setToast({ type: "success", message: "Settings saved successfully!" });
        } catch (error) {
            console.error("Failed to save node configs:", error);
            setToast({ type: "error", message: "Failed to save settings. Please try again." });
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        setNodeConfigs(DEFAULT_NODE_CONFIGS);
        setHasChanges(true);
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Toast Notification */}
            {toast && (
                <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-6 py-4 rounded-lg shadow-lg border-2 animate-in slide-in-from-top-5 ${toast.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-600 dark:text-emerald-400"
                    : "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400"
                    }`}>
                    {toast.type === "success" ? (
                        <CheckCircle size={24} className="flex-shrink-0" />
                    ) : (
                        <XCircle size={24} className="flex-shrink-0" />
                    )}
                    <span className="font-semibold">{toast.message}</span>
                    <button
                        onClick={() => setToast(null)}
                        className="ml-4 p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Graph Visualization Settings</h1>
                    <p className="text-muted-foreground">Customize the appearance of nodes in the investigation graph</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors border border-border rounded-lg hover:bg-muted/50"
                    >
                        <RotateCcw size={16} />
                        Reset to Defaults
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!hasChanges || saving}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition-all ${hasChanges && !saving
                            ? "bg-primary text-primary-foreground hover:bg-primary/90"
                            : "bg-muted text-muted-foreground cursor-not-allowed"
                            }`}
                    >
                        <Save size={16} />
                        {saving ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </div>

            {hasChanges && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                        You have unsaved changes. Click "Save Changes" to apply them to the graph visualization.
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {Object.entries(nodeConfigs).map(([nodeType, config]) => (
                    <Card key={nodeType} className="border-border shadow-sm">
                        <CardHeader className="bg-muted/20 border-b border-border pb-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                                        style={{ backgroundColor: `${config.color}20`, border: `2px solid ${config.color}` }}
                                    >
                                        {SHAPE_OPTIONS.find(s => s.value === config.shape)?.icon && (
                                            <div style={{ color: config.color }}>
                                                {(() => {
                                                    const Icon = SHAPE_OPTIONS.find(s => s.value === config.shape)!.icon;
                                                    return <Icon size={20} />;
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-foreground">{config.label}</h3>
                                        <p className="text-xs text-muted-foreground font-mono">{nodeType}</p>
                                    </div>
                                </div>
                                <Badge variant="info" className="text-xs">
                                    {config.size}px
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                            {/* Color Picker */}
                            <div>
                                <label className="text-sm font-bold text-foreground mb-2 block">Node Color</label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={config.color}
                                        onChange={(e) => handleColorChange(nodeType, e.target.value)}
                                        className="w-16 h-10 rounded border border-border cursor-pointer"
                                    />
                                    <input
                                        type="text"
                                        value={config.color}
                                        onChange={(e) => handleColorChange(nodeType, e.target.value)}
                                        className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono text-foreground"
                                        placeholder="#000000"
                                    />
                                </div>
                            </div>

                            {/* Shape Selector */}
                            <div>
                                <label className="text-sm font-bold text-foreground mb-2 block">Node Shape</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {SHAPE_OPTIONS.map((shape) => {
                                        const Icon = shape.icon;
                                        const isSelected = config.shape === shape.value;
                                        return (
                                            <button
                                                key={shape.value}
                                                onClick={() => handleShapeChange(nodeType, shape.value)}
                                                className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${isSelected
                                                    ? "border-primary bg-primary/10"
                                                    : "border-border hover:border-primary/50 hover:bg-muted/50"
                                                    }`}
                                            >
                                                <Icon size={20} className={isSelected ? "text-primary" : "text-muted-foreground"} />
                                                <span className={`text-xs font-semibold ${isSelected ? "text-primary" : "text-muted-foreground"}`}>
                                                    {shape.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Size Slider */}
                            <div>
                                <label className="text-sm font-bold text-foreground mb-2 block">Node Size</label>
                                <div className="flex items-center gap-4">
                                    <input
                                        type="range"
                                        min="8"
                                        max="32"
                                        step="2"
                                        value={config.size}
                                        onChange={(e) => handleSizeChange(nodeType, parseInt(e.target.value))}
                                        className="flex-1"
                                    />
                                    <span className="text-sm font-bold text-foreground w-12 text-right">{config.size}px</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
