import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CustomValidators } from '../../customs/customValidators';
import { PROFILE_FORBIDDEN_WORDS } from '../../customs/forbiddenWords';
import { handleFileChange } from '../../customs/imageUtils';
import { userInterface } from '../../interfaces/user.model';
import { ProfileService } from '../../service/profile/profile.service';
import { SessionService } from '../../service/session/session.service';

@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
    styleUrl: './profile.component.css',
    standalone: false
})
export class ProfileComponent implements OnInit {
  private currentUserId: string = this.session.userObjectId || '';
  user!: userInterface;
  profileForm: FormGroup;
  isDisabled: boolean = true;
  showDropImage: boolean = false;

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private session: SessionService,
  ) {
    this.profileForm = this.fb.group({
      username: [''],
      name: ['', [Validators.required, CustomValidators.forbiddenWords(PROFILE_FORBIDDEN_WORDS), CustomValidators.maxLength(10)]],
      email: ['', [Validators.required, Validators.email]],
      institute: [''],
      major: ['', [Validators.required]],
      age: ['', [Validators.min(3), Validators.max(100), Validators.pattern('^\\d+$')]],
      interest: ['', [CustomValidators.forbiddenWords(PROFILE_FORBIDDEN_WORDS)]],
      facebook: [''],
      instagram: [''],
      tiktok: [''],
      image: [''],
    });
    this.profileForm.disable(); // Read-only until "edit" is clicked
  }

  ngOnInit(): void {
    this.fetchUserData();
  }

  get name() {
    return this.profileForm.get('name');
  }

  get email() {
    return this.profileForm.get('email');
  }

  get major() {
    return this.profileForm.get('major');
  }

  get age() {
    return this.profileForm.get('age');
  }

  get interest() {
    return this.profileForm.get('interest');
  }

  onClickUpdateUser(_id: string): void {
    if (this.isDisabled) return;

    this.profileService.updateUserByObjectId(_id, { user: this.profileForm.value })
      .subscribe(() => this.fetchUserData());
    this.toggleFields();
    this.profileForm.reset();
    this.showDropImage = false;
  }

  onFileChange(event: any): void {
    handleFileChange(event, (image: string) => this.profileForm.patchValue({ image }));
  }

  toggleFields(): void {
    this.showDropImage = !this.showDropImage;
    if (this.isDisabled) {
      this.profileForm.enable();
    } else {
      this.profileForm.disable();
    }
    this.isDisabled = !this.isDisabled;
  }

  private fetchUserData(): void {
    this.profileService.getUserByObjectId(this.currentUserId).subscribe(user => {
      this.user = user;
      this.profileForm.patchValue({
        username: user.username,
        name: user.name,
        email: user.email,
        institute: user.institute,
        major: user.major,
        age: user.age,
        interest: user.interest,
        facebook: user.facebook,
        instagram: user.instagram,
        tiktok: user.tiktok,
        image: user.image
      });
    });
  }
}
