import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFoodSource } from './foodData.js';
test('official index pages load once for concurrent typing searches; accents, words and prefix ranking match', async () => {
  const calls = [];
  const source = createFoodSource(async (url) => {
    calls.push(url);
    const offset = Number(new URL(url).searchParams.get('offset'));
    await new Promise((r) => setTimeout(r, 5));
    return Response.json({
      _meta: { totalRecords: 4 },
      livsmedel:
        offset === 0
          ? [
              { nummer: 1, namn: 'Vispgrädde fett 40%' },
              { nummer: 2, namn: 'Grädde' },
            ]
          : [
              { nummer: 3, namn: 'Grädde syrad 12%' },
              { nummer: 4, namn: 'Kyckling kokt' },
            ],
    });
  });
  const [a, b] = await Promise.all([
    source.searchFoods('gradde'),
    source.searchFoods('  GRÄDDE  12 '),
  ]);
  assert.equal(calls.length, 2);
  assert.equal(a[0].name, 'Grädde');
  assert.deepEqual(
    b.map((r) => r.id),
    [3]
  );
  await source.searchFoods('kyckling');
  assert.equal(calls.length, 2);
  assert.ok(
    calls.every((u) =>
      u.startsWith(
        'https://dataportal.livsmedelsverket.se/livsmedel/api/v1/livsmedel?'
      )
    )
  );
});
test('failed food index requests are not cached and malformed rows do not crash subsequent typing', async () => {
  let calls = 0;
  const source = createFoodSource(async () => {
    calls++;
    if (calls === 1) throw Error('network');
    return Response.json({
      _meta: { totalRecords: 3 },
      livsmedel: [
        { nummer: 1, namn: 'Ägg kokt' },
        { nummer: 2, namn: null },
        { nummer: 3, namn: 'Ägg rått' },
      ],
    });
  });
  await assert.rejects(source.searchFoods('agg'), /Food source unavailable/);
  assert.equal((await source.searchFoods('ägg')).length, 2);
  assert.equal(calls, 2);
  await assert.rejects(source.searchFoods('a'), /Invalid search/);
  assert.equal(calls, 2);
});
test('food detail uses official nutrient endpoint and does not invent missing nutrients', async () => {
  const calls = [];
  const source = createFoodSource(async (u) => {
    calls.push(u);
    return Response.json(
      u.includes('naringsvarden')
        ? [{ euroFIRkod: 'PROT', enhet: 'g', viktGram: 100, varde: 12 }]
        : { namn: 'Food', version: 'v1' }
    );
  });
  const f = await source.foodDetails(1);
  assert.equal(f.foodId, 1);
  assert.equal(f.per100.protein, 12);
  assert.equal(f.per100.kcal, null);
  assert.equal(f.source, 'Livsmedelsverket');
  await source.foodDetails(1);
  assert.equal(calls.length, 2);
  await assert.rejects(source.foodDetails(-1), /Invalid food/);
});
