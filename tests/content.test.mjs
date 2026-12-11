import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArticle, isSafeUrl } from '../src/content/parser.mjs';

const article = metadata => `---\ntitle: "A title"\nsample: false\n${metadata}\n---\n\n## 正文\n\n实际内容。\n`;

test('draft visibility is explicit and independent of the sample label', () => {
  assert.equal(parseArticle(article(''), 'projects/my-project.md').published, true);
  const draft = parseArticle(article('published: false'), 'projects/my-project.md');
  assert.equal(draft.published, false);
  assert.equal(draft.sample, false);
  const sample = parseArticle(article('published: true').replace('sample: false', 'sample: true'), 'about/sample.md');
  assert.equal(sample.published, true);
  assert.equal(sample.sample, true);
  assert.throws(() => parseArticle(article('published: maybe'), 'projects/draft.md'), /projects\/draft\.md.*published/);
});

test('quoted colons and French movie names preserve their punctuation', () => {
  const raw = article('director: "Jacques Demy"\ngenre: "音乐 / 爱情"')
    .replace('title: "A title"', 'title: "Les Parapluies de Cherbourg: L’amour"');
  const parsed = parseArticle(raw, 'movies/umbrellas-of-cherbourg.md');
  assert.equal(parsed.title, 'Les Parapluies de Cherbourg: L’amour');
  assert.equal(parsed.director, 'Jacques Demy');
  assert.equal(parsed.genre, '音乐 / 爱情');
  assert.equal(parsed.id, 'umbrellas-of-cherbourg');
});

test('BOM and Windows CRLF files retain their body and stable filename ID', () => {
  const raw = `\uFEFF${article('order: 0').replace(/\n/g, '\r\n')}`;
  const parsed = parseArticle(raw, 'src/content/articles/notes/my-note.md');
  assert.equal(parsed.section, 'notes');
  assert.equal(parsed.id, 'my-note');
  assert.equal(parsed.order, 0);
  assert.match(parsed.body, /## 正文\n\n实际内容。/);
});

test('photo collections support empty fields and whitespace around delimiters', () => {
  const populated = parseArticle(article('photos: /images/one.jpg | /images/two.jpg |\nimages: /images/artifact.jpg'), 'footprints/place.md');
  assert.deepEqual(populated.photos, ['/images/one.jpg', '/images/two.jpg']);
  assert.deepEqual(populated.images, ['/images/artifact.jpg']);
  const empty = parseArticle(article('photos:\nimages:'), 'footprints/empty.md');
  assert.deepEqual(empty.photos, []);
  assert.deepEqual(empty.images, []);
});

test('unsafe protocols, parent traversal and control characters are rejected', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,hello', '//unknown.example/image.jpg', '/images/../private.txt', 'https://example.com/\nimage.jpg', '/images\\private.jpg']) {
    assert.equal(isSafeUrl(value), false, value);
  }
  for (const value of ['', '/images/poster.webp', '/attachments/resume.pdf', 'https://example.com/image.jpg', 'mailto:hello@example.com', 'tel:+8612345678901', '#/movies/a-film']) {
    assert.equal(isSafeUrl(value), true, value);
  }
});

test('bad metadata reports the offending file and field for nonprogrammers', () => {
  assert.throws(() => parseArticle(article('order: NaN'), 'movies/bad-order.md'), /movies\/bad-order\.md.*order/);
  assert.throws(() => parseArticle(article('title: "Duplicate"'), 'projects/duplicate.md'), /projects\/duplicate\.md.*title.*重复/);
  assert.throws(() => parseArticle(article('').replace('title: "A title"', 'title: "No closing quote'), 'about/quote.md'), /about\/quote\.md.*title.*引号/);
  assert.throws(() => parseArticle('## Missing metadata', 'skills/missing.md'), /skills\/missing\.md.*---/);
  assert.throws(() => parseArticle(article('').replace('sample: false', 'sample: perhaps'), 'awards/sample.md'), /awards\/sample\.md.*sample/);
});
