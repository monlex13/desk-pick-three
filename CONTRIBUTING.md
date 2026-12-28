# Add a program

1. Check the catalog for an existing entry. Each independent desktop assistant gets one file. Use a project with published source code and a clear license.
2. Open **Add a program**. Use the official project URL. If the author publishes a demo, include a direct HTTPS link in the optional demo field. Do not copy their media. Write a short summary in your own words. Leave hardware numbers empty when the maintainer gives no minimum.
3. Mark local support only if the selected features work without a cloud connection after setup. State any platform limits and paid services. Record the star count with its date.
4. Save the generated JSON in `data/<id>.json` and add the id once to `data/index.json`. Add a link to the documentation in SOURCES.md.
5. Run `node tests/test.js` and `node --test tests/build.test.js`. Include your sources and one set of answers that should show your entry with your pull request. Never include a key, a personal screenshot or a tracking link.
