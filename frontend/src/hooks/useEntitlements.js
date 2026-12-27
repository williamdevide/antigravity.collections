import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Escuta em tempo real o entitlement de assinatura do usuário autenticado.
 * Em modo offline, visitante ou erro de leitura, retorna { entitlement: null, loading: false }.
 */
export function useEntitlements(userId) {
  const canListen = Boolean(db && userId && userId !== 'guest');
  const [state, setState] = useState(() => ({
    entitlement: null,
    loading: canListen,
    userId: canListen ? userId : null
  }));

  useEffect(() => {
    if (!canListen) return undefined;

    let active = true;
    let unsubscribe = () => {};

    try {
      const ref = doc(db, 'users', userId, 'entitlements', 'subscription');
      unsubscribe = onSnapshot(
        ref,
        (snap) => {
          if (!active) return;
          setState({
            entitlement: snap.exists() ? { id: snap.id, ...snap.data() } : null,
            loading: false,
            userId
          });
        },
        () => {
          if (!active) return;
          setState({ entitlement: null, loading: false, userId });
        }
      );
    } catch {
      setState({ entitlement: null, loading: false, userId });
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, [canListen, userId]);

  if (!canListen) {
    return { entitlement: null, loading: false };
  }

  if (state.userId !== userId) {
    return { entitlement: null, loading: true };
  }

  return {
    entitlement: state.entitlement,
    loading: state.loading
  };
}
