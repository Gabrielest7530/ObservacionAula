import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

console.log("[Main] Verificando variables de entorno...");
console.log("[Main] VITE_SUPABASE_URL:", import.meta.env.VITE_SUPABASE_URL ? "Detectada" : "FALTA");
console.log("[Main] VITE_SUPABASE_ANON_KEY:", import.meta.env.VITE_SUPABASE_ANON_KEY ? "Detectada" : "FALTA");
if (import.meta.env.VITE_SUPABASE_ANON_KEY) {
    console.log("[Main] Key length:", import.meta.env.VITE_SUPABASE_ANON_KEY.length);
}

createRoot(document.getElementById("root")!).render(<App />);
