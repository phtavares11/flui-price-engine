import { createRoot } from "react-dom/client";
import App from "./App";
import { inicializarAparencia } from "./lib/aparencia";
import { inicializarOverscroll } from "./lib/overscroll";
import "./index.css";

inicializarAparencia();
inicializarOverscroll();

createRoot(document.getElementById("root")!).render(<App />);
