<#
    install-shortcut.ps1 - cria o atalho "Salutis Care OS" (Area de Trabalho
    e Menu Iniciar) apontando para o inicializador silencioso.

    O atalho chama wscript.exe SalutisLauncher.vbs, e nao o PowerShell
    direto, porque so esse caminho nao pisca janela de console nenhuma
    (secao 13 do enunciado).

    Uso:
      powershell -ExecutionPolicy Bypass -File install-shortcut.ps1
      powershell -ExecutionPolicy Bypass -File install-shortcut.ps1 -Root "C:\caminho\do\checkout"
      powershell -ExecutionPolicy Bypass -File install-shortcut.ps1 -SomenteMenuIniciar

    -Root e opcional: quando informado, o atalho passa a operar AQUELE
    checkout (util quando o Launcher esta instalado a partir de um worktree
    mas o ambiente de trabalho diario e outro clone). Sem -Root, o Launcher
    resolve a raiz sozinho a partir da propria localizacao.

    Reversivel: uninstall-shortcut.ps1 remove tudo o que este script cria.
#>
[CmdletBinding()]
param(
    [string] $Root,
    [switch] $SomenteMenuIniciar,
    [switch] $SomenteAreaDeTrabalho
)

$ErrorActionPreference = 'Stop'

$installDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$launcherDir = Split-Path -Parent $installDir
$vbs         = Join-Path $launcherDir 'bin\SalutisLauncher.vbs'
$icone       = Join-Path $launcherDir 'assets\salutis.ico'

if (-not (Test-Path -LiteralPath $vbs)) { throw "Inicializador nao encontrado: $vbs" }

if ($Root) {
    $Root = (Resolve-Path -LiteralPath $Root).Path
    if (-not (Test-Path -LiteralPath (Join-Path $Root 'package.json'))) {
        throw "O caminho informado em -Root nao parece um checkout do Salutis Care OS: $Root"
    }
}

# Raiz efetiva (para WorkingDirectory e para a descricao do atalho).
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw 'Node.js nao encontrado no PATH.' }
if ($Root) { $env:SALUTIS_ROOT = $Root }
$raizEfetiva = (& $node (Join-Path $launcherDir 'salutis.mjs') root | Select-Object -Last 1)
if (-not $raizEfetiva) { throw 'Nao foi possivel resolver a raiz do projeto.' }

if (-not (Test-Path -LiteralPath $icone)) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $installDir 'make-icon.ps1') -Saida $icone | Out-Null
}

$argumentos = '"{0}"' -f $vbs
if ($Root) { $argumentos += ' -Root "{0}"' -f $Root }

$destinos = @()
if (-not $SomenteMenuIniciar) { $destinos += (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Salutis Care OS.lnk') }
if (-not $SomenteAreaDeTrabalho) { $destinos += (Join-Path ([Environment]::GetFolderPath('Programs')) 'Salutis Care OS.lnk') }

# NAO reescrevemos a copia que o Windows guarda em User Pinned\TaskBar ao
# fixar um atalho. Foi tentado e o resultado, medido, foi o Windows DESCARTAR
# o item fixado (o .lnk sumiu da pasta e o botao quebrou). Essa pasta e
# gerenciada pelo shell; a forma suportada de atualizar um item fixado e
# desafixar e fixar de novo. Aqui apenas detectamos e avisamos.
$fixado = Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Salutis Care OS.lnk'
$precisaRefixar = Test-Path -LiteralPath $fixado

$shell = New-Object -ComObject WScript.Shell
foreach ($destino in $destinos) {
    $pasta = Split-Path -Parent $destino
    if (-not (Test-Path -LiteralPath $pasta)) { New-Item -ItemType Directory -Path $pasta -Force | Out-Null }
    $atalho = $shell.CreateShortcut($destino)
    $atalho.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
    $atalho.Arguments = $argumentos
    $atalho.WorkingDirectory = $raizEfetiva
    $atalho.Description = "Inicia o ecossistema Salutis Care OS ($raizEfetiva)"
    $atalho.WindowStyle = 7   # minimizado: wscript nao abre janela de qualquer forma
    if (Test-Path -LiteralPath $icone) { $atalho.IconLocation = "$icone,0" }
    $atalho.Save()
    Write-Output "[install-shortcut] criado: $destino"
}

# Identidade da barra de tarefas: faz o atalho e a janela do Salutis serem
# UM botao so. Precisa da janela aberta ao menos uma vez para ler o AUMID;
# quando nao ha, o proprio script explica o que fazer e nao falha a
# instalacao.
$identidade = Join-Path $installDir 'set-taskbar-identity.ps1'
if (Test-Path -LiteralPath $identidade) {
    # Invocado no MESMO processo (`&`), nao por `powershell.exe -File`:
    # atravessar um processo novo desmonta o array de caminhos em
    # argumentos posicionais soltos.
    & $identidade -Atalhos $destinos | ForEach-Object { Write-Output "  $_" }
}

if ($precisaRefixar) {
    Write-Output ''
    Write-Output 'ATENCAO: ha um Salutis fixado na barra de tarefas apontando para a'
    Write-Output '         configuracao ANTERIOR. O Windows nao permite atualizar um item'
    Write-Output '         fixado por script. Para aplicar:'
    Write-Output '           1. botao direito no icone fixado > Desafixar da barra de tarefas;'
    Write-Output '           2. Menu Iniciar > Salutis Care OS > botao direito > Fixar na barra de tarefas.'
}

Write-Output ''
Write-Output "Raiz operada pelo atalho: $raizEfetiva"
Write-Output ''
Write-Output 'Para FIXAR NA BARRA DE TAREFAS (o Windows 11 nao permite fixar por script):'
Write-Output '  1. abra o Menu Iniciar e procure "Salutis Care OS";'
Write-Output '  2. clique com o botao direito > Fixar na barra de tarefas.'
Write-Output ''
Write-Output 'Para remover: powershell -ExecutionPolicy Bypass -File uninstall-shortcut.ps1'
