
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { podeAcessar } from '@/lib/roles';
import { ShieldOff } from 'lucide-react';

const RoleGuard = ({ path, children }) => {
  const { role } = useAuth();

  if (!podeAcessar(role, path)) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
        <div className="rounded-full bg-muted p-4">
          <ShieldOff className="h-8 w-8 text-muted-foreground" />
        </div>
        <div>
          <p className="font-semibold text-foreground">Acesso restrito</p>
          <p className="text-sm text-muted-foreground mt-1">
            Seu perfil (<span className="font-medium capitalize">{role}</span>) não tem permissão para acessar esta seção.
          </p>
        </div>
      </div>
    );
  }

  return children;
};

export default RoleGuard;
