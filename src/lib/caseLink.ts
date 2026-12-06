/** A link to one open case (owner, 2026-12-05): `#/recurrence/<id>` or `#/incident/<id>`. The hash is read once on load and rewritten when a case opens or closes; access is still decided by the database, never by the link. */
export type CaseRef = { kind: 'recurrence' | 'incident'; id: string }

export const parseCaseLink = (hash: string): CaseRef | null => {
  const m = /^#\/(recurrence|incident)\/([\w-]+)$/.exec(hash)
  return m ? { kind: m[1] as CaseRef['kind'], id: m[2] } : null
}

export const caseLink = (c: CaseRef | null) => (c ? `#/${c.kind}/${c.id}` : '')
