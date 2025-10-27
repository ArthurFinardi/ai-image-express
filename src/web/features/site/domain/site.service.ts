import type { SiteContent } from "./entities/site.entity.ts";
import type { ISiteRepository } from "./site.repository.ts";

export class SiteService {
  constructor(private readonly repo: ISiteRepository) {}

  getContent(): Promise<SiteContent> {
    return this.repo.getContent();
  }
}
