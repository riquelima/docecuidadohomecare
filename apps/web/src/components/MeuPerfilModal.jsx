
import React, { useState, useEffect } from 'react';
// Fase 9 — a última peça legada desta tela saiu. O `Dialog` era o que a
// Wave 1 registrou como pendente ("a família Overlay é da Fase 9"), e agora
// ele existe: a tela passa a ser inteiramente do Design System.
import { Button, Dialog, Field, Input } from '@/design-system';
import { UserCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { ROLES } from '@/lib/roles';
import { formatNome, formatTelefone, formatCPF } from '@/lib/inputFormatters';
// A0.3: DAL — acesso via service
import * as usuariosSvc from '@/services/usuariosService';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

/**
 * MeuPerfilModal — "Meus Dados": aberto ao clicar no bloco do usuário no
 * Header. Mostra e permite editar os campos obrigatórios de cadastro
 * (TASK-USR-001: Nome completo, CPF, Cargo, Celular, E-mail) do PRÓPRIO
 * usuário logado.
 *
 * Escopo intencionalmente restrito: não expõe nem permite alterar o Perfil
 * de Acesso (role) — isso continua sendo função exclusiva de administração
 * em Usuários do Sistema (UsuariosPage), para não abrir brecha de um usuário
 * elevar o próprio nível de permissão a partir do Header.
 */
const MeuPerfilModal = ({ isOpen, onClose }) => {
  const { currentUser, refreshCurrentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', cpf: '', cargo: '', celular: '' });

  useEffect(() => {
    if (isOpen && currentUser) {
      setFormData({
        name: currentUser.name || '',
        email: currentUser.email || '',
        cpf: currentUser.cpf || '',
        cargo: currentUser.cargo || '',
        celular: currentUser.celular || '',
      });
    }
  }, [isOpen, currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const FORMATTERS = { name: formatNome, cpf: formatCPF, celular: formatTelefone };
    const formatter = FORMATTERS[name];
    setFormData(prev => ({ ...prev, [name]: formatter ? formatter(value) : value }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.cpf.trim() || !formData.cargo.trim() || !formData.celular.trim()) {
      toast.error('Nome completo, CPF, Cargo e Celular são obrigatórios.'); return;
    }
    setLoading(true);
    try {
      // E-mail não é editável aqui: trocar o e-mail de login tem implicações
      // de autenticação (confirmação, tokenKey) — segue restrito à tela de
      // administração de Usuários.
      await usuariosSvc.atualizar(currentUser.id, {
        name: formData.name, cpf: formData.cpf, cargo: formData.cargo, celular: formData.celular,
      });
      await refreshCurrentUser();
      toast.success('Seus dados foram atualizados!');
      onClose();
    } catch (e) {
      toast.error(getPbErrorMessage(e, 'Erro ao salvar seus dados.'));
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(aberto) => { if (!aberto) onClose?.(); }}>
      <Dialog.Content size="sm">
        <Dialog.Header>
          <Dialog.Title>
            <span className="flex items-center gap-2">
              <UserCircle2 className="h-5 w-5 text-primary" /> Meus Dados
            </span>
          </Dialog.Title>
          <Dialog.Description>
            {ROLES[currentUser?.role] || 'Usuário'} — visualize e atualize suas informações cadastrais.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Body className="space-y-4">
          <Field label="Nome Completo" required>
            <Input name="name" value={formData.name} onChange={handleChange} placeholder="Ex.: Maria Aparecida Souza" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="CPF" required>
              <Input name="cpf" value={formData.cpf} onChange={handleChange} placeholder="000.000.000-00" maxLength={14} />
            </Field>
            <Field label="Celular" required>
              <Input name="celular" value={formData.celular} onChange={handleChange} placeholder="(11) 91234-5678" maxLength={16} />
            </Field>
          </div>
          <Field label="Cargo" required>
            <Input name="cargo" value={formData.cargo} onChange={handleChange} placeholder="Ex.: Coordenadora, Enfermeira, Técnica de Enfermagem" />
          </Field>
          <Field label="E-mail">
            {/* O motivo do desabilitado deixa de ser `title` (que leitor de
                tela não anuncia) e passa a ser texto associado. */}
            <Input
              type="email"
              value={formData.email}
              disabled
              disabledReason="Alteração de e-mail é feita pelo administrador em Usuários do Sistema."
            />
          </Field>
        </Dialog.Body>
        <Dialog.Footer>
          {/* `outline` é explícito, não o default do Button (`secondary`):
              é o que o legado usava e o que ACTION_BAR_STANDARD.md define
              para a ação secundária. Herdar o default mudaria o botão. */}
          <Dialog.Close>
            <Button variant="outline" disabled={loading}>Fechar</Button>
          </Dialog.Close>
          <Button variant="primary" onClick={handleSubmit} loading={loading} loadingLabel="Salvando">
            Salvar alterações
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
};

export default MeuPerfilModal;
