import * as Y from "yjs";

export function getMissingCollaborationUpdate(doc, serverUpdate) {
  const update = Y.encodeStateAsUpdate(doc, Y.encodeStateVectorFromUpdate(serverUpdate));
  const decoded = Y.decodeUpdate(update);
  // Deletions do not advance a state vector, but still need to be sent after reconnecting.
  return decoded.structs.length || decoded.ds.clients.size ? update : null;
}
