import type { SiteIssue, SiteManagement } from '@mangotools/runtime';

export const openIssues = (site: SiteManagement | undefined): SiteIssue[] =>
  (site?.issues ?? []).filter((issue) => !issue.closedOn);

export function addIssue(site: SiteManagement, issue: SiteIssue): SiteManagement {
  if (!issue.description.trim() || site.issues?.some((i) => i.id === issue.id)) return site;
  const entry = { ...issue, description: issue.description.trim() };
  return { ...site, issues: [...(site.issues ?? []), entry] };
}

/** Closed only with the name of the person who looked at the repair. */
export function closeIssue(site: SiteManagement, id: string, by: string, on: string) {
  if (!by.trim()) return site;
  const issues = site.issues?.map((issue) =>
    issue.id === id && !issue.closedOn ? { ...issue, closedOn: on, closedBy: by.trim() } : issue,
  );
  return { ...site, issues };
}

/** Whose job the repair is. An empty choice takes it away again. */
export function setIssueTrade(site: SiteManagement, id: string, trade: string): SiteManagement {
  const issues = site.issues?.map((issue) => {
    if (issue.id !== id) return issue;
    const { trade: _, ...rest } = issue;
    return trade ? { ...rest, trade } : rest;
  });
  return { ...site, issues };
}
