import type { SiteIndex } from './types';

const globalForSiteStore = globalThis as unknown as {
  websiteAssistantSites?: Map<string, SiteIndex>;
};

const sites = globalForSiteStore.websiteAssistantSites ?? new Map<string, SiteIndex>();
globalForSiteStore.websiteAssistantSites = sites;

export function saveSite(site: SiteIndex): SiteIndex {
  sites.set(site.id, site);
  return site;
}

export function getSite(id: string): SiteIndex | undefined {
  return sites.get(id);
}

export function listSites(): SiteIndex[] {
  return Array.from(sites.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function deleteSite(id: string): boolean {
  return sites.delete(id);
}
