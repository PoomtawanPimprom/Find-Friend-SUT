import { afterNextRender, Directive, ElementRef, inject, Injector, Input } from '@angular/core';

/** Scrolls the week strip sideways to its day when the day gets selected. On a phone only two days fit. */
@Directive({
    selector: '[appKeepInView]',
    standalone: false
})
export class KeepInViewDirective {
  private element: HTMLElement = inject(ElementRef).nativeElement;
  private injector = inject(Injector);

  @Input('appKeepInView') set selected(selected: boolean) {
    if (selected) afterNextRender(() => this.scroll(), { injector: this.injector });
  }

  private scroll(): void {
    const strip = this.element.closest('.campus-week');
    if (!strip) return;
    const outer = strip.getBoundingClientRect();
    const inner = this.element.getBoundingClientRect();
    if (inner.left < outer.left || inner.right > outer.right) {
      strip.scrollLeft += inner.left - outer.left;
    }
  }
}
