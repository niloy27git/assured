import { useListPolicies, getListPoliciesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format, differenceInDays } from "date-fns";
import { Plus, Search, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function Policies() {
  const { data: policies, isLoading } = useListPolicies(undefined, { query: { queryKey: getListPoliciesQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Policy Currency</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">REGULATORY FRAMEWORK</p>
        </div>
        <Button className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          New Policy
        </Button>
      </div>

      <Card>
        <CardHeader className="py-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search policies..." className="pl-9 bg-muted/50 border-muted" />
            </div>
            <div className="flex space-x-2">
              <Badge variant="outline" className="px-3 py-1 cursor-pointer bg-primary/5 text-primary border-primary/20">All</Badge>
              <Badge variant="outline" className="px-3 py-1 cursor-pointer opacity-50 hover:opacity-100">Review Due</Badge>
              <Badge variant="outline" className="px-3 py-1 cursor-pointer opacity-50 hover:opacity-100">Superseded</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-[400px]">Policy</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Obligation</TableHead>
                <TableHead>Last Reviewed</TableHead>
                <TableHead>Next Review</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(6).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    {Array(6).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-24" /></TableCell>)}
                  </TableRow>
                ))
              ) : policies?.map(policy => {
                const daysUntilReview = policy.nextReviewDue ? differenceInDays(new Date(policy.nextReviewDue), new Date()) : null;
                const isOverdue = daysUntilReview !== null && daysUntilReview < 0;
                const isDueSoon = daysUntilReview !== null && daysUntilReview >= 0 && daysUntilReview <= 30;

                return (
                  <TableRow key={policy.id} className="group">
                    <TableCell>
                      <div className="flex items-start space-x-3">
                        <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="font-medium text-foreground">{policy.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{policy.description}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {policy.status === 'current' && !isDueSoon && (
                        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Current</Badge>
                      )}
                      {policy.status === 'current' && isDueSoon && (
                        <Badge variant="outline" className="bg-accent/10 text-accent-foreground border-accent/20">Review Soon</Badge>
                      )}
                      {policy.status === 'review_due' && (
                        <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20">Review Overdue</Badge>
                      )}
                      {policy.status === 'superseded' && (
                        <Badge variant="secondary" className="opacity-70">Superseded</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {policy.obligationRef ? (
                        <Badge variant="outline" className="font-mono text-xs">{policy.obligationRef}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {policy.lastReviewedAt ? format(new Date(policy.lastReviewedAt), 'dd MMM yyyy') : '-'}
                    </TableCell>
                    <TableCell>
                      <span className={`text-sm font-mono ${isOverdue ? 'text-destructive font-semibold' : isDueSoon ? 'text-accent-foreground font-semibold' : 'text-muted-foreground'}`}>
                        {policy.nextReviewDue ? format(new Date(policy.nextReviewDue), 'dd MMM yyyy') : '-'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex justify-end space-x-2">
                        <Button variant="ghost" size="sm" className="h-8 px-2 text-xs">Edit</Button>
                        {policy.status !== 'superseded' && (
                          <Button variant="outline" size="sm" className="h-8 px-2 text-xs border-primary/20 text-primary">Mark Reviewed</Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
