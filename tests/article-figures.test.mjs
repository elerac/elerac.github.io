import assert from 'node:assert/strict';
import { test } from 'node:test';
import { articleFigures } from '../scripts/article-figures.mjs';

const image = title => ({ type: 'element', tagName: 'img', properties: { title } });
const paragraph = (...children) => ({ tagName: 'p', properties: {}, children });

test('only titled images become figures, with separate captions for paired images', () => {
  const plain = paragraph(image(), image(), image());
  const mixed = paragraph({ type: 'text', value: 'See ' }, image('Detail'));
  const single = paragraph(image('Setup'));
  const pair = paragraph(image('Before'), { type: 'text', value: '\n' }, image('After'));
  articleFigures()({ children: [plain, mixed, single, pair] });
  assert.equal(plain.tagName, 'p');
  assert.equal(mixed.tagName, 'p');
  assert.equal(single.tagName, 'figure');
  assert.equal(single.properties.className, undefined);
  assert.equal(single.children[1].children[0].value, 'Setup');
  assert.deepEqual(pair.properties.className, ['figure-row']);
  assert.deepEqual(pair.children.map(figure => figure.children[1].children[0].value),
    ['Before', 'After']);
});
