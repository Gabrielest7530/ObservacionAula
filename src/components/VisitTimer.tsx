import { useState, useEffect, useRef } from "react";
import { Timer, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  onTimeUpdate: (seconds: number, running: boolean) => void;
}

export default function VisitTimer({ onTimeUpdate }: Props) {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => {
          const next = prev + 1;
          onTimeUpdate(next, true);
          return next;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, onTimeUpdate]);

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const isInRange = minutes >= 30 && minutes <= 60;
  const isOver = minutes > 60;

  const toggle = () => {
    if (!running) {
      setRunning(true);
      onTimeUpdate(seconds, true);
    } else {
      setRunning(false);
      onTimeUpdate(seconds, false);
    }
  };

  return (
    <div className={cn(
      "flex items-center gap-3 rounded-xl px-4 py-3 transition-colors",
      isOver ? "bg-destructive/10" : isInRange ? "bg-success/10" : "bg-muted"
    )}>
      <Timer className={cn("h-5 w-5", isOver ? "text-destructive" : isInRange ? "text-success" : "text-muted-foreground")} />
      <span className={cn(
        "font-mono text-lg font-bold tabular-nums",
        isOver ? "text-destructive" : isInRange ? "text-success" : "text-foreground"
      )}>
        {String(minutes).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </span>
      <span className="text-xs text-muted-foreground">/ 30-60 min</span>
      <Button variant="ghost" size="icon" onClick={toggle} className="ml-auto h-8 w-8">
        {running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
    </div>
  );
}
