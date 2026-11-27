// Gerado automaticamente a partir do schema oficial do Salutis Care OS.
// Contem metadados de relacoes (expand), datas, arquivos (buckets) e tipos.
export const SUPABASE_SCHEMA_META = {
  "users": {
    "type": "auth",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {
      "avatar": {
        "multi": false,
        "protected": false
      }
    },
    "numbers": [],
    "bools": [
      "emailVisibility",
      "verified"
    ]
  },
  "pacientes": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "data_criacao",
      "data_entrada",
      "data_saida",
      "data_inicio_contrato",
      "data_fim_contrato",
      "pacote_data_inicio",
      "pacote_data_fim",
      "data_nascimento",
      "data_assinatura",
      "inicio_vigencia",
      "fim_vigencia",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "valor_diario",
      "valor_contrato_mensal",
      "horas_contratadas",
      "dia_faturamento",
      "dia_vencimento",
      "percentual_imposto",
      "valor_quinzenal",
      "valor_semanal",
      "valor_hora",
      "valor_plantao_diurno",
      "valor_plantao_noturno",
      "valor_plantao_24h",
      "valor_pacote_total",
      "dia_fechamento"
    ],
    "bools": [
      "cobranca_auto_pos_plantao"
    ]
  },
  "cuidadoras": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "data_criacao",
      "data_entrada",
      "data_saida",
      "data_nascimento"
    ],
    "files": {},
    "numbers": [
      "valor_diario",
      "percentual_encargos",
      "valor_plantao"
    ],
    "bools": []
  },
  "alertas": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "data_criacao"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "atendimentos": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "vinculo_diurno_id": {
        "target": "profissional_clientes",
        "multi": false
      },
      "vinculo_noturno_id": {
        "target": "profissional_clientes",
        "multi": false
      },
      "plano_assistencial_id": {
        "target": "planos_assistenciais",
        "multi": false
      },
      "plano_item_id": {
        "target": "plano_itens",
        "multi": false
      },
      "cuidadora_diurno_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "cuidadora_noturno_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "cuidadora_diurno_titular_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "cuidadora_noturno_titular_id": {
        "target": "cuidadoras",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data",
      "data_criacao",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "semana",
      "custo_total",
      "faturamento",
      "lucro",
      "valor_pago_diurno",
      "valor_pago_noturno"
    ],
    "bools": [
      "espera_diurno",
      "espera_noturno",
      "espera_parcial"
    ]
  },
  "adiantamentos": {
    "type": "base",
    "relations": {
      "cuidadora_id": {
        "target": "cuidadoras",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data",
      "data_criacao"
    ],
    "files": {},
    "numbers": [
      "semana",
      "valor_adiantamento",
      "salario_atendimentos",
      "a_receber"
    ],
    "bools": []
  },
  "pagamentos_cuidadoras": {
    "type": "base",
    "relations": {
      "cuidadora_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "competencia_id": {
        "target": "competencias",
        "multi": false
      },
      "snapshot_id": {
        "target": "competencia_snapshots",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_criacao"
    ],
    "files": {},
    "numbers": [
      "total_atendimentos",
      "total_adiantado",
      "total_pago",
      "saldo_pagar",
      "snapshot_versao"
    ],
    "bools": [
      "vigente"
    ]
  },
  "recebimentos_clientes": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "competencia_id": {
        "target": "competencias",
        "multi": false
      },
      "snapshot_id": {
        "target": "competencia_snapshots",
        "multi": false
      },
      "contrato_id": {
        "target": "contratos",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_vencimento",
      "data_criacao"
    ],
    "files": {},
    "numbers": [
      "saldo_receber",
      "total_plantoes",
      "valor_receber",
      "total_recebido",
      "snapshot_versao"
    ],
    "bools": [
      "vigente"
    ]
  },
  "profissional_clientes": {
    "type": "base",
    "relations": {
      "profissional_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_inicio",
      "data_fim",
      "data_criacao"
    ],
    "files": {},
    "numbers": [
      "valor_diurno",
      "valor_noturno",
      "valor_plantao",
      "percentual_encargos"
    ],
    "bools": [
      "ativo"
    ]
  },
  "centros_custo": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo"
    ]
  },
  "contratos": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "centro_custo_id": {
        "target": "centros_custo",
        "multi": false
      },
      "proposta_id": {
        "target": "propostas",
        "multi": false
      },
      "estudo_comercial_id": {
        "target": "estudos_comerciais",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "vigencia_inicio",
      "vigencia_fim",
      "data_envio",
      "data_assinatura"
    ],
    "files": {},
    "numbers": [
      "valor_mensal",
      "valor_diario",
      "dia_vencimento",
      "plantoes_mes",
      "valor_fixo"
    ],
    "bools": []
  },
  "competencias": {
    "type": "base",
    "relations": {
      "centro_custo_id": {
        "target": "centros_custo",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_inicio",
      "data_fim"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "config_faturamento": {
    "type": "base",
    "relations": {
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "centro_custo_id": {
        "target": "centros_custo",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "vigencia_inicio",
      "vigencia_fim",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "dia_do_mes",
      "nesimo_dia_util",
      "dia_emissao",
      "dia_vencimento",
      "valor_fixo",
      "entrada_percentual",
      "num_ciclos"
    ],
    "bools": [
      "pro_rata_inicio",
      "considera_feriado",
      "ativo"
    ]
  },
  "config_pagamento": {
    "type": "base",
    "relations": {
      "profissional_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "centro_custo_id": {
        "target": "centros_custo",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "vigencia_inicio",
      "vigencia_fim"
    ],
    "files": {},
    "numbers": [
      "dia_do_mes",
      "nesimo_dia_util",
      "valor_fixo"
    ],
    "bools": [
      "considera_feriado",
      "ativo"
    ]
  },
  "propostas": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "plano_assistencial_id": {
        "target": "planos_assistenciais",
        "multi": false
      },
      "estudo_comercial_id": {
        "target": "estudos_comerciais",
        "multi": false
      },
      "simulacao_id": {
        "target": "estudos_comerciais_simulacoes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_emissao",
      "validade",
      "inicio_previsto_atendimento",
      "data_conversao",
      "data_inicio_periodo",
      "data_fim_periodo",
      "workflow_iniciado_em",
      "workflow_travado_em",
      "data_envio",
      "data_aceite"
    ],
    "files": {},
    "numbers": [
      "valor_total",
      "versao",
      "valor_equipamentos",
      "valor_insumos",
      "valor_implantacao",
      "valor_plantao",
      "quantidade_personalizada",
      "quantidade_plantoes",
      "valor_mensal",
      "valor_por_periodo",
      "valor_por_ciclo",
      "estudo_versao",
      "desconto_percentual",
      "imposto_percentual",
      "subtotal_comercial",
      "valor_desconto",
      "subtotal_liquido_comercial",
      "valor_imposto",
      "valor_total_comercial"
    ],
    "bools": [
      "exibir_memoria_calculo"
    ]
  },
  "proposta_itens": {
    "type": "base",
    "relations": {
      "proposta_id": {
        "target": "propostas",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "quantidade",
      "valor_unitario",
      "valor_total"
    ],
    "bools": []
  },
  "planos_assistenciais": {
    "type": "base",
    "relations": {
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "vigencia_inicio",
      "vigencia_fim",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "versao",
      "profissionais_necessarios"
    ],
    "bools": []
  },
  "plano_itens": {
    "type": "base",
    "relations": {
      "plano_assistencial_id": {
        "target": "planos_assistenciais",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "intervalo_dias",
      "carga_horaria",
      "quantidade_profissionais"
    ],
    "bools": []
  },
  "historico_pagamentos": {
    "type": "base",
    "relations": {
      "pagamento_id": {
        "target": "pagamentos_cuidadoras",
        "multi": false
      },
      "cuidadora_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "competencia_id": {
        "target": "competencias",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_pagamento",
      "data_criacao"
    ],
    "files": {},
    "numbers": [
      "valor_pagamento"
    ],
    "bools": []
  },
  "despesas": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "data"
    ],
    "files": {},
    "numbers": [
      "valor",
      "dia_vencimento_recorrente"
    ],
    "bools": [
      "recorrente"
    ]
  },
  "documentos_cuidadoras": {
    "type": "base",
    "relations": {
      "cuidadora_id": {
        "target": "cuidadoras",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_emissao",
      "data_vencimento"
    ],
    "files": {
      "arquivo": {
        "multi": true,
        "protected": false
      }
    },
    "numbers": [],
    "bools": []
  },
  "reajustes_contratos": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_reajuste"
    ],
    "files": {},
    "numbers": [
      "valor_anterior",
      "valor_novo"
    ],
    "bools": []
  },
  "escalas_padrao": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "diurno_cuidadoras": {
        "target": "cuidadoras",
        "multi": true
      },
      "noturno_cuidadoras": {
        "target": "cuidadoras",
        "multi": true
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "pendencias_operacionais": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "data_resolucao"
    ],
    "files": {},
    "numbers": [
      "count_afetados"
    ],
    "bools": []
  },
  "eventos_assistenciais": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "plano_id": {
        "target": "planos_assistenciais",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_inicio",
      "data_fim"
    ],
    "files": {},
    "numbers": [
      "frequencia_qtd",
      "valor_sessao"
    ],
    "bools": []
  },
  "agenda_eventos_assistenciais": {
    "type": "base",
    "relations": {
      "evento_id": {
        "target": "eventos_assistenciais",
        "multi": false
      },
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_hora",
      "data_realizacao"
    ],
    "files": {},
    "numbers": [
      "duracao_minutos",
      "valor_cobrado"
    ],
    "bools": []
  },
  "templates": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "versao"
    ],
    "bools": [
      "ativo"
    ]
  },
  "documentos_gerados": {
    "type": "base",
    "relations": {
      "template_id": {
        "target": "templates",
        "multi": false
      },
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "profissional_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "documento_logico_id": {
        "target": "documentos_logicos",
        "multi": false
      },
      "proposta_id": {
        "target": "propostas",
        "multi": false
      },
      "aditivo_id": {
        "target": "contrato_aditivos",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_versao_template"
    ],
    "files": {},
    "numbers": [
      "versao",
      "versao_template"
    ],
    "bools": []
  },
  "doc_historico": {
    "type": "base",
    "relations": {
      "documento_id": {
        "target": "documentos_gerados",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "template_versoes": {
    "type": "base",
    "relations": {
      "template_id": {
        "target": "templates",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "versao"
    ],
    "bools": []
  },
  "turnos": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "ordem",
      "duracao_horas"
    ],
    "bools": [
      "ativo",
      "permite_fracionamento"
    ]
  },
  "tipos_atendimento": {
    "type": "base",
    "relations": {
      "turnos_ids": {
        "target": "turnos",
        "multi": true
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "ordem"
    ],
    "bools": [
      "ativo",
      "permite_personalizacao"
    ]
  },
  "tipos_escala": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "vigencia_inicio",
      "vigencia_fim"
    ],
    "files": {},
    "numbers": [
      "ordem",
      "dias_trabalho",
      "dias_descanso",
      "horas_turno"
    ],
    "bools": [
      "ativo"
    ]
  },
  "regras_escala": {
    "type": "base",
    "relations": {
      "tipo_atendimento_id": {
        "target": "tipos_atendimento",
        "multi": false
      },
      "tipo_escala_id": {
        "target": "tipos_escala",
        "multi": false
      },
      "turnos_ids": {
        "target": "turnos",
        "multi": true
      }
    },
    "dates": [
      "created",
      "updated",
      "vigencia_inicio",
      "vigencia_fim"
    ],
    "files": {},
    "numbers": [
      "ordem",
      "min_profissionais",
      "max_profissionais",
      "prioridade"
    ],
    "bools": [
      "ativo",
      "cobertura_obrigatoria"
    ]
  },
  "estados_paciente": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo",
      "permite_gerar_escala",
      "permite_documentos",
      "permite_faturamento",
      "permite_pagamentos",
      "permite_alertas"
    ]
  },
  "estados_contrato": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo",
      "permite_faturamento",
      "permite_novos_atendimentos",
      "permite_alteracoes",
      "permite_consulta"
    ]
  },
  "estados_plano_assistencial": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo",
      "permite_gerar_escala",
      "permite_alteracoes",
      "permite_consulta"
    ]
  },
  "estados_escala": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo",
      "permite_modificacao",
      "permite_geracao_automatica",
      "permite_cancelamento"
    ]
  },
  "estados_atendimento": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo",
      "permite_edicao",
      "permite_cancelamento",
      "gera_cobranca"
    ]
  },
  "competencia_snapshots": {
    "type": "base",
    "relations": {
      "competencia_id": {
        "target": "competencias",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "periodo_inicio",
      "periodo_fim"
    ],
    "files": {},
    "numbers": [
      "versao"
    ],
    "bools": []
  },
  "estudos_comerciais": {
    "type": "base",
    "relations": {
      "lead_id": {
        "target": "leads",
        "multi": false
      },
      "visita_tecnica_id": {
        "target": "visitas_tecnicas",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "paciente_data_nascimento",
      "data_prevista_inicio",
      "avaliacao_tecnica_executado_em",
      "avaliacao_tecnica_data_conclusao"
    ],
    "files": {},
    "numbers": [
      "versao",
      "cenario_escolhido_index",
      "paciente_idade",
      "avaliacao_tecnica_profissionais_necessarios"
    ],
    "bools": [
      "vigente",
      "avaliacao_tecnica_concluida"
    ]
  },
  "leads": {
    "type": "base",
    "relations": {
      "estudo_comercial_id": {
        "target": "estudos_comerciais",
        "multi": false
      },
      "objetivo_atendimento_id": {
        "target": "modelos_objetivo_atendimento",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_primeiro_contato",
      "data_ultimo_contato",
      "proximo_followup",
      "paciente_data_nascimento",
      "previsao_inicio",
      "objetivo_atendimento_complemento_validado_em"
    ],
    "files": {},
    "numbers": [
      "valor_atualmente_pago",
      "paciente_altura",
      "paciente_peso",
      "objetivo_atendimento_versao"
    ],
    "bools": []
  },
  "lead_followups": {
    "type": "base",
    "relations": {
      "lead_id": {
        "target": "leads",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "leads_catalogos": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "ordem"
    ],
    "bools": [
      "ativo"
    ]
  },
  "clientes": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "executado_em"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "responsavel_financeiro"
    ]
  },
  "estudos_comerciais_simulacoes": {
    "type": "base",
    "relations": {
      "estudo_comercial_id": {
        "target": "estudos_comerciais",
        "multi": false
      },
      "cenario_origem_id": {
        "target": "estudos_comerciais_simulacoes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_inicio_periodo",
      "data_fim_periodo",
      "aprovado_em",
      "data_versao"
    ],
    "files": {},
    "numbers": [
      "indice",
      "valor_plantao",
      "quantidade_personalizada",
      "versao",
      "ordem_apresentacao",
      "desconto_percentual",
      "imposto_percentual"
    ],
    "bools": [
      "favorito",
      "escolhido_pelo_cliente"
    ]
  },
  "atividades_comerciais": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "data"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "timeline_events": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "documentos_arquivos": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      },
      "profissional_id": {
        "target": "cuidadoras",
        "multi": false
      },
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "criado_por": {
        "target": "users",
        "multi": false
      },
      "documento_anterior_id": {
        "target": "documentos_arquivos",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_validade"
    ],
    "files": {
      "arquivo": {
        "multi": false,
        "protected": false
      }
    },
    "numbers": [
      "versao"
    ],
    "bools": []
  },
  "documento_vinculos": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "system_settings": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "profile_preferences": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "settings_audit": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "company_settings": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "user_preferences": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "version"
    ],
    "bools": []
  },
  "organization_settings": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {
      "logo_documentos_arquivo": {
        "multi": true,
        "protected": false
      }
    },
    "numbers": [],
    "bools": [
      "active"
    ]
  },
  "categorias_documento": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "ordem"
    ],
    "bools": [
      "ativa"
    ]
  },
  "placeholder_catalog": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "ativo"
    ]
  },
  "layouts_documento": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "padrao",
      "ativo"
    ]
  },
  "contrato_aditivos": {
    "type": "base",
    "relations": {
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "plano_assistencial_id": {
        "target": "planos_assistenciais",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_vigencia"
    ],
    "files": {},
    "numbers": [
      "valor_anterior",
      "valor_novo"
    ],
    "bools": []
  },
  "visitas_tecnicas": {
    "type": "base",
    "relations": {
      "estudo_comercial_id": {
        "target": "estudos_comerciais",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_agendada",
      "data_realizacao",
      "executado_em"
    ],
    "files": {
      "fotos": {
        "multi": true,
        "protected": false
      },
      "assinatura": {
        "multi": false,
        "protected": false
      }
    },
    "numbers": [
      "latitude",
      "longitude"
    ],
    "bools": [
      "endereco_validado"
    ]
  },
  "contratos_documento": {
    "type": "base",
    "relations": {
      "contrato_id": {
        "target": "contratos",
        "multi": false
      },
      "template_id": {
        "target": "templates",
        "multi": false
      },
      "sdp_template_id": {
        "target": "sdp_templates",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_congelamento",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "versao_atual"
    ],
    "bools": []
  },
  "contratos_documento_versoes": {
    "type": "base",
    "relations": {
      "contrato_documento_id": {
        "target": "contratos_documento",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "versao"
    ],
    "bools": []
  },
  "componentes_documentais": {
    "type": "base",
    "relations": {
      "categoria_id": {
        "target": "categorias_documento",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "versao_atual",
      "versao_minima_template",
      "versao_maxima_template"
    ],
    "bools": [
      "ativo",
      "obrigatorio"
    ]
  },
  "componentes_documentais_versoes": {
    "type": "base",
    "relations": {
      "componente_id": {
        "target": "componentes_documentais",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "executado_em"
    ],
    "files": {},
    "numbers": [
      "versao"
    ],
    "bools": []
  },
  "sdp_templates": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "versao_atual"
    ],
    "bools": []
  },
  "sdp_template_versoes": {
    "type": "base",
    "relations": {
      "template": {
        "target": "sdp_templates",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "versao"
    ],
    "bools": []
  },
  "documentos_logicos": {
    "type": "base",
    "relations": {
      "versao_atual_id": {
        "target": "documentos_gerados",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "documento_favoritos": {
    "type": "base",
    "relations": {
      "usuario_id": {
        "target": "users",
        "multi": false
      },
      "documento_logico_id": {
        "target": "documentos_logicos",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "telemetry_events": {
    "type": "base",
    "relations": {
      "actor_id": {
        "target": "users",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "occurred_at"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "competencia_transicao_locks": {
    "type": "base",
    "relations": {
      "competencia_id": {
        "target": "competencias",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "modelos_objetivo_atendimento": {
    "type": "base",
    "relations": {
      "modelo_origem_id": {
        "target": "modelos_objetivo_atendimento",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_versao",
      "publicado_em"
    ],
    "files": {},
    "numbers": [
      "versao",
      "ordem"
    ],
    "bools": [
      "aplicavel_simplificada",
      "aplicavel_completa"
    ]
  },
  "agentes_tecnicos": {
    "type": "auth",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "emailVisibility",
      "verified",
      "is_agente_iops",
      "ativo",
      "is_agente_iesc",
      "is_agente_isa",
      "is_agente_icrm",
      "is_agente_icon",
      "is_agente_ipad"
    ]
  },
  "agent_fila_analise": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "processed_at"
    ],
    "files": {},
    "numbers": [
      "attempt_count"
    ],
    "bools": []
  },
  "agent_decisoes_cobertura": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [
      "melhor_candidato_score"
    ],
    "bools": []
  },
  "agent_analises_escala": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "agent_gatilho_iesc": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "processed_at"
    ],
    "files": {},
    "numbers": [
      "attempt_count"
    ],
    "bools": []
  },
  "academia_matriculas": {
    "type": "base",
    "relations": {
      "usuario_id": {
        "target": "users",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "iniciada_em",
      "concluida_em"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "academia_progresso": {
    "type": "base",
    "relations": {
      "usuario_id": {
        "target": "users",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "ultima_visita_em",
      "concluido_em"
    ],
    "files": {},
    "numbers": [
      "percentual",
      "segundos_video"
    ],
    "bools": []
  },
  "academia_avaliacao_tentativas": {
    "type": "base",
    "relations": {
      "usuario_id": {
        "target": "users",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "realizada_em"
    ],
    "files": {},
    "numbers": [
      "tentativa",
      "nota",
      "acertos",
      "total_questoes"
    ],
    "bools": [
      "aprovado"
    ]
  },
  "academia_certificados": {
    "type": "base",
    "relations": {
      "usuario_id": {
        "target": "users",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "emitido_em",
      "valido_ate"
    ],
    "files": {},
    "numbers": [
      "nota_final"
    ],
    "bools": []
  },
  "academia_assets": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "publicado_em"
    ],
    "files": {
      "arquivo": {
        "multi": false,
        "protected": true
      },
      "thumbnail": {
        "multi": false,
        "protected": false
      },
      "legenda": {
        "multi": false,
        "protected": true
      }
    },
    "numbers": [
      "duracao_segundos",
      "tamanho_bytes",
      "versao"
    ],
    "bools": []
  },
  "academia_conteudo_status": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "revisado_em"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "revisao_necessaria"
    ]
  },
  "agent_isa_sessoes": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "started_at",
      "last_activity_at"
    ],
    "files": {},
    "numbers": [
      "turn_count",
      "concurrency_version"
    ],
    "bools": []
  },
  "agent_audit": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "occurred_at"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "workflow_execution": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "started_at",
      "updated_at",
      "finished_at"
    ],
    "files": {},
    "numbers": [],
    "bools": [
      "cancelamento_solicitado"
    ]
  },
  "workflow_steps": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "started_at",
      "finished_at"
    ],
    "files": {},
    "numbers": [
      "attempt_count"
    ],
    "bools": []
  },
  "idempotency_keys": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "rate_limit_state": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "janela_inicio"
    ],
    "files": {},
    "numbers": [
      "contagem"
    ],
    "bools": []
  },
  "handoff": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "criado_em",
      "atualizado_em"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "approval": {
    "type": "base",
    "relations": {},
    "dates": [
      "created",
      "updated",
      "decisao_em",
      "criado_em",
      "expira_em"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "historico_recebimentos": {
    "type": "base",
    "relations": {
      "recebimento_id": {
        "target": "recebimentos_clientes",
        "multi": false
      },
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated",
      "data_recebimento",
      "data_criacao"
    ],
    "files": {},
    "numbers": [
      "valor_recebimento"
    ],
    "bools": []
  },
  "atendimento_faturamento_locks": {
    "type": "base",
    "relations": {
      "atendimento_id": {
        "target": "atendimentos",
        "multi": false
      },
      "competencia_id": {
        "target": "competencias",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  },
  "paciente_transicao_estado": {
    "type": "base",
    "relations": {
      "paciente_id": {
        "target": "pacientes",
        "multi": false
      }
    },
    "dates": [
      "created",
      "updated"
    ],
    "files": {},
    "numbers": [],
    "bools": []
  }
};
