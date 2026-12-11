import assert from "node:assert/strict";
import test from "node:test";

import {
  analyzeWebCode,
  buildDownloadDocument,
  buildSafePreviewDocument,
} from "../../src/pages/party/webCode.js";

test("analyzeWebCode reports unclosed HTML and CSS blocks", () => {
  const diagnostics = analyzeWebCode("<main><h1>标题</main>", ".card { color: red;");
  assert.ok(diagnostics.some((item) => item.includes("h1")));
  assert.ok(diagnostics.some((item) => item.includes("样式块")));
});

test("buildSafePreviewDocument disables scripts and dangerous event handlers", () => {
  const document = buildSafePreviewDocument(
    '<button onclick="alert(1)">测试</button><script>alert(2)</script>',
    "button { color: red; }",
  );
  assert.doesNotMatch(document, /<script/i);
  assert.doesNotMatch(document, /onclick=/i);
  assert.match(document, /Content-Security-Policy/);
  assert.match(document, /script-src|default-src 'none'/);
});

test("buildDownloadDocument combines HTML and CSS into one portable page", () => {
  const document = buildDownloadDocument("<main>作品</main>", "main { color: blue; }");
  assert.match(document, /<style>/);
  assert.match(document, /main \{ color: blue; \}/);
  assert.match(document, /<main>作品<\/main>/);
  assert.match(document, /name="viewport"/);
});

for (const buildDocument of [buildSafePreviewDocument, buildDownloadDocument]) {
  test(`${buildDocument.name} retains full document styles, attributes and CSS order`, () => {
    const source = '<!doctype html><html lang="en" class="food"><head><title>校园美食</title>'
      + '<style>h1 { color: orange; }</style></head><body class="menu" style="margin:24px"><h1>作品</h1></body></html>';
    const document = buildDocument(source, "h1 { color: red; }");
    assert.match(document, /<html lang="en" class="food">/);
    assert.match(document, /<title>校园美食<\/title>/);
    assert.match(document, /<body class="menu" style="margin:24px">/);
    assert.ok(document.indexOf("color: orange") < document.indexOf("color: red"));
    assert.equal((document.match(/<html\b/g) || []).length, 1);
    assert.equal((document.match(/<body\b/g) || []).length, 1);
  });
}

test("preview policy precedes retained styles and external resources", () => {
  const document = buildSafePreviewDocument('<html><head><link rel="stylesheet" href="https://example.com/style.css"><style>p { color: red; }</style></head><body><p>作品</p></body></html>', "");
  assert.ok(document.indexOf("Content-Security-Policy") < document.indexOf('<link rel="stylesheet"'));
  assert.match(document, /connect-src 'none'/);
  assert.match(document, /frame-src 'none'/);
});

test("CSS cannot terminate the generated style element", () => {
  const document = buildSafePreviewDocument("<p>作品</p>", '</style><script>alert(1)</script>');
  assert.equal((document.match(/<\/style>/gi) || []).length, 1);
  assert.match(document, /<\\\/style>/);
});
