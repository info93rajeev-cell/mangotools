/**
 * The phone's back button for the whole planner, in one place.
 *
 * Every open window, form or wizard step is a layer. Back closes the top layer, then goes to the
 * tab before, and only then leaves the page. Each layer and each earlier tab has one entry in the
 * browser history, made while the person is tapping, because browsers skip entries made later.
 */

export interface BackSnapshot {
  /** How many of our entries lie under this one. */
  cpBack: number;
  tabs: string[];
  tab: string;
  project: string;
}

export interface HistoryHost {
  read: () => unknown;
  push: (state: BackSnapshot) => void;
  replace: (state: BackSnapshot) => void;
  go: (steps: number) => void;
  later: (run: () => void) => void;
}

/** One open window or form. */
export interface BackLayer {
  close: () => void;
}

const MAX_TABS = 12;

function readSnapshot(state: unknown): BackSnapshot | null {
  const saved = state as Partial<BackSnapshot> | null;
  const valid =
    typeof saved?.cpBack === 'number' && Array.isArray(saved.tabs) && typeof saved.tab === 'string';
  return valid ? (saved as BackSnapshot) : null;
}

export class BackStack {
  private tabs: string[] = [];
  private tab = '';
  private project = '';
  private layers: BackLayer[] = [];
  /** Our entries under the page as the browser has it now. */
  private at: number;
  /** We asked the browser to step back ourselves, so its next event is not the person's. */
  private moving = false;
  private waiting = false;
  onTab: (tab: string) => void = () => {};

  constructor(private readonly host: HistoryHost) {
    this.at = readSnapshot(host.read())?.cpBack ?? 0;
  }

  /** After a reload: the tab that was open in this project, with the tabs before it. */
  restore(project: string): string | null {
    const saved = readSnapshot(this.host.read());
    if (!saved || saved.project !== project) return null;
    this.project = project;
    this.tabs = saved.tabs.slice(-MAX_TABS);
    this.tab = saved.tab;
    this.plan();
    return saved.tab;
  }

  /** Another project or another view: the tabs before it belong to something else. */
  reset(tab: string, project = this.project) {
    this.tabs = [];
    this.tab = tab;
    this.project = project;
    this.plan();
  }

  openTab(tab: string) {
    if (tab === this.tab) return;
    this.tabs = [...this.tabs, this.tab].slice(-MAX_TABS);
    this.tab = tab;
    this.plan();
  }

  add(layer: BackLayer) {
    this.layers.push(layer);
    this.plan();
  }

  has(layer: BackLayer): boolean {
    return this.layers.includes(layer);
  }

  remove(layer: BackLayer) {
    if (!this.has(layer)) return;
    this.layers = this.layers.filter((item) => item !== layer);
    this.plan();
  }

  /** The browser moved to one of its entries. */
  popped(state: unknown) {
    const to = readSnapshot(state)?.cpBack ?? 0;
    const steps = this.at - to;
    this.at = to;
    if (this.moving) this.moving = false;
    else for (let i = 0; i < steps; i += 1) this.goBackOnce();
    this.plan();
  }

  private goBackOnce() {
    const layer = this.layers.pop();
    if (layer) return layer.close();
    const tab = this.tabs.pop();
    if (tab === undefined) return;
    this.tab = tab;
    this.onTab(tab);
  }

  /** Waits for the page to settle: one tap can close a sheet and open a tab. */
  private plan() {
    if (this.waiting) return;
    this.waiting = true;
    this.host.later(() => {
      this.waiting = false;
      this.sync();
    });
  }

  private sync() {
    if (this.moving) return;
    const wanted = this.tabs.length + this.layers.length;
    if (this.at > wanted) {
      this.moving = true;
      return this.host.go(wanted - this.at);
    }
    const shot = () => ({ cpBack: this.at, tabs: this.tabs, tab: this.tab, project: this.project });
    while (this.at < wanted) {
      this.at += 1;
      this.host.push(shot());
    }
    this.host.replace(shot());
  }
}

function browserHost(): HistoryHost {
  const own = (state: BackSnapshot) => ({ ...(window.history.state ?? {}), ...state });
  return {
    read: () => window.history.state,
    push: (state) => window.history.pushState(own(state), ''),
    replace: (state) => window.history.replaceState(own(state), ''),
    go: (steps) => window.history.go(steps),
    later: (run) => void window.setTimeout(run, 0),
  };
}

let shared: BackStack | null = null;

/** The one stack of this page. */
export function backStack(): BackStack {
  shared ??= new BackStack(browserHost());
  return shared;
}
