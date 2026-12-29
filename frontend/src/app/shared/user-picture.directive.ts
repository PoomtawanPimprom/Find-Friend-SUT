import { Directive, ElementRef, inject, Input, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PictureService } from '../service/picture/picture.service';

const NO_PICTURE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="#cfe5bc" d="M0 0h40v40H0z"/>'
  + '<g fill="#12382b"><circle cx="20" cy="15" r="7"/><path d="M6 40a14 14 0 0 1 28 0z"/></g></svg>');

/** Shows the profile picture of a user, loaded when the image comes into view. */
@Directive({
    selector: 'img[appUserPicture]',
    host: { '[src]': 'src', '(error)': 'src = noPicture' },
    standalone: false
})
export class UserPictureDirective implements OnDestroy {
  private pictures = inject(PictureService);
  private image: HTMLImageElement = inject(ElementRef).nativeElement;
  private observer?: IntersectionObserver;
  private loading?: Subscription;

  readonly noPicture = NO_PICTURE;
  src = NO_PICTURE;

  @Input({ required: true }) set appUserPicture(userId: string) {
    this.ngOnDestroy();
    this.src = NO_PICTURE;
    if (typeof IntersectionObserver === 'undefined') return; // On the server
    this.observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      this.observer?.disconnect();
      this.loading = this.pictures.get(userId).subscribe(picture => this.src = picture || NO_PICTURE);
    }, { rootMargin: '200px' });
    this.observer.observe(this.image);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.loading?.unsubscribe();
  }
}
