/** Where a delivery page was opened from. A dashboard row adds `from=dashboard`
 *  to its link (DESIGN.md §4.4.4); the URL rather than history state carries
 *  it, so a refresh still knows. */
export function cameFromDashboard(search: URLSearchParams): boolean {
  return search.get("from") === "dashboard";
}

export type Destination = "/deliveries" | "/dashboard";

/**
 * Which of the rail's two destinations a URL belongs to. A delivery page
 * opened from the dashboard belongs to the dashboard: the manager is still
 * triaging, and its back link already says "חזרה ללוח הבקרה" — the rail must
 * not light "המשלוחים שלי" beside that.
 */
export function currentDestination(pathname: string, search: URLSearchParams): Destination | null {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) return "/dashboard";
  if (pathname === "/deliveries" || pathname.startsWith("/deliveries/")) {
    const isDeliveryPage = /^\/deliveries\/[^/]+$/.test(pathname) && pathname !== "/deliveries/new";
    return isDeliveryPage && cameFromDashboard(search) ? "/dashboard" : "/deliveries";
  }
  return null;
}
