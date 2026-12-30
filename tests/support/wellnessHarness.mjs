import {wellnessAction} from '../../functions/wellnessActions.js';
import {FEATURE_DEFAULTS} from '../../functions/wellnessDomain.js';
import {PRIVATE_DEFAULT} from '../../functions/memberData.js';
export function harness(){
 const now=Date.parse('2026-12-30T12:00:00Z'),store=new Map();let seq=0;
 const snap=path=>({exists:store.has(path),id:path.split('/').at(-1),data:()=>structuredClone(store.get(path))});
 const ref=path=>({path,id:path.split('/').at(-1),get:async()=>snap(path),set:async d=>store.set(path,structuredClone(d)),collection:name=>query(path+'/'+name)});
 function query(path){const conditions=[];let limit=Infinity,order=null,cursor=null;return {doc:id=>ref(path+'/'+(id||'auto-'+(++seq))),add:async d=>{const r=ref(path+'/auto-'+(++seq));await r.set(d);return r;},where(k,op,v){conditions.push([k,op,v]);return this;},orderBy(k,d){order=[k,d];return this;},startAfter(c){cursor=c;return this;},limit(n){limit=n;return this;},get:async()=>({docs:[...store.keys()].filter(p=>p.startsWith(path+'/')&&p.split('/').length===path.split('/').length+1).map(snap).filter(s=>conditions.every(([k,op,v])=>op==='=='?s.data()[k]===v:s.data()[k]?.includes(v))).sort((a,b)=>order?.[0]==='__name__'?a.id.localeCompare(b.id):(b.data()[order?.[0]]||0)-(a.data()[order?.[0]]||0)).filter(s=>!cursor||s.id>cursor).slice(0,limit)})};}
 const db={doc:ref,collection:query,runTransaction:async fn=>{const writes=[];let wrote=false;const result=await fn({get:async r=>{if(wrote)throw Error('Read after write');return r.get();},set:(r,d)=>{wrote=true;writes.push(()=>store.set(r.path,structuredClone(d)));},create:(r,d)=>{wrote=true;writes.push(()=>{if(store.has(r.path))throw Error('Already exists');store.set(r.path,structuredClone(d));});},update:(r,d)=>{wrote=true;writes.push(()=>store.set(r.path,{...store.get(r.path),...structuredClone(d)}));},delete:r=>{wrote=true;writes.push(()=>store.delete(r.path));}});for(const write of writes)write();return result;}};
 const foods={searchFoods:async query=>[{id:1,name:query}],foodDetails:async id=>({foodId:id,name:'Source food',per100:{kcal:100,protein:4,carbohydrate:10,fat:5,fibre:1},source:'Livsmedelsverket'})};
 const run=(uid,action,payload={},overrides={})=>wellnessAction({uid,action,payload,db,now,identity:{email:uid+'@example.test',displayName:uid},admin:uid==='owner',fail:m=>{throw Error(m);},foods,...overrides});
 const cfg=structuredClone(FEATURE_DEFAULTS);cfg.family={...cfg.family,enabled:true,monthlyMinor:10000,yearlyMinor:100000,terms:'Reviewed terms'};cfg.coach.enabled=true;store.set('settings/memberFeatures',cfg);
 for(const uid of ['alice','bob','eve','owner'])store.set('memberPrivate/'+uid,{state:structuredClone(PRIVATE_DEFAULT),revision:1});
 return {run,store,db,now};
}
