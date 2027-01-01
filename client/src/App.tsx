import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Calcular from "./pages/Calcular";
import Projetos from "./pages/Projetos";
import Relatos from "./pages/Relatos";
import Conta from "./pages/Conta";
import Privacy from "./pages/Privacy";
import Faq from "./pages/Faq";


function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/calcular"} component={Calcular} />
      <Route path={"/projetos"} component={Projetos} />
      <Route path={"/relatos"} component={Relatos} />
      <Route path={"/conta"} component={Conta} />
      <Route path={"/privacidade"} component={Privacy} />
      <Route path={"/faq"} component={Faq} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
