# Salutis Launcher

Orquestrador local do ecossistema Salutis Care OS: um clique inicia,
supervisiona e recupera PocketBase, frontend e agentes residentes, sem abrir
nenhuma janela.

```bash
npm run salutis -- app # sobe o que falta e abre o Salutis em janela propria
npm run salutis:start # so sobe os servicos (idempotente)
npm run salutis:status # o que está no ar, em que porta, sob qual PID
npm run salutis:diagnose # relatório completo do ambiente (somente leitura)
npm run salutis:stop # para apenas o que o Launcher iniciou
```

Instalar o ícone do Windows:

```powershell
powershell -ExecutionPolicy Bypass -File install\install-shortcut.ps1
```

- **Manual operacional:** [`docs/SALUTIS_LAUNCHER.md`](../../docs/SALUTIS_LAUNCHER.md)
- **Arquitetura:** [`docs/SALUTIS_LAUNCHER_ARCHITECTURE.md`](../../docs/SALUTIS_LAUNCHER_ARCHITECTURE.md)
- **Decisões:** [`ADR-LAUNCHER-001`](../../docs/architecture/ADR/ADR-LAUNCHER-001_Arquitetura_do_Salutis_Launcher.md) (orquestração) e [`ADR-LAUNCHER-002`](../../docs/architecture/ADR/ADR-LAUNCHER-002_Janela_de_Aplicacao_e_Identidade_Visual.md) (janela e identidade visual)

Para adicionar um agente residente novo, acrescente um objeto em
[`services.json`](services.json) — nenhum código do Launcher precisa mudar.
