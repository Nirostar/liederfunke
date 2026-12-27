export interface SessionLinks {
  readonly invitation: string;
  readonly lead: string;
  /** Whether other phones can open the links. */
  readonly reachable: boolean;
}

export function sessionLinks(session: string, appAddress: string): SessionLinks {
  const invitation = new URL(`?session=${session}`, appAddress);
  return {
    invitation: invitation.href,
    lead: `${invitation.href}&leader=true`,
    reachable: !/^(localhost|.*\.localhost|127\..*|\[::1\])$/.test(invitation.hostname),
  };
}
