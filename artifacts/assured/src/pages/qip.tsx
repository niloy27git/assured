import { useGetQipSummary, useListQipItems, getGetQipSummaryQueryKey, getListQipItemsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckSquare, Target, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

export default function Qip() {
  const { data: summary, isLoading: isLoadingSummary } = useGetQipSummary({ query: { queryKey: getGetQipSummaryQueryKey() }});
  const { data: items, isLoading: isLoadingItems } = useListQipItems(undefined, { query: { queryKey: getListQipItemsQueryKey() }});

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Quality Improvement Plan</h1>
        <p className="text-muted-foreground mt-1 font-mono text-sm tracking-widest uppercase">CONTINUOUS EXCELLENCE</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Coverage by Quality Area</CardTitle>
          <CardDescription>Distribution of improvement goals across the 7 NQS areas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            {isLoadingSummary ? (
              <Skeleton className="w-full h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                  <XAxis dataKey="qualityArea" tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} tickLine={false} axisLine={false} />
                  <YAxis tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                    contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px'}}
                  />
                  <Legend iconType="circle" />
                  <Bar dataKey="achieved" stackId="a" fill="hsl(var(--primary))" name="Achieved" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="inProgress" stackId="a" fill="hsl(var(--accent))" name="In Progress" />
                  <Bar dataKey="notStarted" stackId="a" fill="hsl(var(--muted))" name="Not Started" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Improvement Items</CardTitle>
          <CardDescription>Current goals and strategies</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Area / Element</TableHead>
                <TableHead className="w-[400px]">Goal</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Target Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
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
                    <div className="space-y-1">
                      <Badge variant="secondary" className="font-mono text-xs">{item.qualityArea}</Badge>
                      <div className="text-xs text-muted-foreground font-mono pl-1">Elem {item.element}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-start space-x-3">
                      <Target className="h-4 w-4 mt-1 flex-shrink-0 text-muted-foreground" />
                      <div>
                        <p className="font-medium text-foreground">{item.goal}</p>
                        {item.strategies && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.strategies}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {item.progress === 'achieved' && <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Achieved</Badge>}
                    {item.progress === 'in_progress' && <Badge variant="outline" className="bg-accent/10 text-accent-foreground border-accent/20">In Progress</Badge>}
                    {item.progress === 'not_started' && <Badge variant="secondary" className="opacity-70">Not Started</Badge>}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {item.targetDate ? format(new Date(item.targetDate), 'MMM yyyy') : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Badge variant="outline" className="cursor-pointer hover:bg-muted">Edit <ArrowRight className="h-3 w-3 ml-1" /></Badge>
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