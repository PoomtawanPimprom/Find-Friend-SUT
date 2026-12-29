import { HttpTestingController } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { testingConfig } from '../../testing/testing-config';
import { API_BASE_URL } from '../config/api.config';
import { PictureService } from '../service/picture/picture.service';

const PICTURE = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

@Component({
    template: `<img appUserPicture="a" alt="" width="20" height="20"><img appUserPicture="a" alt="" width="20" height="20">
      <div style="height: 9000px"></div><img appUserPicture="far" alt="">`,
    standalone: false
})
class HostComponent { }

describe('UserPictureDirective', () => {
  it('loads each picture once, and only when it comes into view', async () => {
    TestBed.configureTestingModule({ ...testingConfig, declarations: [HostComponent] });
    TestBed.overrideProvider(PictureService, { useFactory: () => new PictureService(), deps: [] });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(HostComponent);
    const images = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('img'));
    fixture.detectChanges();
    expect(images.map(({ src }) => src.startsWith('data:image/svg+xml'))).toEqual([true, true, true]);

    await new Promise(resolve => setTimeout(resolve, 200));
    http.expectOne(`${API_BASE_URL}/user/image/a`).flush({ image: PICTURE });
    fixture.detectChanges();
    expect(images.map(({ src }) => src === PICTURE)).toEqual([true, true, false]);
    http.verify();

    images[0].dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(images[0].src).toContain('data:image/svg+xml');
  });
});
