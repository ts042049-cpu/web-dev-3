import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import ThreeTabTransition from '../components/three/ThreeTabTransition';

const TabTransitionContext = createContext(null);

export const TabTransitionProvider = ({ children }) => {
  const location = useLocation();
  const [burstCount, setBurstCount] = useState(0);
  const firstMountRef = useRef(true);

  const triggerTabTransition = useCallback(() => {
    setBurstCount((c) => c + 1);
  }, []);

  // Automatically trigger the Three.js champagne particle sweep when navigating between routes
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setBurstCount((c) => c + 1);
  }, [location.pathname, location.hash]);

  return (
    <TabTransitionContext.Provider value={{ triggerTabTransition, burstCount }}>
      <ThreeTabTransition burstTrigger={burstCount} />
      {children}
    </TabTransitionContext.Provider>
  );
};

export const useTabTransition = () => {
  const ctx = useContext(TabTransitionContext);
  if (!ctx) {
    return { triggerTabTransition: () => {}, burstCount: 0 };
  }
  return ctx;
};
