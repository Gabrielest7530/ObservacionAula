import { RubricIndicator } from "@/lib/rubricData";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Props {
  indicator: RubricIndicator;
  index: number;
  selectedLevel: number | undefined;
  onSelect: (level: number) => void;
}

const levelColors: Record<number, string> = {
  1: "border-level-1 bg-level-1/10 text-level-1",
  2: "border-level-2 bg-level-2/10 text-level-2",
  3: "border-level-3 bg-level-3/10 text-level-3",
  4: "border-level-4 bg-level-4/10 text-level-4",
};

const levelSelectedColors: Record<number, string> = {
  1: "border-level-1 bg-level-1 text-destructive-foreground",
  2: "border-level-2 bg-level-2 text-destructive-foreground",
  3: "border-level-3 bg-level-3 text-success-foreground",
  4: "border-level-4 bg-level-4 text-warning-foreground",
};

export default function RubricIndicatorCard({ indicator, index, selectedLevel, onSelect }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="bg-card rounded-xl shadow-card p-4 space-y-3"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold">
          {index + 1}
        </span>
        <h3 className="font-semibold text-sm text-foreground">{indicator.name}</h3>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {indicator.levels.map((lvl) => {
          const isSelected = selectedLevel === lvl.level;
          return (
            <button
              key={lvl.level}
              onClick={() => onSelect(lvl.level)}
              className={cn(
                "rounded-lg border-2 p-2.5 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring",
                isSelected ? levelSelectedColors[lvl.level] : `${levelColors[lvl.level]} hover:scale-[1.02]`
              )}
            >
              <div className="text-xs font-bold mb-0.5">Nivel {lvl.level}</div>
              <div className="text-[11px] font-medium leading-tight">{lvl.title}</div>
              <div className={cn("text-[10px] leading-tight mt-0.5", isSelected ? "opacity-90" : "opacity-70")}>
                {lvl.description}
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
