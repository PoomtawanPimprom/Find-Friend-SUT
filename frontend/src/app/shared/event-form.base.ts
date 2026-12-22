import { Directive, inject, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { CustomValidators } from '../customs/customValidators';
import { FORBIDDEN_WORDS } from '../customs/forbiddenWords';
import { handleFileChange } from '../customs/imageUtils';
import { Event } from '../interfaces/event.model';
import { EventService } from '../service/event/event.service';
import { SessionService } from '../service/session/session.service';
import { AlertState } from './alert-state';

const SAMPLE_IMAGES = [
  'https://elearning2.sut.ac.th/pluginfile.php/1/theme_suranaree/night_mainbgimg/1722512027/night_bg_sut_lg.jpg',
  'https://elearning2.sut.ac.th/pluginfile.php/1/theme_suranaree/mainbgimg/1722512027/E_learing%20art_completed.jpg'
];
const SLIDE_INTERVAL_MS = 2000;
const FADE_OUT_MS = 600;

/** Form, sample-image slideshow and saving shared by the "create event" and "edit event" pages. */
@Directive()
export abstract class EventFormBase implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  protected router = inject(Router);
  protected eventService = inject(EventService);

  readonly alert = new AlertState();
  readonly eventForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, CustomValidators.forbiddenWords(FORBIDDEN_WORDS)]],
    location: ['', [Validators.required, CustomValidators.maxLength(50)]],
    date_time: ['', [Validators.required, CustomValidators.notPastDate]],
    description: ['', [Validators.required, CustomValidators.forbiddenWords(FORBIDDEN_WORDS), CustomValidators.maxLength(200)]],
    image: ['', [CustomValidators.imageFile]]
  });
  protected imageBase64: string = '';
  private creator: string = inject(SessionService).userObjectId || '';

  currentImage: string = SAMPLE_IMAGES[0];
  imageOpacity: number = 1;
  private slideTimer?: ReturnType<typeof setInterval>;
  private fadeTimer?: ReturnType<typeof setTimeout>;

  abstract onSubmit(): void;

  ngOnInit(): void {
    this.startImageSlideshow();
  }

  ngOnDestroy(): void {
    clearInterval(this.slideTimer);
    clearTimeout(this.fadeTimer);
  }

  onFileChange(event: any): void {
    handleFileChange(event, (base64: string) => {
      this.imageBase64 = base64;
    });
  }

  onBackToMyEvent(): void {
    this.router.navigate(['/event/myevent']);
  }

  /** Builds the request body from the form. */
  protected buildEvent(_id: string, eventId: string): Event {
    const { name, location, date_time, description } = this.eventForm.value;
    return {
      _id,
      eventId,
      name,
      location,
      date_time,
      description,
      image: this.imageBase64,
      creator: this.creator
    };
  }

  /** Sends the request, then confirms and returns to "my events". */
  protected save(request: Observable<unknown>, successMessage: string, errorLog: string): void {
    request.subscribe({
      next: () => this.alert.flash(successMessage, () => this.onBackToMyEvent()),
      error: (error) => console.error(errorLog, error)
    });
  }

  private startImageSlideshow(): void {
    let currentIndex = 0;
    this.slideTimer = setInterval(() => {
      this.imageOpacity = 0;
      this.fadeTimer = setTimeout(() => {
        currentIndex = (currentIndex + 1) % SAMPLE_IMAGES.length;
        this.currentImage = SAMPLE_IMAGES[currentIndex];
        this.imageOpacity = 1;
      }, FADE_OUT_MS);
    }, SLIDE_INTERVAL_MS);
  }
}
