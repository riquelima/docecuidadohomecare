@echo off
rem salutis.cmd - atalho de linha de comando do Salutis Launcher.
rem
rem   salutis start | stop | restart | status | diagnose | logs | console | open
rem
rem Encaminha tudo para tools/launcher/salutis.mjs usando o Node do PATH.
rem Nao altera nenhum comando existente do projeto (npm run dev continua
rem funcionando exatamente como antes).
setlocal
set "SALUTIS_LAUNCHER_BIN=%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [salutis] Node.js nao encontrado no PATH. Instale o Node ^(ver .nvmrc^) e tente de novo.
  exit /b 1
)
node "%SALUTIS_LAUNCHER_BIN%..\salutis.mjs" %*
exit /b %errorlevel%
