import { useListApprovalRequests, getListApprovalRequestsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ShieldCheck, Check, X, AlertTriangle, AlertOctagon } from "lucide-react";

export default function Approvals() {
  const { data: approvals, isLoading } = useListApprovalRequests(undefined, { query: { queryKey: getListApprovalRequestsQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Approval Queue</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">HUMAN GATE & AUTHORISATION</p>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
        ) : approvals?.length === 0 ? (
           <Card className="border-dashed bg-muted/5">
            <CardContent className="flex flex-col items-center justify-center h-48 space-y-4">
              <ShieldCheck className="h-8 w-8 text-muted-foreground/50" />
              <p className="text-muted-foreground font-mono text-sm">No pending approvals</p>
            </CardContent>
          </Card>
        ) : approvals?.map(req => (
          <Card key={req.id} className={`overflow-hidden ${req.riskTier >= 3 ? 'border-destructive/50 shadow-sm' : ''}`}>
            <div className="flex flex-col sm:flex-row">
              <div className={`p-6 flex-1 flex flex-col justify-between space-y-4 ${req.status !== 'pending' ? 'opacity-60' : ''}`}>
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Badge variant="outline" className="font-mono text-xs uppercase bg-secondary/30">{req.actionType.replace('_', ' ')}</Badge>
                    {req.riskTier >= 3 && <Badge variant="destructive" className="text-[10px]">HIGH RISK</Badge>}
                    {req.riskTier === 2 && <Badge variant="outline" className="border-accent text-accent-foreground text-[10px]">MEDIUM RISK</Badge>}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">{req.description}</h3>
                  <div className="flex items-center space-x-4 mt-4 text-sm text-muted-foreground font-mono">
                    <span>Req by: {req.requestedBy}</span>
                    <span>•</span>
                    <span>Created: {format(new Date(req.createdAt), 'dd MMM HH:mm')}</span>
                    {req.deadline && (
                      <>
                        <span>•</span>
                        <span className="text-accent-foreground font-medium">Deadline: {format(new Date(req.deadline), 'dd MMM HH:mm')}</span>
                      </>
                    )}
                  </div>
                </div>
                
                {req.riskTier >= 3 && req.status === 'pending' && (
                  <div className="bg-destructive/5 border border-destructive/20 rounded-md p-3 flex items-start space-x-3 mt-4">
                    <AlertOctagon className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-destructive-foreground/90 leading-tight">
                      This action involves notifying a regulatory body or committing binding data. 
                      Once approved, this action cannot be undone. Please verify all details.
                    </p>
                  </div>
                )}
              </div>
              
              <div className="bg-muted/10 sm:w-64 border-t sm:border-t-0 sm:border-l p-6 flex flex-col justify-center space-y-3">
                {req.status === 'pending' ? (
                  <>
                    <Button className="w-full bg-primary hover:bg-primary/90">
                      <Check className="h-4 w-4 mr-2" /> Approve
                    </Button>
                    <Button variant="outline" className="w-full border-destructive/30 text-destructive hover:bg-destructive/10">
                      <X className="h-4 w-4 mr-2" /> Reject
                    </Button>
                  </>
                ) : (
                  <div className="text-center">
                    <Badge variant={req.status === 'approved' ? 'outline' : 'secondary'} 
                           className={req.status === 'approved' ? 'bg-primary/10 text-primary border-primary/20 mb-2' : 'mb-2'}>
                      {req.status.toUpperCase()}
                    </Badge>
                    <p className="text-xs text-muted-foreground font-mono block">
                      by {req.decidedBy}<br/>
                      {req.decidedAt && format(new Date(req.decidedAt), 'dd MMM HH:mm')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}