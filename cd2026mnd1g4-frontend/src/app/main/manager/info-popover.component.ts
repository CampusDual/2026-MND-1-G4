import { Component, ElementRef, HostListener, Input } from '@angular/core';

/** Presenta una ayuda contextual accesible junto a un título o indicador. */
@Component({
  selector: 'app-info-popover',
  standalone: true,
  template: `
    <span class="info-popover"
      (mouseenter)="open()"
      (mouseleave)="close()"
      (focusout)="onFocusOut($event)">
      <button type="button" class="info-popover-trigger"
        [class.info-popover-trigger-small]="small"
        [attr.aria-label]="ariaLabel"
        [attr.aria-controls]="popoverId"
        [attr.aria-expanded]="isOpen"
        [attr.aria-describedby]="isOpen ? popoverId : null"
        (focus)="open()"
        (click)="open()">ⓘ</button>
      @if (isOpen) {
        <aside class="info-popover-content" [id]="popoverId" role="tooltip">
          <ng-content />
        </aside>
      }
    </span>
  `,
  styleUrl: './info-popover.component.scss'
})
export class InfoPopoverComponent {
  @Input({ required: true }) popoverId: string = '';
  @Input({ required: true }) ariaLabel: string = '';
  @Input() small: boolean = false;
  isOpen: boolean = false;

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  open(): void {
    this.isOpen = true;
  }

  close(returnFocus: boolean = false): void {
    this.isOpen = false;
    if (returnFocus) {
      this.elementRef.nativeElement.querySelector<HTMLButtonElement>('button')?.focus();
    }
  }

  onFocusOut(event: FocusEvent): void {
    const nextTarget: EventTarget | null = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !this.elementRef.nativeElement.contains(nextTarget)) {
      this.close();
    }
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    const target: EventTarget | null = event.target;
    if (target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void {
    if (this.isOpen) {
      this.close(true);
    }
  }
}
