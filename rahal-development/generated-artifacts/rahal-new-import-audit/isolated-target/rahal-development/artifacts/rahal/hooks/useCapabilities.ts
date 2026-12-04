import { router } from 'expo-router';
import { useGarage } from '@/context/GarageContext';
import { capabilitiesFor, capabilityForRoute, type AccountCapability } from '@/lib/capabilities';

export function useCapabilities() {
  const { isSessionSignedIn } = useGarage();
  const capabilities = capabilitiesFor(isSessionSignedIn);
  const requireCapability = (capability: AccountCapability) => {
    if (capabilities[capability]) return true;
    router.push({ pathname: '/auth', params: { entry: 'guest' } });
    return false;
  };
  return { ...capabilities, requireCapability };
}

/** Gate before navigation so a denied route never mounts or consumes back history. */
export function useCapabilityRouter(): typeof router {
  const { requireCapability } = useCapabilities();
  return {
    ...router,
    push: (href, options) => {
      const path = typeof href === 'string' ? href : href.pathname;
      const capability = capabilityForRoute(path);
      if (capability && !requireCapability(capability)) return;
      router.push(href, options);
    },
  };
}