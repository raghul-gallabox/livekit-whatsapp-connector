/**
 * In-memory call session store.
 * Replace with Redis / DB for production.
 */
const sessions = new Map();

export function createSession(callId, data) {
  const session = {
    callId,
    status: "initiated",
    createdAt: new Date().toISOString(),
    ...data,
  };
  sessions.set(callId, session);
  console.log(`[Session] Created: ${callId}`);
  return session;
}

export function getSession(callId) {
  return sessions.get(callId);
}

export function updateSession(callId, updates) {
  const session = sessions.get(callId);
  if (!session) return null;
  const updated = { ...session, ...updates, updatedAt: new Date().toISOString() };
  sessions.set(callId, updated);
  return updated;
}

export function deleteSession(callId) {
  sessions.delete(callId);
  console.log(`[Session] Deleted: ${callId}`);
}

export function listSessions() {
  return Array.from(sessions.values());
}