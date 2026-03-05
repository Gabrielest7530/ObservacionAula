import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { rubricIndicators } from "@/lib/rubricData";
import { RubricSelection, AISuggestion, VisitConfig } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Download, Loader2, Sparkles, TrendingUp, Award, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const levelLabels: Record<number, string> = { 1: "Nivel 1", 2: "Nivel 2", 3: "Nivel 3", 4: "Nivel 4" };

export default function Report() {
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [visit, setVisit] = useState<VisitConfig | null>(null);
  const [selections, setSelections] = useState<RubricSelection>({});
  const [duration, setDuration] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const configStr = sessionStorage.getItem("visitConfig");
    const selectionsStr = sessionStorage.getItem("rubricSelections");
    const durationStr = sessionStorage.getItem("visitDuration");

    if (!configStr || !selectionsStr) {
      navigate("/visit-setup");
      return;
    }

    const config = JSON.parse(configStr) as VisitConfig;
    const sels = JSON.parse(selectionsStr) as RubricSelection;
    const dur = Number(durationStr || 0);

    setVisit({ ...config, startTime: null, endTime: null, duration: Math.floor(dur / 60) });
    setSelections(sels);
    setDuration(dur);

    fetchSuggestions(sels);
  }, [navigate]);

  const fetchSuggestions = async (sels: RubricSelection) => {
    try {
      const indicators = rubricIndicators.map((i) => ({ id: i.id, name: i.name }));
      const { data, error } = await supabase.functions.invoke("generate-suggestions", {
        body: { selections: sels, indicators },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        setSuggestions([]);
      } else {
        setSuggestions(data.suggestions || []);
      }
    } catch (err) {
      console.error(err);
      toast.error("Error al generar sugerencias de IA");
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    if (!visit) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(27, 94, 59);
    doc.rect(0, 0, pageWidth, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text("EvalúaDirector", pageWidth / 2, 15, { align: "center" });
    doc.setFontSize(10);
    doc.text("Sistema de Evaluación Pedagógica — Nueva Escuela Mexicana", pageWidth / 2, 23, { align: "center" });
    doc.text(`Generado: ${new Date().toLocaleDateString("es-MX")}`, pageWidth / 2, 30, { align: "center" });

    // Visit info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text("Datos de la Visita", 14, 45);
    doc.setFontSize(10);
    doc.text(`Docente: ${visit.teacherName}`, 14, 53);
    doc.text(`Grado: ${visit.grade}  |  Grupo: ${visit.group}`, 14, 60);
    doc.text(`Duración: ${Math.floor(duration / 60)} minutos`, 14, 67);

    // Rubric table
    const tableData = rubricIndicators.map((ind) => {
      const level = selections[ind.id];
      const levelInfo = ind.levels.find((l) => l.level === level);
      return [ind.name, `Nivel ${level}`, levelInfo?.title || "", levelInfo?.description || ""];
    });

    autoTable(doc, {
      startY: 75,
      head: [["Indicador", "Nivel", "Título", "Descripción"]],
      body: tableData,
      headStyles: { fillColor: [27, 94, 59], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 243, 239] },
      margin: { left: 14, right: 14 },
    });

    // AI Suggestions
    const finalY = (doc as any).lastAutoTable?.finalY || 150;
    let yPos = finalY + 15;

    doc.setFontSize(12);
    doc.setTextColor(27, 94, 59);
    doc.text("Sugerencias de la IA para la Mejora Continua", 14, yPos);
    yPos += 8;

    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    suggestions.forEach((s) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      const icon = s.type === "congratulation" ? "★" : "→";
      const prefix = s.type === "congratulation" ? "[Felicitación]" : "[Sugerencia de mejora]";
      doc.setFont("helvetica", "bold");
      doc.text(`${icon} ${s.indicatorName} (Nivel ${s.level}) ${prefix}`, 14, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(s.message, pageWidth - 28);
      doc.text(lines, 14, yPos);
      yPos += lines.length * 4.5 + 4;
    });

    doc.save(`Evaluacion_${visit.teacherName.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("PDF descargado exitosamente");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Generando sugerencias con IA...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="gradient-hero px-4 py-4 text-primary-foreground">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/rubric")} className="text-primary-foreground hover:bg-primary-foreground/20">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-bold font-display">Reporte de Evaluación</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">
        {/* Visit Info */}
        {visit && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="shadow-card border-0">
              <CardContent className="p-4 space-y-1">
                <p className="font-semibold text-foreground">{visit.teacherName}</p>
                <p className="text-sm text-muted-foreground">{visit.grade} — Grupo {visit.group} — {Math.floor(duration / 60)} min</p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Rubric Summary */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="shadow-card border-0">
            <CardContent className="p-4">
              <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-secondary" />
                Resultados
              </h2>
              <div className="space-y-2">
                {rubricIndicators.map((ind) => {
                  const level = selections[ind.id];
                  return (
                    <div key={ind.id} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{ind.name}</span>
                      <span className={`font-semibold px-2 py-0.5 rounded text-xs ${
                        level <= 2 ? "bg-destructive/10 text-destructive" : level === 3 ? "bg-success/10 text-success" : "bg-warning/10 text-secondary"
                      }`}>
                        {levelLabels[level]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Suggestions */}
        <h2 className="font-semibold text-foreground flex items-center gap-2 pt-2">
          <Sparkles className="h-4 w-4 text-primary" />
          Sugerencias de IA
        </h2>
        {suggestions.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05 }}>
            <Card className={`shadow-card border-0 border-l-4 ${s.type === "congratulation" ? "border-l-warning" : "border-l-info"}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-2">
                  {s.type === "congratulation" ? (
                    <Award className="h-5 w-5 text-secondary mt-0.5 shrink-0" />
                  ) : (
                    <TrendingUp className="h-5 w-5 text-info mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-1">
                      {s.indicatorName} — {levelLabels[s.level]}
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">{s.message}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        {suggestions.length === 0 && (
          <Card className="shadow-card border-0">
            <CardContent className="p-4 text-center text-muted-foreground">
              <AlertTriangle className="h-5 w-5 mx-auto mb-2" />
              <p className="text-sm">No se generaron sugerencias. Todos los indicadores están en Nivel 3.</p>
            </CardContent>
          </Card>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4">
        <div className="max-w-lg mx-auto">
          <Button className="w-full" onClick={generatePDF}>
            <Download className="mr-2 h-4 w-4" />
            Descargar PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
