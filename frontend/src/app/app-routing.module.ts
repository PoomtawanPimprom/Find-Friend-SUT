import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  { path: '', pathMatch: 'full', loadChildren: () => import('./feature/home/home.module').then(m => m.HomeModule) },
  { path: 'login', loadChildren: () => import('./feature/login/login.module').then(m => m.LoginModule) },
  { path: 'register', loadChildren: () => import('./feature/register/register.module').then(m => m.RegisterModule) },
  { path: 'main', loadChildren: () => import('./feature/main/main.module').then(m => m.MainModule) },
  { path: 'profile', loadChildren: () => import('./feature/profile/profile.module').then(m => m.ProfileModule) },
  { path: 'friend', loadChildren: () => import('./feature/friend/friend.module').then(m => m.FriendModule) },
  { path: 'friendInfo', loadChildren: () => import('./feature/friend-info/friend-info.module').then(m => m.FriendInfoModule) },
  { path: 'friendRequest', redirectTo: 'friend' }, // Friends and requests are one page now
  { path: 'event', loadChildren: () => import('./feature/event/event.module').then(m => m.EventModule) },
  { path: 'event/myevent/create', loadChildren: () => import('./feature/event-create/event-create.module').then(m => m.EventCreateModule) },
  { path: 'event/myevent/edit/:id', loadChildren: () => import('./feature/event-edit/event-edit.module').then(m => m.EventEditModule) },
  { path: 'event/info/:id', loadChildren: () => import('./feature/event-info/event-info.module').then(m => m.EventInfoModule) },
  { path: 'event/myevent', loadChildren: () => import('./feature/event-myevent/event-myevent.module').then(m => m.EventMyeventModule) },
];

@NgModule({
  // The other pages are fetched once the first one is there, so that opening them does not wait for the network
  // Pages fade into each other in browsers that can do so. campus.css sets the speed.
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules, enableViewTransitions: true })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
