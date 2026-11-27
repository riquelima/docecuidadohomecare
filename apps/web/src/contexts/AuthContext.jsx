
import React, { createContext, useContext, useState, useEffect } from 'react';
import pb from '@/lib/pocketbaseClient';
import { realtimeFoundation } from '@/lib/realtimeFoundation';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);

  // Busca o registro completo do usuário (com role) pelo ID
  const fetchFullUser = async (id) => {
    try {
      const record = await pb.collection('users').getOne(id, { $autoCancel: false });
      return record;
    } catch (e) {
      return null;
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        await pb.collection('users').authRefresh({ $autoCancel: false });
      } catch (e) {
        pb.authStore.clear();
        setCurrentUser(null);
        setInitialLoading(false);
        return;
      }
      if (pb.authStore.isValid && pb.authStore.model?.id) {
        const full = await fetchFullUser(pb.authStore.model.id);
        if (!full) {
          pb.authStore.clear();
          setCurrentUser(null);
          setInitialLoading(false);
          return;
        }
        setCurrentUser(full);
      }
      setInitialLoading(false);
    };
    init();
  }, []);

  const login = async (email, password) => {
    const authData = await pb.collection('users').authWithPassword(email, password, { $autoCancel: false });
    // Busca o registro completo para garantir que o role está carregado
    const full = await fetchFullUser(authData.record.id);
    setCurrentUser(full || authData.record);
    return authData;
  };

  const logout = () => {
    // FASE 4 — REALTIME FOUNDATION (Night Shift, 26/08/2026): logout NUNCA
    // pode deixar subscrições Realtime do usuário anterior ativas (diretiva
    // #6/#10) — cleanupForLogout() desfaz todas e reseta o estado de
    // conexão. Fire-and-forget (mesmo idioma dos outros `.catch(() => {})`
    // deste arquivo/App.jsx): não muda a assinatura síncrona de logout()
    // usada pelo resto da aplicação, e uma falha de rede na limpeza nunca
    // deve bloquear o logout em si.
    realtimeFoundation.cleanupForLogout().catch(() => {});
    pb.authStore.clear();
    setCurrentUser(null);
  };

  // Recarrega o registro do usuário logado (ex.: após editar "Meus Dados" no
  // Header) — sem isso, o Header continuaria mostrando nome/dados antigos
  // até um novo login.
  const refreshCurrentUser = async () => {
    if (!currentUser?.id) return;
    const full = await fetchFullUser(currentUser.id);
    if (full) setCurrentUser(full);
  };

  // SEGURANÇA: princípio do menor privilégio.
  // Se o usuário não tiver role definido, aplica 'visualizacao' (acesso mínimo)
  // em vez de 'admin'. Impede que conta sem role receba acesso irrestrito.
  const role = currentUser?.role || 'visualizacao';

  const value = {
    currentUser,
    login,
    logout,
    refreshCurrentUser,
    isAuthenticated: !!currentUser,
    role,
  };

  if (initialLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
