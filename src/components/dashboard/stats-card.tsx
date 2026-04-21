import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  variant?: 'default' | 'primary';
  trend?: {
    value: number;
    isUp: boolean;
    text?: string;
  };
  className?: string;
}

export function StatsCard({ title, value, description, icon: Icon, trend, variant = 'default', className }: StatsCardProps) {
  const isPrimary = variant === 'primary';

  return (
    <Card className={cn(
      "overflow-hidden border-none shadow-sm transition-all hover:shadow-md",
      isPrimary ? "bg-primary text-primary-foreground" : "bg-card",
      className
    )}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className={cn(
              "flex items-center gap-2 text-xs font-medium uppercase tracking-wider opacity-80",
              isPrimary ? "text-primary-foreground" : "text-muted-foreground"
            )}>
              <Icon className="h-4 w-4" />
              {title}
            </div>
            <h3 className="text-3xl font-bold tracking-tight">{value}</h3>
          </div>
        </div>
        
        {trend && (
          <div className={cn(
            "mt-4 flex items-center gap-2 text-sm font-medium",
            isPrimary ? "text-primary-foreground/90" : trend.isUp ? "text-green-500" : "text-destructive"
          )}>
            {trend.isUp ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            <span>{trend.value}%</span>
            <span className={cn(
              "text-xs font-normal",
              isPrimary ? "opacity-70" : "text-muted-foreground"
            )}>{trend.text || 'from last week'}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}