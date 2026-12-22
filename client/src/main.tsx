import { createRoot } from "react-dom/client";
import App from "./App";
import { inicializarAparencia } from "./lib/aparencia";
import "./index.css";

inicializarAparencia();

createRoot(document.getElementById("root")!).render(<App />);
