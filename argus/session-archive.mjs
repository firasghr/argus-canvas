// Offline presentation data only. No execution, storage, or network access.
export function parseSessionArchive(raw) {
  const check=(ok)=>{if(!ok)throw new Error("Invalid project history archive");};
  const shape=(value,keys)=>value!==null&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
  const id=(value)=>typeof value==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(value);
  const label=(value)=>typeof value==="string"&&value.trim().length>0&&value.length<=160&&!/[\u0000-\u001f\u007f]/.test(value);
  const ids=new Set();
  let count=0,characters=0;
  check(shape(raw,["version","projects"])&&raw.version===1&&Array.isArray(raw.projects)&&raw.projects.length<=50);
  return {version:1,projects:raw.projects.map(project=>{
    check(shape(project,["id","name","sessions"])&&id(project.id)&&label(project.name)&&!ids.has(project.id)&&Array.isArray(project.sessions)&&project.sessions.length<=100);
    ids.add(project.id);
    return {id:project.id,name:project.name,sessions:project.sessions.map(session=>{
      check(shape(session,["id","title","messages"])&&id(session.id)&&label(session.title)&&!ids.has(session.id)&&Array.isArray(session.messages)&&session.messages.length<=200);
      ids.add(session.id);
      return {id:session.id,title:session.title,messages:session.messages.map(message=>{
        check(shape(message,["source","message"])&&["user","agent"].includes(message.source)&&typeof message.message==="string"&&message.message.length<=16000);
        count++;characters+=message.message.length;
        check(count<=5000&&characters<=1000000);
        return {source:message.source,message:message.message};
      })};
    })};
  })};
}

export function selectSession(archive,projectId,sessionId) {
  const project=archive?.projects.find(item=>item.id===projectId);
  return project?.sessions.find(item=>item.id===sessionId)??null;
}
