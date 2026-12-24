import type { ConstructionProject, ProjectStore } from '@mangotools/runtime';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';

export type PlannerSaveState = 'saved' | 'saving' | 'error' | 'unavailable';
type Update = (project: ConstructionProject) => ConstructionProject;
type Listener = (
  project: ConstructionProject | null,
  status: PlannerSaveState,
  error: string,
) => void;

export class PlannerSession {
  project: ConstructionProject | null = null;
  private committed: ConstructionProject | null = null;
  private queue: Promise<void> = Promise.resolve();
  private failure: Error | null = null;
  private generation = 0;
  constructor(
    readonly store: ProjectStore,
    private readonly listener: Listener,
  ) {}
  async open(id: string) {
    await this.queue;
    const project = await this.store.getProject(id);
    if (!project) throw new Error(t.noProjectFound);
    this.failure = null;
    this.committed = this.project = project;
    this.listener(project, 'saved', '');
  }
  /** Nothing is open any more, for example after the last project was deleted. */
  close() {
    this.failure = null;
    this.committed = this.project = null;
    this.listener(null, 'saved', '');
  }
  async install(
    project: ConstructionProject,
    drawings = new Map<string, ArrayBuffer>(),
    replace = false,
  ) {
    await this.flush();
    await this.store.restoreProject(project, drawings, replace);
    await this.open(project.id);
  }
  update(change: Update, drawings?: Map<string, ArrayBuffer>): Promise<void> {
    if (!this.project) return Promise.reject(new Error(t.createFirst));
    const generation = ++this.generation;
    const previous = this.project;
    this.project = change(previous);
    // Photos live in the model and in the site records, so a full disk can hit either.
    const modelEdit =
      previous.buildModel !== this.project.buildModel || previous.site !== this.project.site;
    this.listener(this.project, 'saving', '');
    const operation = this.queue.then(async () => {
      if (this.failure) throw this.failure;
      if (!this.committed) throw new Error(t.notLoaded);
      const saved = await this.commit(this.committed, change, drawings);
      this.committed = saved;
      if (generation === this.generation) {
        this.project = saved;
        this.listener(saved, 'saved', '');
      }
    });
    this.queue = operation.catch((error: unknown) => {
      // Keep the last committed step visible and allow retry with the same draft after quota failure.
      if (
        modelEdit &&
        generation === this.generation &&
        !this.failure &&
        error instanceof Error &&
        /quota|storage full|disk full/i.test(`${error.name} ${error.message}`)
      ) {
        this.project = this.committed;
        this.listener(this.project, 'error', '');
        return;
      }
      this.failure = error instanceof Error ? error : new Error(t.saveFailed);
      this.listener(this.project, 'error', this.failure.message);
    });
    return operation;
  }
  /**
   * When another tab saved first, the same change is made again on top of what it saved.
   * A drawing file is the exception: it would silently replace the other tab's file.
   */
  private async commit(
    base: ConstructionProject,
    change: Update,
    drawings?: Map<string, ArrayBuffer>,
    triesLeft = 3,
  ): Promise<ConstructionProject> {
    const next = { ...change(base), updatedAt: new Date().toISOString() };
    try {
      await this.store.saveProject(next, drawings);
    } catch (error) {
      const stale = error instanceof Error && /another tab/.test(error.message);
      const latest =
        stale && !drawings && triesLeft > 0 ? await this.store.getProject(base.id) : null;
      if (!latest) throw error;
      return this.commit(latest, change, drawings, triesLeft - 1);
    }
    const saved = await this.store.getProject(next.id);
    if (!saved) throw new Error(t.reopenFailed);
    return saved;
  }
  /** Shows what another tab saved meanwhile. Never runs over an unsaved change. */
  async catchUp() {
    await this.queue;
    if (this.failure || !this.committed || this.project !== this.committed) return;
    const latest = await this.store.getProject(this.committed.id);
    if (!latest || latest.version === this.committed?.version) return;
    if (this.project !== this.committed) return;
    this.committed = this.project = latest;
    this.listener(latest, 'saved', '');
  }
  async flush() {
    await this.queue;
    if (this.failure) throw this.failure;
  }
}
