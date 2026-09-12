<#
    uninstall-shortcut.ps1 - remove os atalhos criados por install-shortcut.ps1.
    Nao remove nada alem dos proprios atalhos (nenhum arquivo do projeto,
    nenhum log, nenhum dado).
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$alvos = @(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Salutis Care OS.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'Salutis Care OS.lnk')
)

$removidos = 0
foreach ($alvo in $alvos) {
    if (Test-Path -LiteralPath $alvo) {
        Remove-Item -LiteralPath $alvo -Force
        Write-Output "[uninstall-shortcut] removido: $alvo"
        $removidos++
    }
}
if ($removidos -eq 0) { Write-Output '[uninstall-shortcut] nenhum atalho encontrado.' }
Write-Output 'Se o atalho estiver fixado na barra de tarefas, desafixe manualmente (botao direito > Desafixar).'
