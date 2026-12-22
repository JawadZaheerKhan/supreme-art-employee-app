// Stands in for the "pg" package in browser bundles (see next.config.ts).
// Some client components import helpers from lib/procurement, lib/capa and
// lib/fleet, which also import lib/db, and pg needs Node modules a browser
// doesn't have. Nothing in the browser may actually use the database.
export class Pool {
  constructor() { throw new Error("The database can't be used from the browser"); }
}
const pg = { Pool, Client: Pool, types: { builtins: {}, getTypeParser: () => (v: unknown) => v } };
export default pg;
