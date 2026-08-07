import { useGetRecordsReadiness, useListRecordItems, getGetRecordsReadinessQueryKey, getListRecordItemsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { FileCheck2, AlertTriangle, ShieldCheck } from "lucide-react";
import { format } from "date-fns";

export default function Records() {
  const { data: readiness, isLoading: isLoadingReadiness } = useGetRecordsReadiness({ query: { queryKey: getGetRecordsReadinessQueryKey() }});
  const { data: items, isLoading: isLoadingItems } = useListRecordItems(undefined, { query: { queryKey: getListRecordItemsQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mandated Records</h1>
        <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">EVIDENCE & ATTESTATION</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="lg:col-span-1 border-none shadow-none bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className="relative">
                {isLoadingReadiness ? (
                  <Skeleton className="h-32 w-32 rounded-full" />
                ) : (
                  <>
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-muted" />
                      <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="8" fill="transparent"
                        strokeDasharray={377}
                        strokeDashoffset={377 - (377 * (readiness?.overallScore || 0)) / 100}
                        className={`transition-all duration-1000 ${
                          readiness?.overallPosture === 'green' ? 'text-primary' : 
                          readiness?.overallPosture === 'amber' ? 'text-accent' : 'text-destructive'
                        }`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center flex-col">
                      <span className="text-3xl font-bold font-mono">{readiness?.overallScore}%</span>
                    </div>
                  </>
                )}
              </div>
              <div>
                <h3 className="font-semibold">Readiness Score</h3>
                <p className="text-sm text-muted-foreground mt-1">Based on required vs complete records across all categories.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoadingReadiness ? (
            Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
          ) : readiness?.categories.map(cat => (
            <Card key={cat.category} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-sm font-medium capitalize">{cat.category}</CardTitle>
                  {cat.posture === 'green' && <ShieldCheck className="h-4 w-4 text-primary" />}
                  {cat.posture === 'amber' && <AlertTriangle className="h-4 w-4 text-accent" />}
                  {cat.posture === 'red' && <AlertTriangle className="h-4 w-4 text-destructive" />}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <span className="text-2xl font-mono">{cat.complete}<span className="text-muted-foreground text-sm">/{cat.total}</span></span>
                    {cat.missing > 0 && <span className="text-xs font-mono text-destructive bg-destructive/10 px-1.5 rounded">{cat.missing} missing</span>}
                  </div>
                  <Progress value={(cat.complete / cat.total) * 100} className="h-1.5" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Record Register</CardTitle>
          <CardDescription>All mandated records requiring tracking</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Category</TableHead>
                <TableHead className="w-[400px]">Subject</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expiry / Validity</TableHead>
                <TableHead className="text-right">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingItems ? (
                 Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    {Array(5).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-24" /></TableCell>)}
                  </TableRow>
                ))
              ) : items?.map(item => (
                <TableRow key={item.id} className="group">
                  <TableCell>
                    <Badge variant="secondary" className="capitalize text-xs font-mono">{item.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-start space-x-3">
                      <FileCheck2 className={`h-4 w-4 mt-0.5 ${item.status === 'complete' ? 'text-primary' : 'text-muted-foreground'}`} />
                      <div>
                        <p className="font-medium text-foreground">{item.subject}</p>
                        {item.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{item.description}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {item.status === 'complete' && <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Complete</Badge>}
                    {item.status === 'missing' && <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20">Missing</Badge>}
                    {item.status === 'expiring' && <Badge variant="outline" className="bg-accent/10 text-accent-foreground border-accent/20">Expiring Soon</Badge>}
                    {item.status === 'expired' && <Badge variant="destructive">Expired</Badge>}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {item.expiryDate ? format(new Date(item.expiryDate), 'dd MMM yyyy') : '-'}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground font-mono">
                    {item.updatedAt ? format(new Date(item.updatedAt), 'dd MMM yy') : format(new Date(item.createdAt), 'dd MMM yy')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}