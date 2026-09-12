# Nomenclatura — Salutis Care OS

> Padrão oficial de nomes para entidades, módulos e funcionalidades.
> Consistência de nomenclatura reduz erros e facilita comunicação entre equipe e sistema.

---

## Entidades do domínio

| Entidade | Nome no sistema | Nome no banco (PB) | Plural |
|-------------------|--------------------|-----------------------|------------------|
| Paciente | Paciente | `pacientes` | Pacientes |
| Cuidadora | Cuidadora | `cuidadoras` | Cuidadoras |
| Profissional | Profissional | `profissionais` | Profissionais |
| Responsável | Responsável | `responsaveis` | Responsáveis |
| Plantão | Plantão | `escalas` | Plantões |
| Contrato | Contrato | `contratos` | Contratos |
| Competência | Competência | `competencias` | Competências |
| Lançamento fin. | Lançamento | `lancamentos` | Lançamentos |
| Cobertura | Cobertura | `coberturas` | Coberturas |
| Documento | Documento / Anexo | `documentos` | Documentos |
| Lead (CRM) | Lead | `leads` | Leads |
| Proposta (CRM) | Proposta | `propostas` | Propostas |

---

## Módulos do sistema

| Módulo | Nome na sidebar | Rota |
|--------------------|--------------------|--------------------|
| Início | Dashboard | `/dashboard` |
| Pacientes | Pacientes | `/pacientes` |
| Profissionais | Profissionais | `/profissionais` |
| Cuidadoras | Cuidadoras | `/cuidadoras` |
| Escalas | Escalas | `/escalas` |
| Financeiro | Financeiro | `/financeiro` |
| CRM | CRM | `/crm` |
| Contratos | Contratos | `/contratos` |
| Documentos | Documentos | `/documentos` |
| Relatórios | Relatórios | `/relatorios` |
| Configurações | Configurações | `/configuracoes` |

---

## Nomenclatura de código

### Componentes React
```
PacienteCard.jsx ← componente de card de paciente
EscalaTable.jsx ← tabela de escalas
FinanceiroDrawer.jsx ← drawer de financeiro
CuidadoraModal.jsx ← modal de cuidadora
```

### Serviços
```
pacientesService.js ← CRUD de pacientes
escalasService.js ← lógica de escalas
financeiroService.js ← lógica financeira
```

### Páginas
```
PacientesPage.jsx ← /pacientes
EscalasPage.jsx ← /escalas
FinanceiroPage.jsx ← /financeiro
```

---

## Regras de nomenclatura

- Entidades no **singular** em código (`Paciente`, `Cuidadora`)
- Coleções no **plural** em serviços e variáveis (`pacientes`, `cuidadoras`)
- Nunca usar "user" para referir ao usuário do sistema — usar o perfil correto (`coordenadora`, `cuidadora`, `admin`)
- Nunca usar "item" ou "record" — usar sempre o nome da entidade
- Arquivos: `kebab-case` para assets, `PascalCase` para componentes
