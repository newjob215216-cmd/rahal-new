/** Frozen declaration adapter, not an arbitrary SQL parser or observed input.
 * Generated-expression predicates are not column constraints. Full table SQL
 * comparison remains mandatory for CHECKs, expression text and FK timing.
 */
export function catalogColumnAttributes(declaration: string, cid: number):
  [number, string, string, number, null, number, number] {
  const prefix = declaration.split(' GENERATED ALWAYS')[0];
  const [name, type] = prefix.split(' ');
  const pk = prefix.includes('PRIMARY KEY') ? 1 : 0;
  // All retained tables are STRICT rowid tables. Text PKs are implicitly
  // NOT NULL; INTEGER PRIMARY KEY aliases rowid and reports notnull=0.
  return [cid, name, type, prefix.includes('NOT NULL') || (pk === 1 && type !== 'INTEGER') ? 1 : 0,
    null, pk, declaration.includes('GENERATED ALWAYS') ? 3 : 0];
}
