import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { ClipboardCheck, LogOut, GraduationCap, Eye } from "lucide-react";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="gradient-hero px-4 py-6 text-primary-foreground">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-foreground/20">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold font-display">EvalúaDirector</h1>
              <p className="text-xs opacity-80">{user?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleSignOut} className="text-primary-foreground hover:bg-primary-foreground/20">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-lg mx-auto p-4 -mt-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="shadow-card border-0 cursor-pointer hover:shadow-elevated transition-shadow" onClick={() => navigate("/visit-setup")}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <ClipboardCheck className="h-7 w-7 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-lg text-foreground">Nueva Visita al Aula</h2>
                <p className="text-sm text-muted-foreground">Iniciar evaluación pedagógica</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="shadow-card border-0 cursor-pointer hover:shadow-elevated transition-shadow" onClick={() => navigate("/stallings-capture")}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary/10">
                <Eye className="h-7 w-7 text-secondary" />
              </div>
              <div>
                <h2 className="font-semibold text-lg text-foreground">Observación Stallings</h2>
                <p className="text-sm text-muted-foreground">Análisis de 10 instantáneas de aula</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
