import { TooltipProvider } from "@/components/ui/tooltip";
import { Link, useLocation } from "wouter";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton,
  SidebarProvider
} from "@/components/ui/sidebar";
import { 
  BarChart, 
  FileText, 
  Globe, 
  Search, 
  Code, 
  Hash, 
  FileJson,
  BookOpen
} from "lucide-react";
import React from "react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: BarChart },
  { href: "/robots", label: "Robots.txt", icon: FileText },
  { href: "/htaccess", label: ".htaccess", icon: Code },
  { href: "/sitemap", label: "Sitemap", icon: Globe },
  { href: "/hreflang", label: "Hreflang", icon: Globe },
  { href: "/serp", label: "SERP Preview", icon: Search },
  { href: "/schema", label: "Schema", icon: FileJson },
  { href: "/blog", label: "Insights", icon: BookOpen },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background font-mono antialiased overflow-hidden">
        <Sidebar className="border-r border-border shrink-0 w-64 bg-sidebar">
          <SidebarHeader className="h-16 flex items-center px-6 border-b border-border">
            <Link href="/" className="font-bold text-lg tracking-tight flex items-center gap-2">
              <div className="w-4 h-4 bg-primary" />
              SEO SUITE
            </Link>
          </SidebarHeader>
          <SidebarContent className="py-4">
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.href || (item.href !== "/" && location.startsWith(item.href))}
                    className="rounded-none hover:bg-accent hover:text-accent-foreground data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:border-r-2 data-[active=true]:border-primary transition-all duration-0"
                  >
                    <Link href={item.href} className="flex items-center px-6 py-2 gap-3">
                      <item.icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
        <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
