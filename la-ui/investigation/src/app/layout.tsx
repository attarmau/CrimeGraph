import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SidebarProvider } from "@/contexts/SidebarContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Link Analysis Dashboard",
  description: "Advanced investigation dashboard for network relationship analysis",
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen flex bg-background text-foreground transition-colors duration-300`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <SidebarProvider>
            {/* <Sidebar /> - Global Navigation Sidebar Removed for Demo */}
            <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
              <header className="h-16 border-b border-border bg-card/20 backdrop-blur-md flex items-center px-8 justify-between">
                <div className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
                  Investigation Workspace
                </div>
                <div className="flex items-center gap-4">
                  <ThemeToggle />
                  <div className="px-3 py-1 bg-primary/10 rounded-full border border-primary/20 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary shadow-sm shadow-primary/50"></div>
                    <span className="text-xs font-medium text-primary">Session Active</span>
                  </div>
                </div>
              </header>
              <div className="flex-1 overflow-y-auto p-8">
                {children}
              </div>
            </main>
          </SidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
