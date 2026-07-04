import { useGetDashboardSummary, useGetObligationsByArea, useGetRecentActivity, getGetDashboardSummaryQueryKey, getGetObligationsByAreaQueryKey, getGetRecentActivityQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { 
  ShieldAlert, 
  ShieldCheck, 
  Shield, 
  Clock, 
  FileText, 
  Activity, 
  Users, 
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileCheck2,
  TrendingUp,
  Inbox
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

function PostureIcon({ posture }: { posture: string }) {
  if (posture === "green") return <ShieldCheck className="h-8 w-8 text-primary" />;
  if (posture === "amber") return <ShieldAlert className="h-8 w-8 text-accent" />;
  return <Shield className="h-8 w-8 text-destructive" />;
}

function PostureColor(posture: string) {
  if (posture === "green") return "bg-primary/10 border-primary/20 text-primary";
  if (posture === "amber") return "bg-accent/10 border-accent/20 text-accent-foreground";
  return "bg-destructive/10 border-destructive/20 text-destructive";
}

function StatusIcon({ status }: { status?: string }) {
  if (status === "green") return <CheckCircle2 className="h-4 w-4 text-primary" />;
  if (status === "amber") return <AlertTriangle className="h-4 w-4 text-accent" />;
  if (status === "red") return <XCircle className="h-4 w-4 text-destructive" />;
  return <Clock className="h-4 w-4 text-muted-foreground" />;
}

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() }});
  const { data: obligations, isLoading: isLoadingObligations } = useGetObligationsByArea({ query: { queryKey: getGetObligationsByAreaQueryKey() }});
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Readiness Cockpit</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">
            {isLoadingSummary ? "CALCULATING POSTURE..." : `SYSTEM POSTURE // ${summary?.overallPosture.toUpperCase()}`}
          </p>
        </div>
        <div className="flex space-x-4">
          <Badge variant="outline" className="px-4 py-1.5 flex items-center space-x-2 bg-background font-mono">
            <Inbox className="h-4 w-4 mr-2" />
            {isLoadingSummary ? "-" : summary?.pendingApprovals} Pending Approvals
          </Badge>
          <Badge variant="outline" className="px-4 py-1.5 flex items-center space-x-2 bg-background font-mono">
            <AlertTriangle className="h-4 w-4 mr-2 text-accent" />
            {isLoadingSummary ? "-" : summary?.openIncidents} Open Incidents
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoadingSummary ? (
          Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
        ) : summary ? (
          <>
            <Link href="/ratios" className={`block rounded-xl border p-6 transition-all hover:scale-[1.02] cursor-pointer ${PostureColor(summary.ratios.posture)}`}>
              <div className="flex justify-between items-start mb-4">
                <Users className="h-6 w-6 opacity-75" />
                <PostureIcon posture={summary.ratios.posture} />
              </div>
              <h3 className="font-semibold text-lg">Ratios & Quals</h3>
              <p className="text-sm opacity-80 mt-1">{summary.ratios.summary}</p>
            </Link>
            
            <Link href="/policies" className={`block rounded-xl border p-6 transition-all hover:scale-[1.02] cursor-pointer ${PostureColor(summary.policies.posture)}`}>
              <div className="flex justify-between items-start mb-4">
                <FileText className="h-6 w-6 opacity-75" />
                <PostureIcon posture={summary.policies.posture} />
              </div>
              <h3 className="font-semibold text-lg">Policy Currency</h3>
              <p className="text-sm opacity-80 mt-1">{summary.policies.summary}</p>
            </Link>
            
            <Link href="/incidents" className={`block rounded-xl border p-6 transition-all hover:scale-[1.02] cursor-pointer ${PostureColor(summary.incidents.posture)}`}>
              <div className="flex justify-between items-start mb-4">
                <Activity className="h-6 w-6 opacity-75" />
                <PostureIcon posture={summary.incidents.posture} />
              </div>
              <h3 className="font-semibold text-lg">Incidents</h3>
              <p className="text-sm opacity-80 mt-1">{summary.incidents.summary}</p>
            </Link>
            
            <Link href="/records" className={`block rounded-xl border p-6 transition-all hover:scale-[1.02] cursor-pointer ${PostureColor(summary.records.posture)}`}>
              <div className="flex justify-between items-start mb-4">
                <FileCheck2 className="h-6 w-6 opacity-75" />
                <PostureIcon posture={summary.records.posture} />
              </div>
              <h3 className="font-semibold text-lg">Records</h3>
              <p className="text-sm opacity-80 mt-1">{summary.records.summary}</p>
            </Link>
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                <span>NQS Quality Area Posture</span>
              </CardTitle>
              <CardDescription>Live obligation compliance across all areas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {isLoadingObligations ? (
                Array(7).fill(0).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)
              ) : obligations?.map(area => (
                <div key={area.area} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{area.area}</span>
                    <span className="font-mono text-muted-foreground text-xs">
                      {area.compliant}/{area.compliant + area.atRisk + area.breached}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden flex">
                    {area.compliant > 0 && (
                      <div 
                        className="h-full bg-primary" 
                        style={{ width: `${(area.compliant / (area.compliant + area.atRisk + area.breached)) * 100}%` }}
                      />
                    )}
                    {area.atRisk > 0 && (
                      <div 
                        className="h-full bg-accent" 
                        style={{ width: `${(area.atRisk / (area.compliant + area.atRisk + area.breached)) * 100}%` }}
                      />
                    )}
                    {area.breached > 0 && (
                      <div 
                        className="h-full bg-destructive" 
                        style={{ width: `${(area.breached / (area.compliant + area.atRisk + area.breached)) * 100}%` }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Activity className="h-5 w-5 text-primary" />
                <span>Recent Activity</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {isLoadingActivity ? (
                  Array(5).fill(0).map((_, i) => (
                    <div key={i} className="flex space-x-4">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))
                ) : activity?.map(item => (
                  <div key={item.id} className="flex space-x-4">
                    <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{item.action}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.entity} • {item.actor}
                      </p>
                      <p className="text-xs font-mono text-muted-foreground mt-1 opacity-70">
                        {format(new Date(item.timestamp), 'MMM d, HH:mm')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t">
                <Link href="/audit-log" className="text-sm text-primary hover:underline font-medium">
                  View Full Audit Log →
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
