export interface SavedMessage { source: "user" | "agent"; message: string }
export interface SavedSession { id: string; title: string; messages: SavedMessage[] }
export interface SavedProject { id: string; name: string; sessions: SavedSession[] }
export interface SessionArchive { version: 1; projects: SavedProject[] }
export function parseSessionArchive(raw: unknown): SessionArchive;
export function selectSession(archive: SessionArchive | null, projectId: string | null, sessionId: string | null): SavedSession | null;
