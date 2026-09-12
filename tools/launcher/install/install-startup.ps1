<#
    install-startup.ps1 - liga (opcionalmente) a inicializacao automatica do
    Salutis Care OS junto com o Windows.

    MECANISMO ESCOLHIDO: um atalho na pasta "Inicializar" do usuario
    (shell:startup). Motivos, nesta ordem:
      * reversivel e visivel - o proprio usuario ve e remove pelo Explorer,
        e o Gerenciador de Tarefas > Inicializar lista e permite desativar;
      * nao exige privilegio de administrador;
      * nao cria servico do Windows nem tarefa agendada (que seriam
        invisiveis para quem nao souber onde procurar).

    NAO e ativado automaticamente por nenhum outro script: subir o
    ecossistema inteiro em todo boot e uma decisao operacional do usuario,
    nao um efeito colateral da instalacao do atalho.

    Uso:
      powershell -ExecutionPolicy Bypass -File install-startup.ps1
      powershell -ExecutionPolicy Bypass -File install-startup.ps1 -Root "C:\caminho" -SemAbrirNavegador

    Desativar:  powershell -ExecutionPolicy Bypass -File uninstall-startup.ps1
#>
[CmdletBinding()]
param(
    [string] $Root,
    [switch] $SemAbrirNavegador
)

$ErrorActionPreference = 'Stop'

$installDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$launcherDir = Split-Path -Parent $installDir
$vbs         = Join-Path $launcherDir 'bin\SalutisLauncher.vbs'
$icone       = Join-Path $launcherDir 'assets\salutis.ico'

if (-not (Test-Path -LiteralPath $vbs)) { throw "Inicializador nao encontrado: $vbs" }
if ($Root) {
    $Root = (Resolve-Path -LiteralPath $Root).Path
    $env:SALUTIS_ROOT = $Root
}

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw 'Node.js nao encontrado no PATH.' }
$raizEfetiva = (& $node (Join-Path $launcherDir 'salutis.mjs') root | Select-Object -Last 1)

$argumentos = '"{0}"' -f $vbs
if ($Root) { $argumentos += ' -Root "{0}"' -f $Root }
if ($SemAbrirNavegador) { $argumentos += ' -NoOpen' }

$destino = Join-Path ([Environment]::GetFolderPath('Startup')) 'Salutis Care OS.lnk'
$shell = New-Object -ComObject WScript.Shell
$atalho = $shell.CreateShortcut($destino)
$atalho.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
$atalho.Arguments = $argumentos
$atalho.WorkingDirectory = $raizEfetiva
$atalho.Description = "Inicia o Salutis Care OS junto com o Windows ($raizEfetiva)"
$atalho.WindowStyle = 7
if (Test-Path -LiteralPath $icone) { $atalho.IconLocation = "$icone,0" }
$atalho.Save()

Write-Output "[install-startup] inicializacao automatica ATIVADA: $destino"
Write-Output "[install-startup] raiz operada: $raizEfetiva"
Write-Output ''
Write-Output 'Conferir/desativar tambem por: Gerenciador de Tarefas > Aplicativos de Inicializacao.'
Write-Output 'Desativar por script: powershell -ExecutionPolicy Bypass -File uninstall-startup.ps1'
