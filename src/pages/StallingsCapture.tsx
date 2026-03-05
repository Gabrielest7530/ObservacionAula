import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Eye, Camera, Loader2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

const SNAPSHOT_COUNT = 10;

export default function StallingsCapture() {
  const navigate = useNavigate();
  const [teacherName, setTeacherName] = useState("");
  const [grade, setGrade] = useState("");
  const [group, setGroup] = useState("");
  const [snapshots, setSnapshots] = useState<string[]>(Array(SNAPSHOT_COUNT).fill(""));

  const updateSnapshot = (index: number, value: string) => {
    setSnapshots((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const filledCount = snapshots.filter((s) => s.trim().length > 0).length;
  const canSubmit = teacherName.trim() && grade.trim() && group.trim() && filledCount === SNAPSHOT_COUNT;

  const handleSubmit = () => {
    if (!canSubmit) {
      toast.error("Completa todos los campos y las 10 instantáneas.");
      return;
    }
    sessionStorage.setItem("stallingsData", JSON.stringify({ teacherName, grade, group, snapshots }));
    navigate("/stallings-report");
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="gradient-hero px-4 py-4 text-primary-foreground">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} className="text-primary-foreground hover:bg-primary-foreground/20">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold font-display">Observación Stallings</h1>
            <p className="text-xs opacity-80">Captura de 10 instantáneas</p>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">
        {/* Visit info */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="shadow-card border-0">
            <CardContent className="p-4 space-y-3">
              <div>
                <Label htmlFor="st-teacher">Nombre del Docente</Label>
                <Input id="st-teacher" placeholder="Nombre completo" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} maxLength={100} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="st-grade">Grado</Label>
                  <Input id="st-grade" placeholder="Ej. 3°" value={grade} onChange={(e) => setGrade(e.target.value)} maxLength={20} />
                </div>
                <div>
                  <Label htmlFor="st-group">Grupo</Label>
                  <Input id="st-group" placeholder="Ej. A" value={group} onChange={(e) => setGroup(e.target.value)} maxLength={10} />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Progress */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground flex items-center gap-1.5">
            <Camera className="h-4 w-4" /> Instantáneas
          </span>
          <span className={`font-semibold ${filledCount === SNAPSHOT_COUNT ? "text-primary" : "text-muted-foreground"}`}>
            {filledCount}/{SNAPSHOT_COUNT}
          </span>
        </div>

        {/* Snapshots */}
        {snapshots.map((snap, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
            <Card className={`shadow-card border-0 ${snap.trim() ? "border-l-4 border-l-primary" : ""}`}>
              <CardContent className="p-4">
                <Label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  Instantánea {i + 1}
                </Label>
                <div className="flex gap-2 items-start mt-1.5">
                  <Textarea
                    placeholder={`Describe lo que observas (~15 seg): ¿Qué hace el docente? ¿Con quién? ¿Qué materiales usa?`}
                    value={snap}
                    onChange={(e) => updateSnapshot(i, e.target.value)}
                    className="min-h-[70px] text-sm"
                    maxLength={500}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4">
        <div className="max-w-lg mx-auto">
          <Button className="w-full" onClick={handleSubmit} disabled={!canSubmit}>
            <Eye className="mr-2 h-4 w-4" />
            Analizar con IA ({filledCount}/{SNAPSHOT_COUNT})
          </Button>
        </div>
      </div>
    </div>
  );
}
