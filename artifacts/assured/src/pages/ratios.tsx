import { useGetCurrentRatios, useListQualificationStatuses, getGetCurrentRatiosQueryKey, getListQualificationStatusesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, AlertTriangle, Users } from "lucide-react";
import { format } from "date-fns";

export default function Ratios() {
  const { data: ratios, isLoading: isLoadingRatios } = useGetCurrentRatios({ query: { queryKey: getGetCurrentRatiosQueryKey() }});
  const { data: qualifications, isLoading: isLoadingQuals } = useListQualificationStatuses({ query: { queryKey: getListQualificationStatusesQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Ratios & Qualifications</h1>
        <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">LIVE SENSOR FEED</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoadingRatios ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)
        ) : ratios?.map(room => (
          <Card key={room.roomId} className={`border-l-4 ${room.compliant ? 'border-l-primary' : 'border-l-destructive'}`}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>{room.roomName}</CardTitle>
                  <CardDescription>{room.ageGroup || 'All Ages'}</CardDescription>
                </div>
                {room.compliant ? (
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Compliant</Badge>
                ) : (
                  <Badge variant="destructive">Breach</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <span className="text-2xl font-mono">{room.educatorsPresent}<span className="text-muted-foreground text-lg">/{room.childrenPresent}</span></span>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground uppercase font-mono">Req: {room.requiredRatio}</p>
                  <p className="text-xs text-muted-foreground uppercase font-mono">Act: {room.actualRatio}</p>
                </div>
              </div>
              {!room.compliant && room.breach && (
                <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-md flex items-start space-x-2">
                  <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>{room.breach}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Educator Certifications</CardTitle>
          <CardDescription>Mandatory qualification and certification status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Educator</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Qualification</TableHead>
                  <TableHead>WWCC</TableHead>
                  <TableHead>First Aid</TableHead>
                  <TableHead>Asthma/Anaph.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingQuals ? (
                  Array(5).fill(0).map((_, i) => (
                    <TableRow key={i}>
                      {Array(6).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>)}
                    </TableRow>
                  ))
                ) : qualifications?.map(qual => (
                  <TableRow key={qual.id}>
                    <TableCell className="font-medium">{qual.educatorName}</TableCell>
                    <TableCell>{qual.roomName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">{qual.qualification}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={qual.wwccStatus === 'valid' ? 'outline' : qual.wwccStatus === 'expiring' ? 'secondary' : 'destructive'} 
                             className={qual.wwccStatus === 'valid' ? 'border-primary/20 text-primary bg-primary/10' : ''}>
                        {qual.wwccStatus.toUpperCase()}
                      </Badge>
                      <div className="text-[10px] text-muted-foreground font-mono mt-1">{qual.wwccExpiry ? format(new Date(qual.wwccExpiry), 'dd MMM yyyy') : '-'}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{qual.firstAidExpiry ? format(new Date(qual.firstAidExpiry), 'dd MMM yy') : '-'}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-mono text-muted-foreground">
                        A: {qual.asthmaExpiry ? format(new Date(qual.asthmaExpiry), 'MM/yy') : '-'} <br/>
                        N: {qual.anaphylaxisExpiry ? format(new Date(qual.anaphylaxisExpiry), 'MM/yy') : '-'}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
