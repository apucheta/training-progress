import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppIcon } from './app-icon';

describe('AppIcon', () => {
  const page = () => {
    const document = new DOMParser().parseFromString(
      '<link rel="icon" href="icons/progress.svg"><link rel="manifest" href="manifest.webmanifest">',
      'text/html',
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: document }] });
    return document;
  };
  const href = (document: Document, rel: string) =>
    document.querySelector(`link[rel=${rel}]`)!.getAttribute('href');

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('starts with the neutral icon', () => {
    const document = page();
    expect(TestBed.inject(AppIcon).current()).toBe('progress');
    expect(href(document, 'manifest')).toBe('manifest.webmanifest');
  });

  it('switches the icon and the manifest used to install, and remembers them', () => {
    const document = page();
    TestBed.inject(AppIcon).choose('glove');
    expect(href(document, 'icon')).toBe('icons/glove.svg');
    expect(href(document, 'manifest')).toBe('manifest-glove.webmanifest');

    const reopened = page();
    expect(TestBed.inject(AppIcon).current()).toBe('glove');
    expect(href(reopened, 'manifest')).toBe('manifest-glove.webmanifest');
  });

  it('ignores an unknown stored icon', () => {
    localStorage.setItem('app-icon', 'missing');
    page();
    expect(TestBed.inject(AppIcon).current()).toBe('progress');
  });

  it('still switches the icon when the browser blocks the storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    page();
    const icon = TestBed.inject(AppIcon);
    icon.choose('heart');
    expect(icon.current()).toBe('heart');
  });
});
