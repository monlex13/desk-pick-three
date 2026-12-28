"use strict";

const fs = require("node:fs/promises");
const {validateEntry} = require("./validate.js");

async function refresh(entry, request, date) {
  const match = /^https:\/\/github\.com\/([a-z0-9-]+\/[a-z0-9_.-]+)(?:\/#?|#readme)?$/i.exec(entry.url);
  if (!match) return entry;
  const repo = match[1];
  const response = await request("https://api.github.com/repos/" + repo, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: process.env.GH_TOKEN ? {Authorization: "Bearer " + process.env.GH_TOKEN} : {}
  });
  if (!response.ok) throw new Error(repo + " returned " + response.status);
  const info = await response.json();
  if (info.full_name !== repo || info.private !== false ||
      !Number.isSafeInteger(info.stargazers_count) || info.stargazers_count < 0) {
    throw new Error("Unexpected repository data for " + repo);
  }
  return {...entry, stars: {count: info.stargazers_count, date}};
}

async function build() {
  const date = new Date().toISOString().slice(0, 10);
  const ids = JSON.parse(await fs.readFile("data/index.json", "utf8"));
  const entries = [];
  for (const id of ids) {
    if (!/^[a-z0-9-]{1,64}$/.test(id) || id === "index") throw new Error("Invalid id");
    const entry = JSON.parse(await fs.readFile("data/" + id + ".json", "utf8"));
    if (entry.id !== id || validateEntry(entry).length) throw new Error("Invalid entry " + id);
    const updated = await refresh(entry, fetch, date);
    if (validateEntry(updated).length) throw new Error("Invalid refreshed data " + id);
    entries.push(updated);
  }
  await fs.mkdir("public/data", {recursive: true});
  for (const file of ["index.html","style.css","app.js","validate.js","i18n.js","data/index.json"]) {
    await fs.copyFile(file, "public/" + file);
  }
  for (const entry of entries) {
    await fs.writeFile("public/data/" + entry.id + ".json", JSON.stringify(entry) + "\n");
  }
  console.log("Published data prepared for", entries.length, "entries on", date);
}

if (require.main === module) {
  build().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = {refresh};
