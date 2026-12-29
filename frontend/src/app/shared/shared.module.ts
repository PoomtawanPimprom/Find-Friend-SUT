import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../components/navbar/navbar.component';
import { CampusNavbarComponent } from '../components/campus-navbar/campus-navbar.component';
import { CampusMapComponent } from '../components/campus-map/campus-map.component';
import { CampusLogoComponent } from '../components/campus-logo/campus-logo.component';
import { CampusPictureComponent } from '../components/campus-picture/campus-picture.component';
import { EventRowComponent } from '../components/event-row/event-row.component';
import { MemberFacesComponent } from '../components/member-faces/member-faces.component';
import { FriendButtonComponent } from '../components/friend-button/friend-button.component';
import { WelcomeComponent } from '../components/welcome/welcome.component';
import { PasswordFieldComponent } from '../components/password-field/password-field.component';
import { SidebarComponent } from '../components/sidebar/sidebar.component';
import { LoadingComponent } from '../components/loading/loading.component';
import { InputCommentComponent } from '../components/comment/input-comment/input-comment.component';
import { KeepInViewDirective } from './keep-in-view.directive';
import { UserPictureDirective } from './user-picture.directive';
import { ThaiDateTimePipe } from './thai-date-time.pipe';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';


@NgModule({
  declarations: [
    NavbarComponent,
    CampusNavbarComponent,
    CampusMapComponent,
    CampusLogoComponent,
    CampusPictureComponent,
    EventRowComponent,
    MemberFacesComponent,
    FriendButtonComponent,
    WelcomeComponent,
    PasswordFieldComponent,
    SidebarComponent,
    LoadingComponent,
    InputCommentComponent,
    ThaiDateTimePipe,
    KeepInViewDirective,
    UserPictureDirective
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule
  ],
  exports:[
    NavbarComponent,
    CampusNavbarComponent,
    CampusMapComponent,
    CampusLogoComponent,
    CampusPictureComponent,
    EventRowComponent,
    MemberFacesComponent,
    FriendButtonComponent,
    WelcomeComponent,
    PasswordFieldComponent,
    SidebarComponent,
    LoadingComponent,
    InputCommentComponent,
    ThaiDateTimePipe,
    KeepInViewDirective,
    UserPictureDirective
  ]
})
export class SharedModule { }
