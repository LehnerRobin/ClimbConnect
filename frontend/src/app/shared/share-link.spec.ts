import { prefersSystemShare, shareLink } from './share-link';

/** Kleiner Navigator-Ersatz, damit die Tests nicht vom echten Browser abhängen. */
function fakeNav(opts: { share?: jasmine.Spy; write?: jasmine.Spy }): Navigator {
  return { share: opts.share, clipboard: opts.write ? { writeText: opts.write } : undefined } as unknown as Navigator;
}

function fakeWin(coarse: boolean): Window {
  return { matchMedia: () => ({ matches: coarse }) } as unknown as Window;
}

describe('share-link (#354)', () => {
  const data = { title: 'Session', url: 'https://climbconnect.duckdns.org/appointments/7' };

  it('nimmt am Handy das System-Teilen-Menü', async () => {
    const share = jasmine.createSpy('share').and.resolveTo(undefined);
    const write = jasmine.createSpy('write').and.resolveTo(undefined);
    expect(await shareLink(data, fakeNav({ share, write }), fakeWin(true))).toBe('shared');
    expect(share).toHaveBeenCalledWith(jasmine.objectContaining({ url: data.url }));
    expect(write).not.toHaveBeenCalled();
  });

  it('kopiert am PC den Link', async () => {
    const share = jasmine.createSpy('share');
    const write = jasmine.createSpy('write').and.resolveTo(undefined);
    expect(await shareLink(data, fakeNav({ share, write }), fakeWin(false))).toBe('copied');
    expect(write).toHaveBeenCalledWith(data.url);
    expect(share).not.toHaveBeenCalled();
  });

  it('Abbrechen im Menü ist kein Fehler und kopiert nichts', async () => {
    const share = jasmine.createSpy('share').and.rejectWith(new DOMException('abgebrochen', 'AbortError'));
    const write = jasmine.createSpy('write').and.resolveTo(undefined);
    expect(await shareLink(data, fakeNav({ share, write }), fakeWin(true))).toBe('cancelled');
    expect(write).not.toHaveBeenCalled();
  });

  it('kopiert, wenn das Teilen-Menü scheitert', async () => {
    const share = jasmine.createSpy('share').and.rejectWith(new DOMException('nein', 'NotAllowedError'));
    const write = jasmine.createSpy('write').and.resolveTo(undefined);
    expect(await shareLink(data, fakeNav({ share, write }), fakeWin(true))).toBe('copied');
  });

  it('erkennt, ob das System-Menü verwendet wird', () => {
    expect(prefersSystemShare(fakeNav({}), fakeWin(true))).toBeFalse();
    expect(prefersSystemShare(fakeNav({ share: jasmine.createSpy() }), fakeWin(false))).toBeFalse();
    expect(prefersSystemShare(fakeNav({ share: jasmine.createSpy() }), fakeWin(true))).toBeTrue();
  });
});
