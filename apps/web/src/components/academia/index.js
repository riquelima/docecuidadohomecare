/**
 * components/academia/index.js — ponto único de entrada dos componentes
 * compartilhados da Academia.
 * ============================================================================
 * ACADEMIA-001.
 *
 * Mesma convenção de `components/kpi/`, `components/widgets/` e do próprio
 * `@/design-system`: as páginas da Academia importam daqui
 * (`import { CardTrilha } from '@/components/academia'`), nunca do arquivo
 * interno. Isso permite renomear ou dividir um componente sem tocar nas
 * telas — e é o mesmo motivo pelo qual `lib/academy/index.js` existe do lado
 * dos motores puros.
 *
 * Cada componente também exporta default, para quem prefere import direto no
 * próprio arquivo (é assim que `BlocoConteudo` consome `PlayerVideo`).
 */
export { BlocoConteudo } from './BlocoConteudo.jsx';
export { PlayerVideo } from './PlayerVideo.jsx';
export { BarraProgresso } from './BarraProgresso.jsx';
export { CardCurso } from './CardCurso.jsx';
export { CardTrilha } from './CardTrilha.jsx';
export { ListaAulas } from './ListaAulas.jsx';
export { PainelExercicio } from './PainelExercicio.jsx';
export { Quiz } from './Quiz.jsx';
