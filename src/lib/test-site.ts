/**
 * The test version of the site.
 *
 * Every branch other than main is built by Vercel as a Preview, on its own
 * *.vercel.app address. That copy is for trying new sections before they go
 * live, so it must never change anything the live site uses:
 *   - the database can be read but not written (see lib/db/client.ts)
 *   - no email is sent (see lib/mail.ts)
 *   - the dashboard is closed (see proxy.ts and api/admin/login)
 *
 * On the live site (VERCEL_ENV=production) and in local development this is
 * false and nothing here has any effect.
 */
export const IS_TEST_SITE = process.env.VERCEL_ENV === "preview";

const WRITE_SQL =
  /\b(insert\s+into|update\s+\S+\s+set|delete\s+from|merge\s+into|truncate|drop\s|alter\s|create\s|grant\s|revoke\s|copy\s|call\s|do\s+\$)/i;

/** True for any statement that could change the database. */
export function isWriteSql(text: string): boolean {
  return WRITE_SQL.test(text);
}
