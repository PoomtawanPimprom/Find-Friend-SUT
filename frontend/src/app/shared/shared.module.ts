import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../components/navbar/navbar.component';
import { CampusNavbarComponent } from '../components/campus-navbar/campus-navbar.component';
import { CampusMapComponent } from '../components/campus-map/campus-map.component';
import { SidebarComponent } from '../components/sidebar/sidebar.component';
import { LoadingComponent } from '../components/loading/loading.component';
import { InputCommentComponent } from '../components/comment/input-comment/input-comment.component';
import { ShowCommentComponent } from '../components/comment/show-comment/show-comment.component';
import { KeepInViewDirective } from './keep-in-view.directive';
import { ThaiDateTimePipe } from './thai-date-time.pipe';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';


@NgModule({
  declarations: [
    NavbarComponent,
    CampusNavbarComponent,
    CampusMapComponent,
    SidebarComponent,
    LoadingComponent,
    InputCommentComponent,
    ShowCommentComponent,
    ThaiDateTimePipe,
    KeepInViewDirective
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule
  ],
  exports:[
    NavbarComponent,
    CampusNavbarComponent,
    CampusMapComponent,
    SidebarComponent,
    LoadingComponent,
    InputCommentComponent,
    ShowCommentComponent,
    ThaiDateTimePipe,
    KeepInViewDirective
  ]
})
export class SharedModule { }
