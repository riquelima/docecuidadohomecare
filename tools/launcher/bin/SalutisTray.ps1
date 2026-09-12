<#
    SalutisTray.ps1 - bandeja (system tray) do Salutis Care OS.

    Por que PowerShell + WinForms, e nao Electron/Tauri/servico proprio: e a
    unica opcao que ja existe no Windows, nao acrescenta dependencia, nao
    precisa de build e nao introduz um segundo runtime so para desenhar um
    icone. Toda a inteligencia (processos, saude, reinicio) vive no supervisor
    Node - este arquivo e apresentacao: le `.salutis-launcher/status.json` e
    dispara comandos da CLI.

    HIERARQUIA DO MENU (Fase 2): o menu fala a lingua do produto, nao a da
    infraestrutura. As acoes do dia a dia ficam no primeiro nivel; o que e
    tecnico (Service Registry, pasta do projeto, terminais, inicializacao com
    o Windows) continua acessivel, porem dentro de "Configuracoes > Avancado".
    Nada foi removido - so reordenado e renomeado.

    Uso normal: chamado por SalutisLauncher.vbs (sem janela).
        -NoStart  nao inicia o ecossistema ao abrir (so mostra a bandeja)
        -NoOpen   nao abre a janela do Salutis automaticamente
        -Root     opera um checkout especifico (define SALUTIS_ROOT)
#>
[CmdletBinding()]
param(
    [switch] $NoStart,
    [switch] $NoOpen,
    [string] $Root,
    # Captura o menu montado num PNG e encerra, sem virar residente. Serve
    # para validar a aparencia do menu apos qualquer mudanca, usando o mesmo
    # codigo que roda de verdade - nao uma copia so para a foto.
    [string] $Preview,
    # So faz sentido junto de -Preview: finge outro DPI para conferir como o
    # menu fica a 100%, 125% e 150% sem mexer nas configuracoes de tela do
    # usuario. As fontes sao reescaladas junto, senao a previa mediria texto
    # de um DPI dentro de um layout de outro.
    [int] $PreviewDpi = 0,
    # So faz sentido com -Preview: desenha o item indicado em estado de
    # hover, para conferir o realce sem depender do mouse.
    [int] $PreviewHover = -1
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# --- APARENCIA DO MENU ---------------------------------------------------
#
# O menu continua sendo um ContextMenuStrip do WinForms (mesma tecnologia,
# mesmos handlers): o que muda e QUEM O DESENHA. Um ToolStripRenderer
# proprio substitui o visual classico do Windows — fundo cinza, realce azul,
# separadores escuros e a seta preta de submenu — por uma superficie branca
# com realce cinza-claro arredondado, divisores quase invisiveis e chevron
# fino. Nada aqui conhece comando, servico ou status: e so pintura.
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace Salutis
{
    public class MenuRenderer : ToolStripRenderer
    {
        public int Raio = 6;
        public int RecuoRealce = 4;
        public Color Superficie = Color.White;
        // Verde do design system, valor exato do token:
        //   --ds-color-teal-100: #ccfbf1  (RGB 204,251,241)
        // E o mesmo `--ds-semantic-positive-bg` dos badges (FECHADA, ATIVO...).
        // Se um dia parecer forte demais para um realce, o degrau abaixo e
        // `--ds-color-teal-50: #f0fdfa` (RGB 240,253,250), usado em
        // `--ds-button-ghost-hover`.
        //
        // Valor fixo porque isto e PowerShell e nao le CSS. Nos tokens o par
        // teal-50/100 pode ser derivado da cor da marca via color-mix; se a
        // marca mudar, este numero precisa acompanhar.
        public Color Realce = Color.FromArgb(204, 251, 241);
        public Color TextoDesabilitado = Color.FromArgb(150, 150, 150);
        public Color Divisor = Color.FromArgb(20, 0, 0, 0);
        public Color Borda = Color.FromArgb(15, 0, 0, 0);
        public Color Chevron = Color.FromArgb(120, 120, 120);

        private static GraphicsPath Arredondado(Rectangle r, int raio)
        {
            GraphicsPath p = new GraphicsPath();
            int d = raio * 2;
            if (d <= 0 || r.Width <= d || r.Height <= d) { p.AddRectangle(r); return p; }
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        protected override void OnRenderToolStripBackground(ToolStripRenderEventArgs e)
        {
            using (SolidBrush b = new SolidBrush(Superficie))
                e.Graphics.FillRectangle(b, e.AffectedBounds);
        }

        protected override void OnRenderToolStripBorder(ToolStripRenderEventArgs e)
        {
            Rectangle r = new Rectangle(Point.Empty, e.ToolStrip.Size);
            r.Width -= 1; r.Height -= 1;
            using (Pen caneta = new Pen(Borda))
                e.Graphics.DrawRectangle(caneta, r);
        }

        protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e)
        {
            ToolStripItem item = e.Item;
            if (!(item.Selected && item.Enabled)) return;
            Rectangle r = new Rectangle(RecuoRealce, 1, item.Width - (RecuoRealce * 2), item.Height - 2);
            if (r.Width <= 0 || r.Height <= 0) return;
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            using (GraphicsPath p = Arredondado(r, Raio))
            using (SolidBrush b = new SolidBrush(Realce))
                e.Graphics.FillPath(b, p);
            e.Graphics.SmoothingMode = SmoothingMode.Default;
        }

        protected override void OnRenderSeparator(ToolStripSeparatorRenderEventArgs e)
        {
            if (e.Vertical) return;
            int y = e.Item.Height / 2;
            using (Pen caneta = new Pen(Divisor))
                e.Graphics.DrawLine(caneta, RecuoRealce + 6, y, e.Item.Width - RecuoRealce - 6, y);
        }

        protected override void OnRenderArrow(ToolStripArrowRenderEventArgs e)
        {
            Rectangle r = e.ArrowRectangle;
            int lado = Math.Max(3, r.Height / 5);
            int cx = r.Right - lado - 2;
            int cy = r.Y + (r.Height / 2);
            e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
            using (Pen caneta = new Pen(Chevron, 1.4f))
            {
                caneta.StartCap = LineCap.Round;
                caneta.EndCap = LineCap.Round;
                caneta.LineJoin = LineJoin.Round;
                e.Graphics.DrawLines(caneta, new Point[] {
                    new Point(cx - lado, cy - lado),
                    new Point(cx, cy),
                    new Point(cx - lado, cy + lado)
                });
            }
            e.Graphics.SmoothingMode = SmoothingMode.Default;
        }

        // Sem isto o texto do item sob o mouse sai BRANCO: o WinForms assume o
        // realce azul classico e usa a cor de texto de destaque do sistema.
        // Sobre o realce claro do Salutis, a opcao ficava invisivel.
        //
        // No hover, o texto mantem EXATAMENTE a cor que ja tinha: so o fundo
        // muda. Por isso a cor vem do proprio item, e nao de uma constante.
        protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e)
        {
            if (!e.Item.Enabled) e.TextColor = TextoDesabilitado;
            else if (e.Item.Selected) e.TextColor = e.Item.ForeColor;
            base.OnRenderItemText(e);
        }

        protected override void OnRenderImageMargin(ToolStripRenderEventArgs e)
        {
            using (SolidBrush b = new SolidBrush(Superficie))
                e.Graphics.FillRectangle(b, e.AffectedBounds);
        }
    }

    public static class Cantos
    {
        [System.Runtime.InteropServices.DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int valor, int tamanho);

        public static void Arredondar(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return;
            int preferencia = 2;
            try { DwmSetWindowAttribute(hwnd, 33, ref preferencia, sizeof(int)); } catch { }
        }

        [System.Runtime.InteropServices.DllImport("user32.dll", SetLastError = true)]
        private static extern bool SetWindowPos(IntPtr hwnd, IntPtr apos, int x, int y, int cx, int cy, uint flags);

        // Move a janela do popup sem redimensionar, sem mudar ordem Z e sem
        // roubar foco. `ToolStripDropDown.Left` e ignorado enquanto o popup
        // esta visivel (medido: pedia 296, ficava 317); aqui a posicao e do
        // proprio Windows, entao vale.
        public static void Mover(IntPtr hwnd, int x, int y)
        {
            if (hwnd == IntPtr.Zero) return;
            const uint SWP_NOSIZE = 0x0001, SWP_NOZORDER = 0x0004, SWP_NOACTIVATE = 0x0010;
            try { SetWindowPos(hwnd, IntPtr.Zero, x, y, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE); } catch { }
        }
    }
}
'@

# Um renderer para TODOS os menus (principal e submenus), via ToolStripManager:
# os submenus herdam a mesma linguagem sem configuracao individual.
$script:Renderer = New-Object Salutis.MenuRenderer
# Definir `Renderer` ja coloca o ToolStripManager em modo Custom; atribuir
# RenderMode explicitamente e recusado pelo WinForms.
[System.Windows.Forms.ToolStripManager]::Renderer = $script:Renderer

# Cantos arredondados de verdade: o DWM do Windows 11 arredonda a JANELA do
# popup, com antisserrilhado e sombra proprios. Recortar por Region deixaria
# a borda serrilhada e cortaria a sombra.
# O WinForms abre o submenu com um vao de ~23 px logicos do menu que o
# chamou. O alinhamento vertical dele ja e correto (topo do submenu na linha
# do item), entao aqui so encostamos as duas superficies, deixando uma folga
# pequena. Quando o submenu abre do lado ESQUERDO — porque nao cabe a direita
# — o ajuste e espelhado, para nao empurra-lo para fora da tela.
function Approach-Submenu {
    param($Item)
    try {
        $dono = $Item.Owner
        $dd = $Item.DropDown
        if (-not $dono -or -not $dd -or -not $dd.Visible) { return }
        # Reposicionar DENTRO do DropDownOpened nao pega: o WinForms ainda
        # esta calculando a posicao e sobrescreve o valor (medido: pedia 296,
        # ficava 317). Adiando para depois do layout, a atribuicao vale.
        # `GetNewClosure()` e obrigatorio: sem ele o delegate perde as variaveis
        # do escopo desta funcao e `$dd` chega vazio (medido).
        $ajuste = [Action] ({
            try {
                $bd = $dono.Bounds
                $bs = $dd.Bounds
                $folga = Escalar 2
                $novoX = $null
                if ($bs.Left -ge $bd.Right) { $novoX = $bd.Right + $folga }
                elseif ($bs.Right -le $bd.Left) { $novoX = $bd.Left - $bs.Width - $folga }
                if ($null -ne $novoX -and $dd.IsHandleCreated) {
                    [Salutis.Cantos]::Mover($dd.Handle, $novoX, $bs.Top)
                }
            } catch { }
        }.GetNewClosure())
        [void] $dd.BeginInvoke($ajuste)
    } catch { }
}

function Set-CantosDoPopup {
    param($Popup)
    try { if ($Popup -and $Popup.IsHandleCreated) { [Salutis.Cantos]::Arredondar($Popup.Handle) } } catch { }
}

# CONSCIENCIA DE DPI - precisa vir ANTES da primeira janela.
#
# Sem isto o processo do PowerShell nao e ciente de DPI: numa tela a 125% o
# Windows desenha a bandeja em resolucao logica (1536x864 num painel de
# 1920x1080) e depois AMPLIA o resultado por bitmap. E exatamente o que
# deixava o menu com texto borrado e escuro.
#
# `__COMPAT_LAYER=HighDpiAware` seria mais barato, mas foi testado e o
# Windows o ignora para o powershell.exe assinado - medido, nao suposto.
try {
    Add-Type -Namespace Salutis -Name Tela -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("user32.dll")]
public static extern bool SetProcessDPIAware();
'@ -ErrorAction Stop
    [void][Salutis.Tela]::SetProcessDPIAware()
} catch {
    # Sem DPI-awareness a bandeja continua funcionando, so menos nitida.
}

# --- Contexto -----------------------------------------------------------
$script:BinDir      = Split-Path -Parent $MyInvocation.MyCommand.Path
$script:LauncherDir = Split-Path -Parent $script:BinDir
$script:CliPath     = Join-Path $script:LauncherDir 'salutis.mjs'

if ($Root) { $env:SALUTIS_ROOT = (Resolve-Path -LiteralPath $Root).Path }

$script:NodePath = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $script:NodePath) {
    [System.Windows.Forms.MessageBox]::Show(
        "Node.js nao foi encontrado no PATH.`n`nO Salutis Launcher precisa do Node para iniciar o ecossistema.",
        'Salutis Care OS', 'OK', 'Error') | Out-Null
    exit 1
}

# A raiz padrao e o proprio repositorio onde o Launcher esta - mesma regra do
# config.mjs. Deriva-la aqui evita um processo Node so para descobri-la
# (~700 ms no cold start). So quando ela nao vale (uso com -Root, ou
# .salutis-root apontando para outro checkout) perguntamos ao Launcher.
$script:ProjectRoot = $null
if (-not $Root) {
    $candidata = Split-Path -Parent (Split-Path -Parent $script:LauncherDir)
    $marcador = Join-Path $candidata 'tools\launcher\salutis.mjs'
    $desvio = Join-Path $script:LauncherDir '.salutis-root'
    if ((Test-Path -LiteralPath $marcador) -and (-not (Test-Path -LiteralPath $desvio)) -and (-not $env:SALUTIS_ROOT)) {
        $script:ProjectRoot = $candidata
    }
}
if (-not $script:ProjectRoot) {
    $script:ProjectRoot = (& $script:NodePath $script:CliPath root 2>$null | Select-Object -Last 1)
}
if (-not $script:ProjectRoot) {
    [System.Windows.Forms.MessageBox]::Show('Não foi possível determinar a raiz do projeto Salutis Care OS.', 'Salutis Care OS', 'OK', 'Error') | Out-Null
    exit 1
}
$script:StatusFile = Join-Path $script:ProjectRoot '.salutis-launcher\status.json'
$script:LogsDir    = Join-Path $script:ProjectRoot '.salutis-launcher\logs'
$script:IconePath  = Join-Path $script:LauncherDir 'assets\salutis.ico'

# --- Execucao de comandos da CLI ---------------------------------------
function Invoke-Salutis {
    param([string[]] $Argumentos, [switch] $Aguardar)
    # CreateNoWindow + UseShellExecute=$false garante ZERO janela (nem o
    # piscar de console que Start-Process -WindowStyle Hidden ainda produz).
    $info = New-Object System.Diagnostics.ProcessStartInfo
    $info.FileName = $script:NodePath
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.WorkingDirectory = $script:ProjectRoot
    $partes = @($script:CliPath) + $Argumentos
    $info.Arguments = ($partes | ForEach-Object { if ($_ -match ' ') { '"' + $_ + '"' } else { $_ } }) -join ' '
    $processo = [System.Diagnostics.Process]::Start($info)
    if ($Aguardar) { $processo.WaitForExit() }
    return $processo
}

# --- Instancia unica por raiz ------------------------------------------
$mutexNome = 'Global\SalutisLauncherTray_' + ([System.BitConverter]::ToString(
    [System.Security.Cryptography.MD5]::Create().ComputeHash(
        [System.Text.Encoding]::UTF8.GetBytes($script:ProjectRoot.ToLowerInvariant()))).Replace('-', ''))
# WaitOne(0) em vez do parametro `createdNew` do construtor: `New-Object`
# nao devolve valor por [ref] de forma confiavel no PowerShell, e o resultado
# observado foi DUAS bandejas residentes ao mesmo tempo. Aqui a posse do
# mutex e o proprio teste - deterministico.
$script:Mutex = New-Object System.Threading.Mutex($false, $mutexNome)
$script:TemPosse = $false
try { $script:TemPosse = $script:Mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $script:TemPosse = $true }
# O modo -Preview so desenha e sai: nao concorre com a bandeja residente e
# por isso nao e barrado pela instancia unica.
if ((-not $script:TemPosse) -and (-not $Preview)) {
    # Ja existe uma bandeja para esta raiz. Sair em silencio seria um defeito:
    # o usuario clicou no icone porque QUER abrir o Salutis, e a bandeja
    # residente nao repete a abertura sozinha. Esta segunda instancia executa
    # a acao pedida (idempotente) e encerra, deixando a original no lugar.
    if ((-not $NoStart) -and (-not $NoOpen)) { Invoke-Salutis -Argumentos @('app') | Out-Null }
    exit 0
}

# --- Identidade visual --------------------------------------------------
# Paleta do design system do Salutis (apps/web/src/index.css): a primaria e
# hsl(175 78% 26%) = #0F766E.
$script:Cores = @{
    # Semaforo do indicador: verde tudo no ar, amarelo parcial/iniciando,
    # vermelho fora ou com falha. A COR fica so na bolinha — o texto e preto.
    READY    = [System.Drawing.Color]::FromArgb(22, 163, 74)
    PARTIAL  = [System.Drawing.Color]::FromArgb(202, 138, 4)
    STARTING = [System.Drawing.Color]::FromArgb(202, 138, 4)
    DEGRADED = [System.Drawing.Color]::FromArgb(220, 38, 38)
    STOPPED  = [System.Drawing.Color]::FromArgb(220, 38, 38)
}
$script:Rotulos = @{
    READY    = 'Sistema online'
    # PARTIAL dizia "Sistema online" — com um servico fora do ar isso era
    # enganoso, e o proprio "2/3" ao lado contradizia a frase.
    PARTIAL  = 'Sistema parcial'
    STARTING = 'Iniciando...'
    DEGRADED = 'Sistema com falha'
    STOPPED  = 'Sistema offline'
}

# Escala real da tela. Com o processo ciente de DPI (o .vbs define
# __COMPAT_LAYER=HighDpiAware antes de nos iniciar), o WinForms desenha em
# pixels fisicos: as imagens do menu precisam ser geradas no tamanho ja
# escalado, senao ficam pequenas e borradas numa tela a 125%/150%.
# Graphics.FromHwnd(IntPtr.Zero).DpiX le o DPI da AREA DE TRABALHO e, num
# processo ja ciente de DPI, devolve o valor real (120 a 125%).
# `Form.DeviceDpi` do .NET Framework nao serve: fica preso em 96 quando a
# consciencia de DPI vem de SetProcessDPIAware em vez de app.config.
$script:Dpi = 96
try {
    $g = [System.Drawing.Graphics]::FromHwnd([IntPtr]::Zero)
    if ($g.DpiX -gt 0) { $script:Dpi = [int]$g.DpiX }
    $g.Dispose()
} catch { $script:Dpi = 96 }
if ($Preview -and $PreviewDpi -gt 0) {
    $script:FatorPrevia = $PreviewDpi / [double]$script:Dpi
    $script:Dpi = $PreviewDpi
} else {
    $script:FatorPrevia = 1.0
}
$script:Escala = $script:Dpi / 96.0
function Escalar { param([int] $Valor) return [int][Math]::Round($Valor * $script:Escala) }

# Fonte do proprio sistema, em vez de "Segoe UI 9" fixo: acompanha o tamanho
# que o usuario escolheu no Windows e evita texto fora de escala.
$script:FonteMenu = [System.Drawing.SystemFonts]::MenuFont
if ($script:FatorPrevia -ne 1.0) {
    $script:FonteMenu = New-Object System.Drawing.Font($script:FonteMenu.FontFamily, ($script:FonteMenu.SizeInPoints * $script:FatorPrevia))
}
# TIPOGRAFIA. `Segoe UI Variable Text` e a familia de texto do Windows 11 —
# desenho mais aberto e leve que o `Segoe UI` classico no mesmo tamanho.
# Mantemos o TAMANHO da fonte de menu do sistema (respeita a escolha do
# usuario no Windows) e trocamos so a familia, quando ela existir.
function Test-Familia {
    param([string] $Nome)
    try { $f = New-Object System.Drawing.FontFamily($Nome); $f.Dispose(); return $true } catch { return $false }
}
$script:FamiliaTexto = if (Test-Familia 'Segoe UI Variable Text') { 'Segoe UI Variable Text' }
                       elseif (Test-Familia 'Segoe UI') { 'Segoe UI' }
                       else { $script:FonteMenu.FontFamily.Name }
$script:FonteMenu = New-Object System.Drawing.Font($script:FamiliaTexto, $script:FonteMenu.SizeInPoints)

# Destaque de "Abrir Salutis": Semibold (peso 600), nao Bold. O Bold pesava
# demais para uma diferenca que deve ser sutil.
$script:FamiliaDestaque = if (Test-Familia 'Segoe UI Semibold') { 'Segoe UI Semibold' } else { $script:FamiliaTexto }
$script:FonteNegrito = if ($script:FamiliaDestaque -eq $script:FamiliaTexto) {
    New-Object System.Drawing.Font($script:FonteMenu, [System.Drawing.FontStyle]::Bold)
} else {
    New-Object System.Drawing.Font($script:FamiliaDestaque, $script:FonteMenu.SizeInPoints)
}

# Linha de estado: um degrau ABAIXO dos itens, peso normal. E informacao de
# apoio, nao um titulo.
$script:FonteEstado = New-Object System.Drawing.Font($script:FamiliaTexto, ([Math]::Max(8.0, $script:FonteMenu.SizeInPoints - 0.5)))
# Cabecalho: um degrau acima dos itens, sem pesar. O +2.5 pt anterior
# deixava o titulo grande demais e a janela inteira desproporcional.
$script:FonteCabecalho = New-Object System.Drawing.Font($script:FonteMenu.FontFamily, ($script:FonteMenu.SizeInPoints + 1), [System.Drawing.FontStyle]::Bold)
# Tom de destaque: ardosia em vez do preto do texto de menu. Mantem a
# hierarquia do negrito sem o peso visual do preto puro.
$script:CorDestaque = [System.Drawing.Color]::FromArgb(51, 65, 85)

$script:LogoBase = $null
if (Test-Path -LiteralPath $script:IconePath) {
    try {
        $ladoIcone = Escalar 32
        $ico = New-Object System.Drawing.Icon -ArgumentList @($script:IconePath, $ladoIcone, $ladoIcone)
        $script:LogoBase = $ico.ToBitmap()
        $ico.Dispose()
    } catch { $script:LogoBase = $null }
}

function New-IconeSalutis {
    # Logo oficial + selo circular pequeno com a cor do estado: mantem a
    # identidade visual E a leitura de saude num relance.
    param([System.Drawing.Color] $Cor, [int] $Tamanho = 32)
    $bmp = New-Object System.Drawing.Bitmap -ArgumentList @($Tamanho, $Tamanho, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.Clear([System.Drawing.Color]::Transparent)
    if ($script:LogoBase) {
        $alvo = New-Object System.Drawing.Rectangle -ArgumentList @(0, 0, $Tamanho, $Tamanho)
        $g.DrawImage($script:LogoBase, $alvo)
    } else {
        $pincel = New-Object System.Drawing.SolidBrush($Cor)
        $lado = $Tamanho - 2
        $g.FillEllipse($pincel, 1, 1, $lado, $lado)
        $pincel.Dispose()
    }
    $diametro = [int]($Tamanho * 0.34)
    $x = $Tamanho - $diametro
    $y = $Tamanho - $diametro
    $borda = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(235, 255, 255, 255))
    $g.FillEllipse($borda, $x - 1, $y - 1, $diametro + 2, $diametro + 2)
    $selo = New-Object System.Drawing.SolidBrush($Cor)
    $g.FillEllipse($selo, $x, $y, $diametro, $diametro)
    $borda.Dispose(); $selo.Dispose(); $g.Dispose()
    $handle = $bmp.GetHicon()
    $icone = [System.Drawing.Icon]::FromHandle($handle)
    $bmp.Dispose()
    return $icone
}

function New-Ponto {
    # Bolinha de estado usada como imagem de item de menu (16x16).
    param([System.Drawing.Color] $Cor)
    $lado = Escalar 16
    $bmp = New-Object System.Drawing.Bitmap -ArgumentList @($lado, $lado, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $pincel = New-Object System.Drawing.SolidBrush($Cor)
    $margem = Escalar 4
    $diametro = Escalar 8
    $g.FillEllipse($pincel, $margem, $margem, $diametro, $diametro)
    $pincel.Dispose(); $g.Dispose()
    return $bmp
}

function Get-LogoCabecalho {
    # Logo do cabecalho: maior que o de item de menu, acompanhando o corpo
    # do nome do produto.
    if (-not $script:LogoBase) { return $null }
    $lado = Escalar 20
    $bmp = New-Object System.Drawing.Bitmap -ArgumentList @($lado, $lado, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $alvo = New-Object System.Drawing.Rectangle -ArgumentList @(0, 0, $lado, $lado)
    $g.DrawImage($script:LogoBase, $alvo)
    $g.Dispose()
    return $bmp
}

function Get-LogoPequeno {
    if (-not $script:LogoBase) { return $null }
    $lado = Escalar 16
    $bmp = New-Object System.Drawing.Bitmap -ArgumentList @($lado, $lado, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $alvo = New-Object System.Drawing.Rectangle -ArgumentList @(0, 0, $lado, $lado)
    $g.DrawImage($script:LogoBase, $alvo)
    $g.Dispose()
    return $bmp
}

$script:Icones = @{}
foreach ($chave in $script:Cores.Keys) { $script:Icones[$chave] = New-IconeSalutis -Cor $script:Cores[$chave] }

# --- Janelas auxiliares -------------------------------------------------
function Open-Console {
    param([string] $Comando, [string] $Titulo)
    $corpo = "`$Host.UI.RawUI.WindowTitle = '$($Titulo -replace "'", "''")'; $Comando"
    Start-Process -FilePath 'powershell.exe' `
        -ArgumentList @('-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $corpo) `
        -WorkingDirectory $script:ProjectRoot | Out-Null
}

function Show-Balloon {
    param([string] $Titulo, [string] $Texto, [string] $Icone = 'Info')
    $script:NotifyIcon.BalloonTipTitle = $Titulo
    $script:NotifyIcon.BalloonTipText = $Texto
    $script:NotifyIcon.BalloonTipIcon = $Icone
    $script:NotifyIcon.ShowBalloonTip(4000)
}

function Get-Status {
    if (-not (Test-Path -LiteralPath $script:StatusFile)) { return $null }
    try {
        $bruto = Get-Content -LiteralPath $script:StatusFile -Raw -ErrorAction Stop
        if (-not $bruto.Trim()) { return $null }
        return $bruto | ConvertFrom-Json
    } catch { return $null }
}

# --- Bandeja ------------------------------------------------------------
$script:NotifyIcon = New-Object System.Windows.Forms.NotifyIcon
$script:NotifyIcon.Icon = $script:Icones['STOPPED']
$script:NotifyIcon.Text = 'Salutis Care OS'
$script:NotifyIcon.Visible = $true

$script:Menu = New-Object System.Windows.Forms.ContextMenuStrip
# Sem calha de icones no NIVEL PRINCIPAL. Com ela, o WinForms reserva uma
# faixa a esquerda e qualquer texto 'centralizado' sai deslocado; compensar
# com margem negativa nao resolve porque a medicao de layout ignora margens
# negativas e o menu crescia a cada passada. Sem a faixa, a centralizacao e
# exata. Os submenus continuam com imagem propria (sao dropdowns separados).
$script:Menu.ShowImageMargin = $false
# Respiro lateral aplicado no proprio menu: vale para todos os itens por
# igual e nao desloca a centralizacao do cabecalho. Padding por item foi
# tentado e sai inconsistente entre ToolStripMenuItem e ToolStripLabel.
$script:Menu.Padding = New-Object System.Windows.Forms.Padding((Escalar 4), (Escalar 5), (Escalar 4), (Escalar 5))
$script:Menu.ImageScalingSize = New-Object System.Drawing.Size((Escalar 16), (Escalar 16))
$script:Menu.Font = $script:FonteMenu
$script:Menu.BackColor = [System.Drawing.Color]::White
$script:Menu.ForeColor = [System.Drawing.Color]::FromArgb(32, 32, 32)
# Cantos arredondados a cada abertura: o handle do popup e recriado, entao
# aplicar uma vez na construcao nao bastaria.
$script:Menu.Add_Opened({ Set-CantosDoPopup $script:Menu })
# O renderer nasce antes de a escala ser conhecida (ele precisa existir antes
# de qualquer ToolStrip); as medidas dele sao ajustadas aqui, ja com o DPI
# real, para o realce ficar proporcional em 100%, 125%, 150%...
$script:Renderer.RecuoRealce = Escalar 5
$script:Renderer.Raio = Escalar 6
$script:NotifyIcon.ContextMenuStrip = $script:Menu

function New-ItemMenu {
    param([string] $Texto, [scriptblock] $Acao, $Imagem, [switch] $Negrito, [switch] $Desabilitado)
    $item = New-Object System.Windows.Forms.ToolStripMenuItem($Texto)
    if ($Imagem) { $item.Image = $Imagem }
    if ($Negrito) { $item.Font = $script:FonteNegrito }
    if ($Desabilitado) { $item.Enabled = $false }
    if ($Acao) { $item.Add_Click($Acao) | Out-Null }
    # Densidade: ~28 px logicos de altura (era 34) e 14 de recuo lateral. O
    # respiro vertical entre opcoes cai ~20%, mantendo area de clique
    # confortavel.
    $item.Padding = New-Object System.Windows.Forms.Padding((Escalar 14), (Escalar 5), (Escalar 10), (Escalar 5))
    # Submenu com a mesma superficie do menu principal, cantos arredondados e
    # encostado no menu que o abriu.
    $item.Add_DropDownOpened({
        Set-CantosDoPopup $this.DropDown
        Approach-Submenu $this
    })
    return $item
}
function New-RotuloMenu {
    # Cabecalho e linha de estado sao ROTULOS, nao acoes. Usar
    # ToolStripMenuItem desabilitado (a escolha obvia) tem um efeito
    # indesejado: o WinForms renderiza a imagem de item desabilitado em tons
    # de cinza - o logo perdia a cor e o ponto de estado deixava de comunicar
    # saude. ToolStripLabel nao destaca no hover, nao fecha o menu ao clique e
    # mantem a imagem colorida.
    param([string] $Texto, $Imagem, [switch] $Negrito)
    $rotulo = New-Object System.Windows.Forms.ToolStripLabel($Texto)
    if ($Imagem) { $rotulo.Image = $Imagem }
    if ($Negrito) { $rotulo.Font = $script:FonteNegrito }
    # Rotulo secundario: um tom abaixo do texto de menu, mas ainda com
    # contraste alto o suficiente para leitura confortavel.
    $rotulo.ForeColor = [System.Drawing.Color]::FromArgb(96, 96, 96)
    return $rotulo
}
function Add-Separador { param($Alvo) [void] $Alvo.Items.Add((New-Object System.Windows.Forms.ToolStripSeparator)) }
function Add-SeparadorSub { param($Alvo) [void] $Alvo.DropDownItems.Add((New-Object System.Windows.Forms.ToolStripSeparator)) }

# SEM CABECALHO. O logo e o nome do produto sairam do conteudo do popup: o
# icone da bandeja ja e a identidade, e o cabecalho custava altura sem dizer
# nada que o usuario nao soubesse. O topo agora mostra apenas o estado.
# ESTADO: campo proprio, entre linhas - nao compete com o cabecalho.
$script:ItemEstado = New-RotuloMenu -Texto 'Verificando...'
$script:ItemEstado.Font = $script:FonteEstado
# A bolinha e IMAGEM (colorida), o texto e preto: um rotulo do WinForms so
# aceita uma cor de texto, entao pintar a frase inteira era a unica saida
# enquanto o ponto fosse um caractere. Como imagem, cor e texto se separam.
$script:ItemEstado.ForeColor = [System.Drawing.Color]::FromArgb(32, 32, 32)
$script:ItemEstado.TextImageRelation = [System.Windows.Forms.TextImageRelation]::ImageBeforeText
$script:ItemEstado.ImageAlign = [System.Drawing.ContentAlignment]::MiddleLeft
$script:ItemEstado.ImageScaling = [System.Windows.Forms.ToolStripItemImageScaling]::None
$script:ItemEstado.Margin = New-Object System.Windows.Forms.Padding(0, (Escalar 2), 0, (Escalar 2))
$script:ItemEstado.Padding = New-Object System.Windows.Forms.Padding((Escalar 14), (Escalar 3), (Escalar 10), (Escalar 3))
$script:ItemEstado.TextAlign = [System.Drawing.ContentAlignment]::MiddleLeft
[void] $script:Menu.Items.Add($script:ItemEstado)

Add-Separador $script:Menu

# Acoes de acesso ao sistema - o que o usuario faz no dia a dia.
$script:ItemAbrir = New-ItemMenu -Texto 'Abrir Salutis' -Negrito -Acao { Invoke-Salutis -Argumentos @('app') | Out-Null }
# Destaque APENAS tipografico (Semibold): sem cor propria, sem fundo, sem
# icone — a diferenca precisa ser sutil.
[void] $script:Menu.Items.Add($script:ItemAbrir)
[void] $script:Menu.Items.Add((New-ItemMenu -Texto 'Trocar usuário' -Acao {
    Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Encerrando a sessão e voltando à tela de login...'
    Invoke-Salutis -Argumentos @('conta', 'trocar') | Out-Null
}))
[void] $script:Menu.Items.Add((New-ItemMenu -Texto 'Sair da conta' -Acao {
    Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Sessão encerrada.'
    Invoke-Salutis -Argumentos @('conta', 'sair') | Out-Null
}))
Add-Separador $script:Menu

# Aberturas alternativas. "Abrir banco de dados" e funcao ADMINISTRATIVA e
# fica visivelmente separada de "abrir o sistema": vai para o navegador
# padrao, com autenticacao propria do PocketBase.
[void] $script:Menu.Items.Add((New-ItemMenu -Texto 'Abrir no navegador' -Acao { Invoke-Salutis -Argumentos @('open', '--navegador') | Out-Null }))
[void] $script:Menu.Items.Add((New-ItemMenu -Texto 'PocketBase Admin' -Acao {
    Invoke-Salutis -Argumentos @('banco') -Aguardar | Out-Null
}))
Add-Separador $script:Menu

$script:MenuStatus = New-ItemMenu -Texto 'Status do sistema'
[void] $script:Menu.Items.Add($script:MenuStatus)
$script:MenuServicos = New-ItemMenu -Texto 'Serviços'
[void] $script:Menu.Items.Add($script:MenuServicos)
$script:MenuDiagnostico = New-ItemMenu -Texto 'Diagnóstico'
[void] $script:Menu.Items.Add($script:MenuDiagnostico)
Add-Separador $script:Menu

$script:MenuConfig = New-ItemMenu -Texto 'Configurações'
[void] $script:Menu.Items.Add($script:MenuConfig)
[void] $script:Menu.Items.Add((New-ItemMenu -Texto 'Fechar Salutis' -Acao { $script:Encerrar = 'tudo' }))

$script:NotifyIcon.Add_MouseDoubleClick({ Invoke-Salutis -Argumentos @('app') | Out-Null })

# --- Submenus fixos -----------------------------------------------------
[void] $script:MenuStatus.DropDownItems.Add((New-ItemMenu -Texto 'Acompanhar ao vivo' -Acao {
    Open-Console -Titulo 'Salutis - status' -Comando "& '$($script:NodePath)' '$($script:CliPath)' status --watch"
}))
[void] $script:MenuStatus.DropDownItems.Add((New-ItemMenu -Texto 'Atualizar agora' -Acao {
    Invoke-Salutis -Argumentos @('status', '--json') | Out-Null
    Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Status atualizado.'
}))

[void] $script:MenuConfig.DropDownItems.Add((New-ItemMenu -Texto 'Ocultar ícone (manter o sistema no ar)' -Acao { $script:Encerrar = 'bandeja' }))
[void] $script:MenuConfig.DropDownItems.Add((New-ItemMenu -Texto 'Iniciar com o Windows...' -Acao {
    $ativar = Join-Path $script:LauncherDir 'install\install-startup.ps1'
    $desativar = Join-Path $script:LauncherDir 'install\uninstall-startup.ps1'
    Open-Console -Titulo 'Salutis - inicialização com o Windows' -Comando (
        "Write-Host ''; " +
        "Write-Host 'INICIALIZAÇÃO AUTOMÁTICA COM O WINDOWS' -ForegroundColor Cyan; " +
        "Write-Host ''; Write-Host 'Ativar:' -ForegroundColor Yellow; " +
        "Write-Host '  powershell -ExecutionPolicy Bypass -File `"$ativar`"'; " +
        "Write-Host ''; Write-Host 'Desativar:' -ForegroundColor Yellow; " +
        "Write-Host '  powershell -ExecutionPolicy Bypass -File `"$desativar`"'; " +
        "Write-Host ''; Write-Host 'Também visível em Gerenciador de Tarefas > Aplicativos de Inicialização.'; Write-Host ''"
    )
}))
$script:MenuAvancado = New-ItemMenu -Texto 'Avançado'
[void] $script:MenuConfig.DropDownItems.Add($script:MenuAvancado)
[void] $script:MenuAvancado.DropDownItems.Add((New-ItemMenu -Texto 'Configuração de serviços (Service Registry)' -Acao { Start-Process explorer.exe $script:LauncherDir | Out-Null }))
[void] $script:MenuAvancado.DropDownItems.Add((New-ItemMenu -Texto 'Pasta do projeto' -Acao { Start-Process explorer.exe $script:ProjectRoot | Out-Null }))
[void] $script:MenuAvancado.DropDownItems.Add((New-ItemMenu -Texto 'Pasta de registros (logs)' -Acao { Start-Process explorer.exe $script:LogsDir | Out-Null }))
[void] $script:MenuAvancado.DropDownItems.Add((New-ItemMenu -Texto 'Terminal em todos os serviços' -Acao { Invoke-Salutis -Argumentos @('console', 'all') | Out-Null }))

# --- Submenus dinamicos -------------------------------------------------
$script:UltimaAssinatura = ''
$script:RotuloEstado = @{
    ONLINE = 'no ar'; STOPPED = 'parado'; FAILED = 'com falha'; DEGRADED = 'instável'
    STARTING = 'iniciando'; STOPPING = 'parando'; UNAVAILABLE = 'não instalado'; UNKNOWN = 'desconhecido'
}

function Get-CorDoEstado {
    param([string] $Estado)
    switch ($Estado) {
        'ONLINE'   { return $script:Cores['READY'] }
        'STARTING' { return $script:Cores['STARTING'] }
        'STOPPING' { return $script:Cores['STARTING'] }
        'FAILED'   { return $script:Cores['DEGRADED'] }
        'DEGRADED' { return $script:Cores['DEGRADED'] }
        default    { return $script:Cores['STOPPED'] }
    }
}

function Update-MenusDinamicos {
    param($Status)
    $assinatura = ($Status.services | ForEach-Object { "$($_.id):$($_.estado)" }) -join '|'
    if ($assinatura -eq $script:UltimaAssinatura) { return }
    $script:UltimaAssinatura = $assinatura

    $script:MenuServicos.DropDownItems.Clear()
    $script:MenuDiagnostico.DropDownItems.Clear()

    [void] $script:MenuServicos.DropDownItems.Add((New-ItemMenu -Texto 'Iniciar tudo' -Acao {
        Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Iniciando...'
        Invoke-Salutis -Argumentos @('start') | Out-Null
    }))
    [void] $script:MenuServicos.DropDownItems.Add((New-ItemMenu -Texto 'Reiniciar tudo' -Acao {
        Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Reiniciando...'
        Invoke-Salutis -Argumentos @('restart') | Out-Null
    }))
    [void] $script:MenuServicos.DropDownItems.Add((New-ItemMenu -Texto 'Parar tudo' -Acao {
        Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Parando os serviços...'
        Invoke-Salutis -Argumentos @('stop') | Out-Null
    }))
    Add-SeparadorSub $script:MenuServicos

    foreach ($servico in $Status.services) {
        if ($servico.estado -eq 'DISABLED') { continue }
        $id = $servico.id
        $rotulo = $script:RotuloEstado[$servico.estado]
        if (-not $rotulo) { $rotulo = $servico.estado }
        $cor = Get-CorDoEstado -Estado $servico.estado
        $indisponivel = ($servico.estado -eq 'UNAVAILABLE')

        $item = New-ItemMenu -Texto ("{0} - {1}" -f $servico.nome, $rotulo) -Imagem (New-Ponto -Cor $cor)
        $acaoIniciar = [scriptblock]::Create("Invoke-Salutis -Argumentos @('start','$id') | Out-Null")
        $acaoReiniciar = [scriptblock]::Create("Invoke-Salutis -Argumentos @('restart','$id') | Out-Null")
        $acaoParar = [scriptblock]::Create("Invoke-Salutis -Argumentos @('stop','$id') | Out-Null")
        $subIniciar = New-ItemMenu -Texto 'Iniciar' -Acao $acaoIniciar
        $subReiniciar = New-ItemMenu -Texto 'Reiniciar' -Acao $acaoReiniciar
        $subParar = New-ItemMenu -Texto 'Parar' -Acao $acaoParar
        if ($indisponivel) { $subIniciar.Enabled = $false; $subReiniciar.Enabled = $false; $subParar.Enabled = $false }
        [void] $item.DropDownItems.Add($subIniciar)
        [void] $item.DropDownItems.Add($subReiniciar)
        [void] $item.DropDownItems.Add($subParar)
        [void] $script:MenuServicos.DropDownItems.Add($item)

        $log = Join-Path $script:LogsDir $servico.logFile
        $acaoLog = [scriptblock]::Create("Open-Console -Titulo 'Salutis - registro $id' -Comando `"Get-Content -Wait -Tail 80 -LiteralPath '$log'`"")
        $acaoTerminal = [scriptblock]::Create("Invoke-Salutis -Argumentos @('console','$id') | Out-Null")
        $itemDiag = New-ItemMenu -Texto $servico.nome -Imagem (New-Ponto -Cor $cor)
        [void] $itemDiag.DropDownItems.Add((New-ItemMenu -Texto 'Ver registro (log)' -Acao $acaoLog))
        $terminal = New-ItemMenu -Texto 'Abrir terminal técnico' -Acao $acaoTerminal
        if ($indisponivel) { $terminal.Enabled = $false }
        [void] $itemDiag.DropDownItems.Add($terminal)
        [void] $script:MenuDiagnostico.DropDownItems.Add($itemDiag)
    }

    Add-SeparadorSub $script:MenuDiagnostico
    [void] $script:MenuDiagnostico.DropDownItems.Add((New-ItemMenu -Texto 'Relatório completo' -Acao {
        Open-Console -Titulo 'Salutis - diagnostico' -Comando "& '$($script:NodePath)' '$($script:CliPath)' diagnose"
    }))
    $logLauncher = Join-Path $script:LogsDir 'launcher.log'
    [void] $script:MenuDiagnostico.DropDownItems.Add((New-ItemMenu -Texto 'Registro do Launcher' -Acao ([scriptblock]::Create(
        "Open-Console -Titulo 'Salutis - registro do Launcher' -Comando `"Get-Content -Wait -Tail 80 -LiteralPath '$logLauncher'`""
    ))))
}

# --- Atualizacao periodica ----------------------------------------------
# Largura minima do menu. O menu se dimensiona pelo item mais largo, e o
# status ("Sistema online - 3 de 3 servicos") e justamente o texto mais longo
# — quando o menu ficava estreito, ele era o primeiro a ser cortado.
#
# A largura e derivada do TEXTO MEDIDO (TextRenderer, a mesma engine que
# desenha) e nunca da largura do menu: medir o menu realimentaria o calculo e
# o popup cresceria a cada ciclo, defeito ja observado nesta frente.
# Base LOGICA de 214 px. O menu acrescenta moldura e recuo por cima da
# largura do item; 214 logicos resultam num popup de ~260 px logicos — dentro
# da faixa de 250-280 pedida — e a base acompanha a escala do sistema em
# telas com outro DPI.
$script:LARGURA_MINIMA = Escalar 218

function Update-LarguraStatus {
    param([string] $Texto)
    try {
        $medido = [System.Windows.Forms.TextRenderer]::MeasureText($Texto, $script:ItemEstado.Font).Width
        $desejada = [Math]::Max(($medido + (Escalar 24)), $script:LARGURA_MINIMA)
        if ($script:ItemEstado.AutoSize) { $script:ItemEstado.AutoSize = $false }
        if ([Math]::Abs($script:ItemEstado.Width - $desejada) -ge 2) { $script:ItemEstado.Width = $desejada }
    } catch { }
}

$script:UltimoGeral = ''

function Update-Bandeja {
    $status = Get-Status
    if (-not $status) {
        $script:NotifyIcon.Icon = $script:Icones['STOPPED']
        $script:NotifyIcon.Text = 'Salutis Care OS'
        $script:ItemEstado.Text = 'Sistema offline'
        $script:ItemEstado.Image = New-Ponto -Cor $script:Cores['STOPPED']
        return
    }
    $carimbo = if ($status.atualizadoEm -is [datetime]) { $status.atualizadoEm } else { [datetime]::Parse($status.atualizadoEm) }
    $idade = (New-TimeSpan -Start $carimbo.ToUniversalTime() -End ([datetime]::UtcNow)).TotalSeconds
    $geral = if ($idade -gt 30 -and -not $status.supervisor.ativo) { 'STOPPED' } else { $status.geral }

    $icone = $script:Icones[$geral]
    if (-not $icone) { $icone = $script:Icones['STOPPED'] }
    $script:NotifyIcon.Icon = $icone

    $rotulo = $script:Rotulos[$geral]
    if (-not $rotulo) { $rotulo = $geral }
    $cor = $script:Cores[$geral]
    if (-not $cor) { $cor = $script:Cores['STOPPED'] }
    # Sem calha de icones, o indicador vira glifo e a linha inteira assume a
    # cor do estado - le-se de relance, sem depender de uma bolinha de 8 px.
    # Formato compacto: "Sistema online · 3/3", com a bolinha ao lado. A ORIGEM
    # do dado nao muda — continua vindo do mesmo `status.resumo`.
    $script:ItemEstado.Text = "$rotulo " + [string][char]0x00B7 + " $($status.resumo.online)/$($status.resumo.disponiveis)"
    $script:ItemEstado.Image = New-Ponto -Cor $cor
    Update-LarguraStatus -Texto $script:ItemEstado.Text

    $texto = "Salutis Care OS - $rotulo"
    if ($texto.Length -gt 63) { $texto = $texto.Substring(0, 63) }
    $script:NotifyIcon.Text = $texto

    if (-not $script:Menu.Visible) { Update-MenusDinamicos -Status $status }

    if ($geral -ne $script:UltimoGeral) {
        if ($script:UltimoGeral -ne '' -or $geral -eq 'DEGRADED') {
            switch ($geral) {
                'READY'    { Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Sistema pronto.' }
                'PARTIAL'  { Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Sistema pronto.' }
                'DEGRADED' { Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Um serviço falhou. Abra Diagnóstico para ver qual.' -Icone 'Warning' }
                'STOPPED'  { Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Serviços parados.' }
            }
        }
        $script:UltimoGeral = $geral
    }
}

$script:Encerrar = $null

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 3000
$timer.Add_Tick({
    try { Update-Bandeja } catch { }
    if ($script:Encerrar) {
        $timer.Stop()
        if ($script:Encerrar -eq 'tudo') {
            Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Encerrando...'
            Invoke-Salutis -Argumentos @('app', '--fechar') -Aguardar | Out-Null
            Invoke-Salutis -Argumentos @('stop') -Aguardar | Out-Null
        }
        $script:NotifyIcon.Visible = $false
        $script:NotifyIcon.Dispose()
        [System.Windows.Forms.Application]::Exit()
    }
})
$timer.Start()

if (-not $NoStart) {
    Show-Balloon -Titulo 'Salutis Care OS' -Texto 'Iniciando...'
    # Um unico comando: `app` garante os servicos, espera o READY e abre a
    # janela. Antes eram dois processos (`start` agora + `app` quando o timer
    # notasse o READY), refazendo a mesma passagem de partida.
    if ($NoOpen) { Invoke-Salutis -Argumentos @('start') | Out-Null }
    else { Invoke-Salutis -Argumentos @('app') | Out-Null }
}

Update-Bandeja

if ($Preview) {
    $ancora = New-Object System.Windows.Forms.Form
    $ancora.FormBorderStyle = 'None'
    $ancora.ShowInTaskbar = $false
    $ancora.StartPosition = 'Manual'
    $ancora.Location = New-Object System.Drawing.Point(40, 40)
    $ancora.Size = New-Object System.Drawing.Size(1, 1)
    $ancora.Opacity = 0
    $ancora.Show()
    [System.Windows.Forms.Application]::DoEvents()
    $script:Menu.Show($ancora, (New-Object System.Drawing.Point(0, 0)))
    for ($i = 0; $i -lt 25; $i++) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 60 }
    $script:Menu.PerformLayout()
    if ($PreviewHover -ge 0 -and $PreviewHover -lt $script:Menu.Items.Count) {
        $alvo = $script:Menu.Items[$PreviewHover]
        $alvo.Select()
        # Se o item tiver submenu, abre tambem: assim a previa mostra a
        # superficie do submenu, que precisa ser a mesma do menu principal.
        if ($alvo -is [System.Windows.Forms.ToolStripMenuItem] -and $alvo.HasDropDownItems) {
            $alvo.ShowDropDown()
            [System.Windows.Forms.Application]::DoEvents()
            Start-Sleep -Milliseconds 500
            # Realca tambem o primeiro item DO SUBMENU: e ali que o texto
            # branco do realce classico aparecia.
            $primeiro = @($alvo.DropDownItems | Where-Object { $_ -is [System.Windows.Forms.ToolStripMenuItem] }) | Select-Object -First 1
            if ($primeiro) {
                $primeiro.Select()
                [System.Windows.Forms.Application]::DoEvents()
                Start-Sleep -Milliseconds 300
            }
        }
        $script:Menu.Invalidate()
        [System.Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 250
    }
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 400
    # Captura da TELA, nao DrawToBitmap: este ultimo desenha os itens mas
    # nao pinta os separadores de forma confiavel, o que dava a impressao de
    # que faltavam linhas que na verdade existiam. Com o processo ja ciente
    # de DPI, as coordenadas da tela batem com o menu real.
    $b = $script:Menu.Bounds
    if ($PreviewHover -ge 0 -and $PreviewHover -lt $script:Menu.Items.Count) {
        $alvoPrev = $script:Menu.Items[$PreviewHover]
        if ($alvoPrev -is [System.Windows.Forms.ToolStripMenuItem] -and $alvoPrev.DropDown -and $alvoPrev.DropDown.Visible) {
            $bm = $script:Menu.Bounds
            $bs = $alvoPrev.DropDown.Bounds
            Write-Output ("  menu=" + $bm.X + "," + $bm.Y + " " + $bm.Width + "x" + $bm.Height +
                          " | submenu=" + $bs.X + "," + $bs.Y + " " + $bs.Width + "x" + $bs.Height +
                          " | vao horizontal=" + ($bs.X - $bm.Right) + "px | desalinho vertical=" + ($bs.Y - ($bm.Y + $alvoPrev.Bounds.Y)) + "px")
            $b = [System.Drawing.Rectangle]::Union($b, $bs)
        }
    }
    $foto = New-Object System.Drawing.Bitmap -ArgumentList @($b.Width, $b.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($foto)
    $g.CopyFromScreen($b.Left, $b.Top, 0, 0, (New-Object System.Drawing.Size($b.Width, $b.Height)))
    $g.Dispose()
    $foto.Save($Preview, [System.Drawing.Imaging.ImageFormat]::Png)
    $foto.Dispose()
    $script:Menu.Close()
    $ancora.Close()
    $script:NotifyIcon.Visible = $false
    $script:NotifyIcon.Dispose()
    Write-Output "previa do menu: $Preview ($($b.Width)x$($b.Height)) - $($script:Menu.Items.Count) itens - DPI=$($script:Dpi)"
    exit 0
}

[System.Windows.Forms.Application]::Run((New-Object System.Windows.Forms.ApplicationContext))
if ($script:TemPosse) { $script:Mutex.ReleaseMutex() }
