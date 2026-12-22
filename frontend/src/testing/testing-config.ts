import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestModuleMetadata } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideRouter, RouterModule } from '@angular/router';
import { SharedModule } from '../app/shared/shared.module';

/** What the app's components and services need to be created in a test. No request leaves the browser. */
export const testingConfig: TestModuleMetadata = {
  imports: [SharedModule, FormsModule, ReactiveFormsModule, RouterModule],
  providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
};
