import test from "node:test";
import assert from "node:assert/strict";
import { parseSessionArchive, selectSession } from "./session-archive.mjs";

const fixture = () => ({version:1,projects:[
  {id:"p1",name:"Project A",sessions:[{id:"s1",title:"First",messages:[{source:"user",message:"A"}]},{id:"s3",title:"Second",messages:[]}]},
  {id:"p2",name:"Project B",sessions:[{id:"s2",title:"Other",messages:[{source:"agent",message:"B"}]}]},
]});
test("reopening a saved file preserves explicit history and message order",()=>{
  const archive=parseSessionArchive(JSON.parse(JSON.stringify(fixture())));
  assert.deepEqual(archive,fixture());
  assert.equal(selectSession(archive,"p1","s1").messages[0].message,"A");
});
test("project selection never falls back to another project's session",()=>{
  const archive=parseSessionArchive(fixture());
  assert.equal(selectSession(archive,"p1","s2"),null);
  assert.equal(selectSession(archive,"p2","s1"),null);
  assert.equal(selectSession(archive,"unknown","s1"),null);
  assert.deepEqual(selectSession(archive,"p1","s3").messages,[]);
  assert.equal(selectSession(null,"p1","s1"),null);
});
test("unsupported version, extra fields and duplicate identities fail closed",()=>{
  const bad=fixture(); bad.projects[1].sessions[0].id="s1";
  for(const value of [null,{version:2,projects:[]},{...fixture(),token:"secret"},bad,{version:1,projects:[fixture().projects[0],fixture().projects[0]]}]) assert.throws(()=>parseSessionArchive(value));
});
test("only bounded text messages and known presentation roles are accepted",()=>{
  for(const message of [{source:"tool",message:"x"},{source:"agent",message:"x".repeat(16001)},{source:"agent",message:"x",html:true}]){
    const value=fixture(); value.projects[0].sessions[0].messages=[message]; assert.throws(()=>parseSessionArchive(value));
  }
  const value=fixture(); value.projects[0].sessions[0].messages[0].message="<script>literal text</script>";
  assert.equal(parseSessionArchive(value).projects[0].sessions[0].messages[0].message,"<script>literal text</script>");
});
test("empty projects and empty archives are valid, without inferred sessions",()=>{
  assert.deepEqual(parseSessionArchive({version:1,projects:[]}),{version:1,projects:[]});
  const archive=parseSessionArchive({version:1,projects:[{id:"p1",name:"Empty",sessions:[]}]});
  assert.equal(selectSession(archive,"p1",null),null);
});
