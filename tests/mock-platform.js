(()=>{
 const me = Math.random().toString(36).slice(2,8);
 const bc = new BroadcastChannel('mock');
 const rooms = {};
 function mkRoom(name){
   const R = {name, on:{}, peerFns:[], peers:new Map()};
   R.peers.set(me,{peer:me, by:'u'+me, isMe:true, sameTab:true, kind:'viewer', guest:false, presence:{}, updatedAt:Date.now()});
   const notify=()=>{ const arr=[...R.peers.values()].map(p=>Object.freeze({...p})); R.peerFns.forEach(f=>f({peers:arr,joined:[],left:[],updated:[]})); };
   R.notify=notify;
   R.api = { name,
     emit: async (topic,data)=>{ const msg={topic,data,peer:me,by:'u'+me,kind:'viewer',guest:false}; bc.postMessage({type:'ev',room:name,msg}); (R.on[topic]||[]).forEach(f=>f({...msg,isMe:true,sameTab:true})); },
     on:(topic,fn)=>{ (R.on[topic]=R.on[topic]||[]).push(fn); return ()=>{}; },
     presence: async (patch)=>{ const p=R.peers.get(me); p.presence={...p.presence,...patch}; p.updatedAt=Date.now(); bc.postMessage({type:'pres',room:name,peer:me,presence:p.presence}); notify(); },
     peers:()=>[...R.peers.values()],
     onPeers:(fn)=>{R.peerFns.push(fn); setTimeout(notify,0); return ()=>{}; },
     connected:()=>true, onConnection:(fn)=>{setTimeout(()=>fn(true),0); return ()=>{}},
     leave: async ()=>{ bc.postMessage({type:'leave',room:name,peer:me}); delete rooms[name]; } };
   rooms[name]=R; bc.postMessage({type:'hello',room:name,peer:me});
   return R;
 }
 const subs = {}; const key = p=>'mockdb:'+p;
 const snap = (path)=>{ const v=localStorage.getItem(key(path)); const d=v?JSON.parse(v):undefined; return {id:path.split('/').pop(), exists:!!v, data:()=>d, metadata:{fromCache:false,hasPendingWrites:false}}; };
 function dbNotify(path){ (subs[path]||[]).forEach(f=>f(snap(path))); }
 bc.onmessage = (e)=>{ const d=e.data; if(d.type==='db'){ dbNotify(d.path); return; } const R=rooms[d.room]; if(!R) return;
   if(d.type==='ev') (R.on[d.msg.topic]||[]).forEach(f=>f({...d.msg,isMe:false,sameTab:false}));
   if(d.type==='pres'||d.type==='hello'){ let p=R.peers.get(d.peer); if(!p){p={peer:d.peer,by:'u'+d.peer,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:{},updatedAt:Date.now()}; R.peers.set(d.peer,p); const mine=R.peers.get(me); bc.postMessage({type:'pres',room:d.room,peer:me,presence:mine.presence}); } if(d.presence){p.presence=d.presence;p.updatedAt=Date.now();} R.notify(); }
   if(d.type==='leave'){ R.peers.delete(d.peer); R.notify(); } };
 const write=(path,val)=>{ localStorage.setItem(key(path), JSON.stringify(val)); setTimeout(()=>dbNotify(path),1); bc.postMessage({type:'db',path}); };
 const deepMerge=(a,b)=>{ for(const k in b){ if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])) deepMerge(a[k],b[k]); else a[k]=b[k]; } return a; };
 const doc=(path)=>({ id:path.split('/').pop(), path, get: async()=>snap(path), delete: async()=>{ localStorage.removeItem(key(path)); setTimeout(()=>dbNotify(path),1); bc.postMessage({type:'db',path}); }, set: async(v)=>write(path, JSON.parse(JSON.stringify(v))),
   update: async(v)=>{ const s=snap(path); if(!s.exists) throw {code:'invalid_argument'}; write(path, deepMerge(JSON.parse(JSON.stringify(s.data())), JSON.parse(JSON.stringify(v)))); },
   onSnapshot:(fn)=>{ (subs[path]=subs[path]||[]).push(fn); setTimeout(()=>fn(snap(path)),5); return ()=>{ subs[path]=subs[path].filter(x=>x!==fn) }; } });
 const collection=(path)=>{ const q={ limit:()=>q, get: async()=>{ const docs=Object.keys(localStorage).filter(k=>k.startsWith(key(path)+'/') && k.slice(key(path).length+1).indexOf('/')<0).map(k=>snap(k.slice(7))); return {docs,size:docs.length,empty:!docs.length}; }, doc:(id)=>doc(path+'/'+id) }; return q; };
 const db = {doc, collection};
 const user = { id: async()=>'u'+me, me: async()=>({color:'#6fb7ff'}), profiles: async(ids)=>Object.fromEntries(ids.map(i=>[i,{name:'Jugador '+i.slice(1,4)}])) };
 const room = { join: async (name)=> (rooms[name]||mkRoom(name)).api };
 window.claude = { use: async (n)=> ({db, user, room}[n] || null) };
 window.MOCK_ME = me;
})();
