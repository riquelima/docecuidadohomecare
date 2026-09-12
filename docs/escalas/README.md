# Escalas

> Lembrete de negócio importante deste módulo: um **plantão** é identificado por
> Cuidadora + Data + Turno — não por quantidade de registros de pacientes atendidos.

## Objetivo

Motor de geração, validação e cobertura de escalas de plantão.

## Arquitetura

`ARCHITECTURE.md` é o documento mestre de arquitetura do EscalaEngine (Motor de Escalas Configurável). Três documentos de arquitetura de assunto próprio (engines distintos, não fundidos) ficam em [`anexos/`](anexos/), referenciados a partir de `ARCHITECTURE.md`:

- `anexos/COVERAGE_ENGINE.md` — Coverage Engine (cálculo de cobertura/conflitos).
- `anexos/ESCALA_VALIDATOR.md` — EscalaValidator (camada de validação).

## Documentação Oficial

**P0/P1 — leitura obrigatória para atuar neste módulo:**

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [REGRAS_NEGOCIO_ESCALAS.md](REGRAS_NEGOCIO_ESCALAS.md)

## BPS

- [BPS-005_Cobertura_Substituicao.md](BPS-005_Cobertura_Substituicao.md)
