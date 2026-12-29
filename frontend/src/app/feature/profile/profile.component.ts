import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MapHighlight } from '../../components/campus-picture/campus-picture.component';
import { CustomValidators } from '../../customs/customValidators';
import { PROFILE_FORBIDDEN_WORDS } from '../../customs/forbiddenWords';
import { handleFileChange, UNREADABLE_IMAGE } from '../../customs/imageUtils';
import { CampusService } from '../../service/campus/campus.service';
import { PictureService } from '../../service/picture/picture.service';
import { ProfileService } from '../../service/profile/profile.service';
import { SessionService } from '../../service/session/session.service';
import { ALL_INSTITUTES, INSTITUTE_MENU } from '../../shared/institutes';
import { PlannedEvent } from '../../shared/plan';
import { contactLinks, studyText } from '../../shared/profile-text';

// It is never shown large, and everyone who sees the user downloads it
const PICTURE_SIZE = { maxWidth: 320, maxHeight: 320 };
const ERROR_MESSAGES: Record<string, Record<string, string>> = {
  name: {
    required: 'ใส่ชื่อเล่นก่อน',
    forbiddenWords: 'ชื่อเล่นมีคำที่ใช้ไม่ได้ ลองเปลี่ยนคำ',
    maxLength: 'ชื่อเล่นยาวได้ไม่เกิน 10 ตัวอักษร'
  },
  age: {
    min: 'ใส่อายุเป็นตัวเลข 3 ถึง 100',
    max: 'ใส่อายุเป็นตัวเลข 3 ถึง 100',
    pattern: 'ใส่อายุเป็นตัวเลข 3 ถึง 100'
  },
  major: { required: 'ใส่สาขาวิชา หรือใส่ - ถ้ายังไม่มี' },
  interest: { forbiddenWords: 'สิ่งที่สนใจมีคำที่ใช้ไม่ได้ ลองเปลี่ยนคำ' },
  email: { required: 'ใส่อีเมลแบบ name@example.com', email: 'ใส่อีเมลแบบ name@example.com' },
};

/** The user's own profile beside what other people see of it. */
@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
    styleUrl: './profile.component.css',
    standalone: false
})
export class ProfileComponent implements OnInit {
  private campusService = inject(CampusService);
  private pictureService = inject(PictureService);
  private profileService = inject(ProfileService);
  private userId = inject(SessionService).userObjectId || '';

  readonly unreadableImage = UNREADABLE_IMAGE;
  readonly institutes = INSTITUTE_MENU.map(({ name }) => name).filter(name => name !== ALL_INSTITUTES);
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, CustomValidators.forbiddenWords(PROFILE_FORBIDDEN_WORDS), CustomValidators.maxLength(10)]],
    age: ['', [Validators.min(3), Validators.max(100), Validators.pattern('^\\d+$')]],
    institute: '',
    major: ['', Validators.required],
    interest: ['', CustomValidators.forbiddenWords(PROFILE_FORBIDDEN_WORDS)],
    email: ['', [Validators.required, Validators.email]],
    facebook: '',
    instagram: '',
    tiktok: ''
  });

  state: 'loading' | 'ready' | 'failed' = 'loading';
  image = '';
  imageFailed = false;
  submitted = false;
  saving = false;
  /** Result of the last save, until something is changed. */
  result?: 'saved' | 'failed' | 'emailTaken';

  plans: PlannedEvent[] = [];
  plansFailed = false;
  highlights: MapHighlight[] = [];

  ngOnInit(): void {
    this.form.valueChanges.subscribe(() => this.result = undefined);
    this.load();
    this.loadPlans();
  }

  load(): void {
    this.state = 'loading';
    this.profileService.getUserByObjectId(this.userId).subscribe({
      next: (user) => {
        // Fields that were never filled in are missing
        this.form.setValue({
          name: user.name ?? '',
          age: user.age ? String(user.age) : '',
          institute: user.institute ?? '',
          major: user.major ?? '',
          interest: user.interest ?? '',
          email: user.email ?? '',
          facebook: user.facebook ?? '',
          instagram: user.instagram ?? '',
          tiktok: user.tiktok ?? ''
        });
        this.image = user.image;
        this.state = 'ready';
      },
      error: (error) => {
        console.error('Error fetching profile:', error);
        this.state = 'failed';
      }
    });
  }

  /** Only for the preview, so the profile can be edited without them. */
  private loadPlans(): void {
    this.campusService.loadMyPlans().subscribe({
      next: (plans) => {
        this.plans = plans;
        this.highlights = plans.flatMap(({ place, day }) => place ? [{ place, color: day.color }] : []);
      },
      error: (error) => {
        console.error('Error fetching plans:', error);
        this.plansFailed = true;
      }
    });
  }

  get study(): string {
    return studyText(this.form.getRawValue());
  }

  get links(): { label: string; url: string }[] {
    return contactLinks(this.form.getRawValue());
  }

  errorOf(field: keyof typeof ERROR_MESSAGES): string {
    const error = this.submitted && Object.keys(this.form.get(field)?.errors ?? {})[0];
    return error ? ERROR_MESSAGES[field][error] : '';
  }

  onFileChange(event: any): void {
    this.imageFailed = false;
    handleFileChange(event, image => {
      this.image = image;
      this.result = undefined;
    }, () => {
      this.imageFailed = true;
      // Otherwise the name of the file stays beside the button, as if it was going to be saved
      event.target.value = '';
    }, PICTURE_SIZE);
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.saving) return;

    const values = this.form.getRawValue();
    this.saving = true;
    this.profileService.updateUserByObjectId(this.userId, {
      user: { ...values, name: values.name.trim(), age: values.age ? Number(values.age) : null, image: this.image }
    }).subscribe({
      next: () => {
        this.saving = false;
        this.result = 'saved';
        this.pictureService.set(this.userId, this.image);
      },
      error: (error) => {
        console.error('Error saving profile:', error);
        this.saving = false;
        this.result = error.status === 409 ? 'emailTaken' : 'failed';
      }
    });
  }
}
