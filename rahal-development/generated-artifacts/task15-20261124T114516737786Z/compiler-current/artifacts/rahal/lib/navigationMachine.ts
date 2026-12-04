import type { LocationSample, NavigationSession, Place, Route } from './mapDomain.ts';

export type NavigationEvent =
  | { type: 'routeReady'; route: Route; generation: number }
  | { type: 'start' }
  | { type: 'location'; sample: LocationSample }
  | { type: 'arrive' }
  | { type: 'cancel' }
  | { type: 'rerouteRequested' };

export type InvalidTransitionReason =
  | 'route-required' | 'already-started' | 'not-navigating' | 'already-arrived'
  | 'cancelled' | 'stale-reroute-generation';

export type TransitionResult = {
  session: NavigationSession;
  accepted: boolean;
  reason?: InvalidTransitionReason;
};

export function createNavigationSession(id: string, origin: NavigationSession['origin'], destination: Place, travelMode: NavigationSession['travelMode']): NavigationSession {
  return { id, origin, destination, travelMode, route: null, status: 'preview', rerouteGeneration: 0 };
}

export function transitionNavigation(session: NavigationSession, event: NavigationEvent): TransitionResult {
  const invalid = (reason: InvalidTransitionReason): TransitionResult => ({ session, accepted: false, reason });
  if (session.status === 'cancelled') return invalid('cancelled');
  if (event.type === 'routeReady') {
    if (event.generation !== session.rerouteGeneration) return invalid('stale-reroute-generation');
    return { accepted: true, session: { ...session, route: event.route } };
  }
  if (event.type === 'rerouteRequested') {
    if (session.status !== 'navigating') return invalid('not-navigating');
    return { accepted: true, session: { ...session, route: null, rerouteGeneration: session.rerouteGeneration + 1 } };
  }
  if (event.type === 'start') {
    if (!session.route) return invalid('route-required');
    if (session.status !== 'preview') return invalid(session.status === 'arrived' ? 'already-arrived' : 'already-started');
    return { accepted: true, session: { ...session, status: 'navigating' } };
  }
  if (event.type === 'location') {
    if (session.status !== 'navigating') return invalid('not-navigating');
    return { accepted: true, session };
  }
  if (event.type === 'arrive') {
    if (session.status !== 'navigating') return invalid(session.status === 'arrived' ? 'already-arrived' : 'not-navigating');
    return { accepted: true, session: { ...session, status: 'arrived' } };
  }
  if (event.type === 'cancel') {
    if (session.status === 'arrived') return invalid('already-arrived');
    return { accepted: true, session: { ...session, status: 'cancelled' } };
  }
  return invalid('not-navigating');
}

export function isCurrentRerouteGeneration(session: NavigationSession, generation: number): boolean {
  return session.rerouteGeneration === generation;
}