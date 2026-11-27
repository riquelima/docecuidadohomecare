-- 0003_rls_policies.sql
-- Habilita RLS e traduz todas as API Rules do PocketBase para PostgreSQL RLS.

ALTER TABLE public."users" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_users_select" ON public."users";
CREATE POLICY "pol_users_select" ON public."users" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') OR ("id" = public.current_user_id()  OR  public.current_user_role() = 'admin'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_users_insert" ON public."users";
CREATE POLICY "pol_users_insert" ON public."users" FOR INSERT TO anon, authenticated WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_users_update" ON public."users";
CREATE POLICY "pol_users_update" ON public."users" FOR UPDATE TO anon, authenticated USING ("id" = public.current_user_id()  OR  public.current_user_role() = 'admin') WITH CHECK ("id" = public.current_user_id()  OR  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_users_delete" ON public."users";
CREATE POLICY "pol_users_delete" ON public."users" FOR DELETE TO anon, authenticated USING (public.current_user_role() = 'admin');

ALTER TABLE public."pacientes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_pacientes_select" ON public."pacientes";
CREATE POLICY "pol_pacientes_select" ON public."pacientes" FOR SELECT TO anon, authenticated USING ((((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')))  OR  (public.is_agent('IPAD')));
DROP POLICY IF EXISTS "pol_pacientes_insert" ON public."pacientes";
CREATE POLICY "pol_pacientes_insert" ON public."pacientes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_pacientes_update" ON public."pacientes";
CREATE POLICY "pol_pacientes_update" ON public."pacientes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_pacientes_delete" ON public."pacientes";
CREATE POLICY "pol_pacientes_delete" ON public."pacientes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."cuidadoras" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_cuidadoras_select" ON public."cuidadoras";
CREATE POLICY "pol_cuidadoras_select" ON public."cuidadoras" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_cuidadoras_insert" ON public."cuidadoras";
CREATE POLICY "pol_cuidadoras_insert" ON public."cuidadoras" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_cuidadoras_update" ON public."cuidadoras";
CREATE POLICY "pol_cuidadoras_update" ON public."cuidadoras" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_cuidadoras_delete" ON public."cuidadoras";
CREATE POLICY "pol_cuidadoras_delete" ON public."cuidadoras" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."alertas" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_alertas_select" ON public."alertas";
CREATE POLICY "pol_alertas_select" ON public."alertas" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_alertas_insert" ON public."alertas";
CREATE POLICY "pol_alertas_insert" ON public."alertas" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_alertas_update" ON public."alertas";
CREATE POLICY "pol_alertas_update" ON public."alertas" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_alertas_delete" ON public."alertas";
CREATE POLICY "pol_alertas_delete" ON public."alertas" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."atendimentos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_atendimentos_select" ON public."atendimentos";
CREATE POLICY "pol_atendimentos_select" ON public."atendimentos" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_atendimentos_insert" ON public."atendimentos";
CREATE POLICY "pol_atendimentos_insert" ON public."atendimentos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_atendimentos_update" ON public."atendimentos";
CREATE POLICY "pol_atendimentos_update" ON public."atendimentos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_atendimentos_delete" ON public."atendimentos";
CREATE POLICY "pol_atendimentos_delete" ON public."atendimentos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."adiantamentos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_adiantamentos_select" ON public."adiantamentos";
CREATE POLICY "pol_adiantamentos_select" ON public."adiantamentos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_adiantamentos_insert" ON public."adiantamentos";
CREATE POLICY "pol_adiantamentos_insert" ON public."adiantamentos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_adiantamentos_update" ON public."adiantamentos";
CREATE POLICY "pol_adiantamentos_update" ON public."adiantamentos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_adiantamentos_delete" ON public."adiantamentos";
CREATE POLICY "pol_adiantamentos_delete" ON public."adiantamentos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."pagamentos_cuidadoras" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_pagamentos_cuidadoras_select" ON public."pagamentos_cuidadoras";
CREATE POLICY "pol_pagamentos_cuidadoras_select" ON public."pagamentos_cuidadoras" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_pagamentos_cuidadoras_insert" ON public."pagamentos_cuidadoras";
CREATE POLICY "pol_pagamentos_cuidadoras_insert" ON public."pagamentos_cuidadoras" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_pagamentos_cuidadoras_update" ON public."pagamentos_cuidadoras";
CREATE POLICY "pol_pagamentos_cuidadoras_update" ON public."pagamentos_cuidadoras" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_pagamentos_cuidadoras_delete" ON public."pagamentos_cuidadoras";
CREATE POLICY "pol_pagamentos_cuidadoras_delete" ON public."pagamentos_cuidadoras" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."recebimentos_clientes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_recebimentos_clientes_select" ON public."recebimentos_clientes";
CREATE POLICY "pol_recebimentos_clientes_select" ON public."recebimentos_clientes" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_recebimentos_clientes_insert" ON public."recebimentos_clientes";
CREATE POLICY "pol_recebimentos_clientes_insert" ON public."recebimentos_clientes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_recebimentos_clientes_update" ON public."recebimentos_clientes";
CREATE POLICY "pol_recebimentos_clientes_update" ON public."recebimentos_clientes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_recebimentos_clientes_delete" ON public."recebimentos_clientes";
CREATE POLICY "pol_recebimentos_clientes_delete" ON public."recebimentos_clientes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."profissional_clientes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_profissional_clientes_select" ON public."profissional_clientes";
CREATE POLICY "pol_profissional_clientes_select" ON public."profissional_clientes" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_profissional_clientes_insert" ON public."profissional_clientes";
CREATE POLICY "pol_profissional_clientes_insert" ON public."profissional_clientes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_profissional_clientes_update" ON public."profissional_clientes";
CREATE POLICY "pol_profissional_clientes_update" ON public."profissional_clientes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_profissional_clientes_delete" ON public."profissional_clientes";
CREATE POLICY "pol_profissional_clientes_delete" ON public."profissional_clientes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."centros_custo" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_centros_custo_select" ON public."centros_custo";
CREATE POLICY "pol_centros_custo_select" ON public."centros_custo" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_centros_custo_insert" ON public."centros_custo";
CREATE POLICY "pol_centros_custo_insert" ON public."centros_custo" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_centros_custo_update" ON public."centros_custo";
CREATE POLICY "pol_centros_custo_update" ON public."centros_custo" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_centros_custo_delete" ON public."centros_custo";
CREATE POLICY "pol_centros_custo_delete" ON public."centros_custo" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."contratos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_contratos_select" ON public."contratos";
CREATE POLICY "pol_contratos_select" ON public."contratos" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'))  OR  (public.is_agent('ICON')));
DROP POLICY IF EXISTS "pol_contratos_insert" ON public."contratos";
CREATE POLICY "pol_contratos_insert" ON public."contratos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_contratos_update" ON public."contratos";
CREATE POLICY "pol_contratos_update" ON public."contratos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_contratos_delete" ON public."contratos";
CREATE POLICY "pol_contratos_delete" ON public."contratos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."competencias" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_competencias_select" ON public."competencias";
CREATE POLICY "pol_competencias_select" ON public."competencias" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_competencias_insert" ON public."competencias";
CREATE POLICY "pol_competencias_insert" ON public."competencias" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_competencias_update" ON public."competencias";
CREATE POLICY "pol_competencias_update" ON public."competencias" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_competencias_delete" ON public."competencias";
CREATE POLICY "pol_competencias_delete" ON public."competencias" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."config_faturamento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_config_faturamento_select" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_select" ON public."config_faturamento" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_config_faturamento_insert" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_insert" ON public."config_faturamento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_config_faturamento_update" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_update" ON public."config_faturamento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_config_faturamento_delete" ON public."config_faturamento";
CREATE POLICY "pol_config_faturamento_delete" ON public."config_faturamento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."config_pagamento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_config_pagamento_select" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_select" ON public."config_pagamento" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_config_pagamento_insert" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_insert" ON public."config_pagamento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_config_pagamento_update" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_update" ON public."config_pagamento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_config_pagamento_delete" ON public."config_pagamento";
CREATE POLICY "pol_config_pagamento_delete" ON public."config_pagamento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."propostas" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_propostas_select" ON public."propostas";
CREATE POLICY "pol_propostas_select" ON public."propostas" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('ICRM')));
DROP POLICY IF EXISTS "pol_propostas_insert" ON public."propostas";
CREATE POLICY "pol_propostas_insert" ON public."propostas" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_propostas_update" ON public."propostas";
CREATE POLICY "pol_propostas_update" ON public."propostas" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_propostas_delete" ON public."propostas";
CREATE POLICY "pol_propostas_delete" ON public."propostas" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."proposta_itens" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_proposta_itens_select" ON public."proposta_itens";
CREATE POLICY "pol_proposta_itens_select" ON public."proposta_itens" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_proposta_itens_insert" ON public."proposta_itens";
CREATE POLICY "pol_proposta_itens_insert" ON public."proposta_itens" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_proposta_itens_update" ON public."proposta_itens";
CREATE POLICY "pol_proposta_itens_update" ON public."proposta_itens" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_proposta_itens_delete" ON public."proposta_itens";
CREATE POLICY "pol_proposta_itens_delete" ON public."proposta_itens" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."planos_assistenciais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_planos_assistenciais_select" ON public."planos_assistenciais";
CREATE POLICY "pol_planos_assistenciais_select" ON public."planos_assistenciais" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('ICON')));
DROP POLICY IF EXISTS "pol_planos_assistenciais_insert" ON public."planos_assistenciais";
CREATE POLICY "pol_planos_assistenciais_insert" ON public."planos_assistenciais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_planos_assistenciais_update" ON public."planos_assistenciais";
CREATE POLICY "pol_planos_assistenciais_update" ON public."planos_assistenciais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_planos_assistenciais_delete" ON public."planos_assistenciais";
CREATE POLICY "pol_planos_assistenciais_delete" ON public."planos_assistenciais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'));

ALTER TABLE public."plano_itens" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_plano_itens_select" ON public."plano_itens";
CREATE POLICY "pol_plano_itens_select" ON public."plano_itens" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_plano_itens_insert" ON public."plano_itens";
CREATE POLICY "pol_plano_itens_insert" ON public."plano_itens" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_plano_itens_update" ON public."plano_itens";
CREATE POLICY "pol_plano_itens_update" ON public."plano_itens" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_plano_itens_delete" ON public."plano_itens";
CREATE POLICY "pol_plano_itens_delete" ON public."plano_itens" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'));

ALTER TABLE public."historico_pagamentos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_historico_pagamentos_select" ON public."historico_pagamentos";
CREATE POLICY "pol_historico_pagamentos_select" ON public."historico_pagamentos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_historico_pagamentos_insert" ON public."historico_pagamentos";
CREATE POLICY "pol_historico_pagamentos_insert" ON public."historico_pagamentos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_historico_pagamentos_update" ON public."historico_pagamentos";
CREATE POLICY "pol_historico_pagamentos_update" ON public."historico_pagamentos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_historico_pagamentos_delete" ON public."historico_pagamentos";
CREATE POLICY "pol_historico_pagamentos_delete" ON public."historico_pagamentos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."despesas" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_despesas_select" ON public."despesas";
CREATE POLICY "pol_despesas_select" ON public."despesas" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_despesas_insert" ON public."despesas";
CREATE POLICY "pol_despesas_insert" ON public."despesas" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_despesas_update" ON public."despesas";
CREATE POLICY "pol_despesas_update" ON public."despesas" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_despesas_delete" ON public."despesas";
CREATE POLICY "pol_despesas_delete" ON public."despesas" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."documentos_cuidadoras" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_documentos_cuidadoras_select" ON public."documentos_cuidadoras";
CREATE POLICY "pol_documentos_cuidadoras_select" ON public."documentos_cuidadoras" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_documentos_cuidadoras_insert" ON public."documentos_cuidadoras";
CREATE POLICY "pol_documentos_cuidadoras_insert" ON public."documentos_cuidadoras" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_documentos_cuidadoras_update" ON public."documentos_cuidadoras";
CREATE POLICY "pol_documentos_cuidadoras_update" ON public."documentos_cuidadoras" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_documentos_cuidadoras_delete" ON public."documentos_cuidadoras";
CREATE POLICY "pol_documentos_cuidadoras_delete" ON public."documentos_cuidadoras" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."reajustes_contratos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_reajustes_contratos_select" ON public."reajustes_contratos";
CREATE POLICY "pol_reajustes_contratos_select" ON public."reajustes_contratos" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'))  OR  (public.is_agent('ICON')));
DROP POLICY IF EXISTS "pol_reajustes_contratos_insert" ON public."reajustes_contratos";
CREATE POLICY "pol_reajustes_contratos_insert" ON public."reajustes_contratos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_reajustes_contratos_update" ON public."reajustes_contratos";
CREATE POLICY "pol_reajustes_contratos_update" ON public."reajustes_contratos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_reajustes_contratos_delete" ON public."reajustes_contratos";
CREATE POLICY "pol_reajustes_contratos_delete" ON public."reajustes_contratos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."escalas_padrao" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_escalas_padrao_select" ON public."escalas_padrao";
CREATE POLICY "pol_escalas_padrao_select" ON public."escalas_padrao" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_escalas_padrao_insert" ON public."escalas_padrao";
CREATE POLICY "pol_escalas_padrao_insert" ON public."escalas_padrao" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_escalas_padrao_update" ON public."escalas_padrao";
CREATE POLICY "pol_escalas_padrao_update" ON public."escalas_padrao" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_escalas_padrao_delete" ON public."escalas_padrao";
CREATE POLICY "pol_escalas_padrao_delete" ON public."escalas_padrao" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."pendencias_operacionais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_pendencias_operacionais_select" ON public."pendencias_operacionais";
CREATE POLICY "pol_pendencias_operacionais_select" ON public."pendencias_operacionais" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_pendencias_operacionais_insert" ON public."pendencias_operacionais";
CREATE POLICY "pol_pendencias_operacionais_insert" ON public."pendencias_operacionais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_pendencias_operacionais_update" ON public."pendencias_operacionais";
CREATE POLICY "pol_pendencias_operacionais_update" ON public."pendencias_operacionais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_pendencias_operacionais_delete" ON public."pendencias_operacionais";
CREATE POLICY "pol_pendencias_operacionais_delete" ON public."pendencias_operacionais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."eventos_assistenciais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_eventos_assistenciais_select" ON public."eventos_assistenciais";
CREATE POLICY "pol_eventos_assistenciais_select" ON public."eventos_assistenciais" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_eventos_assistenciais_insert" ON public."eventos_assistenciais";
CREATE POLICY "pol_eventos_assistenciais_insert" ON public."eventos_assistenciais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_eventos_assistenciais_update" ON public."eventos_assistenciais";
CREATE POLICY "pol_eventos_assistenciais_update" ON public."eventos_assistenciais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_eventos_assistenciais_delete" ON public."eventos_assistenciais";
CREATE POLICY "pol_eventos_assistenciais_delete" ON public."eventos_assistenciais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'));

ALTER TABLE public."agenda_eventos_assistenciais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agenda_eventos_assistenciais_select" ON public."agenda_eventos_assistenciais";
CREATE POLICY "pol_agenda_eventos_assistenciais_select" ON public."agenda_eventos_assistenciais" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_agenda_eventos_assistenciais_insert" ON public."agenda_eventos_assistenciais";
CREATE POLICY "pol_agenda_eventos_assistenciais_insert" ON public."agenda_eventos_assistenciais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_agenda_eventos_assistenciais_update" ON public."agenda_eventos_assistenciais";
CREATE POLICY "pol_agenda_eventos_assistenciais_update" ON public."agenda_eventos_assistenciais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_agenda_eventos_assistenciais_delete" ON public."agenda_eventos_assistenciais";
CREATE POLICY "pol_agenda_eventos_assistenciais_delete" ON public."agenda_eventos_assistenciais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'enfermagem'));

ALTER TABLE public."templates" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_templates_select" ON public."templates";
CREATE POLICY "pol_templates_select" ON public."templates" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_templates_insert" ON public."templates";
CREATE POLICY "pol_templates_insert" ON public."templates" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_templates_update" ON public."templates";
CREATE POLICY "pol_templates_update" ON public."templates" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_templates_delete" ON public."templates";
CREATE POLICY "pol_templates_delete" ON public."templates" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."documentos_gerados" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_documentos_gerados_select" ON public."documentos_gerados";
CREATE POLICY "pol_documentos_gerados_select" ON public."documentos_gerados" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ((public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')  OR  (NOT public.pb_nonempty("profissional_id")  AND  (public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'enfermagem'))  OR  (public.current_user_role() = 'financeiro'  AND  codigo_template_sdp = 'recibo-pagamento-prestador'  AND  public.pb_nonempty("profissional_id"))));
DROP POLICY IF EXISTS "pol_documentos_gerados_insert" ON public."documentos_gerados";
CREATE POLICY "pol_documentos_gerados_insert" ON public."documentos_gerados" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  ((public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')  OR  (public.current_user_role() = 'comercial'  AND  categoria_documento = 'proposta'  AND  NOT public.pb_nonempty("profissional_id"))  OR  (public.current_user_role() = 'enfermagem'  AND  (codigo_template_sdp = 'checklist-assistencial'  OR  codigo_template_sdp = 'registro-intercorrencia'  OR  codigo_template_sdp = 'comunicado-reinternacao'  OR  codigo_template_sdp = 'relatorio-mensal-acompanhamento'  OR  codigo_template_sdp = 'avaliacao-enfermagem'  OR  codigo_template_sdp = 'relatorio-alta'  OR  codigo_template_sdp = 'evolucao-enfermagem'  OR  codigo_template_sdp = 'plano-terapeutico'  OR  codigo_template_sdp = 'avaliacao-inicial-enfermagem'  OR  codigo_template_sdp = 'registro-visita-tecnica'  OR  codigo_template_sdp = 'plano-assistencial'  OR  codigo_template_sdp = 'checklist-implantacao'  OR  codigo_template_sdp = 'comunicacao-cliente'  OR  codigo_template_sdp = 'registro-ocorrencia'  OR  codigo_template_sdp = 'solicitacao-cobertura'  OR  codigo_template_sdp = 'registro-visita-domiciliar')  AND  public.pb_nonempty("paciente_id"))  OR  (public.current_user_role() = 'financeiro'  AND  (codigo_template_sdp = 'demonstrativo-financeiro'  OR  codigo_template_sdp = 'cobranca'  OR  codigo_template_sdp = 'prestacao-contas'  OR  codigo_template_sdp = 'nota-debito'  OR  codigo_template_sdp = 'recibo-pagamento'  OR  codigo_template_sdp = 'fatura-servicos')  AND  (public.pb_nonempty("paciente_id")  OR  public.pb_nonempty("contrato_id")))  OR  (public.current_user_role() = 'financeiro'  AND  codigo_template_sdp = 'recibo-pagamento-prestador'  AND  public.pb_nonempty("profissional_id"))));
DROP POLICY IF EXISTS "pol_documentos_gerados_update" ON public."documentos_gerados";
CREATE POLICY "pol_documentos_gerados_update" ON public."documentos_gerados" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_documentos_gerados_delete" ON public."documentos_gerados";
CREATE POLICY "pol_documentos_gerados_delete" ON public."documentos_gerados" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."doc_historico" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_doc_historico_select" ON public."doc_historico";
CREATE POLICY "pol_doc_historico_select" ON public."doc_historico" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ((public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')  OR  (EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND NOT public.pb_nonempty(_dh."profissional_id"))  AND  (public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'enfermagem'))  OR  (public.current_user_role() = 'financeiro'  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'recibo-pagamento-prestador')  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND public.pb_nonempty(_dh."profissional_id")))));
DROP POLICY IF EXISTS "pol_doc_historico_insert" ON public."doc_historico";
CREATE POLICY "pol_doc_historico_insert" ON public."doc_historico" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  ((public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')  OR  (public.current_user_role() = 'comercial'  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."categoria_documento" = 'proposta')  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND NOT public.pb_nonempty(_dh."profissional_id")))  OR  (public.current_user_role() = 'enfermagem'  AND  (EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'checklist-assistencial')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'registro-intercorrencia')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'comunicado-reinternacao')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'relatorio-mensal-acompanhamento')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'avaliacao-enfermagem')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'relatorio-alta')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'evolucao-enfermagem')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'plano-terapeutico')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'avaliacao-inicial-enfermagem')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'registro-visita-tecnica')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'plano-assistencial')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'checklist-implantacao')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'comunicacao-cliente')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'registro-ocorrencia')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'solicitacao-cobertura')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'registro-visita-domiciliar'))  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND public.pb_nonempty(_dh."paciente_id")))  OR  (public.current_user_role() = 'financeiro'  AND  (EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'demonstrativo-financeiro')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'cobranca')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'prestacao-contas')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'nota-debito')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'recibo-pagamento')  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'fatura-servicos'))  AND  (EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND public.pb_nonempty(_dh."paciente_id"))  OR  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND public.pb_nonempty(_dh."contrato_id"))))  OR  (public.current_user_role() = 'financeiro'  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND _dh."codigo_template_sdp" = 'recibo-pagamento-prestador')  AND  EXISTS (SELECT 1 FROM public."documentos_gerados" _dh WHERE _dh.id = documento_id AND public.pb_nonempty(_dh."profissional_id")))));
DROP POLICY IF EXISTS "pol_doc_historico_update" ON public."doc_historico";
CREATE POLICY "pol_doc_historico_update" ON public."doc_historico" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_doc_historico_delete" ON public."doc_historico";
CREATE POLICY "pol_doc_historico_delete" ON public."doc_historico" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."template_versoes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_template_versoes_select" ON public."template_versoes";
CREATE POLICY "pol_template_versoes_select" ON public."template_versoes" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_template_versoes_insert" ON public."template_versoes";
CREATE POLICY "pol_template_versoes_insert" ON public."template_versoes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_template_versoes_update" ON public."template_versoes";
CREATE POLICY "pol_template_versoes_update" ON public."template_versoes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_template_versoes_delete" ON public."template_versoes";
CREATE POLICY "pol_template_versoes_delete" ON public."template_versoes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."turnos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_turnos_select" ON public."turnos";
CREATE POLICY "pol_turnos_select" ON public."turnos" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_turnos_insert" ON public."turnos";
CREATE POLICY "pol_turnos_insert" ON public."turnos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_turnos_update" ON public."turnos";
CREATE POLICY "pol_turnos_update" ON public."turnos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_turnos_delete" ON public."turnos";
CREATE POLICY "pol_turnos_delete" ON public."turnos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."tipos_atendimento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_tipos_atendimento_select" ON public."tipos_atendimento";
CREATE POLICY "pol_tipos_atendimento_select" ON public."tipos_atendimento" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_tipos_atendimento_insert" ON public."tipos_atendimento";
CREATE POLICY "pol_tipos_atendimento_insert" ON public."tipos_atendimento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_tipos_atendimento_update" ON public."tipos_atendimento";
CREATE POLICY "pol_tipos_atendimento_update" ON public."tipos_atendimento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_tipos_atendimento_delete" ON public."tipos_atendimento";
CREATE POLICY "pol_tipos_atendimento_delete" ON public."tipos_atendimento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."tipos_escala" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_tipos_escala_select" ON public."tipos_escala";
CREATE POLICY "pol_tipos_escala_select" ON public."tipos_escala" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_tipos_escala_insert" ON public."tipos_escala";
CREATE POLICY "pol_tipos_escala_insert" ON public."tipos_escala" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_tipos_escala_update" ON public."tipos_escala";
CREATE POLICY "pol_tipos_escala_update" ON public."tipos_escala" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_tipos_escala_delete" ON public."tipos_escala";
CREATE POLICY "pol_tipos_escala_delete" ON public."tipos_escala" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."regras_escala" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_regras_escala_select" ON public."regras_escala";
CREATE POLICY "pol_regras_escala_select" ON public."regras_escala" FOR SELECT TO anon, authenticated USING (((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')));
DROP POLICY IF EXISTS "pol_regras_escala_insert" ON public."regras_escala";
CREATE POLICY "pol_regras_escala_insert" ON public."regras_escala" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_regras_escala_update" ON public."regras_escala";
CREATE POLICY "pol_regras_escala_update" ON public."regras_escala" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_regras_escala_delete" ON public."regras_escala";
CREATE POLICY "pol_regras_escala_delete" ON public."regras_escala" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."estados_paciente" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estados_paciente_select" ON public."estados_paciente";
CREATE POLICY "pol_estados_paciente_select" ON public."estados_paciente" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_estados_paciente_insert" ON public."estados_paciente";
CREATE POLICY "pol_estados_paciente_insert" ON public."estados_paciente" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_paciente_update" ON public."estados_paciente";
CREATE POLICY "pol_estados_paciente_update" ON public."estados_paciente" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_paciente_delete" ON public."estados_paciente";
CREATE POLICY "pol_estados_paciente_delete" ON public."estados_paciente" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."estados_contrato" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estados_contrato_select" ON public."estados_contrato";
CREATE POLICY "pol_estados_contrato_select" ON public."estados_contrato" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_estados_contrato_insert" ON public."estados_contrato";
CREATE POLICY "pol_estados_contrato_insert" ON public."estados_contrato" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_contrato_update" ON public."estados_contrato";
CREATE POLICY "pol_estados_contrato_update" ON public."estados_contrato" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_contrato_delete" ON public."estados_contrato";
CREATE POLICY "pol_estados_contrato_delete" ON public."estados_contrato" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."estados_plano_assistencial" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estados_plano_assistencial_select" ON public."estados_plano_assistencial";
CREATE POLICY "pol_estados_plano_assistencial_select" ON public."estados_plano_assistencial" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_estados_plano_assistencial_insert" ON public."estados_plano_assistencial";
CREATE POLICY "pol_estados_plano_assistencial_insert" ON public."estados_plano_assistencial" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_plano_assistencial_update" ON public."estados_plano_assistencial";
CREATE POLICY "pol_estados_plano_assistencial_update" ON public."estados_plano_assistencial" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_plano_assistencial_delete" ON public."estados_plano_assistencial";
CREATE POLICY "pol_estados_plano_assistencial_delete" ON public."estados_plano_assistencial" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."estados_escala" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estados_escala_select" ON public."estados_escala";
CREATE POLICY "pol_estados_escala_select" ON public."estados_escala" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_estados_escala_insert" ON public."estados_escala";
CREATE POLICY "pol_estados_escala_insert" ON public."estados_escala" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_escala_update" ON public."estados_escala";
CREATE POLICY "pol_estados_escala_update" ON public."estados_escala" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_escala_delete" ON public."estados_escala";
CREATE POLICY "pol_estados_escala_delete" ON public."estados_escala" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."estados_atendimento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estados_atendimento_select" ON public."estados_atendimento";
CREATE POLICY "pol_estados_atendimento_select" ON public."estados_atendimento" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_estados_atendimento_insert" ON public."estados_atendimento";
CREATE POLICY "pol_estados_atendimento_insert" ON public."estados_atendimento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_atendimento_update" ON public."estados_atendimento";
CREATE POLICY "pol_estados_atendimento_update" ON public."estados_atendimento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estados_atendimento_delete" ON public."estados_atendimento";
CREATE POLICY "pol_estados_atendimento_delete" ON public."estados_atendimento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."competencia_snapshots" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_competencia_snapshots_select" ON public."competencia_snapshots";
CREATE POLICY "pol_competencia_snapshots_select" ON public."competencia_snapshots" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_competencia_snapshots_insert" ON public."competencia_snapshots";
CREATE POLICY "pol_competencia_snapshots_insert" ON public."competencia_snapshots" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_competencia_snapshots_delete" ON public."competencia_snapshots";
CREATE POLICY "pol_competencia_snapshots_delete" ON public."competencia_snapshots" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."estudos_comerciais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estudos_comerciais_select" ON public."estudos_comerciais";
CREATE POLICY "pol_estudos_comerciais_select" ON public."estudos_comerciais" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('ICRM')));
DROP POLICY IF EXISTS "pol_estudos_comerciais_insert" ON public."estudos_comerciais";
CREATE POLICY "pol_estudos_comerciais_insert" ON public."estudos_comerciais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estudos_comerciais_update" ON public."estudos_comerciais";
CREATE POLICY "pol_estudos_comerciais_update" ON public."estudos_comerciais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_estudos_comerciais_delete" ON public."estudos_comerciais";
CREATE POLICY "pol_estudos_comerciais_delete" ON public."estudos_comerciais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."leads" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_leads_select" ON public."leads";
CREATE POLICY "pol_leads_select" ON public."leads" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('ICRM')));
DROP POLICY IF EXISTS "pol_leads_insert" ON public."leads";
CREATE POLICY "pol_leads_insert" ON public."leads" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_leads_update" ON public."leads";
CREATE POLICY "pol_leads_update" ON public."leads" FOR UPDATE TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'))  OR  (public.is_agent('ICRM'))) WITH CHECK ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'))  OR  (public.is_agent('ICRM')));
DROP POLICY IF EXISTS "pol_leads_delete" ON public."leads";
CREATE POLICY "pol_leads_delete" ON public."leads" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."lead_followups" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_lead_followups_select" ON public."lead_followups";
CREATE POLICY "pol_lead_followups_select" ON public."lead_followups" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('ICRM')));
DROP POLICY IF EXISTS "pol_lead_followups_insert" ON public."lead_followups";
CREATE POLICY "pol_lead_followups_insert" ON public."lead_followups" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_lead_followups_update" ON public."lead_followups";
CREATE POLICY "pol_lead_followups_update" ON public."lead_followups" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_lead_followups_delete" ON public."lead_followups";
CREATE POLICY "pol_lead_followups_delete" ON public."lead_followups" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."leads_catalogos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_leads_catalogos_select" ON public."leads_catalogos";
CREATE POLICY "pol_leads_catalogos_select" ON public."leads_catalogos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_leads_catalogos_insert" ON public."leads_catalogos";
CREATE POLICY "pol_leads_catalogos_insert" ON public."leads_catalogos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_leads_catalogos_update" ON public."leads_catalogos";
CREATE POLICY "pol_leads_catalogos_update" ON public."leads_catalogos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_leads_catalogos_delete" ON public."leads_catalogos";
CREATE POLICY "pol_leads_catalogos_delete" ON public."leads_catalogos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."clientes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_clientes_select" ON public."clientes";
CREATE POLICY "pol_clientes_select" ON public."clientes" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_clientes_insert" ON public."clientes";
CREATE POLICY "pol_clientes_insert" ON public."clientes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_clientes_update" ON public."clientes";
CREATE POLICY "pol_clientes_update" ON public."clientes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_clientes_delete" ON public."clientes";
CREATE POLICY "pol_clientes_delete" ON public."clientes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));

ALTER TABLE public."estudos_comerciais_simulacoes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_estudos_comerciais_simulacoes_select" ON public."estudos_comerciais_simulacoes";
CREATE POLICY "pol_estudos_comerciais_simulacoes_select" ON public."estudos_comerciais_simulacoes" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'));
DROP POLICY IF EXISTS "pol_estudos_comerciais_simulacoes_insert" ON public."estudos_comerciais_simulacoes";
CREATE POLICY "pol_estudos_comerciais_simulacoes_insert" ON public."estudos_comerciais_simulacoes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_estudos_comerciais_simulacoes_update" ON public."estudos_comerciais_simulacoes";
CREATE POLICY "pol_estudos_comerciais_simulacoes_update" ON public."estudos_comerciais_simulacoes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_estudos_comerciais_simulacoes_delete" ON public."estudos_comerciais_simulacoes";
CREATE POLICY "pol_estudos_comerciais_simulacoes_delete" ON public."estudos_comerciais_simulacoes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."atividades_comerciais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_atividades_comerciais_select" ON public."atividades_comerciais";
CREATE POLICY "pol_atividades_comerciais_select" ON public."atividades_comerciais" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_atividades_comerciais_insert" ON public."atividades_comerciais";
CREATE POLICY "pol_atividades_comerciais_insert" ON public."atividades_comerciais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_atividades_comerciais_update" ON public."atividades_comerciais";
CREATE POLICY "pol_atividades_comerciais_update" ON public."atividades_comerciais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_atividades_comerciais_delete" ON public."atividades_comerciais";
CREATE POLICY "pol_atividades_comerciais_delete" ON public."atividades_comerciais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."timeline_events" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_timeline_events_select" ON public."timeline_events";
CREATE POLICY "pol_timeline_events_select" ON public."timeline_events" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao'))  OR  (public.is_agent('ICRM')));
DROP POLICY IF EXISTS "pol_timeline_events_insert" ON public."timeline_events";
CREATE POLICY "pol_timeline_events_insert" ON public."timeline_events" FOR INSERT TO anon, authenticated WITH CHECK ((((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'))  OR  (public.is_agent('IOPS')))  OR  (public.is_agent('IESC')))  OR  (public.is_agent('ICRM')));

ALTER TABLE public."documentos_arquivos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_documentos_arquivos_select" ON public."documentos_arquivos";
CREATE POLICY "pol_documentos_arquivos_select" ON public."documentos_arquivos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ((public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao')  OR  (NOT public.pb_nonempty("profissional_id")  AND  (public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'))));
DROP POLICY IF EXISTS "pol_documentos_arquivos_insert" ON public."documentos_arquivos";
CREATE POLICY "pol_documentos_arquivos_insert" ON public."documentos_arquivos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_documentos_arquivos_update" ON public."documentos_arquivos";
CREATE POLICY "pol_documentos_arquivos_update" ON public."documentos_arquivos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_documentos_arquivos_delete" ON public."documentos_arquivos";
CREATE POLICY "pol_documentos_arquivos_delete" ON public."documentos_arquivos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."documento_vinculos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_documento_vinculos_select" ON public."documento_vinculos";
CREATE POLICY "pol_documento_vinculos_select" ON public."documento_vinculos" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  ((public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'visualizacao')  OR  (entidade_colecao <> 'cuidadoras'  AND  (public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'))))  OR  (public.is_agent('IPAD')));
DROP POLICY IF EXISTS "pol_documento_vinculos_insert" ON public."documento_vinculos";
CREATE POLICY "pol_documento_vinculos_insert" ON public."documento_vinculos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_documento_vinculos_update" ON public."documento_vinculos";
CREATE POLICY "pol_documento_vinculos_update" ON public."documento_vinculos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_documento_vinculos_delete" ON public."documento_vinculos";
CREATE POLICY "pol_documento_vinculos_delete" ON public."documento_vinculos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."system_settings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_system_settings_select" ON public."system_settings";
CREATE POLICY "pol_system_settings_select" ON public."system_settings" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_system_settings_insert" ON public."system_settings";
CREATE POLICY "pol_system_settings_insert" ON public."system_settings" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_system_settings_update" ON public."system_settings";
CREATE POLICY "pol_system_settings_update" ON public."system_settings" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_system_settings_delete" ON public."system_settings";
CREATE POLICY "pol_system_settings_delete" ON public."system_settings" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."profile_preferences" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_profile_preferences_select" ON public."profile_preferences";
CREATE POLICY "pol_profile_preferences_select" ON public."profile_preferences" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_profile_preferences_insert" ON public."profile_preferences";
CREATE POLICY "pol_profile_preferences_insert" ON public."profile_preferences" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_profile_preferences_update" ON public."profile_preferences";
CREATE POLICY "pol_profile_preferences_update" ON public."profile_preferences" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_profile_preferences_delete" ON public."profile_preferences";
CREATE POLICY "pol_profile_preferences_delete" ON public."profile_preferences" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."settings_audit" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_settings_audit_select" ON public."settings_audit";
CREATE POLICY "pol_settings_audit_select" ON public."settings_audit" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_settings_audit_insert" ON public."settings_audit";
CREATE POLICY "pol_settings_audit_insert" ON public."settings_audit" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);

ALTER TABLE public."company_settings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_company_settings_select" ON public."company_settings";
CREATE POLICY "pol_company_settings_select" ON public."company_settings" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_company_settings_insert" ON public."company_settings";
CREATE POLICY "pol_company_settings_insert" ON public."company_settings" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_company_settings_update" ON public."company_settings";
CREATE POLICY "pol_company_settings_update" ON public."company_settings" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."user_preferences" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_user_preferences_select" ON public."user_preferences";
CREATE POLICY "pol_user_preferences_select" ON public."user_preferences" FOR SELECT TO anon, authenticated USING (public.current_user_id() = "user_id");
DROP POLICY IF EXISTS "pol_user_preferences_insert" ON public."user_preferences";
CREATE POLICY "pol_user_preferences_insert" ON public."user_preferences" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_user_preferences_update" ON public."user_preferences";
CREATE POLICY "pol_user_preferences_update" ON public."user_preferences" FOR UPDATE TO anon, authenticated USING (public.current_user_id() = "user_id") WITH CHECK (public.current_user_id() = "user_id");
DROP POLICY IF EXISTS "pol_user_preferences_delete" ON public."user_preferences";
CREATE POLICY "pol_user_preferences_delete" ON public."user_preferences" FOR DELETE TO anon, authenticated USING (public.current_user_id() = "user_id"  OR  public.current_user_role() = 'admin');

ALTER TABLE public."organization_settings" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_organization_settings_select" ON public."organization_settings";
CREATE POLICY "pol_organization_settings_select" ON public."organization_settings" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_organization_settings_insert" ON public."organization_settings";
CREATE POLICY "pol_organization_settings_insert" ON public."organization_settings" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_organization_settings_update" ON public."organization_settings";
CREATE POLICY "pol_organization_settings_update" ON public."organization_settings" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."categorias_documento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_categorias_documento_select" ON public."categorias_documento";
CREATE POLICY "pol_categorias_documento_select" ON public."categorias_documento" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_categorias_documento_insert" ON public."categorias_documento";
CREATE POLICY "pol_categorias_documento_insert" ON public."categorias_documento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_categorias_documento_update" ON public."categorias_documento";
CREATE POLICY "pol_categorias_documento_update" ON public."categorias_documento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_categorias_documento_delete" ON public."categorias_documento";
CREATE POLICY "pol_categorias_documento_delete" ON public."categorias_documento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."placeholder_catalog" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_placeholder_catalog_select" ON public."placeholder_catalog";
CREATE POLICY "pol_placeholder_catalog_select" ON public."placeholder_catalog" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_placeholder_catalog_insert" ON public."placeholder_catalog";
CREATE POLICY "pol_placeholder_catalog_insert" ON public."placeholder_catalog" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_placeholder_catalog_update" ON public."placeholder_catalog";
CREATE POLICY "pol_placeholder_catalog_update" ON public."placeholder_catalog" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_placeholder_catalog_delete" ON public."placeholder_catalog";
CREATE POLICY "pol_placeholder_catalog_delete" ON public."placeholder_catalog" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."layouts_documento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_layouts_documento_select" ON public."layouts_documento";
CREATE POLICY "pol_layouts_documento_select" ON public."layouts_documento" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_layouts_documento_insert" ON public."layouts_documento";
CREATE POLICY "pol_layouts_documento_insert" ON public."layouts_documento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_layouts_documento_update" ON public."layouts_documento";
CREATE POLICY "pol_layouts_documento_update" ON public."layouts_documento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_layouts_documento_delete" ON public."layouts_documento";
CREATE POLICY "pol_layouts_documento_delete" ON public."layouts_documento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."contrato_aditivos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_contrato_aditivos_select" ON public."contrato_aditivos";
CREATE POLICY "pol_contrato_aditivos_select" ON public."contrato_aditivos" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'comercial'))  OR  (public.is_agent('ICON')));
DROP POLICY IF EXISTS "pol_contrato_aditivos_insert" ON public."contrato_aditivos";
CREATE POLICY "pol_contrato_aditivos_insert" ON public."contrato_aditivos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_contrato_aditivos_update" ON public."contrato_aditivos";
CREATE POLICY "pol_contrato_aditivos_update" ON public."contrato_aditivos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_contrato_aditivos_delete" ON public."contrato_aditivos";
CREATE POLICY "pol_contrato_aditivos_delete" ON public."contrato_aditivos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."visitas_tecnicas" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_visitas_tecnicas_select" ON public."visitas_tecnicas";
CREATE POLICY "pol_visitas_tecnicas_select" ON public."visitas_tecnicas" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'visualizacao'));
DROP POLICY IF EXISTS "pol_visitas_tecnicas_insert" ON public."visitas_tecnicas";
CREATE POLICY "pol_visitas_tecnicas_insert" ON public."visitas_tecnicas" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_visitas_tecnicas_update" ON public."visitas_tecnicas";
CREATE POLICY "pol_visitas_tecnicas_update" ON public."visitas_tecnicas" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_visitas_tecnicas_delete" ON public."visitas_tecnicas";
CREATE POLICY "pol_visitas_tecnicas_delete" ON public."visitas_tecnicas" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'));

ALTER TABLE public."contratos_documento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_contratos_documento_select" ON public."contratos_documento";
CREATE POLICY "pol_contratos_documento_select" ON public."contratos_documento" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'))  OR  (public.is_agent('ICON')));
DROP POLICY IF EXISTS "pol_contratos_documento_insert" ON public."contratos_documento";
CREATE POLICY "pol_contratos_documento_insert" ON public."contratos_documento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_contratos_documento_update" ON public."contratos_documento";
CREATE POLICY "pol_contratos_documento_update" ON public."contratos_documento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_contratos_documento_delete" ON public."contratos_documento";
CREATE POLICY "pol_contratos_documento_delete" ON public."contratos_documento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."contratos_documento_versoes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_contratos_documento_versoes_select" ON public."contratos_documento_versoes";
CREATE POLICY "pol_contratos_documento_versoes_select" ON public."contratos_documento_versoes" FOR SELECT TO anon, authenticated USING ((public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'))  OR  (public.is_agent('ICON')));
DROP POLICY IF EXISTS "pol_contratos_documento_versoes_insert" ON public."contratos_documento_versoes";
CREATE POLICY "pol_contratos_documento_versoes_insert" ON public."contratos_documento_versoes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_contratos_documento_versoes_update" ON public."contratos_documento_versoes";
CREATE POLICY "pol_contratos_documento_versoes_update" ON public."contratos_documento_versoes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_contratos_documento_versoes_delete" ON public."contratos_documento_versoes";
CREATE POLICY "pol_contratos_documento_versoes_delete" ON public."contratos_documento_versoes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."componentes_documentais" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_componentes_documentais_select" ON public."componentes_documentais";
CREATE POLICY "pol_componentes_documentais_select" ON public."componentes_documentais" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_componentes_documentais_insert" ON public."componentes_documentais";
CREATE POLICY "pol_componentes_documentais_insert" ON public."componentes_documentais" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_componentes_documentais_update" ON public."componentes_documentais";
CREATE POLICY "pol_componentes_documentais_update" ON public."componentes_documentais" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_componentes_documentais_delete" ON public."componentes_documentais";
CREATE POLICY "pol_componentes_documentais_delete" ON public."componentes_documentais" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."componentes_documentais_versoes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_componentes_documentais_versoes_select" ON public."componentes_documentais_versoes";
CREATE POLICY "pol_componentes_documentais_versoes_select" ON public."componentes_documentais_versoes" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'enfermagem'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_componentes_documentais_versoes_insert" ON public."componentes_documentais_versoes";
CREATE POLICY "pol_componentes_documentais_versoes_insert" ON public."componentes_documentais_versoes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_componentes_documentais_versoes_update" ON public."componentes_documentais_versoes";
CREATE POLICY "pol_componentes_documentais_versoes_update" ON public."componentes_documentais_versoes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'));
DROP POLICY IF EXISTS "pol_componentes_documentais_versoes_delete" ON public."componentes_documentais_versoes";
CREATE POLICY "pol_componentes_documentais_versoes_delete" ON public."componentes_documentais_versoes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."sdp_templates" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_sdp_templates_select" ON public."sdp_templates";
CREATE POLICY "pol_sdp_templates_select" ON public."sdp_templates" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'enfermagem'));
DROP POLICY IF EXISTS "pol_sdp_templates_insert" ON public."sdp_templates";
CREATE POLICY "pol_sdp_templates_insert" ON public."sdp_templates" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_sdp_templates_update" ON public."sdp_templates";
CREATE POLICY "pol_sdp_templates_update" ON public."sdp_templates" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_sdp_templates_delete" ON public."sdp_templates";
CREATE POLICY "pol_sdp_templates_delete" ON public."sdp_templates" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."sdp_template_versoes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_sdp_template_versoes_select" ON public."sdp_template_versoes";
CREATE POLICY "pol_sdp_template_versoes_select" ON public."sdp_template_versoes" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'enfermagem'));
DROP POLICY IF EXISTS "pol_sdp_template_versoes_insert" ON public."sdp_template_versoes";
CREATE POLICY "pol_sdp_template_versoes_insert" ON public."sdp_template_versoes" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_sdp_template_versoes_update" ON public."sdp_template_versoes";
CREATE POLICY "pol_sdp_template_versoes_update" ON public."sdp_template_versoes" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'));
DROP POLICY IF EXISTS "pol_sdp_template_versoes_delete" ON public."sdp_template_versoes";
CREATE POLICY "pol_sdp_template_versoes_delete" ON public."sdp_template_versoes" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."documentos_logicos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_documentos_logicos_select" ON public."documentos_logicos";
CREATE POLICY "pol_documentos_logicos_select" ON public."documentos_logicos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'financeiro'  OR  public.current_user_role() = 'comercial'  OR  public.current_user_role() = 'enfermagem'));
DROP POLICY IF EXISTS "pol_documentos_logicos_insert" ON public."documentos_logicos";
CREATE POLICY "pol_documentos_logicos_insert" ON public."documentos_logicos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_documentos_logicos_update" ON public."documentos_logicos";
CREATE POLICY "pol_documentos_logicos_update" ON public."documentos_logicos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial')) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  (public.current_user_role() = 'admin'  OR  public.current_user_role() = 'coordenacao'  OR  public.current_user_role() = 'rh'  OR  public.current_user_role() = 'comercial'));
DROP POLICY IF EXISTS "pol_documentos_logicos_delete" ON public."documentos_logicos";
CREATE POLICY "pol_documentos_logicos_delete" ON public."documentos_logicos" FOR DELETE TO anon, authenticated USING (public.current_user_role() = 'admin');

ALTER TABLE public."documento_favoritos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_documento_favoritos_select" ON public."documento_favoritos";
CREATE POLICY "pol_documento_favoritos_select" ON public."documento_favoritos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());
DROP POLICY IF EXISTS "pol_documento_favoritos_insert" ON public."documento_favoritos";
CREATE POLICY "pol_documento_favoritos_insert" ON public."documento_favoritos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  usuario_id = public.current_user_id());
DROP POLICY IF EXISTS "pol_documento_favoritos_update" ON public."documento_favoritos";
CREATE POLICY "pol_documento_favoritos_update" ON public."documento_favoritos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id()) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());
DROP POLICY IF EXISTS "pol_documento_favoritos_delete" ON public."documento_favoritos";
CREATE POLICY "pol_documento_favoritos_delete" ON public."documento_favoritos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());

ALTER TABLE public."telemetry_events" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_telemetry_events_select" ON public."telemetry_events";
CREATE POLICY "pol_telemetry_events_select" ON public."telemetry_events" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_telemetry_events_insert" ON public."telemetry_events";
CREATE POLICY "pol_telemetry_events_insert" ON public."telemetry_events" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);

ALTER TABLE public."competencia_transicao_locks" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_competencia_transicao_locks_select" ON public."competencia_transicao_locks";
CREATE POLICY "pol_competencia_transicao_locks_select" ON public."competencia_transicao_locks" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_competencia_transicao_locks_insert" ON public."competencia_transicao_locks";
CREATE POLICY "pol_competencia_transicao_locks_insert" ON public."competencia_transicao_locks" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);

ALTER TABLE public."modelos_objetivo_atendimento" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_modelos_objetivo_atendimento_select" ON public."modelos_objetivo_atendimento";
CREATE POLICY "pol_modelos_objetivo_atendimento_select" ON public."modelos_objetivo_atendimento" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_modelos_objetivo_atendimento_insert" ON public."modelos_objetivo_atendimento";
CREATE POLICY "pol_modelos_objetivo_atendimento_insert" ON public."modelos_objetivo_atendimento" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_modelos_objetivo_atendimento_update" ON public."modelos_objetivo_atendimento";
CREATE POLICY "pol_modelos_objetivo_atendimento_update" ON public."modelos_objetivo_atendimento" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL) WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_modelos_objetivo_atendimento_delete" ON public."modelos_objetivo_atendimento";
CREATE POLICY "pol_modelos_objetivo_atendimento_delete" ON public."modelos_objetivo_atendimento" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."agentes_tecnicos" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."agent_fila_analise" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agent_fila_analise_select" ON public."agent_fila_analise";
CREATE POLICY "pol_agent_fila_analise_select" ON public."agent_fila_analise" FOR SELECT TO anon, authenticated USING (public.is_agent('IOPS'));
DROP POLICY IF EXISTS "pol_agent_fila_analise_insert" ON public."agent_fila_analise";
CREATE POLICY "pol_agent_fila_analise_insert" ON public."agent_fila_analise" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('IOPS'));
DROP POLICY IF EXISTS "pol_agent_fila_analise_update" ON public."agent_fila_analise";
CREATE POLICY "pol_agent_fila_analise_update" ON public."agent_fila_analise" FOR UPDATE TO anon, authenticated USING (public.is_agent('IOPS')) WITH CHECK (public.is_agent('IOPS'));

ALTER TABLE public."agent_decisoes_cobertura" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agent_decisoes_cobertura_select" ON public."agent_decisoes_cobertura";
CREATE POLICY "pol_agent_decisoes_cobertura_select" ON public."agent_decisoes_cobertura" FOR SELECT TO anon, authenticated USING (public.is_agent('IOPS'));
DROP POLICY IF EXISTS "pol_agent_decisoes_cobertura_insert" ON public."agent_decisoes_cobertura";
CREATE POLICY "pol_agent_decisoes_cobertura_insert" ON public."agent_decisoes_cobertura" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('IOPS'));

ALTER TABLE public."agent_analises_escala" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agent_analises_escala_select" ON public."agent_analises_escala";
CREATE POLICY "pol_agent_analises_escala_select" ON public."agent_analises_escala" FOR SELECT TO anon, authenticated USING (public.is_agent('IESC'));
DROP POLICY IF EXISTS "pol_agent_analises_escala_insert" ON public."agent_analises_escala";
CREATE POLICY "pol_agent_analises_escala_insert" ON public."agent_analises_escala" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('IESC'));

ALTER TABLE public."agent_gatilho_iesc" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agent_gatilho_iesc_select" ON public."agent_gatilho_iesc";
CREATE POLICY "pol_agent_gatilho_iesc_select" ON public."agent_gatilho_iesc" FOR SELECT TO anon, authenticated USING (public.is_agent('IESC'));
DROP POLICY IF EXISTS "pol_agent_gatilho_iesc_insert" ON public."agent_gatilho_iesc";
CREATE POLICY "pol_agent_gatilho_iesc_insert" ON public."agent_gatilho_iesc" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('IESC'));
DROP POLICY IF EXISTS "pol_agent_gatilho_iesc_update" ON public."agent_gatilho_iesc";
CREATE POLICY "pol_agent_gatilho_iesc_update" ON public."agent_gatilho_iesc" FOR UPDATE TO anon, authenticated USING (public.is_agent('IESC')) WITH CHECK (public.is_agent('IESC'));

ALTER TABLE public."academia_matriculas" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_academia_matriculas_select" ON public."academia_matriculas";
CREATE POLICY "pol_academia_matriculas_select" ON public."academia_matriculas" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ("usuario_id" = public.current_user_id()  OR  public.current_user_role() = 'admin'));
DROP POLICY IF EXISTS "pol_academia_matriculas_insert" ON public."academia_matriculas";
CREATE POLICY "pol_academia_matriculas_insert" ON public."academia_matriculas" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());
DROP POLICY IF EXISTS "pol_academia_matriculas_update" ON public."academia_matriculas";
CREATE POLICY "pol_academia_matriculas_update" ON public."academia_matriculas" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id() ) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id() );
DROP POLICY IF EXISTS "pol_academia_matriculas_delete" ON public."academia_matriculas";
CREATE POLICY "pol_academia_matriculas_delete" ON public."academia_matriculas" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."academia_progresso" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_academia_progresso_select" ON public."academia_progresso";
CREATE POLICY "pol_academia_progresso_select" ON public."academia_progresso" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ("usuario_id" = public.current_user_id()  OR  public.current_user_role() = 'admin'));
DROP POLICY IF EXISTS "pol_academia_progresso_insert" ON public."academia_progresso";
CREATE POLICY "pol_academia_progresso_insert" ON public."academia_progresso" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());
DROP POLICY IF EXISTS "pol_academia_progresso_update" ON public."academia_progresso";
CREATE POLICY "pol_academia_progresso_update" ON public."academia_progresso" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id() ) WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id() );
DROP POLICY IF EXISTS "pol_academia_progresso_delete" ON public."academia_progresso";
CREATE POLICY "pol_academia_progresso_delete" ON public."academia_progresso" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."academia_avaliacao_tentativas" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_academia_avaliacao_tentativas_select" ON public."academia_avaliacao_tentativas";
CREATE POLICY "pol_academia_avaliacao_tentativas_select" ON public."academia_avaliacao_tentativas" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ("usuario_id" = public.current_user_id()  OR  public.current_user_role() = 'admin'));
DROP POLICY IF EXISTS "pol_academia_avaliacao_tentativas_insert" ON public."academia_avaliacao_tentativas";
CREATE POLICY "pol_academia_avaliacao_tentativas_insert" ON public."academia_avaliacao_tentativas" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());
DROP POLICY IF EXISTS "pol_academia_avaliacao_tentativas_update" ON public."academia_avaliacao_tentativas";
CREATE POLICY "pol_academia_avaliacao_tentativas_update" ON public."academia_avaliacao_tentativas" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_academia_avaliacao_tentativas_delete" ON public."academia_avaliacao_tentativas";
CREATE POLICY "pol_academia_avaliacao_tentativas_delete" ON public."academia_avaliacao_tentativas" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."academia_certificados" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_academia_certificados_select" ON public."academia_certificados";
CREATE POLICY "pol_academia_certificados_select" ON public."academia_certificados" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  ("usuario_id" = public.current_user_id()  OR  public.current_user_role() = 'admin'));
DROP POLICY IF EXISTS "pol_academia_certificados_insert" ON public."academia_certificados";
CREATE POLICY "pol_academia_certificados_insert" ON public."academia_certificados" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  "usuario_id" = public.current_user_id());
DROP POLICY IF EXISTS "pol_academia_certificados_update" ON public."academia_certificados";
CREATE POLICY "pol_academia_certificados_update" ON public."academia_certificados" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_academia_certificados_delete" ON public."academia_certificados";
CREATE POLICY "pol_academia_certificados_delete" ON public."academia_certificados" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."academia_assets" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_academia_assets_select" ON public."academia_assets";
CREATE POLICY "pol_academia_assets_select" ON public."academia_assets" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_academia_assets_insert" ON public."academia_assets";
CREATE POLICY "pol_academia_assets_insert" ON public."academia_assets" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_academia_assets_update" ON public."academia_assets";
CREATE POLICY "pol_academia_assets_update" ON public."academia_assets" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_academia_assets_delete" ON public."academia_assets";
CREATE POLICY "pol_academia_assets_delete" ON public."academia_assets" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."academia_conteudo_status" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_academia_conteudo_status_select" ON public."academia_conteudo_status";
CREATE POLICY "pol_academia_conteudo_status_select" ON public."academia_conteudo_status" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_academia_conteudo_status_insert" ON public."academia_conteudo_status";
CREATE POLICY "pol_academia_conteudo_status_insert" ON public."academia_conteudo_status" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_academia_conteudo_status_update" ON public."academia_conteudo_status";
CREATE POLICY "pol_academia_conteudo_status_update" ON public."academia_conteudo_status" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin') WITH CHECK (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "pol_academia_conteudo_status_delete" ON public."academia_conteudo_status";
CREATE POLICY "pol_academia_conteudo_status_delete" ON public."academia_conteudo_status" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL  AND  public.current_user_role() = 'admin');

ALTER TABLE public."agent_isa_sessoes" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agent_isa_sessoes_select" ON public."agent_isa_sessoes";
CREATE POLICY "pol_agent_isa_sessoes_select" ON public."agent_isa_sessoes" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_agent_isa_sessoes_insert" ON public."agent_isa_sessoes";
CREATE POLICY "pol_agent_isa_sessoes_insert" ON public."agent_isa_sessoes" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_agent_isa_sessoes_update" ON public."agent_isa_sessoes";
CREATE POLICY "pol_agent_isa_sessoes_update" ON public."agent_isa_sessoes" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."agent_audit" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_agent_audit_select" ON public."agent_audit";
CREATE POLICY "pol_agent_audit_select" ON public."agent_audit" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_agent_audit_insert" ON public."agent_audit";
CREATE POLICY "pol_agent_audit_insert" ON public."agent_audit" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."workflow_execution" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_workflow_execution_select" ON public."workflow_execution";
CREATE POLICY "pol_workflow_execution_select" ON public."workflow_execution" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_workflow_execution_insert" ON public."workflow_execution";
CREATE POLICY "pol_workflow_execution_insert" ON public."workflow_execution" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_workflow_execution_update" ON public."workflow_execution";
CREATE POLICY "pol_workflow_execution_update" ON public."workflow_execution" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."workflow_steps" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_workflow_steps_select" ON public."workflow_steps";
CREATE POLICY "pol_workflow_steps_select" ON public."workflow_steps" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_workflow_steps_insert" ON public."workflow_steps";
CREATE POLICY "pol_workflow_steps_insert" ON public."workflow_steps" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_workflow_steps_update" ON public."workflow_steps";
CREATE POLICY "pol_workflow_steps_update" ON public."workflow_steps" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."idempotency_keys" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_idempotency_keys_select" ON public."idempotency_keys";
CREATE POLICY "pol_idempotency_keys_select" ON public."idempotency_keys" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_idempotency_keys_insert" ON public."idempotency_keys";
CREATE POLICY "pol_idempotency_keys_insert" ON public."idempotency_keys" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_idempotency_keys_update" ON public."idempotency_keys";
CREATE POLICY "pol_idempotency_keys_update" ON public."idempotency_keys" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."rate_limit_state" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_rate_limit_state_select" ON public."rate_limit_state";
CREATE POLICY "pol_rate_limit_state_select" ON public."rate_limit_state" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_rate_limit_state_insert" ON public."rate_limit_state";
CREATE POLICY "pol_rate_limit_state_insert" ON public."rate_limit_state" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_rate_limit_state_update" ON public."rate_limit_state";
CREATE POLICY "pol_rate_limit_state_update" ON public."rate_limit_state" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_rate_limit_state_delete" ON public."rate_limit_state";
CREATE POLICY "pol_rate_limit_state_delete" ON public."rate_limit_state" FOR DELETE TO anon, authenticated USING (public.is_agent('ISA'));

ALTER TABLE public."handoff" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_handoff_select" ON public."handoff";
CREATE POLICY "pol_handoff_select" ON public."handoff" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_handoff_insert" ON public."handoff";
CREATE POLICY "pol_handoff_insert" ON public."handoff" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_handoff_update" ON public."handoff";
CREATE POLICY "pol_handoff_update" ON public."handoff" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."approval" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_approval_select" ON public."approval";
CREATE POLICY "pol_approval_select" ON public."approval" FOR SELECT TO anon, authenticated USING (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_approval_insert" ON public."approval";
CREATE POLICY "pol_approval_insert" ON public."approval" FOR INSERT TO anon, authenticated WITH CHECK (public.is_agent('ISA'));
DROP POLICY IF EXISTS "pol_approval_update" ON public."approval";
CREATE POLICY "pol_approval_update" ON public."approval" FOR UPDATE TO anon, authenticated USING (public.is_agent('ISA')) WITH CHECK (public.is_agent('ISA'));

ALTER TABLE public."historico_recebimentos" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_historico_recebimentos_select" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_select" ON public."historico_recebimentos" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_historico_recebimentos_insert" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_insert" ON public."historico_recebimentos" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_historico_recebimentos_update" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_update" ON public."historico_recebimentos" FOR UPDATE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL) WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_historico_recebimentos_delete" ON public."historico_recebimentos";
CREATE POLICY "pol_historico_recebimentos_delete" ON public."historico_recebimentos" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);

ALTER TABLE public."atendimento_faturamento_locks" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_atendimento_faturamento_locks_select" ON public."atendimento_faturamento_locks";
CREATE POLICY "pol_atendimento_faturamento_locks_select" ON public."atendimento_faturamento_locks" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_atendimento_faturamento_locks_insert" ON public."atendimento_faturamento_locks";
CREATE POLICY "pol_atendimento_faturamento_locks_insert" ON public."atendimento_faturamento_locks" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_atendimento_faturamento_locks_delete" ON public."atendimento_faturamento_locks";
CREATE POLICY "pol_atendimento_faturamento_locks_delete" ON public."atendimento_faturamento_locks" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);

ALTER TABLE public."paciente_transicao_estado" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pol_paciente_transicao_estado_select" ON public."paciente_transicao_estado";
CREATE POLICY "pol_paciente_transicao_estado_select" ON public."paciente_transicao_estado" FOR SELECT TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_paciente_transicao_estado_insert" ON public."paciente_transicao_estado";
CREATE POLICY "pol_paciente_transicao_estado_insert" ON public."paciente_transicao_estado" FOR INSERT TO anon, authenticated WITH CHECK (public.current_auth_id() IS NOT NULL);
DROP POLICY IF EXISTS "pol_paciente_transicao_estado_delete" ON public."paciente_transicao_estado";
CREATE POLICY "pol_paciente_transicao_estado_delete" ON public."paciente_transicao_estado" FOR DELETE TO anon, authenticated USING (public.current_auth_id() IS NOT NULL);

-- Politica para que agentes tecnicos leiam o proprio registro apos auth no Supabase
DROP POLICY IF EXISTS "pol_agentes_tecnicos_self_select" ON public."agentes_tecnicos";
CREATE POLICY "pol_agentes_tecnicos_self_select" ON public."agentes_tecnicos" FOR SELECT TO authenticated USING (auth_uid = auth.uid());

-- Politica adicional para o proprio usuario ler seu registro no primeiro login por auth_uid
DROP POLICY IF EXISTS "pol_users_self_auth_uid" ON public."users";
CREATE POLICY "pol_users_self_auth_uid" ON public."users" FOR SELECT TO authenticated USING (auth_uid = auth.uid());

-- Permissoes de acesso aos schemas/tabelas/sequences para PostgREST (RLS continua governando anon/authenticated)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
