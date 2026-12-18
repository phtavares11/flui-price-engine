// Calculadora em página própria para quem está logado não precisar voltar
// à landing para calcular de novo. Visitante que acessa direto também pode
// usar: a calculadora continua livre. Mesmo componente da landing.
import FluiExperience from "./FluiExperience";

export default function Calcular() {
  return <FluiExperience pagina="calcular" />;
}
