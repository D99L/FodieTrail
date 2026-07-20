import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { Platform } from '@ionic/angular';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  let mockPlatform: any;

  beforeEach(waitForAsync(() => {
    mockPlatform = jasmine.createSpyObj('Platform', ['ready', 'platforms']);
    mockPlatform.ready.and.returnValue(Promise.resolve());
    mockPlatform.platforms.and.returnValue(['mobileweb']);

    TestBed.configureTestingModule({
      declarations: [AppComponent],
      providers: [
        { provide: Platform, useValue: mockPlatform }
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  }));

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});
