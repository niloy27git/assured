import { Switch, Route, Router as WouterRouter, Redirect, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ShieldCheck, Users, FileText, Activity, FileCheck2, TrendingUp, CheckSquare, List } from "lucide-react";
import NotFound from "@/pages/not-found";

import Dashboard from "./pages/dashboard";
import Ratios from "./pages/ratios";
import Policies from "./pages/policies";
import Incidents from "./pages/incidents";
import Records from "./pages/records";
import Qip from "./pages/qip";
import Approvals from "./pages/approvals";
import AuditLog from "./pages/audit-log";

const queryClient = new QueryClient();

function NavItem({ href, icon: Icon, children }: { href: string, icon: any, children: React.ReactNode }) {
  const [location] = useLocation();
  const isActive = location === href;
  
  return (
    <Link
      href={href}
      className={`flex items-center space-x-3 px-3 py-2.5 rounded-md transition-colors text-sm font-medium ${
        isActive 
          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm" 
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
      }`}
    >
      <Icon className={`h-4 w-4 ${isActive ? "text-sidebar-primary" : "opacity-70"}`} />
      <span>{children}</span>
    </Link>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground">
      <div className="w-64 flex-shrink-0 bg-sidebar border-r border-sidebar-border p-4 flex flex-col">
        <div className="px-3 py-4 mb-4 flex items-center space-x-3">
          <ShieldCheck className="h-8 w-8 text-sidebar-primary" />
          <div>
            <h1 className="text-xl font-bold font-sans text-sidebar-foreground tracking-tight leading-none">Compliance Lite</h1>
            <p className="text-[10px] font-mono text-sidebar-foreground/50 tracking-widest uppercase mt-1">Audit Ready</p>
          </div>
        </div>
        
        <nav className="flex-1 space-y-1">
          <NavItem href="/dashboard" icon={TrendingUp}>Readiness Cockpit</NavItem>
          <div className="pt-4 pb-2 px-3 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">Monitors</div>
          <NavItem href="/ratios" icon={Users}>Ratios & Quals</NavItem>
          <NavItem href="/policies" icon={FileText}>Policy Currency</NavItem>
          <NavItem href="/incidents" icon={Activity}>Incidents</NavItem>
          <NavItem href="/records" icon={FileCheck2}>Mandated Records</NavItem>
          <div className="pt-4 pb-2 px-3 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">Governance</div>
          <NavItem href="/qip" icon={CheckSquare}>Quality Improvement</NavItem>
          <NavItem href="/approvals" icon={ShieldCheck}>Approvals</NavItem>
          <NavItem href="/audit-log" icon={List}>Audit Log</NavItem>
        </nav>
      </div>
      <div className="flex-1 overflow-auto bg-background/50">
        {children}
      </div>
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={() => <Redirect to="/dashboard" />} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/ratios" component={Ratios} />
        <Route path="/policies" component={Policies} />
        <Route path="/incidents" component={Incidents} />
        <Route path="/records" component={Records} />
        <Route path="/qip" component={Qip} />
        <Route path="/approvals" component={Approvals} />
        <Route path="/audit-log" component={AuditLog} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
