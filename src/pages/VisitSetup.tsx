import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, User, BookOpen, Users } from "lucide-react";

export default function VisitSetup() {
  const [teacherName, setTeacherName] = useState("");
  const [grade, setGrade] = useState("");
  const [group, setGroup] = useState("");
  const navigate = useNavigate();

  const handleStart = () => {
    if (!teacherName.trim() || !grade || !group) {
      toast.error("Completa todos los campos");
      return;
    }
    const config = { teacherName: teacherName.trim(), grade, group };
    sessionStorage.setItem("visitConfig", JSON.stringify(config));
    navigate("/rubric");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="gradient-hero px-4 py-6 text-primary-foreground">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} className="text-primary-foreground hover:bg-primary-foreground/20">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-bold font-display">Configurar Visita</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 -mt-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="shadow-card border-0">
            <CardHeader className="pb-2">
              <p className="text-muted-foreground text-sm">Captura los datos de la visita al aula</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="teacher">Nombre del Docente</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="teacher" placeholder="Nombre completo" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="pl-10" required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Grado</Label>
                  <Select value={grade} onValueChange={setGrade}>
                    <SelectTrigger>
                      <BookOpen className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Grado" />
                    </SelectTrigger>
                    <SelectContent>
                      {["1°", "2°", "3°", "4°", "5°", "6°"].map((g) => (
                        <SelectItem key={g} value={g}>{g}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Grupo</Label>
                  <Select value={group} onValueChange={setGroup}>
                    <SelectTrigger>
                      <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Grupo" />
                    </SelectTrigger>
                    <SelectContent>
                      {["A", "B", "C", "D", "E", "F"].map((g) => (
                        <SelectItem key={g} value={g}>{g}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button className="w-full" onClick={handleStart}>
                Iniciar Evaluación
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
