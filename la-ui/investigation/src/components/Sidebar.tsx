"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Search,
    Share2,
    ShieldAlert,
    History,
    Settings,
    Users,
    ChevronLeft,
    ChevronRight,
    Network
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/contexts/SidebarContext";

const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/", isVisible: false },
    { icon: Network, label: "Discovery Analysis", href: "/discovery-analysis", isVisible: true },
    { icon: Users, label: "Person", href: "/persons", isVisible: false },
    { icon: Search, label: "Investigation", href: "/investigation", isVisible: true },
    { icon: Share2, label: "Shortest Path", href: "/network-graph", isVisible: false },
    { icon: ShieldAlert, label: "Risk Analysis", href: "/risk-analysis", isVisible: false },
    { icon: History, label: "Activity Logs", href: "/activity", isVisible: false },
    { icon: Settings, label: "Setting", href: "/settings", isVisible: false },
];

export function Sidebar() {
    const pathname = usePathname();
    const { isCollapsed, toggleSidebar } = useSidebar();

    return (
        <aside className={cn(
            "border-r border-border bg-card/50 backdrop-blur-md flex flex-col transition-all duration-300",
            isCollapsed ? "w-20" : "w-64"
        )}>
            <div className="p-6">
                {/* Header with Logo and Toggle */}
                <div className="flex items-center justify-between mb-8">
                    <div className={cn("flex items-center gap-2 transition-all duration-300", isCollapsed && "justify-center w-full")}>
                        <div className="w-8 h-8 rounded bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/20 p-1.5">
                            <Image
                                src="/network-icon.svg"
                                alt="Link Analysis"
                                width={32}
                                height={32}
                                className="text-white"
                                style={{ filter: 'brightness(0) invert(1)' }}
                            />
                        </div>
                        {!isCollapsed && (
                            <span className="text-xl font-bold tracking-tight text-foreground lowercase whitespace-nowrap">
                                link <span className="text-primary uppercase">analysis</span>
                            </span>
                        )}
                    </div>
                    {!isCollapsed && (
                        <button
                            onClick={toggleSidebar}
                            className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                            title="Collapse sidebar"
                        >
                            <ChevronLeft size={18} />
                        </button>
                    )}
                </div>

                {/* Collapsed Toggle Button */}
                {isCollapsed && (
                    <button
                        onClick={toggleSidebar}
                        className="w-full p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground mb-4 flex items-center justify-center"
                        title="Expand sidebar"
                    >
                        <ChevronRight size={18} />
                    </button>
                )}

                <nav className="space-y-1">
                    {menuItems.filter(item => item.isVisible).map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "nav-item",
                                    isActive && "active",
                                    isCollapsed && "justify-center px-3"
                                )}
                                title={isCollapsed ? item.label : undefined}
                            >
                                <item.icon size={20} />
                                {!isCollapsed && (
                                    <span className="font-medium text-sm">{item.label}</span>
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </div>

            <div className="mt-auto p-6 border-t border-border">
                {!isCollapsed && (
                    <div className="bg-muted/50 rounded-xl p-4 mb-4">
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Graph Engine</div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className="text-sm font-medium text-foreground">JanusGraph OK</span>
                        </div>
                    </div>
                )}
                {isCollapsed && (
                    <div className="flex justify-center mb-4">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="JanusGraph OK"></div>
                    </div>
                )}
            </div>
        </aside>
    );
}
