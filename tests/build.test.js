"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const {refresh} = require("../build.js");

const date = "2026-12-28";
const old = {url:"https://github.com/sample/program#readme", stars:{count:17,date:"2026-12-25"}};
const valid = {full_name:"sample/program", private:false, stargazers_count:0};

test("only update the count and date, including zero", async () => {
  const row = await refresh(old, async (url, opts) => {
    assert.equal(url, "https://api.github.com/repos/sample/program");
    assert.equal(opts.redirect, "error");
    return {ok:true, json:async () => valid};
  }, date);
  assert.deepEqual(row, {...old, stars:{count:0,date}});
  assert.equal(old.stars.count,17);
});

test("do not contact an unrelated host", async () => {
  const row = {...old, url:"https://example.org/program"};
  assert.equal(await refresh(row, () => assert.fail(), date), row);
});

test("fail closed on API errors or a changed repository", async () => {
  await assert.rejects(refresh(old, async () => ({ok:false,status:403}), date), /403/);
  for (const change of [{private:true}, {full_name:"other/program"}, {stargazers_count:-1}, {stargazers_count:null}]) {
    const request = async () => ({ok:true, json:async () => ({...valid,...change})});
    await assert.rejects(refresh(old, request, date), /Unexpected/);
  }
});

test("the published table has readable entries and safely encodes user text", () => {
  const {catalogHTML} = require("../build.js");
  const sample = require("./fixtures/fake-entry.json");
  const title = 'One <two> & "three" $&';
  const page = catalogHTML("<tbody><!-- catalog --></tbody>", [{...sample, name:title}]);
  assert.match(page, /One &lt;two&gt; &amp; &quot;three&quot; \$&amp;<\/a>/);
  assert(!page.includes("<two>"));
  assert.throws(() => catalogHTML("<!-- catalog -->", [{...sample, demo:"http://example.org"}]));
  assert.throws(() => catalogHTML("<tbody></tbody>", [sample]));
});
