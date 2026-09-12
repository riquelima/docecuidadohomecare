<#
    uninstall-startup.ps1 - desliga a inicializacao automatica com o Windows.
    Remove apenas o atalho da pasta Inicializar; nao para servico nenhum e
    nao toca em nenhum outro arquivo.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$destino = Join-Path ([Environment]::GetFolderPath('Startup')) 'Salutis Care OS.lnk'
if (Test-Path -LiteralPath $destino) {
    Remove-Item -LiteralPath $destino -Force
    Write-Output "[uninstall-startup] inicializacao automatica DESATIVADA (removido: $destino)"
} else {
    Write-Output '[uninstall-startup] a inicializacao automatica ja estava desativada.'
}
