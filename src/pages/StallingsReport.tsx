import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Download, Loader2, BarChart3, Clock, Users, BookOpen, Star, Lightbulb, Camera, TrendingUp, Award } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { StallingsAnalysis } from "@/lib/stallingsTypes";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function StallingsReport() {
  const [analysis, setAnalysis] = useState<StallingsAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ teacherName: "", grade: "", group: "" });
  const navigate = useNavigate();

  useEffect(() => {
    const raw = sessionStorage.getItem("stallingsData");

    if (!raw) {
      toast.error("No se encontraron datos de observación.");
      navigate("/stallings-capture");
      return;
    }

    try {
      const parsed = JSON.parse(raw);

      if (!parsed.snapshots || parsed.snapshots.length !== 10) {
        toast.error("Se requieren exactamente 10 instantáneas.");
        navigate("/stallings-capture");
        return;
      }

      const { teacherName, grade, group, snapshots } = parsed;

      setMeta({ teacherName, grade, group });
      fetchAnalysis(snapshots, teacherName, grade, group);

    } catch (err) {
      console.error("Error leyendo sessionStorage:", err);
      toast.error("Error al cargar datos.");
      navigate("/stallings-capture");
    }
  }, [navigate]);

  const fetchAnalysis = async (
    snapshots: string[],
    teacherName: string,
    grade: string,
    group: string
  ) => {
    try {
      console.log("📤 Enviando datos a Edge Function...");

      const { data, error } = await supabase.functions.invoke(
        "analyze-stallings",
        {
          body: {
            snapshots,
            teacherName,
            grade,
            group,
          },
        }
      );

      if (error) {
        console.error("❌ Error invoke:", error);
        throw new Error(error.message || "Error en Edge Function");
      }

      if (!data) {
        throw new Error("La función no devolvió respuesta.");
      }

      if (data.error) {
        console.error("❌ Error backend:", data.error);
        throw new Error(data.error);
      }

      if (!data.analysis) {
        console.error("⚠️ Respuesta incompleta:", data);
        throw new Error("La IA no devolvió análisis estructurado.");
      }

      console.log("✅ Análisis recibido:", data.analysis);
      setAnalysis(data.analysis);

    } catch (err: any) {
      console.error("🔥 Error final:", err);
      toast.error(err.message || "Error al analizar las instantáneas");
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    if (!analysis) return;

    const doc = new jsPDF();
    const pw = doc.internal.pageSize.getWidth();

    doc.setFontSize(16);
    doc.text("Informe Stallings - Nueva Escuela Mexicana", pw / 2, 15, { align: "center" });

    doc.setFontSize(10);
    doc.text(`Docente: ${meta.teacherName}`, 14, 25);
    doc.text(`Grado: ${meta.grade} | Grupo: ${meta.group}`, 14, 30);

    let y = 40;

    const s = analysis.summary;

    autoTable(doc, {
      startY: y,
      head: [["Indicador", "Valor"]],
      body: [
        ["Actividades académicas", `${s.academicPercent}%`],
        ["Actividades no académicas", `${s.nonAcademicPercent}%`],
        ["Instrucción activa", `${s.activeInstructionPercent}%`],
        ["Instrucción pasiva", `${s.passiveInstructionPercent}%`],
        ["Uso de materiales", `${s.materialUsagePercent}%`],
        ["Instantáneas sin involucramiento", `${s.uninvolvedSnapshots}`],
      ],
    });

    y = (doc as any).lastAutoTable.finalY + 10;

    const goodPractices = Array.isArray(analysis.goodPractices)
      ? analysis.goodPractices
      : typeof analysis.goodPractices === 'string' && (analysis.goodPractices as string).trim()
        ? [(analysis.goodPractices as string)]
        : [];

    if (goodPractices.length > 0) {
      doc.setFontSize(12);
      doc.setTextColor(22, 163, 74);
      doc.text("Buenas Prácticas Observadas", 14, y);
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      goodPractices.forEach((practice) => {
        y += 6;
        doc.text(`• ${practice}`, 14, y);
      });
      y += 5;
    }

    const renderSuggestionSection = (title: string, items: any, color: [number, number, number]) => {
      const arrayItems = Array.isArray(items)
        ? items
        : typeof items === 'string' && items.trim()
          ? [items]
          : [];

      if (arrayItems.length > 0) {
        y += 5;
        doc.setFontSize(12);
        doc.setTextColor(color[0], color[1], color[2]);
        doc.text(title, 14, y);
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        arrayItems.forEach((item: string) => {
          y += 6;
          doc.text(`• ${item}`, 14, y);
        });
        y += 5;
      }
    };

    renderSuggestionSection("Sugerencias Inmediatas (NEM)", analysis.suggestions?.immediate, [37, 99, 235]);
    renderSuggestionSection("Sugerencias Didácticas (NEM)", analysis.suggestions?.didactic, [126, 34, 206]);
    renderSuggestionSection("Desarrollo Profesional (NEM)", analysis.suggestions?.professional, [234, 88, 12]);

    doc.save(`Stallings_${meta.teacherName}.pdf`);
    toast.success("PDF descargado");
  };

  /* ---------- ESTADOS UI ---------- */

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p>Analizando con IA...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-sm w-full">
          <CardContent className="p-6 text-center space-y-3">
            <p>No se pudo generar el análisis.</p>
            <Button onClick={() => navigate("/stallings-capture")}>
              Reintentar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { summary } = analysis;

  return (
    <div className="min-h-screen pb-24">
      <header className="px-4 py-4 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/stallings-capture")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-bold">Informe Stallings</h1>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">

        <Card>
          <CardContent className="p-4">
            <p className="font-semibold">{meta.teacherName}</p>
            <p className="text-sm text-muted-foreground">
              {meta.grade} — Grupo {meta.group}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2">
            <StatRow label="Actividades académicas" value={`${summary.academicPercent}%`} />
            <StatRow label="No académicas" value={`${summary.nonAcademicPercent}%`} />
            <StatRow label="Instrucción activa" value={`${summary.activeInstructionPercent}%`} />
            <StatRow label="Uso de materiales" value={`${summary.materialUsagePercent}%`} />
            <StatRow label="Instantáneas sin involucramiento" value={String(summary.uninvolvedSnapshots)} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="font-semibold mb-2">Análisis</p>
            <p className="text-sm whitespace-pre-line">{analysis.timeAnalysis}</p>
          </CardContent>
        </Card>

        {/* Buenas Prácticas */}
        {(() => {
          const goodPractices = Array.isArray(analysis.goodPractices)
            ? analysis.goodPractices
            : typeof analysis.goodPractices === 'string' && (analysis.goodPractices as string).trim()
              ? [(analysis.goodPractices as string)]
              : [];

          if (goodPractices.length === 0) return null;

          return (
            <Card className="border-l-4 border-l-green-500">
              <CardContent className="p-4">
                <p className="font-semibold mb-2 flex items-center gap-2">
                  <Award className="h-4 w-4 text-green-600" />
                  Buenas Prácticas Observadas
                </p>
                <ul className="text-sm space-y-1">
                  {goodPractices.map((practice, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">✓</span>
                      <span>{practice}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })()}

        {/* Sugerencias NEM - Inmediatas */}
        {(() => {
          const items = Array.isArray(analysis.suggestions?.immediate)
            ? analysis.suggestions.immediate
            : typeof analysis.suggestions?.immediate === 'string' && (analysis.suggestions.immediate as string).trim()
              ? [analysis.suggestions.immediate]
              : [];

          if (items.length === 0) return null;

          return (
            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <p className="font-semibold mb-2 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Sugerencias Inmediatas (NEM)
                </p>
                <ul className="text-sm space-y-2">
                  {items.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })()}

        {/* Sugerencias NEM - Didácticas */}
        {(() => {
          const items = Array.isArray(analysis.suggestions?.didactic)
            ? analysis.suggestions.didactic
            : typeof analysis.suggestions?.didactic === 'string' && (analysis.suggestions.didactic as string).trim()
              ? [analysis.suggestions.didactic]
              : [];

          if (items.length === 0) return null;

          return (
            <Card className="border-l-4 border-l-purple-500">
              <CardContent className="p-4">
                <p className="font-semibold mb-2 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-purple-600" />
                  Sugerencias Didácticas (NEM)
                </p>
                <ul className="text-sm space-y-2">
                  {items.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-purple-500 mt-1">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })()}

        {/* Sugerencias NEM - Desarrollo Profesional */}
        {(() => {
          const items = Array.isArray(analysis.suggestions?.professional)
            ? analysis.suggestions.professional
            : typeof analysis.suggestions?.professional === 'string' && (analysis.suggestions.professional as string).trim()
              ? [analysis.suggestions.professional]
              : [];

          if (items.length === 0) return null;

          return (
            <Card className="border-l-4 border-l-orange-500">
              <CardContent className="p-4">
                <p className="font-semibold mb-2 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-orange-600" />
                  Desarrollo Profesional (NEM)
                </p>
                <ul className="text-sm space-y-2">
                  {items.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-orange-500 mt-1">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })()}

        <Button className="w-full" onClick={generatePDF}>
          <Download className="mr-2 h-4 w-4" />
          Descargar PDF
        </Button>

      </main>
    </div>
  );
}

/* ---------- COMPONENTES AUXILIARES ---------- */

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}