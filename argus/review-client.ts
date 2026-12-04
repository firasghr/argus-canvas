import type { SavedSession } from "./session-archive.mjs";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function identity(value: unknown): string {
  if (typeof value !== "string" || !uuid.test(value)) throw new Error("Invalid review identity");
  return value;
}
function rows(value: unknown, kind: "name" | "title", max: number): {id:string; label:string}[] {
  if (!Array.isArray(value) || value.length > max) throw new Error("Invalid review list");
  const seen = new Set<string>();
  return value.map(item => {
    if (!item || typeof item !== "object" || Object.keys(item).length !== 2) throw new Error("Invalid review record");
    const id = identity(item.id);
    const label = item[kind];
    if (seen.has(id) || typeof label !== "string" || !label.trim() || label.length > 160) throw new Error("Invalid review record");
    seen.add(id);
    return {id,label};
  });
}

export function reviewClient(token: string) {
  if (window.location.protocol !== "http:" || window.location.hostname !== "127.0.0.1" || !/^[a-f0-9]{64}$/.test(token)) throw new Error("Local review connection required");
  async function request(path: string, body?: object): Promise<unknown> {
    const response = await fetch("/review-api/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {Authorization:"Bearer "+token,...(body===undefined?{}:{"Content-Type":"application/json"})},
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials:"omit",cache:"no-store",redirect:"error",
    });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("application/json")) throw new Error("Review request failed");
    return response.json();
  }
  function path(project: string, session?: string) {
    return "projects/"+identity(project)+"/sessions"+(session?"/"+identity(session):"");
  }
  return {
    async selection(): Promise<{project_id:string|null;session_id:string|null}> {
      const raw=await request("selection");
      if (!raw || typeof raw!=="object" || Object.keys(raw).length!==2 || !("project_id" in raw) || !("session_id" in raw)) throw new Error("Invalid review selection");
      const project_id=raw.project_id===null?null:identity(raw.project_id);
      const session_id=raw.session_id===null?null:identity(raw.session_id);
      if(session_id!==null&&project_id===null)throw new Error("Invalid review selection");
      return {project_id,session_id};
    },
    async saveSelection(project:string|null,session:string|null){
      if(session!==null&&project===null)throw new Error("Invalid review selection");
      await request("selection",{project_id:project===null?null:identity(project),session_id:session===null?null:identity(session)});
    },
    async projects() {return rows(await request("projects"),"name",50);},
    async sessions(project:string) {return rows(await request(path(project)),"title",100);},
    async session(project:string,session:string):Promise<SavedSession> {
      const raw=await request(path(project,session));
      if (!raw || typeof raw !== "object" || Object.keys(raw).length !== 3 || !("id" in raw) || !("title" in raw) || !("messages" in raw)) throw new Error("Invalid review session");
      if (identity(raw.id) !== session || typeof raw.title !== "string" || !raw.title.trim() || raw.title.length > 160 || !Array.isArray(raw.messages) || raw.messages.length > 200) throw new Error("Invalid review session");
      const messages: SavedSession["messages"] = raw.messages.map(message => {
        if (!message || typeof message !== "object" || Object.keys(message).length !== 2 || message.source !== "user" || typeof message.message !== "string" || message.message.length > 16000) throw new Error("Invalid review note");
        return {source:"user",message:message.message};
      });
      return {id:session,title:raw.title,messages};
    },
    async createProject(name:string){await request("projects",{name});},
    async createSession(project:string,name:string){await request(path(project),{name});},
    async append(project:string,session:string,message:string){await request(path(project,session)+"/notes",{message});},
  };
}
