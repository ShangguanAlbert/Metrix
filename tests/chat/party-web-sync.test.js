import test from "node:test";
import assert from "node:assert/strict";
import * as Y from "yjs";
import { getMissingCollaborationUpdate } from "../../src/features/party/collaborationSync.js";

test("重连时补发断线期间的 HTML/CSS 修改，重复同步不重复代码", () => {
  const server = new Y.Doc();
  const client = new Y.Doc();
  try {
    server.getText("html").insert(0, "<h1>初稿</h1>");
    const initial = Y.encodeStateAsUpdate(server);
    Y.applyUpdate(client, initial);
    assert.equal(getMissingCollaborationUpdate(client, initial), null);
    client.getText("html").insert(11, "<p>断线时写的内容</p>");
    client.getText("css").insert(0, "h1 { color: red; }");
    server.getText("html").insert(0, "<!--同伴已保存的修改-->");
    const sync = Y.encodeStateAsUpdate(server);
    Y.applyUpdate(client, sync);
    const missing = getMissingCollaborationUpdate(client, sync);
    Y.applyUpdate(server, missing);
    Y.applyUpdate(server, missing);
    assert.equal(server.getText("html").toString(), client.getText("html").toString());
    assert.equal(server.getText("css").toString(), "h1 { color: red; }");
    assert.equal(getMissingCollaborationUpdate(client, Y.encodeStateAsUpdate(server)), null);
  } finally { server.destroy(); client.destroy(); }
});

test("只删除代码也必须补发，不能因版本向量相同而漏保存", () => {
  const server = new Y.Doc();
  const client = new Y.Doc();
  try {
    server.getText("html").insert(0, "保留这段，删除那段");
    const sync = Y.encodeStateAsUpdate(server);
    Y.applyUpdate(client, sync);
    client.getText("html").delete(5, 4);
    assert.deepEqual(Y.encodeStateVector(client), Y.encodeStateVector(server));
    const missing = getMissingCollaborationUpdate(client, sync);
    assert.ok(missing);
    Y.applyUpdate(server, missing);
    assert.equal(server.getText("html").toString(), client.getText("html").toString());
  } finally { server.destroy(); client.destroy(); }
});
