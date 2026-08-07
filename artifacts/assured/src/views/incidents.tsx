import { useListIncidents, getListIncidentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format, differenceInHours } from "date-fns";
import { Plus, Search, AlertTriangle, Clock, ShieldAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

function CountdownTimer({ deadline }: { deadline: string }) {
  const [timeLeft, setTimeLeft] = useState<{h: number, m: number} | null>(null);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const end = new Date(deadline);
      const diffMs = end.getTime() - now.getTime();
      
      if (diffMs <= 0) {
        setTimeLeft({ h: 0, m: 0 });
        return;
      }
      
      const h = Math.floor(diffMs / (1000 * 60 * 60));
      const m = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setTimeLeft({ h, m });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [deadline]);

  if (!timeLeft) return <span className="font-mono text-sm opacity-50">--:--</span>;
  
  const isUrgent = timeLeft.h < 6;
  const isCritical = timeLeft.h < 2;

  return (
    <div className={`flex items-center space-x-1.5 font-mono font-medium ${
      isCritical ? 'text-destructive' : isUrgent ? 'text-accent-foreground' : 'text-primary'
    }`}>
      <Clock className="h-3.5 w-3.5" />
      <span>
        {timeLeft.h}h {timeLeft.m.toString().padStart(2, '0')}m
      </span>
    </div>
  );
}

export default function Incidents() {
  const { data: incidents, isLoading } = useListIncidents(undefined, { query: { queryKey: getListIncidentsQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Incident Register</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">REG 176 NOTIFICATIONS</p>
        </div>
        <Button className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
          <ShieldAlert className="h-4 w-4 mr-2" />
          Log Incident
        </Button>
      </div>

      <Card>
        <CardHeader className="py-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search incidents..." className="pl-9 bg-muted/50 border-muted" />
            </div>
            <div className="flex space-x-2">
              <Badge variant="outline" className="px-3 py-1 cursor-pointer bg-primary/5 text-primary border-primary/20">All</Badge>
              <Badge variant="outline" className="px-3 py-1 cursor-pointer opacity-50 hover:opacity-100">Open</Badge>
              <Badge variant="outline" className="px-3 py-1 cursor-pointer opacity-50 hover:opacity-100">Overdue</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-[300px]">Incident</TableHead>
                <TableHead>Category / Reg 176</TableHead>
                <TableHead>Occurred</TableHead>
                <TableHead>Notification Window</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    {Array(6).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-5 w-24" /></TableCell>)}
                  </TableRow>
                ))
              ) : incidents?.map(incident => (
                <TableRow key={incident.id} className="group">
                  <TableCell>
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                        incident.status === 'open' ? 'text-accent' : 
                        incident.status === 'overdue' ? 'text-destructive' : 'text-muted-foreground'
                      }`} />
                      <div>
                        <p className="font-medium text-foreground">{incident.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{incident.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="secondary" className="font-mono text-[10px] uppercase bg-secondary/50">
                        {incident.category.replace('_', ' ')}
                      </Badge>
                      {incident.reg176Category && (
                        <div className="text-[10px] text-muted-foreground">Reg 176: {incident.reg176Category}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-mono text-muted-foreground">
                    {format(new Date(incident.occurredAt), 'dd MMM yy HH:mm')}
                  </TableCell>
                  <TableCell>
                    {incident.requiresNotification ? (
                      incident.status === 'open' || incident.status === 'overdue' ? (
                        incident.notificationDeadline ? (
                          <div className="space-y-1">
                            <CountdownTimer deadline={incident.notificationDeadline} />
                            <div className="text-[10px] text-muted-foreground">Due: {format(new Date(incident.notificationDeadline), 'HH:mm')}</div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Deadline unknown</span>
                        )
                      ) : incident.status === 'notified' ? (
                        <div className="text-sm font-mono text-primary flex items-center">
                          Notified {incident.notifiedAt && format(new Date(incident.notifiedAt), 'dd/MM HH:mm')}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )
                    ) : (
                      <span className="text-muted-foreground text-xs">Not required</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {incident.status === 'open' && <Badge variant="outline" className="bg-accent/10 text-accent-foreground border-accent/20">Open</Badge>}
                    {incident.status === 'overdue' && <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20">Overdue</Badge>}
                    {incident.status === 'notified' && <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Notified</Badge>}
                    {incident.status === 'closed' && <Badge variant="secondary" className="opacity-70">Closed</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex justify-end space-x-2">
                      <Button variant="ghost" size="sm" className="h-8 px-2 text-xs">View</Button>
                      {(incident.status === 'open' || incident.status === 'overdue') && incident.requiresNotification && (
                        <Button variant="outline" size="sm" className="h-8 px-2 text-xs border-primary/20 text-primary">Mark Notified</Button>
                      )}
                    </div>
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