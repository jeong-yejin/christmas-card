import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

test('schema.sql isolates owners and guest messages and enforces limits', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role authenticated; create role anon;
      create schema auth; grant usage on schema auth to authenticated, anon;
      create table auth.users(id uuid primary key, is_anonymous boolean, email text, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql as $$select current_setting('qa.uid',true)::uuid$$;
      create publication supabase_realtime;
      insert into auth.users values
        ('00000000-0000-0000-0000-000000000001',false,'a@example.org',now()),
        ('00000000-0000-0000-0000-000000000002',true,null,null),
        ('00000000-0000-0000-0000-000000000003',false,'b@example.org',now());
    `);
    await db.exec(readFileSync('schema.sql', 'utf8'));
    const login = (n) =>
      db.exec(
        `set role authenticated; set qa.uid='00000000-0000-0000-0000-00000000000${n}'`
      );
    const rows = async (sql) => (await db.query(sql)).rows;
    const mine = async () =>
      (await rows('select * from my_advent_card()'))[0].id;
    await login(1);
    const id = await mine();
    assert.equal(await mine(), id);
    await login(2);
    await assert.rejects(mine(), { code: '42501' });
    const post = (door) =>
      rows(
        `insert into messages(card_id,door,text,name,ink,font) values('${id}',${door},'hello','guest','#26305e','Gaegu')`
      );
    await post(1);
    await assert.rejects(post(2), { code: '23505' });
    await rows("update messages set door=3,text='edited'");
    await login(3);
    assert.notEqual(await mine(), id);
    assert.deepEqual(await rows('select * from messages'), []);
    assert.deepEqual(await rows('delete from messages returning id'), []);
    assert.deepEqual(await rows(`select door,mine from card_doors('${id}')`), [
      { door: 3, mine: false },
    ]);
    await assert.rejects(post(3), { code: '23505' });
    await assert.rejects(post(25), { code: '23514' });
    await login(1);
    assert.deepEqual(await rows('select text from messages'), [
      { text: 'edited' },
    ]);
    await rows('update cards set locked=true');
    await login(2);
    await assert.rejects(rows("update messages set text='changed'"), {
      code: '42501',
    });
    await login(3);
    await assert.rejects(post(0), { code: '42501' });
    await login(1);
    assert.equal((await rows('delete from messages returning id')).length, 1);
  } finally {
    await db.close();
  }
});
