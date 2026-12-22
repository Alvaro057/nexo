(async()=>{
  const still=()=>{const E=NX.game.eng;return !E.camAnim&&[...E.groups.values()].every(g=>Math.abs(g.rx-g.x)<0.5&&Math.abs(g.ry-g.y)<0.5)};
  for(let i=0;i<80&&!still();i++) await new Promise(r=>setTimeout(r,50)); // cámara y piezas quietas antes de tocar
  const P=(t,x,y,cv)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:9,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,buttons:t==='pointerup'?0:1}));
  const e=NX.game.eng, cv=e.cv, r=cv.getBoundingClientRect(), m=e.mech.parts[0];
  const toS=(wx,wy)=>[r.left+(wx-e.cam.x)*e.cam.z+r.width/2, r.top+(wy-e.cam.y)*e.cam.z+r.height/2];
  const n0=m.count(); const d=m.save().decoys.find(d=>{if(e.pickAt(d.x,d.y))return false;const [sx,sy]=toS(d.x,d.y);return document.elementFromPoint(sx,sy)===cv}); if(!d) return {popped:false, why:'sin holograma visible', fog:false}; const [x,y]=toS(d.x,d.y);
  P('pointerdown',x,y,cv); await new Promise(r=>setTimeout(r,40)); P('pointerup',x,y,cv); await new Promise(r=>setTimeout(r,150));
  const popped=m.count()===n0-1;
  const dbg={ptrs:e.ptrs?e.ptrs.size:null, world:e.toWorld(x-r.left,y-r.top).map(Math.round), d:[Math.round(d.x),Math.round(d.y)], s:e.s, pick:!!e.pickAt(d.x,d.y), drag:!!e.drag, pan:!!e.pan};
  e.fog=true; const tx=r.left+r.width*0.8, ty=r.top+r.height*0.3; P('pointerdown',tx,ty,cv); P('pointerup',tx,ty,cv);
  const fog=Math.abs(e.hover.sx-(tx-r.left))<2; e.fog=false;
  return {popped, n0, n1:m.count(), fog, dbg};
})()
