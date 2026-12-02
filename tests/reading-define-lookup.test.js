/* Define must explain the selected term, never a different one. Real lookup
   functions from reading.js run in a VM with canned Wikipedia responses. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'reading.js'), 'utf8');
function section(start, end) {
  const from = source.indexOf(start), to = source.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `section exists: ${start}`);
  return source.slice(from, to);
}
function harness(pages, wiktionary = {}, articles = {}) {
  const queries = [];
  const context = vm.createContext({
    lookupJson: async (base, params) => {
      if (params.titles) {
        const title = params.titles;
        const article = articles[title] || { title, missing: true };
        const redirects = article.redirectFrom ? [{ from: article.redirectFrom, to: article.title }] : [];
        queries.push('title:' + title);
        return { query: { pages: [article], redirects } };
      }
      queries.push(params.gsrsearch); return { query: { pages: pages(params.gsrsearch) } };
    },
    fetch: async url => {
      const word = decodeURIComponent(String(url).split('/definition/')[1] || '');
      queries.push('wiktionary:' + word);
      return wiktionary[word] ? { ok: true, status: 200, json: async () => wiktionary[word] } : { ok: false, status: 404 };
    },
    DOMParser: class { parseFromString(html) { return { querySelectorAll: () => [], body: { textContent: String(html).replace(/<[^>]+>/g, '') } }; } }
  });
  vm.runInContext(section('  function lookupTitleKey(', '  function lookupPaperContext('), context);
  return { context, queries };
}
const page = (title, extract, index) => ({ title, extract, index, fullurl: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title) });

test('a member of a clade cannot define the selected clade, even if its introduction mentions it', async () => {
  const { context, queries } = harness(() => [page('Boraginales', 'The order Boraginales belongs to the asterid clade.', 1)]);
  assert.equal(await context.definitionEntry('asterid clade'), null);
  assert.equal(queries.includes('asterid clade'), false, 'no full-text search for arbitrary mentions');
});
test('a named clade resolves to its own plural article', async () => {
  const { context } = harness(() => [], {}, {
    asterid: { ...page('Asterids', 'The asterids are a clade of flowering plants.', 1), redirectFrom: 'asterid' }
  });
  assert.equal((await context.definitionEntry('asterid clade')).title, 'Asterids');
});
test('an article about a similarly named subject is rejected as a clade', async () => {
  const { context } = harness(() => [], {}, {
    asterid: page('Asterid', 'Asterid is a board game about the asterid clade.', 1)
  });
  assert.equal(await context.definitionEntry('asterid clade'), null);
});
test('a missing exact abbreviation cannot lead to a similarly named concept', async () => {
  const { context } = harness(() => [page('Ammonia solution', 'A solution of ammonia.', 1)]);
  assert.equal(await context.definitionEntry('Solution EC'), null);
});

test('the paper\'s own spelling of an abbreviation is found and used', () => {
  const { context } = harness(() => []);
  const ch = { kind: 'pdf', pageTexts: [
    'Seedlings are watered with a nutrient solution at an electrical conductivity (EC) of 1–1.5 mS/cm.',
    'Table 5. Solution EC (mS/cm) 0.0–1.0 2.5–3.0'
  ] };
  assert.equal(context.paperAbbreviation(ch, 'EC'), 'electrical conductivity');
  const expansion = context.lookupExpansion('Solution EC', ch);
  assert.equal(expansion.full, 'electrical conductivity');
  assert.equal(expansion.term, 'Solution electrical conductivity');
  assert.equal(context.paperAbbreviation({ kind: 'pdf', pageTexts: ['photosynthetic photon flux density (PPFD) was 400'] }, 'PPFD'), 'photosynthetic photon flux density');
  assert.equal(context.paperAbbreviation({ kind: 'pdf', pageTexts: ['the root system (EC) was large'] }, 'EC'), '', 'initials must spell the abbreviation');
  assert.equal(context.lookupExpansion('Solution EC', { kind: 'pdf', pageTexts: ['no definition here'] }), null);
});

test('an expanded abbreviation can resolve through an exact title redirect', async () => {
  const { context } = harness(() => [], {}, {
    'electrical conductivity': { ...page('Electrical resistivity and conductivity', 'Electrical conductivity is the reciprocal of electrical resistivity.', 1), redirectFrom: 'electrical conductivity' }
  });
  assert.equal((await context.definitionEntry('electrical conductivity')).title, 'Electrical resistivity and conductivity');
});

test('Define reads a PDF-only paper before resolving an abbreviation', async () => {
  const { context, queries } = harness(query => query === 'electrical conductivity'
    ? [page('Electrical conductivity meter', 'Measures electrical conductivity in a solution.', 1)]
    : []);
  const ch = { id: 'paper', kind: 'pdf', termLookups: {}, pageTexts: ['Table 5. Solution EC'] };
  let builds = 0, shown = null;
  Object.assign(context, {
    currentId: 'paper', pdfDoc: { numPages: 2 }, lookupSerial: 1,
    lookupCache: Object.create(null),
    find: () => ch,
    pdfFindTextsReady: () => ch.pageTexts.length === 2,
    ensurePdfFindTexts: async () => {
      builds++;
      ch.pageTexts = ['Table 5. Solution EC', 'Feed at an electrical conductivity (EC) of 1.5 mS/cm.'];
      return true;
    },
    renderLookup: (_term, result) => { shown = result; },
    rememberLookup: () => {}, commonsImage: async () => null,
    hasAiRoute: () => false, showLookupProblem: () => {},
    byId: () => ({ classList: { remove() {} } })
  });
  vm.runInContext(section('  async function loadLookup(', '  function queueLookup('), context);
  await context.loadLookup('Solution EC', 1, 'Table 5');
  assert.equal(builds, 1, 'PDF text is completed before checking the paper for EC');
  assert.equal(shown?.expansion?.full, 'electrical conductivity');
  assert.equal(shown?.source, 'paper');
  assert.notEqual(shown?.title, 'Electrical conductivity meter');
  assert.ok(queries.includes('title:electrical conductivity'));
});

test('only a verified result saved for the same term can be reused', () => {
  const { context } = harness(() => []);
  assert.equal(context.savedLookupTrusted('alpha', { title: 'Alpha', source: 'wikipedia', selectedTerm: 'alpha', lookupV: 4 }), true);
  for (const lookupV of [1, 2, 3]) {
    const wrong = { title: 'Boraginales', extract: 'An order of plants in the asterid clade.', source: 'wikipedia', lookupV };
    assert.equal(context.savedLookupTrusted('asterid clade', wrong), false);
    assert.equal(context.savedLookupTrusted('Solution EC', { title: 'Electrical conductivity meter', source: 'wikipedia', lookupV }), false);
  }
});

const sense = (pos, html) => ({ en: [{ partOfSpeech: pos, definitions: [{ definition: html }] }] });
test('one word gets its dictionary sense from Wiktionary', async () => {
  const { context, queries } = harness(() => [], { angiosperm: sense('Noun', 'Any <a href="/wiki/plant">plant</a> of the clade Angiospermae, having seeds enclosed in an ovary.') });
  const found = await context.definitionEntry('angiosperm');
  assert.equal(found.source, 'wiktionary');
  assert.equal(found.title, 'angiosperm');
  assert.equal(found.extract, 'noun: Any plant of the clade Angiospermae, having seeds enclosed in an ovary.');
  assert.deepEqual([...queries], ['wiktionary:angiosperm']);
});
test('a plural follows "plural of" to its word once', async () => {
  const { context, queries } = harness(() => [], {
    angiosperms: sense('Noun', 'plural of <a href="/wiki/angiosperm">angiosperm</a>'),
    angiosperm: sense('Noun', 'Any plant of the clade Angiospermae.')
  });
  const found = await context.definitionEntry('Angiosperms');
  assert.equal(found.title, 'angiosperm');
  assert.deepEqual([...queries], ['wiktionary:Angiosperms', 'wiktionary:angiosperms', 'wiktionary:angiosperm']);
});
test('without a dictionary entry the article the word names is used, through its redirect', async () => {
  const { context } = harness(() => [], {}, { angiosperm: { redirectFrom: 'angiosperm', title: 'Flowering plant', extract: 'Flowering plants form the clade Angiospermae.', fullurl: 'https://en.wikipedia.org/wiki/Flowering_plant' } });
  assert.equal((await context.definitionEntry('angiosperm')).title, 'Flowering plant');
});
test('disambiguation and an unrelated article mentioning the term are both declined', async () => {
  const { context } = harness(() => [page('Angiosperm Phylogeny Group', 'A group that studies flowering plants.', 1)], {}, { angiosperm: { title: 'Angiosperm', extract: 'Angiosperm may refer to:', pageprops: { disambiguation: '' } } });
  assert.equal(await context.definitionEntry('angiosperm'), null);
});
test('abbreviations never go to the dictionary', async () => {
  const { context, queries } = harness(() => [], {}, { EC: { title: 'EC', extract: 'EC may refer to:', pageprops: { disambiguation: '' } } });
  await context.definitionEntry('EC');
  assert.equal(queries.some(query => query.startsWith('wiktionary:')), false);
});

test('"Look it up again" replaces an unsafe saved search hit; offline the hit is never shown', async () => {
  const saved = { title: 'Angiosperm Phylogeny Group', extract: 'An informal group of botanists.', source: 'wikipedia', lookupV: 2, imageChecked: true };
  async function run(fresh, offline, cache = saved) {
    const { context } = harness(() => [], { angiosperm: sense('Noun', 'Any plant of the clade Angiospermae.') });
    if (offline) context.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const ch = { id: 'paper', kind: 'text', termLookups: { angiosperm: cache } };
    let shown = null, remembered = null;
    Object.assign(context, {
      currentId: 'paper', pdfDoc: null, lookupSerial: 1, lookupCache: Object.create(null), lastLookup: null,
      find: () => ch, pdfFindTextsReady: () => true, ensurePdfFindTexts: async () => true,
      renderLookup: (_term, result) => { shown = result; }, rememberLookup: (_ch, _key, result) => { remembered = result; },
      commonsImage: async () => null, hasAiRoute: () => false, showLookupProblem: () => {},
      byId: () => ({ classList: { remove() {}, add() {} } })
    });
    vm.runInContext(section('  async function loadLookup(', '  var lastLookup='), context);
    await context.loadLookup('angiosperm', 1, '', fresh);
    return { shown, remembered };
  }
  assert.equal((await run(false)).shown.title, 'angiosperm', 'the obsolete wrong answer is refreshed automatically');
  const again = await run(true);
  assert.equal(again.shown.source, 'wiktionary');
  assert.equal(again.remembered.source, 'wiktionary', 'the new answer replaces the saved one');
  const offline = await run(true, true);
  assert.equal(offline.shown, null, 'offline the unrelated saved answer is suppressed');
  assert.equal(offline.remembered, null, 'and is not re-saved as if confirmed');
  for (const source of ['wikipedia', 'wiktionary']) {
    const exact = { ...saved, source, title: 'Angiosperm', extract: 'A flowering plant.', image: 'https://example.invalid/unrelated.jpg' };
    for (const fresh of [false, true]) {
      const prior = await run(fresh, true, exact);
      assert.equal(prior.shown.extract, exact.extract, source + ' exact definition remains visible offline');
      assert.ok(!prior.shown.image, 'an old illustration chosen by full-text search cannot be reused');
    }
  }
});
