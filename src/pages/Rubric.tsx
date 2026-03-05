import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { rubricIndicators } from "@/lib/rubricData";
import { RubricSelection } from "@/lib/types";
import RubricIndicatorCard from "@/components/RubricIndicatorCard";
import VisitTimer from "@/components/VisitTimer";
import { ArrowLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function Rubric() {
  const [selections, setSelections] = useState<RubricSelection>({});
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const config = sessionStorage.getItem("visitConfig");
    if (!config) {
      navigate("/visit-setup");
    }
  }, [navigate]);

  const handleSelect = (indicatorId: string, level: number) => {
    setSelections((prev) => ({ ...prev, [indicatorId]: level }));
  };

  const handleTimeUpdate = useCallback((seconds: number, running: boolean) => {
    setTimerSeconds(seconds);
    setTimerRunning(running);
  }, []);

  const allSelected = rubricIndicators.every((ind) => selections[ind.id] !== undefined);

  const handleGenerate = () => {
    if (!allSelected) {
      toast.error("Selecciona un nivel para cada indicador");
      return;
    }
    const minutes = Math.floor(timerSeconds / 60);
    if (minutes < 30) {
      toast.warning("La visita debe durar al menos 30 minutos");
    }
    sessionStorage.setItem("rubricSelections", JSON.stringify(selections));
    sessionStorage.setItem("visitDuration", String(timerSeconds));
    navigate("/report");
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="gradient-hero px-4 py-4 text-primary-foreground sticky top-0 z-10">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/visit-setup")} className="text-primary-foreground hover:bg-primary-foreground/20">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-bold font-display">Rúbrica de Evaluación</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">
        <VisitTimer onTimeUpdate={handleTimeUpdate} />

        {rubricIndicators.map((indicator, i) => (
          <RubricIndicatorCard
            key={indicator.id}
            indicator={indicator}
            index={i}
            selectedLevel={selections[indicator.id]}
            onSelect={(level) => handleSelect(indicator.id, level)}
          />
        ))}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4">
        <div className="max-w-lg mx-auto">
          <Button className="w-full" onClick={handleGenerate} disabled={!allSelected}>
            <Sparkles className="mr-2 h-4 w-4" />
            Generar Reporte con IA
          </Button>
        </div>
      </div>
    </div>
  );
}
