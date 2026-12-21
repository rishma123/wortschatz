import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CardList } from './card-list';
import { WordCard } from '../word-card';
import { environment } from '../../../environments/environment';

const url = `${environment.apiUrl}/cards`;
const card = (_id: string, word: string, type: WordCard['type'], meaning = word): WordCard => ({
  _id,
  word,
  type,
  meaning,
  tags: [],
  examples: [],
});

const haus = card('1', 'Haus', 'noun', 'house');
const hund = card('2', 'Hund', 'noun', 'dog');
const rathaus = card('3', 'Rathaus', 'noun', 'town hall');
const gehen = card('4', 'gehen', 'verb', 'to go');

describe('CardList filters', () => {
  let fixture: ComponentFixture<CardList>;
  let http: HttpTestingController;
  let el: HTMLElement;

  const render = () => fixture.whenStable();
  const shownWords = () => [...el.querySelectorAll('.card strong')].map((s) => s.textContent!.trim());
  const badge = () => el.querySelector('.count')!.textContent!.trim();
  const emptyText = () => el.querySelector('.empty')?.textContent?.trim();

  async function pickType(value: string) {
    const select = el.querySelector<HTMLSelectElement>('select[aria-label="Filter by word type"]')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await render();
  }
  async function typeSearch(text: string) {
    const input = el.querySelector<HTMLInputElement>('input.search')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await render();
  }
  async function pickSort(value: string) {
    const select = el.querySelector<HTMLSelectElement>('select[aria-label="Sort words"]')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await render();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardList],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(CardList); // constructor fires GET /cards
    http = TestBed.inject(HttpTestingController);
    el = fixture.nativeElement;
  });
  afterEach(() => http.verify());

  it('loads all cards on start (no type param) and counts them', async () => {
    http.expectOne(url).flush([haus, gehen]);
    await render();
    expect(shownWords()).toHaveLength(2);
    expect(badge()).toBe('2');
  });

  it('picking a type asks the API for it and shows what comes back', async () => {
    http.expectOne(url).flush([haus, gehen]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus]);
    await render();
    expect(shownWords()).toEqual(['Haus']);
    expect(badge()).toBe('1');
  });

  it('does not display cards from another type if the API response is stale', async () => {
    http.expectOne(url).flush([haus, gehen]);
    await pickType('adjective');
    http.expectOne(`${url}?type=adjective`).flush([haus, gehen]);
    await render();
    expect(shownWords()).toEqual([]);
  });

  it('"All types" goes back to the unfiltered request', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus]);
    await pickType('');
    http.expectOne(url).flush([haus, gehen]);
    await render();
    expect(badge()).toBe('2');
  });

  it('sort=oldest reloads through the API', async () => {
    http.expectOne(url).flush([haus, gehen]);
    await pickSort('oldest');
    http.expectOne(`${url}?sort=oldest`).flush([gehen, haus]);
    await render();
    expect(shownWords()).toEqual(['gehen', 'Haus']);
  });

  it('sort=az reloads through the API', async () => {
    http.expectOne(url).flush([haus, gehen]);
    await pickSort('az');
    http.expectOne(`${url}?sort=az`).flush([gehen, haus]);
    await render();
    expect(shownWords()).toEqual(['gehen', 'Haus']);
  });

  it('type, sort and text search work together', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([]);
    await pickSort('oldest');
    http.expectOne(`${url}?type=noun&sort=oldest`).flush([haus, rathaus]);
    await typeSearch('haus');
    await render();
    expect(shownWords()).toEqual(['Haus', 'Rathaus']);
  });

  it('type filter + text search work together', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus, hund, rathaus]);
    await typeSearch('haus');
    expect(shownWords()).toEqual(['Haus', 'Rathaus']);
    expect(badge()).toBe('2');
  });

  it('text search works across all types', async () => {
    http.expectOne(url).flush([haus, gehen]);
    await typeSearch('haus');
    expect(shownWords()).toEqual(['Haus']);
    expect(badge()).toBe('1');
  });

  it('a type with no cards shows the type-specific empty message', async () => {
    http.expectOne(url).flush([haus]);
    await pickType('verb');
    http.expectOne(`${url}?type=verb`).flush([]);
    await render();
    expect(emptyText()).toBe('No words with type "verb" yet.');
    expect(badge()).toBe('0');
  });

  it('when both filters find nothing, the search message wins', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus]);
    await typeSearch('xyz');
    expect(emptyText()).toBe('No word matches "xyz".');
  });

  it('switching type quickly cancels the older request', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    const nounReq = http.expectOne(`${url}?type=noun`);
    await pickType('verb');
    expect(nounReq.cancelled).toBe(true);
    http.expectOne(`${url}?type=verb`).flush([gehen]);
    await render();
    expect(shownWords()).toEqual(['gehen']);
  });

  it('editing a card to another type removes it from the filtered list', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus]);
    await render();
    el.querySelector<HTMLButtonElement>('.card button.secondary')!.click(); // Edit
    await render();
    const typeSelect = el.querySelector<HTMLSelectElement>('select[aria-label="Word type"]')!;
    typeSelect.value = 'verb';
    typeSelect.dispatchEvent(new Event('change'));
    el.querySelector('form.edit')!.dispatchEvent(new Event('submit'));
    http.expectOne({ method: 'PATCH', url: `${url}/1` }).flush({ ...haus, type: 'verb' });
    http.expectOne(`${url}?type=noun`).flush([]);
    await render();
    expect(shownWords()).toEqual([]);
  });

  it('deleting while filtered removes the card without reloading', async () => {
    http.expectOne(url).flush([]);
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus, hund]);
    await render();
    el.querySelector<HTMLButtonElement>('.card button.danger')!.click();
    http.expectOne({ method: 'DELETE', url: `${url}/1` }).flush(null);
    await render();
    expect(shownWords()).toEqual(['Hund']); // verify() also proves no extra GET was sent
  });

  it('a successful reload clears an earlier load error', async () => {
    http.expectOne(url).flush('down', { status: 500, statusText: 'Server Error' });
    await render();
    expect(el.querySelector('.error')).not.toBeNull();
    await pickType('noun');
    http.expectOne(`${url}?type=noun`).flush([haus]);
    await render();
    expect(el.querySelector('.error')).toBeNull();
  });
});
