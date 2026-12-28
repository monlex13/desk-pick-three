# DeskPickThree

![Choosing a local voice assistant on a Mac](demo.gif)

[Open the picker](https://monlex13.github.io/desk-pick-three/) · [中文](README.zh.md) · [Русский](README.ru.md) · [Add a program](CONTRIBUTING.md)

Start with the three most starred assistants or browse the full table. Pick your operating system, whether you need offline use, and voice or text. The picker shows up to three desktop assistants from a catalog of 20. Copy the address to share your choices.

**Example** [macOS with offline voice](https://monlex13.github.io/desk-pick-three/#macos/local/voice). Download models before disconnecting. A free application may need a paid model or an existing subscription.

## How it works

The page filters on your device. It uses no account, analytics, model calls or third-party scripts. The interface supports 21 languages. Program descriptions and the submission form are in English.

The catalog uses [project documentation](SOURCES.md). Entries can cover a subset of platforms, especially for speech. Local support means a documented setup exists. We have not installed or benchmarked the listed applications. Check your chosen provider and permissions before sharing your screen. The live page refreshes star counts daily at 04:27 UTC. If a refresh fails, the previous page stays available with its original dates. The repository keeps a dated snapshot. Counts determine the order of matching entries. They do not measure quality or safety.

## Run locally

From the repository folder, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the local page](http://127.0.0.1:8000/). Run `node tests/test.js` to validate the catalog and filters. No dependencies to install.

Independent project. Product names belong to their respective owners. [MIT license](LICENSE).
