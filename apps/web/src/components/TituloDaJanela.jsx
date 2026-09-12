import { Helmet } from 'react-helmet-async';
import { usePreferences } from '@/contexts/PreferencesContext';
import { PLATFORM_NAME } from '@/lib/branding';

/**
 * TituloDaJanela — define o sufixo do título em UM lugar só.
 *
 * O Salutis roda em janela de aplicação (Chromium em modo `--app`), onde a
 * barra nativa mostra exatamente o `document.title`. O padrão é:
 *
 *     [Página] - [Nome Fantasia]
 *
 * Cada página continua declarando APENAS o próprio nome no seu `<Helmet>`
 * (`<title>Leads</title>`); o `titleTemplate` do react-helmet-async acrescenta
 * o resto. Assim o separador e o nome da empresa não ficam repetidos em
 * dezenas de arquivos, e uma página nova só precisa dizer como se chama.
 *
 * O nome vem de `companyIdentity.tradeName`, que o PreferencesContext carrega
 * de `organization_settings.trade_name` — o campo
 * Configurações → Tema Global → Identidade da Empresa → Nome Fantasia.
 * Nenhum nome de empresa é escrito aqui: enquanto esse valor não chega (ou se
 * estiver vazio), o sufixo cai para o nome da PLATAFORMA, nunca para o nome de
 * uma empresa específica.
 *
 * Este componente só observa. Ele não navega, não decide página inicial e não
 * conhece rota nenhuma.
 */
const TituloDaJanela = () => {
  const { companyIdentity } = usePreferences();
  const empresa = (companyIdentity?.tradeName || '').trim() || PLATFORM_NAME;

  return <Helmet titleTemplate={`%s - ${empresa}`} defaultTitle={empresa} />;
};

export default TituloDaJanela;
