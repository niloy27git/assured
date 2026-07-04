import { useListAuditLog, getListAuditLogQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Search, Database, List } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function AuditLog() {
  const { data: logs, isLoading } = useListAuditLog(undefined, { query: { queryKey: getListAuditLogQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Log</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">IMMUTABLE LEDGER</p>
        </div>
      </div>

      <Card>
        <CardHeader className="py-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search logs..." className="pl-9 bg-muted/50 border-muted" />
            </div>
            <div className="flex space-x-2">
              <Badge variant="outline" className="px-3 py-1 cursor-pointer bg-primary/5 text-primary border-primary/20">All Events</Badge>
              <Badge variant="outline" className="px-3 py-1 cursor-pointer opacity-50 hover:opacity-100">Mutations Only</Badge>
              <Badge variant="outline" className="px-3 py-1 cursor-pointer opacity-50 hover:opacity-100">Auth Events</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-[180px]">Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Detail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(10).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    {Array(5).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>)}
                  </TableRow>
                ))
              ) : logs?.map(log => (
                <TableRow key={log.id} className="font-mono text-sm">
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-foreground">{log.actor}</span>
                    {log.actorRole && <span className="text-xs text-muted-foreground ml-2 opacity-70">[{log.actorRole}]</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="bg-secondary/50 text-[10px] font-sans">
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-muted-foreground">{log.entity}</span>
                    <span className="text-muted-foreground/50 ml-1">#{log.entityId}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground truncate max-w-[300px]" title={log.detail || ""}>
                    {log.detail || "-"}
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