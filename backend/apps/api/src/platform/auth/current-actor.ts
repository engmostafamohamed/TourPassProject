import type { LEVELS, Section } from '@tourpass/shared';

/** Who is making this request. Three kinds, and only one of them has permissions. */
export type ActorKind = 'staff' | 'customer' | 'agent' | 'anonymous';

/**
 * The signed-in staff member, as a guard needs them.
 *
 * `levels` is the prototype's grid for their role: a level per section. The guard compares it
 * against the level a permission needs; it never looks at the role's name, because a name in a
 * condition is policy scattered through the codebase (D37).
 */
export interface StaffActor {
  kind: 'staff';
  id: string;
  roleCode: string;
  levels: Readonly<Partial<Record<Section, (typeof LEVELS)[keyof typeof LEVELS]>>>;
}

export interface CustomerActor {
  kind: 'customer';
  id: string;
}

export interface AgentActor {
  kind: 'agent';
  id: string;
}

export interface AnonymousActor {
  kind: 'anonymous';
}

export type Actor = StaffActor | CustomerActor | AgentActor | AnonymousActor;

export const ANONYMOUS: AnonymousActor = { kind: 'anonymous' };

declare module 'express' {
  interface Request {
    /** Set by the session guard (TP-95). Anonymous until then, never undefined. */
    actor: Actor;
  }
}
