import { Directive, inject, OnDestroy, Service, signal, TemplateRef } from '@angular/core';

@Service()
export class ToolsOfOpenPage {
  readonly template = signal<TemplateRef<unknown> | null>(null);
}

/** Shows its template in the bar at the top while the page is open. */
@Directive({ selector: 'ng-template[appTopBarTools]' })
export class TopBarTools implements OnDestroy {
  private readonly shown = inject(ToolsOfOpenPage).template;
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef);

  constructor() {
    this.shown.set(this.template);
  }

  ngOnDestroy(): void {
    this.shown.update((shown) => (shown === this.template ? null : shown));
  }
}
