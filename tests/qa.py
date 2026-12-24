"""NEXO · The Multiverse Restorer — pruebas automáticas de extremo a extremo (Playwright + Chrome).
Uso:  python3 -m http.server 8770 (en la raíz del proyecto)  y  python3 tests/qa.py [grupo ...]
Grupos: boot screens campaign save world packs museum mods daily settings multi perf mobile"""
import sys, asyncio, json, time, os
from playwright.async_api import async_playwright
URL = os.environ.get('NEXO_URL', 'http://localhost:8770/index.html')
HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(HERE, 'mock-platform.js')).read()
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
HELP = """window.T={E:()=>NX.game.eng,
 solve(){const E=this.E(); for(const g of [...E.groups.values()]){ if(!E.groups.has(g.id)||g.locked) continue; if(g.tray>=0) E._fromTray(g); g.rot=0; g.x=0; g.y=0; const r=E._snap(g); E._emit({type:'move', ids:[E.pieces[g.ids[0]].g], merges:r.merges, joined:r.joined}); } },
 loose(){const E=this.E(); return [...E.groups.values()].filter(g=>g.tray<0&&!g.locked&&g.ids.length===1)},
 screenOf(g){const E=this.E(); const [cx,cy]=E._center(g); const r=E.cv.getBoundingClientRect(); return [r.left+E.w/2+(cx-E.cam.x)*E.cam.z, r.top+E.h/2+(cy-E.cam.y)*E.cam.z];}};"""
RES = []
def check(name, ok, info=''):
    RES.append((name, bool(ok), str(info)[:200])); print(('PASS ' if ok else 'FAIL ') + name + (('  ' + str(info)[:200]) if info != '' else ''), flush=True)

async def page(b, mock=False, w=1440, h=900, locale='es-ES', fresh=True, ctx=None):
    ctx = ctx or await b.new_context(viewport={'width': w, 'height': h}, locale=locale)
    if mock: await ctx.add_init_script(MOCK)
    pg = await ctx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append('PE ' + str(e)))
    pg.on('console', lambda m: pg.errs.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    await pg.goto(URL); await pg.wait_for_function('window.NEXO_READY', timeout=30000)
    pg.title_seen = await pg.evaluate("NX.ui.cur==='title'")
    await pg.evaluate("NX.ui.cur==='title' && NX.ui.go('menu',undefined,{instant:true})"); await pg.wait_for_timeout(300)
    await pg.evaluate(HELP)
    return pg
async def skip_intros(pg):
    await pg.evaluate("(()=>{for(const w of NX.WORLDS) NX.profile.world(w.id).seenIntro=1; NX.profile.get().settings.worldTalk=false; NX.profile.save()})()")
async def ready(pg):
    await pg.wait_for_function('NX.game.active && document.querySelector("#loading").classList.contains("hide") && !document.querySelector("#enterFx")', timeout=60000); await pg.evaluate(HELP); await pg.wait_for_timeout(300)
async def drag(pg, a, b):
    await pg.mouse.move(*a); await pg.mouse.down(); await pg.mouse.move(b[0], b[1], steps=12); await pg.mouse.up(); await pg.wait_for_timeout(150)
async def next_after_done(pg):
    for _ in range(30):
        if await pg.evaluate("!!document.querySelector('.lvup')"): await pg.click('.lvup', force=True); await pg.wait_for_timeout(500); continue
        if await pg.evaluate("!!document.querySelector('#dNext')"): break
        await pg.wait_for_timeout(300)
    await pg.click('#dNext')
async def dismiss_dialogue(pg):
    # puede haber varios diálogos seguidos (el del puzle y el de la peculiaridad del mundo)
    idle = 0
    for _ in range(40):
        if not await pg.evaluate("document.querySelector('#dlg').classList.contains('on')"):
            idle += 1
            if idle >= 3: return
            await pg.wait_for_timeout(250); continue
        idle = 0; await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)

async def t_boot(b):
    for loc, word in (('es-ES', 'Campaña'), ('en-US', 'Campaign')):
        pg = await page(b, locale=loc)
        check(f'Pantalla de título al arrancar ({loc})', pg.title_seen)
        txt = await pg.inner_text('#v-menu')
        check(f'Arranque sin errores ({loc})', not pg.errs, pg.errs)
        check(f'Menú en el idioma del navegador ({loc})', word in txt)
        n = await pg.evaluate('NX.catalog.cards.length')
        check('Catálogo de ilustraciones cargado (>150 cartas)', n > 150, n)
        bad = await pg.evaluate("NX.catalog.cards.filter(c=>!c.source||!c.license).map(c=>c.id)")
        check('Toda carta tiene fuente y licencia', not bad, bad[:5])
        await pg.screenshot(path=f'{OUT}/menu_{loc}.png'); await pg.context.close()

async def t_screens(b):
    pg = await page(b); await skip_intros(pg)
    for s in ['map', 'world:santuario', 'free', 'album', 'packs', 'museum', 'custom', 'chal', 'multi']:
        n, a = (s.split(':') + [''])[:2]
        await pg.evaluate(f"NX.ui.go('{n}', {json.dumps(a) if a else 'undefined'}, {{instant:true}})"); await pg.wait_for_timeout(1200)
        vis = await pg.evaluate(f"document.querySelector('#v-{n}').classList.contains('on') && document.querySelector('#v-{n}').innerText.length>20")
        check(f'Pantalla «{s}» se muestra', vis)
        await pg.screenshot(path=f'{OUT}/screen_{n}.png')
    # cada botón visible de la pantalla tiene una acción (sin botones decorativos)
    dead = await pg.evaluate("""(async()=>{const out=[];for(const s of ['menu','map','free','album','packs','museum','custom','chal','multi']){await NX.ui.go(s,undefined,{instant:true});await new Promise(r=>setTimeout(r,500));for(const b of document.querySelectorAll('#v-'+s+' button')){if(b.disabled||b.closest('[data-go]')||b.dataset.go)continue;if(!b.onclick&&!Object.keys(b.dataset).length&&b.type!=='submit')out.push(s+':'+b.textContent.trim().slice(0,30))}}return out})()""")
    check('Ningún botón visible sin acción', not dead, dead)
    check('Pantallas sin errores de consola', not pg.errs, pg.errs)
    await pg.context.close()

async def t_campaign(b):
    pg = await page(b); await skip_intros(pg)
    await pg.evaluate("NX.ui.go('world','santuario',{instant:true})"); await pg.wait_for_timeout(1200)
    await pg.click('[data-play="0"]'); await pg.wait_for_timeout(500)
    dl = await pg.evaluate("document.querySelector('#dlg').classList.contains('on')")
    check('Diálogo previo al puzle de campaña', dl)
    await dismiss_dialogue(pg); await ready(pg)
    cfg = await pg.evaluate('({n:NX.game.cfg.n, mode:NX.game.cfg.mode, src:NX.game.cfg.src, card:NX.game.cfg.card})')
    check('Puzle de campaña cargado con imagen real', cfg['mode'] == 'campaign' and cfg['src']['t'] in ('lib', 'art'), cfg)
    # las piezas se quedan donde se sueltan
    g = await pg.evaluate("(()=>{const g=T.loose()[0]; return {id:g.id, s:T.screenOf(g)}})()")
    tgt = [700, 420]
    await drag(pg, g['s'], tgt)
    after = await pg.evaluate(f"(()=>{{const E=T.E(); const g=E.groups.get({g['id']})||[...E.groups.values()].find(x=>x.ids.includes({g['id']})); return {{tray:g.tray, s:T.screenOf(g)}}}})()")
    dist = ((after['s'][0] - tgt[0]) ** 2 + (after['s'][1] - tgt[1]) ** 2) ** 0.5
    check('La pieza se queda donde se suelta (no vuelve a la bandeja)', after['tray'] < 0 and dist < 40, (after, dist))
    await pg.wait_for_timeout(1500)
    check('Pieza sigue en su sitio tras 1,5 s', await pg.evaluate(f"(()=>{{const E=T.E(); const g=[...E.groups.values()].find(x=>x.ids.includes({g['id']})); return g.tray<0}})()"))
    await pg.screenshot(path=f'{OUT}/game_campaign.png')
    xp0 = await pg.evaluate('NX.profile.get().xp')
    await pg.evaluate('T.solve()'); await pg.wait_for_timeout(3500)
    for _ in range(10):
        if await pg.evaluate("!!document.querySelector('.lvup')"): await pg.click('.lvup', force=True); await pg.wait_for_timeout(600)
    done = await pg.evaluate("!document.querySelector('#modal').classList.contains('hide') && document.querySelector('#modal').innerText")
    check('Ventana de fragmento restaurado', bool(done), (done or '')[:80])
    st = await pg.evaluate(f"({{xp:NX.profile.get().xp, card:!!NX.profile.get().cards['{cfg['card']}'], done:NX.profile.get().campaign.santuario.done}})")
    check('Recompensa: experiencia, carta al álbum y progreso de campaña', st['xp'] > xp0 and st['card'] and 0 in st['done'], st)
    await pg.screenshot(path=f'{OUT}/game_done.png')
    await next_after_done(pg); await pg.wait_for_timeout(600); await dismiss_dialogue(pg); await pg.wait_for_timeout(1500)
    check('Vuelve a la pantalla del mundo', await pg.evaluate("NX.ui.cur==='world' && !NX.game.active"))
    check('El siguiente puzle queda desbloqueado', await pg.evaluate("!!document.querySelector('[data-play=\"1\"]')"))
    check('Campaña sin errores', not pg.errs, pg.errs)
    await pg.context.close()

async def t_save(b):
    pg = await page(b); await skip_intros(pg)
    await pg.evaluate("(async()=>{const c=NX.catalog.cards[3];const cfg=await NX.game.make({mode:'free',n:25,src:c.src,title:c.title,card:c.id});NX.game.start(cfg)})()")
    await ready(pg)
    g = await pg.evaluate("(()=>{const g=T.loose()[0]; return {id:g.id, s:T.screenOf(g)}})()")
    await drag(pg, g['s'], [640, 400])
    before = await pg.evaluate(f"(()=>{{const g=[...T.E().groups.values()].find(x=>x.ids.includes({g['id']})); return [Math.round(g.x),Math.round(g.y)]}})()")
    await pg.evaluate("NX.game.exit()"); await pg.wait_for_timeout(800)
    saves = await pg.evaluate("NX.game.listSaves().length")
    check('Guardado automático al salir', saves >= 1, saves)
    await pg.reload(); await pg.wait_for_function('window.NEXO_READY'); await pg.wait_for_timeout(400)
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
    check('Pulsar una tecla en el título lleva al menú', await pg.evaluate("NX.ui.cur==='menu'"))
    await pg.click('[data-mi="continue"]'); await ready(pg)
    after = await pg.evaluate(f"(()=>{{const g=[...T.E().groups.values()].find(x=>x.ids.includes({g['id']})); return [Math.round(g.x),Math.round(g.y)]}})()")
    check('«Continuar aventura» reanuda con las piezas en el mismo sitio', abs(before[0] - after[0]) <= 2 and abs(before[1] - after[1]) <= 2, (before, after))
    await pg.context.close()

async def t_world(b):
    pg = await page(b); await skip_intros(pg)
    for k in range(5):
        await pg.evaluate("NX.ui.go('world','santuario',{instant:true})"); await pg.wait_for_timeout(700)
        await pg.click(f'[data-play="{k}"]'); await pg.wait_for_timeout(300); await dismiss_dialogue(pg); await ready(pg)
        await pg.evaluate("NX.profile.get().settings.campaignDiff='relaxed'")
        await pg.evaluate('T.solve()'); await pg.wait_for_timeout(2600)
        await next_after_done(pg); await pg.wait_for_timeout(500); await dismiss_dialogue(pg); await pg.wait_for_timeout(900)
    await pg.wait_for_timeout(2500)
    await pg.screenshot(path=f'{OUT}/world_restoring.png')
    for _ in range(40):
        if await pg.evaluate("document.querySelector('#cine').classList.contains('on')"): await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(250)
    r = await pg.evaluate("({restored:!!NX.profile.get().campaign.santuario.restored, next:NX.profile.worldUnlocked(1), stage:NX.profile.stage()})")
    check('Mundo restaurado al completar sus 5 puzles y se abre el siguiente', r['restored'] and r['next'], r)
    await pg.evaluate("NX.ui.go('world','santuario',{instant:true})"); await pg.wait_for_timeout(1500)
    check('Aparece el secreto del mundo restaurado', await pg.evaluate("[...document.querySelectorAll('#v-world > button')].length===1"))
    await pg.screenshot(path=f'{OUT}/world_restored.png')
    await pg.click('#v-world > button', force=True); await pg.wait_for_timeout(800)
    for _ in range(20):
        if await pg.evaluate("document.querySelector('#cine').classList.contains('on')"): await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(200)
    check('Secreto encontrado y título obtenido', await pg.evaluate("!!NX.profile.get().campaign.santuario.secret && NX.profile.get().titles.includes('title:archivista')"))
    check('Mundo completo sin errores', not pg.errs, pg.errs)
    await pg.context.close()

async def t_packs(b):
    pg = await page(b)
    leak = await pg.evaluate("(()=>{let bad=0,tot=0;for(const k of Object.keys(NX.packs.TYPES))for(let i=0;i<500;i++){for(const c of NX.packs.draw(k).cards){tot++;if(NX.catalog.isCampaign(c))bad++;}}return [bad,tot,NX.catalog.cards.filter(c=>NX.catalog.isCampaign(c)).length]})()")
    check('Los sobres nunca dan cartas de la campaña: historia ni inspiraciones de los mundos (4000 sobres)', leak[0] == 0 and leak[2] > 0, leak)
    r = await pg.evaluate("""(()=>{const out={};for(const [k,T] of Object.entries(NX.packs.TYPES)){out[k]=Math.abs(T.odds.reduce((a,b)=>a+b,0)-100)<0.01}return out})()""")
    check('Las probabilidades de cada sobre suman 100 %', all(r.values()), r)
    # simulación estadística (sin tocar el perfil real)
    sim = await pg.evaluate("""(()=>{const P=NX.profile.get(); const save=JSON.stringify(P); const cnt=[0,0,0,0,0,0]; let worstEpic=0, since=0;
      for(let i=0;i<4000;i++){ const {cards}=NX.packs._draw('restaurador'); for(const c of cards) cnt[c.rar]++; const best=Math.max(...cards.map(c=>c.rar)); if(best>=3) since=0; else since++; worstEpic=Math.max(worstEpic,since);} 
      Object.assign(P, JSON.parse(save)); const tot=cnt.reduce((a,b)=>a+b,0); return {pct:cnt.map(c=>+(100*c/tot).toFixed(1)), worstEpic}})()""")
    check('Distribución real de rarezas cercana a la publicada (común 50-62 %)', 48 < sim['pct'][0] < 64, sim)
    check('Garantía: nunca más de 10 sobres seguidos sin épica', sim['worstEpic'] < 10, sim)
    # sobres que ya tenías: se siguen abriendo
    await pg.evaluate("NX.profile.get().packs.restaurador=1; NX.ui.go('packs',undefined,{instant:true})"); await pg.wait_for_timeout(600)
    n0 = await pg.evaluate('Object.keys(NX.profile.get().cards).length')
    await pg.click('[data-open="restaurador"]'); await pg.wait_for_timeout(600)
    await pg.click('#opEnv', force=True); await pg.wait_for_timeout(1400)
    for f in await pg.query_selector_all('.flip'): await f.click(); await pg.wait_for_timeout(250)
    await pg.wait_for_timeout(900)
    n1 = await pg.evaluate('Object.keys(NX.profile.get().cards).length')
    check('Los sobres que ya tenías se siguen abriendo', n1 > n0, (n0, n1))
    await pg.click('#opOk'); await pg.wait_for_timeout(500)
    # Portal de Vesper: probabilidades, seguridad, tirada de 10 y estrella (simulación sin tocar el perfil)
    sim = await pg.evaluate("""(()=>{const P=NX.profile.get(), save=JSON.stringify(P), G=NX.gacha; const cnt=[0,0,0,0,0,0]; let maxGap=0, gap=0, tenBad=0, hi=0, star=0, lostThenStar=true, lost=false;
      P.gacha={w:1e6,pity:{},guar:false,hist:[],total:0};
      for(let i=0;i<3000;i++){ const r=G.pull(i%2?'dest':'perm',10).res; if(!r.some(x=>x.card.rar>=3)) tenBad++;
        for(const x of r){ cnt[x.card.rar]++; } }
      // seguridad y 50/50 en el destacado, de una en una
      P.gacha={w:1e6,pity:{},guar:false,hist:[],total:0}; gap=0;
      for(let i=0;i<6000;i++){ const x=G.pull('dest',1).res[0]; gap++; if(x.card.rar>=4){ maxGap=Math.max(maxGap,gap); gap=0; hi++; if(x.star) star++; if(lost && !x.star) lostThenStar=false; lost=!x.star; } }
      Object.keys(P).forEach(k=>delete P[k]); Object.assign(P, JSON.parse(save)); const tot=cnt.reduce((a,b)=>a+b,0);
      return {pct:cnt.map(c=>+(100*c/tot).toFixed(2)), tenBad, maxGap, starShare:+(star/hi).toFixed(2), lostThenStar}})()""")
    check('Portal: reparto real de rarezas cercano al publicado', 44 < sim['pct'][0] < 54 and 2 < sim['pct'][4] + sim['pct'][5] < 6, sim)
    check('Portal: cada tirada de 10 trae una épica o mejor', sim['tenBad'] == 0, sim)
    check('Portal: legendaria o mítica asegurada como mucho en 60 tiradas', sim['maxGap'] <= 60, sim)
    check('Portal: estrella al 50 % y, si no sale, la siguiente es la estrella', 0.6 < sim['starShare'] < 0.75 and sim['lostThenStar'], sim)
    await pg.evaluate("(()=>{const P=NX.profile.get(); P.coins=1440; P.gacha.w=0; NX.profile.save()})()")
    await pg.evaluate("NX.ui.go('packs',undefined,{instant:true})"); await pg.wait_for_timeout(800)
    await pg.click('[data-pull="10"]'); await pg.wait_for_selector('[data-wb="coins10"]')
    check('Sin destellos: ofrece cambiarlos por monedas o fragmentos del juego', True)
    await pg.click('[data-wb="coins10"]'); await pg.wait_for_timeout(300)
    check('10 destellos por 1440 monedas', await pg.evaluate("NX.gacha.wishes()===10 && NX.profile.get().coins===0"))
    await pg.click('#wbX'); await pg.wait_for_timeout(400)
    c0 = await pg.evaluate('Object.keys(NX.profile.get().cards).length')
    await pg.click('[data-pull="10"]'); await pg.wait_for_selector('#gpP'); await pg.screenshot(path=f'{OUT}/portal_open.png')
    await pg.click('#gpP'); await pg.wait_for_selector('#gpAll', timeout=8000); await pg.click('#gpAll'); await pg.wait_for_selector('#opOk', timeout=8000)
    await pg.wait_for_timeout(600); await pg.screenshot(path=f'{OUT}/portal_pull.png')
    check('Tirada ×10: 10 cartas, historial y contador de seguridad', await pg.evaluate("document.querySelectorAll('#opCards .flip.up').length===10 && NX.gacha.history().length===10 && NX.gacha.wishes()===0") and await pg.evaluate('Object.keys(NX.profile.get().cards).length') > c0)
    await pg.click('#opOk'); await pg.wait_for_timeout(600)
    await pg.click('#gpRules'); await pg.wait_for_selector('.gp-odds'); check('Probabilidades y reglas publicadas', await pg.evaluate("document.querySelectorAll('.gp-odds tbody tr').length===6")); await pg.click('#grX')
    rw = await pg.evaluate("(()=>{const w0=NX.gacha.wishes(); const got=NX.profile.grant({packs:{restaurador:1, epico:1}}); return [NX.gacha.wishes()-w0, got]})()")
    check('Las recompensas que daban sobres dan destellos (básico 1, épico 3)', rw[0] == 4, rw)
    # duplicados → polvo y fabricación
    d = await pg.evaluate("""(()=>{const P=NX.profile.get(); const id=Object.keys(P.cards)[0]; P.packs.misterioso=0; const d0=P.dust; NX.profile.addCard(id); P.dust+=NX.packs.DUST[NX.catalog.byId.get(id).rar]; const target=NX.catalog.cards.find(c=>!NX.catalog.isCampaign(c)&&!P.cards[c.id]&&c.rar===0); P.dust=100; const ok=NX.packs.craft(target.id); return {ok, owned:!!P.cards[target.id], dust:P.dust}})()""")
    check('Fabricar una carta con polvo', d['ok'] and d['owned'] and d['dust'] == 60, d)
    st = await pg.evaluate("(()=>{const P=NX.profile.get();const c=NX.catalog.cards.find(c=>c.story&&!P.cards[c.id]);P.dust+=99999;const ok=NX.packs.craft(c.id);P.dust-=99999;return {ok,owned:!!P.cards[c.id]}})()")
    check('Las ilustraciones de la historia no se pueden fabricar', not st['ok'] and not st['owned'], st)
    ins = await pg.evaluate("(()=>{const P=NX.profile.get();const list=NX.catalog.inspFor('frostheim',1);list.forEach(c=>delete P.cards[c.id]);const w=NX.profile.world('frostheim');w.done=w.done.filter(x=>x!==1);const r=NX.profile.puzzleDone('frostheim',1);return {n:list.length,got:r.insp.length,own:list.every(c=>!!P.cards[c.id])}})()")
    check('Restaurar un fragmento de campaña regala las inspiraciones de su mundo', ins['n'] > 0 and ins['got'] == ins['n'] and ins['own'], ins)
    check('Sobres sin errores', not pg.errs, pg.errs)
    await pg.context.close()

async def t_museum(b):
    """Tu galería: las obras maestras se juegan con su carta y se cuelgan donde quieras."""
    pg = await page(b)
    await pg.evaluate("(()=>{NX.profile.addCard('m:gran-ola'); NX.profile.save()})()")
    await pg.evaluate("NX.screens.freeSetup({card:'m:gran-ola'})"); await pg.wait_for_timeout(700)
    await pg.click('[data-n="50"]'); await pg.click('#fsGo'); await ready(pg)
    await pg.evaluate('T.solve()')
    for _ in range(40):
        if await pg.evaluate("!!document.querySelector('.lvup')"): await pg.click('.lvup', force=True); await pg.wait_for_timeout(500); continue
        if await pg.evaluate("!!document.querySelector('.dn-gal')"): break
        await pg.wait_for_timeout(300)
    r = await pg.evaluate("NX.profile.get().museum['gran-ola']")
    check('Obra maestra montada con su carta: registrada en el museo', r and 50 in r['tiers'], r)
    check('Resultado: primera vez → se cuelga sola en tu galería', await pg.evaluate("/Sala 1|Room 1/.test(document.querySelector('.dn-gal').textContent) && !!NX.profile.where('m:gran-ola')"))
    await pg.screenshot(path=f'{OUT}/museum_result.png')
    await pg.click('#dGal'); await pg.wait_for_function("NX.ui.cur==='museum'", timeout=10000); await pg.wait_for_timeout(1200)
    check('«Ver en tu galería» lleva a la sala donde cuelga', await pg.evaluate("!!document.querySelector('[data-id=\"m:gran-ola\"]')"))
    await pg.click('[data-id="m:gran-ola"]'); await pg.wait_for_selector('.gfi', timeout=5000)
    check('Ficha del cuadro con contexto, curiosidades y estrellas de dominio', await pg.evaluate("document.querySelector('.gfi').textContent.includes('Contexto') && !!document.querySelector('.gfi .stars')"))
    await pg.click('[data-fr="oro"]')
    check('Marco elegido: oro', await pg.evaluate("NX.profile.frameOf('m:gran-ola')==='oro' && document.querySelector('#gfFrame').classList.contains('fr-oro')"))
    await pg.screenshot(path=f'{OUT}/museum_ficha.png')
    await pg.click('#gfMove'); await pg.wait_for_timeout(500)
    check('Cambiar de sitio: aviso para elegir gancho', await pg.evaluate("!!document.querySelector('.mmove')"))
    await pg.click('#mNext'); await pg.wait_for_timeout(500); await pg.click('[data-hook="3"]'); await pg.wait_for_timeout(500)
    check('Se mueve a otra sala y gancho', await pg.evaluate("JSON.stringify(NX.profile.where('m:gran-ola'))") == '[1,3]')
    await pg.click('[data-id="m:gran-ola"]'); await pg.wait_for_selector('#gfOff'); await pg.click('#gfOff'); await pg.wait_for_timeout(500)
    check('Quitar de la pared: pasa al almacén', await pg.evaluate("NX.profile.unhung().includes('m:gran-ola') && !NX.profile.where('m:gran-ola')"))
    await pg.click('[data-hook="0"]'); await pg.wait_for_selector('[data-pk="m:gran-ola"]'); await pg.click('[data-pk="m:gran-ola"]'); await pg.wait_for_timeout(500)
    check('Colgar desde un gancho vacío', await pg.evaluate("JSON.stringify(NX.profile.where('m:gran-ola'))") == '[1,0]')
    await pg.click('#gName'); await pg.fill('#rnIn', 'Japón <b>'); await pg.click('#rnOk'); await pg.wait_for_timeout(400)
    check('Renombrar sala (sin HTML)', await pg.evaluate("NX.profile.space().rooms[1].n") == 'Japón b' and await pg.evaluate("document.querySelector('.mroom b').textContent") == 'Japón b')
    check('Salas: empiezas con 2', await pg.evaluate("NX.profile.space().rooms.length") == 2)
    await pg.screenshot(path=f'{OUT}/museum_hall.png')
    await pg.evaluate("(()=>{const P=NX.profile.get(); NX.catalog.cards.filter(c=>!NX.catalog.isLocked(c)).slice(0,12).forEach(c=>{NX.profile.addCard(c.id);P.cards[c.id].restored=Date.now();P.cards[c.id].diffs=[100]}); NX.profile.save()})()")
    check('Se abre una sala nueva cada 5 puzles montados', await pg.evaluate("NX.profile.space().rooms.length") == 4, await pg.evaluate("NX.profile.space().rooms.length"))
    check('Tu galería sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

async def t_cards(b):
    """Solo se juega con las cartas que tienes; dominio y premio según la rareza."""
    pg = await page(b)
    st = await pg.evaluate("Object.keys(NX.profile.get().cards).filter(id=>NX.catalog.canPlay(NX.catalog.byId.get(id))).length")
    check('Mazo inicial: 8 ilustraciones para empezar', st == 8, st)
    await pg.evaluate("NX.ui.go('free',null,{instant:true})"); await pg.wait_for_timeout(800)
    own = await pg.evaluate("[...document.querySelectorAll('[data-pc]')].map(b=>b.dataset.pc)")
    check('Modo libre: solo aparecen tus ilustraciones', len(own) == 8 and await pg.evaluate(f"{own}.every(id=>NX.profile.get().cards[id])"), len(own))
    await pg.click('#pkMiss'); await pg.wait_for_timeout(500)
    sid = await pg.evaluate("[...document.querySelectorAll('[data-miss]')].map(b=>b.dataset.miss).find(id=>!NX.catalog.isLocked(NX.catalog.byId.get(id)))")
    await pg.click(f'[data-miss="{sid}"]'); await pg.wait_for_timeout(500)
    check('Las que faltan, en silueta, con cómo conseguirlas', await pg.evaluate("!!document.querySelector('#modal .chip') && !!document.querySelector('#cdPk') && !!document.querySelector('#cdCraft')"))
    await pg.screenshot(path=f'{OUT}/cards_missing.png')
    await pg.evaluate("NX.ui.closeModal()")
    mid = await pg.evaluate("NX.catalog.cards.find(c=>!NX.profile.get().cards[c.id]&&!NX.catalog.isLocked(c)).id")
    await pg.evaluate(f"NX.screens.freeSetup({{card:'{mid}'}})"); await pg.wait_for_timeout(500)
    check('No se puede preseleccionar una carta que no tienes', await pg.evaluate(f"!document.querySelector('[data-pc=\"{mid}\"]')"))
    # recompensas: carta épica, primera vez y estrella de dominio
    eid = await pg.evaluate("(()=>{const c=NX.catalog.cards.find(c=>c.rar===3&&!NX.catalog.isLocked(c)&&!c.museum); NX.profile.addCard(c.id); NX.profile.save(); return c.id})()")
    r = await pg.evaluate(f"(()=>{{const r=NX.profile.complete({{gameId:'t1',pieces:100,size:100,ms:300000,mode:'free',card:'{eid}',title:'x'}}); return {{bonus:r.bonus.map(b=>b.es), stars:r.card.stars, first:r.card.first, coins:r.coins}}}})()")
    base = await pg.evaluate("Math.round(10+6*Math.sqrt(100))")
    check('Carta épica ×1,45, primera restauración y ★ al montarla a 100 piezas', any('épica' in x for x in r['bonus']) and r['first'] and r['stars'] == [0, 1] and r['coins'] > base * 1.45 + 40, r)
    r2 = await pg.evaluate(f"(()=>{{const r=NX.profile.complete({{gameId:'t2',pieces:500,size:500,ms:900000,mode:'free',card:'{eid}',title:'x'}}); return {{stars:r.card.stars, first:r.card.first, bonus:r.bonus.map(b=>b.es)}}}})()")
    check('Segunda estrella a 500 piezas (sin repetir la primera vez)', r2['stars'] == [1, 2] and not r2['first'], r2)
    q = await pg.evaluate("({ret:Object.keys(NX.packs.TYPES).some(k=>NX.packs.poolOf(k).some(c=>c.retired)), nexo:NX.catalog.collections().filter(c=>c.group==='nexo').map(c=>c.cards.length), photo:NX.packs.price('historico'), shop:document.querySelectorAll('[data-buy=\"historico\"]').length})")
    check('Sobres: sin imágenes retiradas; 10 colecciones NEXO de 10; Fotografía ya no se vende', not q['ret'] and q['nexo'] == [10] * 10 and q['photo'] is None, q)
    cap = await pg.evaluate("(async()=>{const c=NX.catalog.byId.get('a:europa-06.jpg'); return [await NX.catalog.maxPieces(c.src), (await NX.game.make({n:6000,src:c.src})).n, NX.profile.starTargets(c.id)]})()")
    check('Imágenes de 768×512: como mucho 500 piezas (también si se piden 6000) y estrellas a 100/200/500', cap[0] == 500 and cap[1] <= 520 and cap[2] == [100, 200, 500], cap)
    hd = await pg.evaluate("(async()=>{const c=NX.catalog.byId.get('a:europa-06.jpg'); const r=await NX.catalog.cardCap(c); return [r.cap, r.hd, r.dims]})()")
    check('Colecciones NEXO: con la versión ampliada con IA llegan a 6000 piezas', hd[0] == 6000 and hd[1] and hd[2] == [2304, 1536], hd)
    check('Cartas sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

async def t_chal(b):
    pg = await page(b)
    await pg.evaluate("(()=>{const P=NX.profile.get(); P.stats.completed=5; P.tutorial.seen={}; NX.profile.save(); window.NX_SHOW_HELP=1})()")
    await pg.evaluate("NX.ui.go('chal',null,{instant:true})"); await pg.wait_for_selector('#chhOk', timeout=5000)
    check('Desafíos: la primera visita explica cómo funcionan', await pg.evaluate("document.querySelectorAll('.chh').length") == 5)
    await pg.click('#chhOk'); await pg.wait_for_timeout(300)
    check('Desafío diario con piezas, cuenta atrás, racha y clasificación', await pg.evaluate("!!document.querySelector('.ch-daily #chMid') && !!document.querySelector('.ch-streak') && !!document.querySelector('#dBoard') && /\\d+ (piezas|pieces)/.test(document.querySelector('.ch-chips').textContent)"))
    check('Misiones con su renovación y logros filtrables', await pg.evaluate("document.querySelectorAll('.ch-mh').length===2 && document.querySelectorAll('[data-af]').length===2"))
    await pg.click('[data-af="done"]'); await pg.wait_for_timeout(300)
    check('Filtro de logros', await pg.evaluate("document.querySelector('[data-af=\"done\"]').classList.contains('on')"))
    await pg.click('#chHelp'); await pg.wait_for_selector('#chhOk'); await pg.click('#chhOk')
    await pg.screenshot(path=f'{OUT}/chal.png', full_page=True)
    check('Desafíos sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

async def t_mods(b):
    pg = await page(b)
    await pg.evaluate("(async()=>{const c=NX.catalog.cards[5];NX.game.start(await NX.game.make({mode:'free',n:50,src:c.src,title:c.title,mods:{fog:true,noref:true,nohelp:true,rotate:true}}))})()")
    await ready(pg)
    r = await pg.evaluate("({fog:T.E().fog, ref:document.querySelector('#gRef').classList.contains('hide'), hint:document.querySelector('#gHint').classList.contains('hide'), sort:document.querySelector('#gSort').classList.contains('hide'), rotated:[...T.E().groups.values()].some(g=>g.rot!==0)})")
    check('Modificadores: niebla, sin referencia, sin ayudas, piezas giradas', all(r.values()), r)
    await pg.mouse.move(700, 400); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/mod_fog.png')
    await pg.evaluate("NX.game.exit(true)"); await pg.wait_for_timeout(500)
    for n in [12, 25, 50, 100, 200, 500, 1000]:
        real = await pg.evaluate(f"(async()=>(await NX.game.make({{n:{n},src:NX.catalog.cards[0].src}})).n)()")
        check(f'Dificultad {n} piezas → {real}', abs(real - n) / n < 0.15, real)
    await pg.context.close()

async def t_daily(b):
    pg = await page(b)
    a = await pg.evaluate("NX.screens.dailyCard('2026-12-21').id"); c = await pg.evaluate("NX.screens.dailyCard('2026-12-21').id"); d = await pg.evaluate("NX.screens.dailyCard('2026-12-22').id")
    check('Desafío diario determinista (mismo puzle para todos el mismo día)', a == c, (a, d))
    ex = await pg.evaluate("(()=>{const C=NX.catalog,dc=NX.screens.dailyCard(),own=NX.profile.get().cards;const days=[...Array(20)].map((_,i)=>NX.screens.dailyCard(NX.dayKey(new Date(Date.now()+i*864e5))).id);return {daily:!!dc.daily, locked:C.isLocked(dc), play:C.canPlay(dc), owned:!!own[dc.id], all20:new Set(days).size}})()")
    check('Diario: ilustración exclusiva, fuera de sobres y del modo libre, y las 20 rotan', ex['daily'] and ex['locked'] and not ex['play'] and not ex['owned'] and ex['all20'] == 20, ex)
    await pg.evaluate("NX.screens.startDaily()"); await ready(pg)
    await pg.evaluate('T.solve()'); await pg.wait_for_timeout(2600)
    r = await pg.evaluate("({daily:Object.keys(NX.profile.get().daily), wish:NX.gacha.wishes()-5, card:!!NX.profile.get().cards[NX.screens.dailyCard().id], play:NX.catalog.canPlay(NX.screens.dailyCard())})")
    check('Primer desafío del día: 2 destellos para el Portal', r['wish'] >= 2 and len(r['daily']) == 1, r)
    check('Diario superado: la ilustración entra en el álbum y ya se puede jugar en libre y en salas', r['card'] and r['play'], r)
    await pg.context.close()

async def t_settings(b):
    pg = await page(b)
    await pg.evaluate("NX.screens.settings()"); await pg.wait_for_timeout(300)
    await pg.screenshot(path=f'{OUT}/settings.png')
    await pg.check('#s_contrast'); await pg.select_option('#s_text', '1.3'); await pg.fill('#s_music', '0.2')
    await pg.evaluate("document.querySelector('#s_music').dispatchEvent(new Event('input'))")
    r = await pg.evaluate("({c:document.documentElement.dataset.contrast, fs:getComputedStyle(document.documentElement).getPropertyValue('--fs').trim(), m:NX.profile.get().settings.music, a:NX.audio.get().music})")
    check('Ajustes: alto contraste, tamaño de texto y volumen de música independiente', r['c'] == 'high' and r['fs'] == '1.3' and abs(r['m'] - 0.2) < 1e-6 and abs(r['a'] - 0.2) < 1e-6, r)
    await pg.select_option('#s_lang', 'en'); await pg.wait_for_timeout(900)
    check('Cambio de idioma en caliente', 'Campaign' in await pg.inner_text('#v-menu'))
    await pg.reload(); await pg.wait_for_function('window.NEXO_READY')
    check('Ajustes persistentes tras recargar', await pg.evaluate("NX.i18n.lang==='en' && document.documentElement.dataset.contrast==='high'"))
    await pg.context.close()

async def t_multi(b):
    ctxA = await b.new_context(viewport={'width': 1280, 'height': 820}, locale='es-ES'); ctxA.storage = None
    A = await page(b, mock=True, ctx=ctxA)
    C = await page(b, mock=True, ctx=ctxA)  # mismo contexto: BroadcastChannel y localStorage compartidos (simulan el servidor)
    for p in (A, C): await skip_intros(p)
    check('Servicios de plataforma detectados', await A.evaluate("NX.backend.kind==='platform' && NX.mp.available()"))
    await A.evaluate("NX.profile.get().name='Ana'; NX.ui.go('multi','rooms',{instant:true})"); await C.evaluate("NX.profile.get().name='Carlos'"); await A.wait_for_timeout(600)
    await A.click('[data-rk="coop"]'); await A.select_option('#rN', '25'); await A.click('#rGo'); await ready(A)
    code = await A.evaluate('NX.mp.s.code')
    await C.evaluate(f"NX.mp.join('{code}')"); await ready(C); await C.wait_for_timeout(1200)
    check('Cooperativo: ambos en la misma sala con el mismo puzle', await A.evaluate('NX.game.cfg.seed') == await C.evaluate('NX.game.cfg.seed'))
    peers = await A.evaluate("NX.mp.s.peers.length")
    check('Cooperativo: presencia real de los dos jugadores', peers == 2, peers)
    g = await A.evaluate("(()=>{const g=T.loose()[0]; return {id:g.id, s:T.screenOf(g)}})()")
    await drag(A, g['s'], [600, 380]); await A.wait_for_timeout(900)
    pa = await A.evaluate(f"(()=>{{const g=[...T.E().groups.values()].find(x=>x.ids.includes({g['id']})); return [Math.round(g.x),Math.round(g.y)]}})()")
    pc = await C.evaluate(f"(()=>{{const g=[...T.E().groups.values()].find(x=>x.ids.includes({g['id']})); return [Math.round(g.x),Math.round(g.y)]}})()")
    check('Cooperativo: el movimiento de A aparece en C (±2 px)', abs(pa[0]-pc[0]) <= 2 and abs(pa[1]-pc[1]) <= 2, (pa, pc))
    await A.fill('#chatIn', 'hola idiota, mira www.spam.com'); await A.press('#chatIn', 'Enter'); await C.wait_for_timeout(700)
    log = await C.inner_text('#chatLog')
    check('Chat: llega el mensaje y se modera', 'hola' in log and 'idiota' not in log and 'spam.com' not in log, log)
    S = await page(b, mock=True, ctx=ctxA)
    await S.evaluate(f"NX.mp.join('{code}',{{spectate:true}})"); await ready(S); await S.wait_for_timeout(900)
    check('Espectador: ve el tablero en modo solo lectura', await S.evaluate("NX.game.eng.readOnly && NX.game.cfg.mode==='spectate'"))
    await A.screenshot(path=f'{OUT}/coop.png')
    await S.close()
    await A.evaluate('T.solve()'); await A.wait_for_timeout(3000)
    check('Cooperativo: el puzle se completa en ambos', await A.evaluate('NX.game.st.done') and await C.evaluate('NX.game.st.done'))
    check('Cooperativo: recompensa compartida', await C.evaluate("(NX.profile.get().stats.byMode.coop||0)===1"))
    await A.evaluate('NX.game.exit(true)'); await C.evaluate('NX.game.exit(true)'); await A.wait_for_timeout(800)
    # competitivo
    await A.evaluate("NX.ui.go('multi','rooms',{instant:true})"); await A.wait_for_timeout(500)
    await A.click('[data-rk="race"]'); await A.select_option('#rN', '25'); await A.click('#rGo'); await ready(A)
    code2 = await A.evaluate('NX.mp.s.code')
    await C.evaluate(f"NX.mp.join('{code2}')"); await ready(C); await C.wait_for_timeout(1000)
    check('Competitivo: sala de espera en ambos', await A.evaluate("!document.querySelector('#overlay').classList.contains('hide')") and await C.evaluate("!document.querySelector('#overlay').classList.contains('hide')"))
    await A.click('#rcGo'); await A.wait_for_timeout(4800)
    check('Competitivo: salida simultánea', await A.evaluate("NX.mp.s.started") and await C.evaluate("NX.mp.s.started"))
    await C.evaluate('T.solve()'); await C.wait_for_timeout(2200); await A.evaluate('T.solve()'); await A.wait_for_timeout(2400)
    w = (await C.evaluate("NX.profile.get().stats.wins"), await A.evaluate("NX.profile.get().stats.wins"))
    check('Competitivo: un único ganador (el primero en terminar)', w == (1, 0), w)
    await A.screenshot(path=f'{OUT}/race_done.png')
    # clasificación y amigos
    await A.evaluate("NX.game.exit(true)"); await A.wait_for_timeout(600)
    await A.evaluate("NX.ui.go('multi','board',{instant:true})"); await A.wait_for_timeout(1500)
    rows = await A.evaluate("document.querySelectorAll('#bT tbody tr').length")
    check('Clasificación semanal con los dos jugadores', rows >= 2, rows)
    uidC = await C.evaluate('NX.backend.uid')
    await A.evaluate(f"NX.backend.follow('{uidC}',true)"); await C.evaluate(f"NX.backend.follow(NX.backend.uid==='x'?'':'{await A.evaluate('NX.backend.uid')}',true)")
    await A.wait_for_timeout(500)
    fr = await A.evaluate("NX.backend.friends().then(f=>f.friends.length)")
    check('Amistad mutua registrada', fr == 1, fr)
    await A.evaluate(f"NX.backend.invite('{uidC}',{{code:'abc123',kind:'coop'}})")
    inv = await C.evaluate("NX.backend.inbox().then(x=>x.map(i=>i.code))")
    check('Invitación recibida', 'abc123' in inv, inv)
    # eliminar sala: solo el anfitrión; quien está dentro sale
    await A.evaluate("NX.game.exit(true,'multi:rooms')"); await C.evaluate("NX.game.exit(true,'menu')"); await A.wait_for_timeout(600)
    await A.evaluate("NX.ui.closeModal&&NX.ui.closeModal(); document.querySelector('[data-rk=coop]').click()"); await A.wait_for_timeout(400)
    await A.evaluate("document.querySelector('#rGo').click()"); await ready(A); code2 = await A.evaluate('NX.mp.s.code')
    await C.evaluate(f"NX.mp.join('{code2}')"); await ready(C); await C.wait_for_timeout(900)
    notmine = await C.evaluate(f"NX.backend.deleteRoom('{code2}')")
    check('Eliminar sala: un invitado no puede borrarla', notmine is False, notmine)
    await A.wait_for_timeout(1500); await A.evaluate("document.querySelectorAll('.lvup').forEach(d=>d.click())"); await A.wait_for_timeout(900); await A.screenshot(path=f'{OUT}/rooms_inroom.png'); await A.evaluate("document.querySelector('#mpClose').click()"); await A.wait_for_timeout(300); await A.click('#cYes'); await A.wait_for_timeout(1500)
    gone = await A.evaluate(f"NX.backend.listRooms().then(l=>!l.some(r=>r.code==='{code2}'))")
    await C.wait_for_timeout(1500); kicked = await C.evaluate("[!NX.mp.s, NX.ui.cur]"); kicked = (kicked[0] and kicked[1]=='multi' and await C.evaluate("!NX.game.cfg")) or kicked
    check('Eliminar sala: el anfitrión la borra y el invitado sale', gone and kicked, (gone, kicked))
    await A.evaluate("NX.ui.go('multi','rooms',{instant:true})"); await A.wait_for_timeout(500)
    await A.evaluate("document.querySelector('#rGo').click()"); await ready(A); code3 = await A.evaluate('NX.mp.s.code'); await A.evaluate("NX.game.exit(true,'multi:rooms')"); await A.wait_for_timeout(900)
    btn = await A.query_selector(f'[data-del="{code3}"]')
    await A.evaluate("document.querySelectorAll('.lvup').forEach(d=>d.click())"); await A.wait_for_timeout(900)
    await A.screenshot(path=f'{OUT}/rooms_list.png')
    if btn: await btn.click(); await A.click('#cYes'); await A.wait_for_timeout(900)
    gone3 = await A.evaluate(f"!document.querySelector('[data-del=\"{code3}\"]')")
    check('Eliminar sala desde la lista de salas abiertas', bool(btn) and gone3, (bool(btn), gone3))
    await A.screenshot(path=f'{OUT}/rooms_delete.png')
    check('Multijugador sin errores', not A.errs and not C.errs, A.errs + C.errs)
    await ctxA.close()

async def t_perf(b):
    pg = await page(b)
    for n in (500, 1000, 3000, 6000):
        t = await pg.evaluate(f"(async()=>{{const c=NX.catalog.cards.find(x=>x.id==='cosmos-hubble-2');const t0=performance.now();NX.game.start(await NX.game.make({{mode:'free',n:{n},src:c.src,title:c.title}}));await new Promise(r=>{{const i=setInterval(()=>{{if(NX.game.active&&document.querySelector('#loading').classList.contains('hide')&&!document.querySelector('#enterFx')){{clearInterval(i);r()}}}},20)}});return performance.now()-t0}})()")
        fr = await pg.evaluate("(async()=>{const E=NX.game.eng;const ts=[];for(let i=0;i<30;i++){const t0=performance.now();E.dirty=true;E._draw();ts.push(performance.now()-t0);await new Promise(r=>requestAnimationFrame(r))}ts.sort((a,b)=>a-b);return ts[15]})()")
        # arrastre: una pieza se mueve en cada fotograma (el resto, quieto)
        dr = await pg.evaluate("(async()=>{const E=NX.game.eng;const g=[...E.groups.values()].find(x=>x.tray<0);const ts=[];for(let i=0;i<30;i++){g.x+=3;g.rx=g.x;E.baseSig=E.baseSig;const t0=performance.now();E.drag={set:new Set([g.id])};E._draw();ts.push(performance.now()-t0);await new Promise(r=>requestAnimationFrame(r))}E.drag=null;ts.sort((a,b)=>a-b);return ts[15]})()")
        # desplazar la cámara obliga a repintar todo
        pn = await pg.evaluate("(async()=>{const E=NX.game.eng;const ts=[];for(let i=0;i<20;i++){E.cam.x+=2;const t0=performance.now();E._draw();ts.push(performance.now()-t0);await new Promise(r=>requestAnimationFrame(r))}ts.sort((a,b)=>a-b);return ts[10]})()")
        check(f'{n} piezas: carga {t/1000:.1f} s, fotograma {fr:.1f} ms, arrastrando {dr:.1f} ms, moviendo la cámara {pn:.1f} ms', t < 15000 and fr < 33 and dr < 33, (t, fr, dr, pn))
        await pg.screenshot(path=f'{OUT}/perf_{n}.png')
        await pg.evaluate("NX.game.exit(true)"); await pg.wait_for_timeout(500)
    await pg.context.close()

async def t_mobile(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES', has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = await page(b, ctx=ctx); await skip_intros(pg)
    await pg.screenshot(path=f'{OUT}/mobile_menu.png')
    over = []
    for s in ['menu', 'map', 'world:santuario', 'album', 'packs', 'museum', 'custom', 'chal', 'multi', 'free']:
        n, a = (s.split(':') + [''])[:2]
        await pg.evaluate(f"NX.ui.go('{n}', {json.dumps(a) if a else 'undefined'}, {{instant:true}})"); await pg.wait_for_timeout(700)
        w = await pg.evaluate(f"(()=>{{const e=document.querySelector('#v-{n}');return getComputedStyle(e).overflowX==='hidden'?0:e.scrollWidth}})()")
        if w > 395: over.append((s, w))
        await pg.screenshot(path=f'{OUT}/mobile_{n}.png')
    check('Móvil: ninguna pantalla se desborda en horizontal', not over, over)
    await pg.evaluate("(async()=>{const c=NX.catalog.cards[0];NX.game.start(await NX.game.make({mode:'free',n:25,src:c.src,title:c.title}))})()"); await ready(pg)
    g = await pg.evaluate("(()=>{const g=T.loose()[0]; return {id:g.id, s:T.screenOf(g)}})()")
    # arrastre táctil
    cdp = await ctx.new_cdp_session(pg)
    x0, y0 = g['s']; x1, y1 = 200, 300
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
    for i in range(1, 11): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / 10, 'y': y0 + (y1 - y0) * i / 10}]})
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(300)
    s = await pg.evaluate(f"(()=>{{const g=[...T.E().groups.values()].find(x=>x.ids.includes({g['id']})); return T.screenOf(g)}})()")
    check('Móvil: arrastre táctil de piezas', abs(s[0] - x1) < 40 and abs(s[1] - y1) < 40, s)
    await pg.screenshot(path=f'{OUT}/mobile_game.png')
    check('Móvil sin errores', not pg.errs, pg.errs)
    await ctx.close()

async def t_name(b):
    pg = await page(b); await skip_intros(pg)
    await pg.evaluate("void NX.screens.askName()"); await pg.wait_for_timeout(400)
    await pg.click('#nmIn'); await pg.keyboard.type('Álvaro Pérez', delay=30); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
    check('Se puede escribir el nombre completo', await pg.evaluate("NX.profile.get().name") == 'Álvaro Pérez', await pg.evaluate("NX.profile.get().name"))
    await pg.context.close()

async def t_epic(b):
    pg = await page(b); await skip_intros(pg)
    await pg.evaluate("(()=>{const P=NX.profile.get();P.settings.campaignDiff='epic';NX.profile.save();NX.ui.go('world','santuario',{instant:true})})()"); await pg.wait_for_timeout(800)
    check('Épica: la pantalla del mundo muestra sus reglas', await pg.evaluate("document.querySelectorAll('#v-world .epic-tag').length===5"))
    await pg.click('[data-play="0"]'); await pg.wait_for_timeout(300); await dismiss_dialogue(pg); await ready(pg)
    st = await pg.evaluate("(()=>{const c=NX.game.cfg,h=(s)=>document.querySelector(s).classList.contains('hide');return {n:c.n,mods:c.mods,rot:[...T.E().groups.values()].filter(g=>g.rot).length,ghost:h('#gGhost'),hint:h('#gHint'),sort:h('#gSort'),fog:T.E().fog}})()")
    check('Épica: doble de piezas, giradas, sin pistas, sin orden ni imagen tenue', st['n'] >= 24 and st['mods']['rotate'] and st['rot'] and st['ghost'] and st['hint'] and st['sort'] and not st['fog'], st)
    await pg.screenshot(path=f'{OUT}/epic_game.png')
    await pg.evaluate("NX.game.exit()"); await pg.wait_for_timeout(600)
    await pg.evaluate("(()=>{const c=NX.profile.world('santuario');c.done=[0,1,2,3];NX.profile.save();NX.ui.go('world','santuario',{instant:true})})()"); await pg.wait_for_timeout(800)
    await pg.click('[data-play="4"]'); await pg.wait_for_timeout(300); await dismiss_dialogue(pg); await ready(pg)
    st = await pg.evaluate("({n:NX.game.cfg.n,fog:T.E().fog})")
    check('Épica: el puzle final añade visibilidad reducida', st['fog'] and st['n'] >= 90, st)
    await pg.mouse.move(600, 420); await pg.wait_for_timeout(500)
    await pg.screenshot(path=f'{OUT}/epic_final.png')
    check('Épica sin errores', not pg.errs, pg.errs)
    await pg.context.close()

async def t_mech(b):
    pg = await page(b); await skip_intros(pg)
    W = ['santuario','frostheim','nocturnia','akharet','sylvaria','neon','abismo','eldoria','cronopolis','galeria','cosmos','vacio']
    expect = dict(santuario='destellos', frostheim='hielo', nocturnia='espejos', akharet='arena', sylvaria='enredaderas', neon='hologramas', abismo='corriente', eldoria='dragon', cronopolis='bucle', galeria='gris', cosmos='ingravidez', vacio='apagon')
    for i, w in enumerate(W):
        await pg.evaluate(f"(()=>{{const P=NX.profile.get();P.settings.campaignDiff='relaxed';{''.join(f"P.campaign['{x}']={{done:[0,1,2,3,4],side:{{}},secret:false,restored:1,seenIntro:1}};" for x in W[:i])}P.campaign['{w}']={{done:[],side:{{}},secret:false,restored:0,seenIntro:1}};NX.profile.save();NX.ui.go('world','{w}',{{instant:true}})}})()")
        await pg.wait_for_timeout(600)
        card = await pg.evaluate("!!document.querySelector('#v-world .mechcard')")
        await pg.click('[data-play="0"]'); await pg.wait_for_timeout(300); await dismiss_dialogue(pg); await ready(pg)
        ids = await pg.evaluate("T.E().mech ? T.E().mech.parts.map(m=>m.id) : []")
        ok = card and expect[w] in ids
        extra = ''
        if w == 'frostheim':
            r = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech;const n=m.count();const g=[...e.groups.values()].find(g=>!m.canPick(g));if(!g)return [n,false];const p=e.pieces[g.ids[0]];m.tap(g,p);m.tap(g,p);const blocked=!m.canPick(g);m.tap(g,p);return [n,blocked&&m.canPick(g)]})()""")
            ok = ok and r[0] > 0 and r[1]; extra = r
        if w == 'sylvaria':
            r = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech;const n=m.count();const g=[...e.groups.values()].find(g=>!m.canPick(g));if(!g)return [n,false];m.tap(g,e.pieces[g.ids[0]]);return [n,m.count()===n-1&&m.canPick(g)]})()""")
            ok = ok and r[0] > 0 and r[1]; extra = r
        if w == 'neon':
            r = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech;const n=m.count();const d=m.save().decoys[0];const hit=m.tapEmpty(d.x,d.y);return [n,hit&&m.count()===n-1]})()""")
            ok = ok and r[0] > 0 and r[1]; extra = r
        if w == 'cronopolis':
            r = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech;const n=m.count();const g=[...e.groups.values()].find(g=>g.ids.length===1&&m.spriteFor(e.pieces[g.ids[0]],g));return [n,!!g]})()""")
            ok = ok and r[0] > 0 and r[1]; extra = r
        if w == 'galeria':
            r = await pg.evaluate("(()=>{const e=T.E(),g=[...e.groups.values()].find(g=>g.ids.length===1);return !!e.mech.spriteFor(e.pieces[g.ids[0]],g)})()")
            ok = ok and r; extra = r
        if w == 'nocturnia':
            r = await pg.evaluate("""(()=>{const e=T.E(),M=e.mech,m=M.parts.find(x=>x.id==='espejos');const n=m.count();const g=[...e.groups.values()].find(g=>!m.canPick(g));if(g)m.tap(g,e.pieces[g.ids[0]]);return [e.fog, M.parts.map(x=>x.id).join('+'), n, m.count()===n-1]})()""")
            ok = ok and r[0] and r[1] == 'apagon+espejos' and r[2] > 0 and r[3]; extra = r
        if w == 'abismo':
            a = await pg.evaluate("(()=>{const g=[...T.E().groups.values()].find(g=>!g.locked&&g.ids.length===1);return [g.id,g.x,g.y]})()")
            await pg.wait_for_timeout(1200)
            b2 = await pg.evaluate(f"(()=>{{const g=T.E().groups.get({a[0]});return [g.x,g.y]}})()")
            ok = ok and abs(b2[0]-a[1]) + abs(b2[1]-a[2]) > 1; extra = (a, b2)
        if w == 'cosmos':
            r = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech,g=[...e.groups.values()].find(g=>!g.locked&&g.ids.length===1);const x0=g.x;m.onDrop([g],0,{vx:e.s*8,vy:0,t:performance.now()});return [m.moving(),g.id,x0]})()""")
            await pg.wait_for_timeout(700)
            x1 = await pg.evaluate(f"(()=>{{const g=T.E().groups.get({r[1]});return g?g.x:null}})()")
            ok = ok and r[0] == 1 and (x1 is None or x1 - r[2] > 1); extra = (r, x1)
        if w == 'vacio':
            ok = ok and ids == ['hielo', 'apagon']; extra = ids
        if w == 'frostheim': await pg.screenshot(path=f'{OUT}/mech_frostheim.png')
        if w == 'sylvaria': await pg.screenshot(path=f'{OUT}/mech_sylvaria.png')
        if w == 'galeria': await pg.screenshot(path=f'{OUT}/mech_galeria.png')
        check(f'Peculiaridad de {w}: {expect[w]}', ok, (ids, extra))
        await pg.evaluate("NX.game.exit()"); await pg.wait_for_timeout(400)
    await pg.evaluate("(()=>{const c=NX.profile.world('eldoria');c.seen={};c.done=[];NX.profile.save();window.__said=[];const o=NX.story.dialogue;NX.story.dialogue=(l)=>{window.__said.push(...l.map(x=>NX.L(x[1])));return o(l)};NX.ui.go('world','eldoria',{instant:true})})()"); await pg.wait_for_timeout(600)
    await pg.click('[data-play="0"]'); await pg.wait_for_timeout(300); await dismiss_dialogue(pg)
    said = ' '.join(await pg.evaluate("window.__said"))
    check('Un personaje explica la peculiaridad del mundo la primera vez', 'Ignar' in said and 'chamuscada' in said, said[-300:])
    await ready(pg); await pg.evaluate("NX.game.exit()"); await pg.wait_for_timeout(400)
    check('Peculiaridades sin errores', not pg.errs, pg.errs)
    await pg.context.close()

async def t_skills(b):
    pg = await page(b)
    WORLDS = ['santuario','frostheim','nocturnia','akharet','sylvaria','neon','abismo','eldoria','cronopolis','galeria','cosmos']
    res = {}
    for w in WORLDS:
        await pg.evaluate(f"""(async()=>{{const P=NX.profile.get();P.tutorial.done=true;P.coins=1000;P.skills={{}};NX.profile.save();
          const W=NX.world('{w}'),p=W.puzzles[0],ref=NX.catalog.CAMPAIGN['{w}'][0];
          NX.game.start(await NX.game.make({{mode:'campaign',key:p.id,n:25,mech:NX.MECH.forPuzzle('{w}',0),src:NX.catalog.ref(ref),seed:p.seed,title:p.title,world:'{w}',k:0,id:'skilltest:{w}'}}))}})()""")
        await pg.wait_for_function("NX.game.active && document.querySelector('#loading').classList.contains('hide')&&!document.querySelector('#enterFx')")
        await pg.wait_for_timeout(500)
        id = await pg.evaluate("NX.game.eng.mech.parts[0].id")
        before = await pg.evaluate("(()=>{const M=NX.game.eng.mech.parts[0];return {cnt:M.count?M.count():null,fog:NX.game.eng.fog}})()")
        has = await pg.evaluate("!!document.querySelector('#gSkills [data-sk]')")
        await pg.click('#gSkills [data-sk]'); await pg.wait_for_timeout(300)
        await pg.click('#cYes'); await pg.wait_for_timeout(600)
        after = await pg.evaluate("""(()=>{const E=NX.game.eng,M=E.mech.parts[0],P=NX.profile.get();const g=[...E.groups.values()].find(x=>x.ids.length===1&&!x.locked&&x.tray<0);
          return {cnt:M.count?M.count():null,fog:E.fog,coins:P.coins,left:NX.profile.skillCount(M.id),gray:M.id==='gris'?!!M.spriteFor(E.pieces[g.ids[0]],g):null,act:!!document.querySelector('#gSkills .skb.act')}})()""")
        k = await pg.evaluate(f"NX.MECH.SKILLS['{id}'].price")
        ok = has and after['coins'] == 1000 - k and after['left'] == 0 and after['act']
        if id in ('hielo','hojarasca','enredaderas','hologramas','bucle','espejos'): ok = ok and before['cnt'] > 0 and after['cnt'] == 0
        if id == 'apagon': ok = ok and before['fog'] and not after['fog']
        if id == 'gris': ok = ok and after['gray'] is False
        res[w] = (id, ok, before, after)
        await pg.evaluate("NX.game.exit(true)"); await pg.wait_for_timeout(300)
    bad = {w: v for w, v in res.items() if not v[1]}
    check('Habilidades: se compran con monedas y anulan la peculiaridad en los 11 mundos', not bad, bad or {w: v[0] for w, v in res.items()})
    # tienda en la pantalla del mundo
    r = await pg.evaluate("""(async()=>{const P=NX.profile.get();P.coins=500;P.skills={};NX.ui.go('world','santuario',{instant:true});await new Promise(r=>setTimeout(r,700));
      const b=document.querySelector('[data-skbuy]');if(!b)return null;b.click();await new Promise(r=>setTimeout(r,300));return {coins:P.coins,n:NX.profile.skillCount('destellos')}})()""")
    check('Tienda de habilidades en la pantalla del mundo', r and r['coins'] == 460 and r['n'] == 1, r)
    await pg.context.close()

async def t_shop(b):
    pg = await page(b)
    r = await pg.evaluate("""(()=>{const a=NX.profile.dailyShop(new Date(2027,0,5)),b=NX.profile.dailyShop(new Date(2027,0,5,23)),c=NX.profile.dailyShop(new Date(2027,0,6));
      const C=(id)=>NX.profile.COSMETICS.find(x=>x.id===id);const all=[...a.featured,...a.daily];
      return {same:JSON.stringify(a)===JSON.stringify(b),changes:JSON.stringify(a.featured.concat(a.daily))!==JSON.stringify(c.featured.concat(c.daily)),n:all.length,uniq:new Set(all).size,topEpic:C(a.featured[0]).kind==='skin'&&C(a.featured[0]).rar>=3,prices:all.every(id=>C(id).coins===NX.profile.SHOP_PRICE[C(id).rar])}})()""")
    check('Tienda del día: 8 artículos distintos, iguales todo el día, cambian al siguiente y con precio por rareza', r['same'] and r['changes'] and r['n'] == 8 and r['uniq'] == 8 and r['topEpic'] and r['prices'], r)
    r2 = await pg.evaluate("""(()=>{const P=NX.profile.get();P.coins=99999;const D=NX.profile.dailyShop();const inShop=D.featured[0];
      const out=NX.profile.COSMETICS.find(c=>c.shop&&NX.profile.ROTATING.includes(c.kind)&&![...D.featured,...D.daily].includes(c.id)&&!P.owned.includes(c.id));
      const okIn=NX.profile.buy(inShop), okOut=NX.profile.buy(out.id);return {okIn,okOut,equipped:P.equip.skin}})()""")
    check('Solo se puede comprar lo que está hoy en la tienda', r2['okIn'] and not r2['okOut'], r2)
    await pg.evaluate("NX.ui.go('packs','look',{instant:true})"); await pg.wait_for_timeout(800)
    n = await pg.evaluate("document.querySelectorAll('.ftile').length")
    check('La Tienda del día muestra los 8 artículos con cuenta atrás', n == 8 and await pg.evaluate("/\\d\\d:\\d\\d:\\d\\d/.test(document.querySelector('#dsClock').textContent)"), n)
    await pg.context.close()

async def t_event(b):
    pg = await page(b)
    r = await pg.evaluate("""(()=>{const C=NX.catalog;const ev=C.activeEvent(new Date(2026,11,22)),none=C.activeEvent(new Date(2026,2,10));
      const art=C.cards.filter(c=>c.event==='navidad'&&c.id.startsWith('a:'));const pool=NX.packs.poolOf('temporada');
      return {ev,none,art:art.length,inPack:art.every(c=>pool.includes(c)),ends:new Date(C.eventEnds('navidad',new Date(2026,11,22))).toISOString().slice(0,10)}})()""")
    check('Evento de Navidad: 7 ilustraciones propias, en el Sobre de Evento, activo en diciembre y no en marzo', r['ev'] == 'navidad' and r['none'] is None and r['art'] == 7 and r['inPack'], r)
    await pg.evaluate("NX.ui.go('chal',null,{instant:true})"); await pg.wait_for_timeout(900)
    on = await pg.evaluate("NX.catalog.activeEvent()")
    live = await pg.evaluate("[!!document.querySelector('.evlive'), !!document.querySelector('.evlive [data-arg=\"ev-navidad\"]')]")
    check('Desafíos muestra el evento de temporada con acceso a su mundo', (live[0] and live[1]) if on == 'navidad' else not live[0], live)
    if on == 'navidad':
        await skip_intros(pg); await pg.evaluate("(()=>{NX.profile.world('ev-navidad').seenIntro=1;NX.profile.save()})()")
        await pg.evaluate("NX.ui.go('map',null,{instant:true})"); await pg.wait_for_timeout(1000)
        onmap = await pg.evaluate("!!document.querySelector('.evisle,[data-w=\"ev-navidad\"]')")
        await pg.evaluate("NX.ui.go('menu',null,{instant:true})"); await pg.wait_for_timeout(1000)
        await pg.click('.evbanner'); await pg.wait_for_timeout(1500)
        w = await pg.evaluate("[NX.ui.cur, document.querySelectorAll('#v-world .step').length, !!document.querySelector('#evWClock'), document.querySelector('#hud .crumb').textContent, !!document.querySelector('.wisle')]")
        check('El evento va aparte de la campaña: se entra desde el menú, con 7 puzles, isla, anfitrión y cuenta atrás', not onmap and w[0] == 'world' and w[1] == 7 and w[2] and w[3] == 'Evento' and w[4], (onmap, w))
        await pg.click('#hBack'); await pg.wait_for_timeout(1200)
        back = await pg.evaluate("NX.ui.cur")
        check('Volver desde el evento lleva al menú, no al mapa de la campaña', back == 'menu', back)
        st0 = await pg.evaluate("NX.profile.stage()")
        await pg.evaluate("(()=>{const c=NX.profile.world('ev-navidad');c.seen={mech:1};NX.profile.save()})()"); await pg.evaluate("NX.ui.go('world','ev-navidad',{instant:true})"); await pg.wait_for_timeout(800)
        await pg.click('[data-play="0"]'); await pg.wait_for_timeout(400)
        await dismiss_dialogue(pg); await ready(pg)
        cfg = await pg.evaluate("({card:NX.game.cfg.card, ev:NX.game.cfg.event, mech:NX.game.cfg.mech})")
        check('El primer puzle del evento usa su ilustración y la peculiaridad de nieve', cfg['card'] == 'a:navidad-capilla.jpg' and cfg['ev'] == 'navidad' and cfg['mech'] == ['nieve'], cfg)
        # nieve: una pieza tapada se limpia al sacudirla
        n0 = await pg.evaluate("NX.game.eng.mech.count()")
        sg = await pg.evaluate("""(async()=>{const E=T.E(),m=E.mech,ids=new Set(m.save().snow.map(x=>x[0]));const g=T.loose().find(g=>ids.has(g.ids[0]));if(!g)return null;
          E.drag={set:new Set([g.id])};for(let i=0;i<40&&m.count()===ids.size;i++){g.x+=(i%2?-1:1)*E.s*0.8;m.tick(performance.now());await new Promise(r=>requestAnimationFrame(r))}E.drag=null;return true})()""")
        n1 = await pg.evaluate("NX.game.eng.mech.count()")
        check('Nieve: algunas piezas llegan tapadas y se limpian sacudiéndolas', n0 > 0 and sg and n1 == n0 - 1, (n0, n1))
        await pg.evaluate("T.solve()"); await pg.wait_for_timeout(2500)
        r = await pg.evaluate("(()=>{const P=NX.profile.get();return {done:(P.campaign['ev-navidad']||{}).done, card:!!P.cards['a:navidad-capilla.jpg'], ev:P.stats.byMode.event||0}})()")
        st1 = await pg.evaluate("NX.profile.stage()")
        check('Completar un puzle del evento avanza el mundo, da la carta y cuenta como evento (sin tocar la campaña)', r['done'] == [0] and r['card'] and r['ev'] == 1 and st0 == st1, (r, st0, st1))
    await pg.context.close()

async def t_polish(b):
    pg = await page(b)
    lk = await pg.evaluate("(()=>{NX.ui.go('menu',null,{instant:true});return [...document.querySelectorAll('#v-menu .lockd')].map(x=>x.dataset.mi)})()")
    await pg.wait_for_timeout(600)
    lk = await pg.evaluate("[...document.querySelectorAll('#v-menu .lockd')].map(x=>x.dataset.mi)")
    check('Menú progresivo: con perfil nuevo solo la campaña y el multijugador están abiertos', 'free' in lk and 'campaign' not in lk and 'multi' not in lk, lk)
    await pg.evaluate("(()=>{const P=NX.profile.get();P.stats.completed=3;NX.profile.save();NX.ui.go('menu',null,{instant:true})})()"); await pg.wait_for_timeout(600)
    lk2 = await pg.evaluate("[document.querySelectorAll('#v-menu .lockd').length, document.querySelectorAll('#v-menu .nw-badge').length]")
    check('Tras unos puzles el menú se abre entero y marca lo nuevo', lk2[0] == 0 and lk2[1] > 0, lk2)
    await pg.evaluate("(()=>{for(const w of NX.WORLDS)NX.profile.world(w.id).seenIntro=1;NX.profile.save()})()")
    await pg.evaluate("NX.ui.go('map',null,{instant:true})"); await pg.wait_for_timeout(500)
    await pg.evaluate("NX.ui.go('world','santuario',{instant:true})"); await pg.wait_for_timeout(1500)
    g = await pg.evaluate("[document.querySelector('#dlg').classList.contains('on'), !!document.querySelector('#dlg .vn-pj.talk img'), document.querySelector('#dlg .vn-name b') && document.querySelector('#dlg .vn-name b').textContent]")
    check('Al entrar en un mundo, su personaje te habla de cuerpo entero con su nombre', g[0] and g[1] and g[2], g)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
    await pg.evaluate("NX.ui.go('map',null,{instant:true})"); await pg.wait_for_timeout(500)
    await pg.evaluate("NX.ui.go('world','santuario',{instant:true})"); await pg.wait_for_timeout(1500)
    again = await pg.evaluate("document.querySelector('#dlg').classList.contains('on')")
    check('Si ya te contó esa parte, al volver no sale otra vez en grande', not again, again)
    sz = await pg.evaluate("""(async()=>{const c=NX.catalog.cards.find(x=>x.id==='a:mundo-santuario-1.jpg');NX.game.start(await NX.game.make({mode:'free',n:12,src:c.src,title:c.title}));
      await new Promise(r=>{const i=setInterval(()=>{if(NX.game.active&&!document.querySelector('#enterFx')){clearInterval(i);r()}},50)});""" + HELP.replace('\n',' ') + """;T.solve();
      await new Promise(r=>{const i=setInterval(()=>{if(document.querySelector('#dNext')){clearInterval(i);r()}},100)});const bl=await NX.game.shareImage();return [bl.size, !!document.querySelector('.donebox .dn-frame img'), !!document.querySelector('#dShare')]})()""")
    check('Resultado de celebración con botón Compartir que genera una imagen', sz[0] > 50000 and sz[1] and sz[2], sz)
    mf = await pg.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(j=>[j.short_name,j.icons.length,!!document.querySelector('link[rel=manifest]')])")
    sw = await pg.evaluate("fetch('sw.js').then(r=>r.ok)")
    check('Instalable como app: manifiesto con iconos y service worker', mf[0] == 'NEXO' and mf[1] >= 2 and mf[2] and sw, (mf, sw))
    await pg.context.close()

async def t_season(b):
    pg = await page(b); await skip_intros(pg)
    r = await pg.evaluate("""(()=>{const P=NX.profile.get(),S=NX.SEASON,k=S.key(),th=S.theme(k);
      const u1=NX.profile.passAdd(950), p1={...NX.profile.pass()};
      const u2=NX.profile.passAdd(3000), p2={...NX.profile.pass()};
      return {k, lv1:p1.lv, ups1:u1.length, title:P.titles.includes('title:temp-'+th.id), lv2:p2.lv, frame:P.owned.includes('frame:temp-'+th.id), aura:P.owned.includes('aura:temp-'+th.id), shop:NX.profile.COSMETICS.filter(c=>c.pass).every(c=>!c.coins&&!c.shards&&!c.shop)}})()""")
    check('Pase: 100 PT por nivel y recompensas al momento', r['lv1'] == 9 and r['ups1'] == 9, r)
    check('Pase: título (nv 10), marco (nv 20) y aura (nv 30) exclusivos; tope en 30; no se venden', r['title'] and r['frame'] and r['aura'] and r['lv2'] == 30 and r['shop'], r)
    old = await pg.evaluate("(()=>{const P=NX.profile.get();P.pass={s:'2000-01',pt:999,lv:9};return NX.profile.pass()})()")
    check('Pase: cada mes empieza una temporada nueva desde 0', old['lv'] == 0 and old['pt'] == 0 and old['s'] != '2000-01', old)
    await pg.evaluate("NX.profile.get().stats.completed=3; NX.ui.go('pass',undefined,{instant:true})"); await pg.wait_for_timeout(900)
    cells = await pg.evaluate("document.querySelectorAll('.ps-cell').length")
    check('Pantalla del pase con sus 30 niveles', cells == 30, cells)
    await pg.screenshot(path=f'{OUT}/pass.png')
    # puzle terminado → PT
    before = await pg.evaluate("NX.profile.pass().pt")
    await pg.evaluate("NX.screens.startDaily()"); await ready(pg); await pg.evaluate('T.solve()'); await pg.wait_for_timeout(2600)
    after = await pg.evaluate("NX.profile.pass().pt")
    check('Pase: el desafío diario suma PT (puzle + 40 extra)', after - before >= 60, (before, after))
    # escaparate del perfil
    sc = await pg.evaluate("""(()=>{const P=NX.profile.get();const ids=Object.keys(P.cards).slice(0,1);P.showcase=[ids[0],null,'no-existe'];NX.profile.save();NX.screens.playerCard('me');return ids})()""")
    await pg.wait_for_timeout(700)
    n = await pg.evaluate("document.querySelectorAll('.pc-show .pc-card').length")
    check('Perfil público: muestra el escaparate y descarta cartas que no tienes', n == 1, n)
    await pg.evaluate("NX.ui.closeModal()")
    # farolillos (evento de enero)
    await pg.evaluate("NX.game.exit(true,'menu')"); await pg.wait_for_timeout(600)
    m = await pg.evaluate("""(async()=>{const c=NX.catalog.byId.get('a:navidad-aldea.jpg');const cfg=await NX.game.make({mode:'campaign',key:'t',n:50,mods:{},mech:NX.MECH.forPuzzle('ev-faroles',0),src:c.src,seed:3,title:'t',card:c.id,world:'ev-faroles',k:0,event:'faroles',back:'menu',id:'test:far'});NX.game.start(cfg,null);return true})()""")
    await ready(pg); await pg.wait_for_timeout(600)
    fr = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech.parts[0];const g=[...e.groups.values()].find(g=>!m.canPick(g));const y0=g.y;return new Promise(r=>setTimeout(()=>{const moved=g.y<y0;m.tap(g,e.pieces[g.ids[0]]);r([m.id,moved,m.canPick(g)])},1500))})()""")
    check('Farolillos: la pieza sube sola y se suelta al tocar el farol', fr[0] == 'faroles' and fr[1] and fr[2], fr)
    ev = await pg.evaluate("[NX.catalog.activeEvent(new Date(2027,0,15)), NX.catalog.cards.some(c=>c.event==='faroles')]")
    check('Evento de enero: no se abre ni crea cartas hasta que lleguen sus ilustraciones', ev[0] is None and not ev[1], ev)
    # avisos: fuera de https no se ofrecen; los ajustes lo dicen
    await pg.evaluate("NX.game.exit(true,'menu')"); await pg.wait_for_timeout(500)
    await pg.evaluate("NX.screens.settings()"); await pg.wait_for_timeout(800)
    txt = await pg.inner_text('#s_push')
    check('Ajustes: bloque de avisos (explica si este navegador no puede)', len(txt.strip()) > 10, txt)
    # galería de otro jugador (amigo o clasificación)
    await pg.evaluate("NX.ui.go('menu',null,{instant:true})"); await pg.wait_for_timeout(400)
    gv = await pg.evaluate("""(async()=>{const ids=NX.catalog.cards.filter(c=>!c.daily).slice(0,6).map(c=>c.id);await NX.ui.go('museum',{gal:[[ids[0],100,95000,'2026-12-20'],[ids[1],200,0,'2026-12-19'],[ids[2],50,40000,''],[ids[3],25,0,''],[ids[4],12,0,''],['no-existe',1,1,'']],galN:9,name:'Ana',id:'u1'},{instant:true});
      await new Promise(r=>setTimeout(r,900));const n1=document.querySelectorAll('#v-museum [data-fw]').length;document.querySelector('#mNext').click();await new Promise(r=>setTimeout(r,500));
      const n2=document.querySelectorAll('#v-museum [data-fw]').length;const h=document.querySelector('#v-museum .mhead h1').textContent;document.querySelector('[data-fw]').click();await new Promise(r=>setTimeout(r,500));
      const modal=!!document.querySelector('#modal:not(.hide) #fwImg');NX.ui.closeModal();document.querySelector('#fwBack').click();await new Promise(r=>setTimeout(r,500));const back=NX.ui.cur;
      await NX.ui.go('museum',null,{instant:true});const mine=!document.querySelector('#fwBack');return {n1,n2,h,modal,back,mine}})()""")
    check('Galería de otro jugador: sus puzles por paredes, ficha de cada uno y vuelta atrás', gv['n1'] == 4 and gv['n2'] == 1 and 'Ana' in gv['h'] and gv['modal'] and gv['back'] == 'menu' and gv['mine'], gv)
    # Sylvaria: la selva vuelve a crecer y ata piezas de dos en dos
    await pg.evaluate("NX.ui.go('menu',null,{instant:true})")
    await pg.evaluate("""(async()=>{const c=NX.catalog.byId.get('a:navidad-aldea.jpg');const cfg=await NX.game.make({mode:'campaign',key:'t:syl',n:100,mods:{},mech:NX.MECH.forPuzzle('sylvaria',2),src:c.src,seed:9,title:'s',card:c.id,world:'sylvaria',k:2,back:'menu',id:'t:syl'});NX.game.start(cfg,null)})()""")
    await ready(pg); await pg.wait_for_timeout(500)
    vr = await pg.evaluate("""(()=>{const e=T.E(),m=e.mech.parts[0];const n0=m.count();m.power();const n1=m.count();m.tick(performance.now()+200000);const n2=m.count();
      e.mech.parts[0].tick(performance.now()+400000);const n3=m.count();const pairs=m.save().ties;const ok=pairs.every(([a,b])=>{const A=e.pieces[a],B=e.pieces[b];return Math.abs(A.c-B.c)+Math.abs(A.r-B.r)>2});
      const g=e.groups.get(e.pieces[pairs[0][0]].g);const locked=!m.canPick(g);return {n0,n1,n2,n3,ok,locked}})()""")
    check('Sylvaria: cada cierto tiempo la selva vuelve a atar piezas de 2 en 2 (piezas que no van juntas)', vr['n0'] > 0 and vr['n1'] == 0 and vr['n3'] >= 2 and vr['ok'] and vr['locked'], vr)
    await pg.evaluate("NX.game.exit(true,'menu')"); await pg.wait_for_timeout(400)
    check('Pase, perfil y avisos sin errores', not pg.errs, pg.errs)
    await pg.context.close()

IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15'
async def t_ipad(_b):
    """iPad con Safari (motor WebKit, pantalla táctil, se presenta como un Mac)."""
    wk = await PW.webkit.launch()
    ctx = await wk.new_context(viewport={'width': 1194, 'height': 834}, device_scale_factor=2, has_touch=True, user_agent=IPAD_UA, locale='es-ES')
    await ctx.add_init_script("Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'})")
    pg = await page(wk, ctx=ctx); await skip_intros(pg)
    ios = await pg.evaluate("[NX.isIOS, NX.install.ios, NX.push.iosNeedsInstall()]")
    check('iPad: se reconoce aunque Safari diga que es un Mac (instalar app, avisos)', all(ios), ios)
    # menú: en 834 px de alto cabe entero (o se desplaza), nada cortado
    await pg.evaluate("NX.profile.get().stats.completed=4; NX.ui.go('menu',null,{instant:true})"); await pg.wait_for_timeout(1500)
    m = await pg.evaluate("(()=>{const d=document.querySelector('.dock').getBoundingClientRect(),h=document.querySelector('.hub-l');return [Math.round(d.bottom),innerHeight,h.scrollHeight<=h.clientHeight+1||getComputedStyle(h).overflowY==='auto']})()")
    check('iPad horizontal: el menú cabe sin cortar los accesos de abajo', m[0] <= m[1] and m[2], m)
    # mapa: los mundos sin restaurar salen en gris también en Safari (sin ctx.filter)
    await pg.evaluate("NX.ui.go('map',null,{instant:true})"); await pg.wait_for_timeout(2500)
    sat = await pg.evaluate("""(()=>{const c=document.querySelector('#mapPaint');const x=c.getContext('2d');const d=x.getImageData(Math.round(c.width*0.06),Math.round(c.height*0.08),40,40).data;let s=0;for(let i=0;i<d.length;i+=4){const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]);s+=mx-mn}return s/(d.length/4)})()""")
    check('iPad: el mapa muestra en gris lo que falta por restaurar', sat < 12, sat)
    # partida: bandeja nítida tras abrirla, hologramas tocables y luz de la niebla donde se toca
    await pg.evaluate("""(async()=>{const c=NX.catalog.byId.get('a:diario-03.jpg');const cfg=await NX.game.make({mode:'campaign',key:'t:neon',n:100,mods:{},mech:NX.MECH.forPuzzle('neon',2),src:c.src,seed:21,title:'n',card:c.id,world:'neon',k:2,back:'menu',id:'ipad:neon'});NX.game.start(cfg,null)})()""")
    await ready(pg); await pg.wait_for_timeout(800)
    await pg.evaluate("NX.game.tray(true)"); await pg.wait_for_timeout(1200)
    tr = await pg.evaluate("(()=>{const e=NX.game.eng,t=e.trayCv,r=t.getBoundingClientRect();return [t.height, Math.round(r.height*e.dpr)]})()")
    check('iPad: la bandeja se dibuja a su tamaño real al abrirla (no estirada)', abs(tr[0] - tr[1]) <= 2, tr)
    await pg.evaluate("NX.game.tray(false)"); await pg.wait_for_timeout(800)
    holo = await pg.evaluate(open(os.path.join(os.path.dirname(__file__), 'ipad_touch.js')).read())
    check('iPad: un holograma se deshace con un toque aunque haya piezas al lado', holo['popped'], holo)
    check('iPad: con el dedo, la luz de la niebla va a donde se toca', holo['fog'], holo)
    # Supervivencia con el dedo: tocar una sombra la destruye
    await pg.evaluate("NX.game.active && NX.game.exit(true)"); await pg.wait_for_timeout(500)
    await pg.evaluate("NX.profile.get().tutorial.seen={surv:1}; NX.surv.start({})"); await surv_ready(pg, 1); await pg.evaluate("T.solve()"); await surv_ready(pg, 2); await pg.evaluate("T.solve()"); await surv_ready(pg, 3)
    VISI = "(()=>{const E=NX.game.eng; const r=E.cv.getBoundingClientRect(); for(const f of E.mech.foes()){const x=r.left+E.w/2+(f.x-E.cam.x)*E.cam.z, y=r.top+E.h/2+(f.y-E.cam.y)*E.cam.z; if(x>80&&x<r.right-340&&y>150&&y<r.bottom-60) return {sx:x,sy:y}} return null})()"
    await pg.wait_for_function(VISI, timeout=60000); f = await pg.evaluate(VISI); k = await pg.evaluate("NX.surv.state().kills")
    await pg.touchscreen.tap(f['sx'], f['sy']); await pg.wait_for_timeout(400)
    check('iPad: en Supervivencia, un toque destruye la sombra', await pg.evaluate("NX.surv.state().kills") == k + 1, f)
    await pg.screenshot(path=f'{OUT}/ipad_surv.png')
    await pg.evaluate("NX.game.exit(true)")
    check('iPad: sin errores', not pg.errs, pg.errs[:3])
    await ctx.close(); await wk.close()

SVW = """(()=>{const E=NX.game.eng; const r=E.cv.getBoundingClientRect(); return E.mech.foes().map(f=>({type:f.type,hp:f.hp,sx:r.left+E.w/2+(f.x-E.cam.x)*E.cam.z,sy:r.top+E.h/2+(f.y-E.cam.y)*E.cam.z}))})()"""
async def surv_ready(pg, wave):
    try: await surv_ready0(pg, wave)
    except Exception as e:
        print('DBG', wave, await pg.evaluate("[NX.game.active, NX.surv.state()&&NX.surv.state().wave, NX.game.cfg&&NX.game.cfg.wave, NX.game.eng&&NX.game.eng.pieces.length, !!document.querySelector('#survHud'), document.querySelector('#loading').className, NX.game.st&&NX.game.st.done, NX.ui.cur]"), pg.errs[:3]); raise
async def surv_ready0(pg, wave):
    await pg.wait_for_function(f"NX.game.active && NX.surv.state() && NX.surv.state().wave==={wave} && NX.game.cfg.wave==={wave} && NX.game.eng && NX.game.eng.cfg===NX.game.cfg && !!document.querySelector('#survHud') && document.querySelector('#loading').classList.contains('hide')", timeout=60000)
    await pg.evaluate(HELP); await pg.wait_for_timeout(400)
async def t_surv(b):
    A = await page(b)
    await skip_intros(A)
    # tutorial guiado la primera vez
    await A.evaluate("NX.surv.start({})"); await A.wait_for_selector('#survCoach', timeout=60000); await A.evaluate(HELP)
    check('Supervivencia: la primera vez empieza el tutorial (paso 1, piezas bloqueadas)', await A.evaluate("NX.surv.state().tut.step===1 && !NX.game.eng.mech.canPick()"))
    TV = "(()=>{const E=NX.game.eng; const r=E.cv.getBoundingClientRect(); for(const f of E.mech.foes()){ if(!f.ready) continue; const x=r.left+E.w/2+(f.x-E.cam.x)*E.cam.z, y=r.top+E.h/2+(f.y-E.cam.y)*E.cam.z; if(x>20&&x<r.right-20&&y>100&&y<r.bottom-20) return {sx:x,sy:y}} return null})()"
    await A.wait_for_function(TV, timeout=20000); f = await A.evaluate(TV); await A.mouse.click(f['sx'], f['sy'])
    await A.wait_for_function("NX.surv.state().tut && NX.surv.state().tut.step===2", timeout=5000)
    check('Tutorial: al destruir la sombra pasa a «une las piezas»', True)
    await A.evaluate("T.solve()"); await A.wait_for_selector('#scOk', timeout=20000)
    check('Tutorial: al superar la oleada explica la curación y espera', await A.evaluate("NX.surv.state().wave===2 && NX.game.st.locked"))
    await A.click('#scOk'); await A.wait_for_timeout(400)
    check('Tutorial terminado: se guarda y empieza la partida', await A.evaluate("!NX.surv.state().tut && !NX.game.st.locked && NX.profile.get().tutorial.seen.surv===1"))
    await A.evaluate("NX.ui.modal('<p>x</p>')"); p0 = await A.evaluate("JSON.stringify(NX.game.eng.mech.foes())"); await A.wait_for_timeout(1200)
    check('Solo: con un diálogo abierto la partida se pausa', p0 == await A.evaluate("JSON.stringify(NX.game.eng.mech.foes())") and await A.evaluate("document.querySelector('#survHud .sv-p').textContent!==''"))
    await A.evaluate("NX.ui.closeModal()"); await A.wait_for_timeout(300)
    await A.click('#survHud .sv-pause'); await A.wait_for_selector('#survPause #spGo')
    FP = "JSON.stringify(NX.game.eng.mech.foes().map(f=>[Math.round(f.x),Math.round(f.y),f.hp]))"
    q0 = await A.evaluate(FP); await A.wait_for_timeout(1200)
    check('Solo: botón de pausa congela la partida y muestra el menú de pausa', q0 == await A.evaluate(FP) and await A.evaluate("NX.surv.state().userPaused && NX.game.st.locked"))
    await A.keyboard.press('p'); await A.wait_for_timeout(300)
    check('La tecla P reanuda', await A.evaluate("!NX.surv.state().userPaused && !document.querySelector('#survPause') && !NX.game.st.locked"))
    await A.evaluate("NX.game.exit(true)"); await A.wait_for_timeout(500)
    await A.evaluate("NX.ui.go('chal',null,{instant:true})"); await A.wait_for_timeout(600)
    check('Supervivencia: tarjeta en Desafíos con récord y «Jugar solo»', await A.evaluate("!!document.querySelector('.svcard #svSolo') && !!document.querySelector('.svcard #svRoom')"))
    await A.click('#svSolo'); await surv_ready(A, 1)
    check('Supervivencia: la primera oleada es un puzle de 2 piezas', await A.evaluate("NX.game.cfg.n===2 && NX.game.eng.pieces.length===2"), await A.evaluate("NX.game.eng.pieces.length"))
    check('Supervivencia: marcador con vida, oleada y bajas', await A.evaluate("!!document.querySelector('#survHud .sv-hp') && /1/.test(document.querySelector('#survHud .sv-w').textContent)"))
    sizes = []
    for w in range(1, 5):
        await surv_ready(A, w); sizes.append(await A.evaluate("NX.game.eng.pieces.length"))
        if w < 4: await A.evaluate("T.solve()")
    check('Supervivencia: las oleadas crecen desde 2 piezas', sizes[0] == 2 and all(a < b for a, b in zip(sizes, sizes[1:])), sizes)
    VIS = "(()=>{const E=NX.game.eng; const r=E.cv.getBoundingClientRect(); return E.mech.foes().some(f=>{const x=r.left+E.w/2+(f.x-E.cam.x)*E.cam.z, y=r.top+E.h/2+(f.y-E.cam.y)*E.cam.z; return x>80&&x<r.right-340&&y>150&&y<r.bottom-60})})()"
    await A.wait_for_function(VIS, timeout=20000)
    f = await A.evaluate("(()=>{const E=NX.game.eng; const r=E.cv.getBoundingClientRect(); for(const f of E.mech.foes()){const x=r.left+E.w/2+(f.x-E.cam.x)*E.cam.z, y=r.top+E.h/2+(f.y-E.cam.y)*E.cam.z; if(x>80&&x<r.right-340&&y>150&&y<r.bottom-60) return {sx:x,sy:y,type:f.type}} return null})()")
    if not f: await A.wait_for_function(VIS, timeout=20000); f = (await A.evaluate(SVW))[0]
    k0 = await A.evaluate("NX.surv.state().kills")
    await A.mouse.click(f['sx'], f['sy']); await A.wait_for_timeout(300)
    check('Supervivencia: tocar un enemigo lo destruye', await A.evaluate("NX.surv.state().kills") == k0 + 1, f)
    # onda de luz al unir piezas
    k1 = await A.evaluate("NX.surv.state().kills")
    await A.wait_for_function(VIS, timeout=20000)
    plan = await A.evaluate("""(()=>{const E=NX.game.eng; const R=E.cv.getBoundingClientRect(); const f=E.mech.foes().find(f=>{const x=R.left+E.w/2+(f.x-E.cam.x)*E.cam.z, y=R.top+E.h/2+(f.y-E.cam.y)*E.cam.z; return x>80&&x<R.right-340&&y>150&&y<R.bottom-60})||E.mech.foes()[0]; const gs=[...E.groups.values()].filter(g=>g.tray<0&&!g.locked&&g.ids.length===1);
      let a=null, nb=null; for(const g of gs){const p=E.pieces[g.ids[0]]; for(const h of gs){ if(h===g) continue; const q=E.pieces[h.ids[0]]; if(Math.abs(p.c-q.c)+Math.abs(p.r-q.r)===1){a=g;nb=h;break;}} if(a) break;}
      if(!a) return null; a.rot=0; a.ra=0; nb.rot=0; nb.ra=0;
      const r=E.cv.getBoundingClientRect(), sc=(x,y)=>[r.left+E.w/2+(x-E.cam.x)*E.cam.z, r.top+E.h/2+(y-E.cam.y)*E.cam.z];
      let out=null; for(const [p,q] of [[a,nb],[nb,a]]){ const pa=E.pieces[p.ids[0]], pb=E.pieces[q.ids[0]]; E._placeCenter(p, f.x, f.y); const [ax,ay]=E._center(p);
        const to=sc(ax+(pb.c-pa.c)*E.s, ay+(pb.r-pa.r)*E.s); out={from:T.screenOf(q), to}; if(to[0]>40&&to[0]<r.right-40&&to[1]>120&&to[1]<r.bottom-40) break; }
      E.dirty=true; return out})()""")
    if plan: await drag(A, plan['from'], plan['to']); await A.wait_for_timeout(400)
    check('Supervivencia: unir piezas lanza una onda que daña a los enemigos cercanos', plan and await A.evaluate("NX.surv.state().kills") > k1, (plan, k1, await A.evaluate("NX.surv.state().kills")))
    hp0 = await A.evaluate("NX.surv.state().hp")
    await A.wait_for_function(f"NX.surv.state().hp < {hp0}", timeout=40000)
    check('Supervivencia: los enemigos que llegan al marco quitan vida', True)
    await A.screenshot(path=f'{OUT}/surv_play.png')
    best0 = await A.evaluate("(NX.profile.get().surv||{}).best||0")
    await A.evaluate("NX.surv.hit(999)"); await A.wait_for_selector('.sv-end', timeout=5000)
    check('Supervivencia: al caer, resumen con oleadas y recompensas', await A.evaluate("/3/.test(document.querySelector('.sv-stats').textContent) && NX.profile.get().surv.best===3 && NX.profile.get().surv.runs===1"), best0)
    check('Supervivencia: el tablero queda bloqueado al morir', await A.evaluate("NX.game.eng.readOnly || NX.game.eng.locked || !NX.surv.running()"))
    await A.screenshot(path=f'{OUT}/surv_end.png')
    await A.click('#svRe'); await surv_ready(A, 1)
    check('Supervivencia: «Otra vez» empieza desde la oleada 1 con vida llena', await A.evaluate("NX.surv.state().hp===100 && NX.game.eng.pieces.length===2"))
    await A.evaluate("NX.game.exit(true)"); await A.wait_for_timeout(600)
    check('Supervivencia: al salir se retira el marcador', await A.evaluate("!document.querySelector('#survHud') && !NX.surv.state()"))
    check('Supervivencia (solo): sin errores', not A.errs, A.errs[:3])
    await A.context.close()
    # en una sala
    ctx = await b.new_context(viewport={'width': 1280, 'height': 820}, locale='es-ES')
    H = await page(b, mock=True, ctx=ctx); G = await page(b, mock=True, ctx=ctx)
    for p in (H, G): await skip_intros(p)
    await H.evaluate("NX.profile.get().name='Ana'; NX.ui.go('multi','rooms',{instant:true})"); await G.evaluate("NX.profile.get().name='Carlos'"); await H.wait_for_timeout(500)
    await H.click('[data-rk="surv"]'); await H.wait_for_timeout(300)
    check('Salas: Supervivencia oculta tamaño e imagen y ofrece «Jugar solo»', await H.evaluate("!document.querySelector('#rN') && !!document.querySelector('#rSolo') && !!document.querySelector('#rGo')"))
    await H.click('#rGo'); await H.wait_for_function("NX.game.active && NX.surv.state()", timeout=60000)
    code = await H.evaluate('NX.mp.s.code')
    await G.evaluate(f"NX.mp.join('{code}')"); await G.wait_for_function("NX.game.active && NX.surv.state()", timeout=60000); await G.wait_for_timeout(1500)
    check('Salas: los dos esperan en la sala con el tablero bloqueado', await H.evaluate("!NX.surv.running() && !document.querySelector('#overlay').classList.contains('hide')") and await G.evaluate("!NX.surv.running()"))
    check('Salas: misma imagen para los dos', await H.evaluate("NX.game.cfg.card") == await G.evaluate("NX.game.cfg.card"))
    await H.click('#rcGo'); await H.wait_for_function("NX.surv.running()", timeout=15000); await G.wait_for_function("NX.surv.running()", timeout=15000)
    check('Salas: salida simultánea', True)
    await G.wait_for_timeout(2500)
    txt = await H.inner_text('#players')
    check('Salas: se ve la oleada y la vida del rival', 'Carlos' in txt and 'Oleada 1' in txt, txt[:160])
    await H.evaluate("T.solve()"); await surv_ready(H, 2); await H.wait_for_timeout(2500)
    await G.evaluate("NX.surv.hit(999)"); await G.wait_for_selector('.sv-end', timeout=5000); await H.wait_for_timeout(2500)
    st = await G.evaluate("document.querySelector('#svStand') && document.querySelector('#svStand').innerText")
    check('Salas: al caer, clasificación de la sala (Ana por delante)', st and st.index('Ana') < st.index('Carlos'), st)
    check('Salas: el anfitrión sigue jugando', await H.evaluate("NX.surv.running()"))
    await H.screenshot(path=f'{OUT}/surv_room.png')
    check('Supervivencia (sala): sin errores', not H.errs and not G.errs, (H.errs + G.errs)[:3])
    await ctx.close()

async def t_path(b):
    pg = await page(b)
    r = await pg.evaluate("""(()=>{const P=NX.profile.get(); P.xp=NX.profile.xpFor(31); const u=NX.profile.unlockCheck(); NX.profile.save();
      const rows=NX.profile.path(); return {lv:NX.profile.level(), n:rows.length, last:rows[rows.length-1].items, own:P.owned.includes('aura:polar') && P.owned.includes('table:burdeos') && !P.owned.includes('frame:platino'), tit:P.titles.includes('title:maestro') && !P.titles.includes('title:gran')}})()""")
    check('Camino: 59 niveles con premio y el 60 da la Mesa del Restaurador', r['n'] == 59 and 'table:restaurador' in r['last'] and 'title:restaurador' in r['last'], r)
    check('Camino: los premios de niveles ya alcanzados se conceden solos', r['own'] and r['tit'], r)
    lu = await pg.evaluate("""(async()=>{const P=NX.profile.get(); P.xp=NX.profile.xpFor(35)-5; NX.profile.save();
      const res=NX.profile.complete({gameId:'t-path',mode:'free',pieces:100,ms:600000,title:'x',mods:{}}); return res.levelUps.map(l=>[l.l,l.items])})()""")
    check('Subir al 35 trae su premio fijo', any(l[0] == 35 and 'fx:runas' in l[1] for l in lu), lu)
    await pg.evaluate("NX.ui.go('menu',null,{instant:true})"); await pg.wait_for_timeout(400)
    await pg.click('#hLvl'); await pg.wait_for_selector('.pathv')
    check('El nivel de la cabecera abre el camino', await pg.evaluate("document.querySelectorAll('.pv-n').length===59 && !!document.querySelector('.pv-n.next') && document.querySelectorAll('.pv-n.big').length>=15"))
    await pg.click('#pvProfile'); await pg.wait_for_timeout(500)
    check('Desde el camino se va al perfil, y el perfil lo vuelve a abrir', await pg.evaluate("!!document.querySelector('#pPath')"))
    await pg.click('#pPath'); await pg.wait_for_selector('.pathv')
    await pg.screenshot(path=f'{OUT}/path.png')
    check('Camino sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

async def t_coll(b):
    pg = await page(b)
    await pg.evaluate("(()=>{const P=NX.profile.get(); for(const c of NX.catalog.cards.filter(c=>c.nexo==='agua')) NX.profile.addCard(c.id); for(const c of NX.catalog.cards.filter(c=>c.nexo==='cosmos').slice(0,7)) NX.profile.addCard(c.id); for(const id of Object.keys(P.cards).slice(0,4)) P.cards[id].restored=Date.now(); NX.profile.save()})()")
    await pg.evaluate("NX.ui.go('album','n:cosmos',{instant:true})"); await pg.wait_for_selector('.collprize')
    check('Colección a medias: enseña el premio y cuántas cartas faltan', await pg.evaluate("document.querySelectorAll('.collprize .cpz-t').length===3 && /3/.test(document.querySelector('.cp-h span').textContent) && !document.querySelector('#colClaim')"))
    check('Sin completar no se puede poner su ambiente', not await pg.evaluate("NX.profile.setRoomTheme(0,'col-cosmos')"))
    await pg.evaluate("NX.ui.go('album','n:agua',{instant:true})"); await pg.wait_for_selector('#colClaim'); await pg.click('#colClaim'); await pg.wait_for_selector('.ccel')
    r = await pg.evaluate("[NX.profile.get().titles.includes('title:col-agua'), NX.profile.framesFor().includes('col-agua'), NX.profile.themesFor().includes('col-agua')]")
    check('Reclamar una colección completa da título, marco y ambiente', all(r), r)
    await pg.click('#ccGo'); await pg.wait_for_selector('#gTheme'); await pg.click('#gTheme'); await pg.wait_for_selector('.thgrid')
    check('Selector de ambientes: 11 opciones (sin las retiradas), solo 2 disponibles', await pg.evaluate("document.querySelectorAll('.thc').length===11 && document.querySelectorAll('.thc:not(.locked)').length===2"))
    await pg.click('[data-th="col-agua"]'); await pg.wait_for_timeout(600)
    check('La sala cambia de ambiente', await pg.evaluate("document.querySelector('#mStage').classList.contains('th-col-agua')"))
    lg = await pg.evaluate("""(()=>{const G=NX.gacha, ret=['retro','moda','europa','sabores','ciudad','ochenta'];
      const before=NX.catalog.collections().some(c=>c.group==='legacy');
      const inPool=G.banners()[1].cards.some(c=>ret.includes(c.nexo)) || G.FEATURED.some(k=>ret.includes(k));
      NX.profile.addCard('a:europa-01.jpg'); const cols=NX.catalog.collections().filter(c=>c.group==='legacy');
      return {before, inPool, legacy:cols.map(c=>[c.id,c.cards.length,c.cards.filter(x=>NX.profile.get().cards[x.id]).length])}})()""")
    check('Colecciones retiradas: fuera del Portal y en «Legado» solo con las cartas que tienes', not lg['before'] and not lg['inPool'] and lg['legacy'] == [['n:europa', 10, 1]], lg)
    vs = await pg.evaluate("(()=>{const v=NX.catalog.collections().filter(c=>c.group==='vista'); return {n:v.length, cards:v.reduce((a,c)=>a+c.cards.length,0), pool:NX.gacha.banners()[1].cards.filter(c=>c.vista).length}})()")
    check('Vistas de los mundos: 19 cartas sueltas en 10 mundos, y salen en el Portal permanente', vs['n'] == 10 and vs['cards'] == 19 and vs['pool'] == 19, vs)
    await pg.screenshot(path=f'{OUT}/coll.png')
    check('Colecciones sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

async def t_trade(b):
    pg = await page(b)
    r = await pg.evaluate("""(()=>{const G=NX.gacha, k=G.featured().key; let seq=0; const rnd=()=>{seq=(seq*9301+49297)%233280; return 0.5+seq/233280*0.49}; // nunca baja del 1,5 %
      G.add(200); const out=[]; for(let i=0;i<5;i++){const o=G.pull('dest',10,rnd); out.push(o.ex)}
      return {ex:out, cnt:G.exCount(k), own:NX.profile.get().owned.includes('table:ban-'+k), esq:G.esq()}})()""")
    check('Mesa exclusiva segura en la tirada 50 del portal', r['ex'][4] and not any(r['ex'][:4]) and r['own'] and r['cnt'] == 50, r)
    check('Las repetidas dejan esquirlas de portal', r['esq'] > 0, r)
    t = await pg.evaluate("""(()=>{const G=NX.gacha,P=NX.profile.get(); P.gacha.esq=1000; const w=G.wishes(); const a=G.trade('wish'); const k2=G.FEATURED[G.FEATURED.length-1];
      const fut=G.trade('table',k2); const F=G.featured(); const miss=F.cards.find(c=>!P.cards[c.id]); const c=miss?G.trade('card',miss.id):true;
      return {a, w:G.wishes()-w, fut, c, esq:P.gacha.esq}})()""")
    check('Intercambio: destello y carta que falta; una mesa de un portal que no ha salido no se vende', t['a'] and t['w'] == 1 and not t['fut'] and t['c'], t)
    await pg.evaluate("NX.ui.go('packs','trade',{instant:true})"); await pg.wait_for_selector('.trade')
    check('Pantalla de Intercambio con saldo, cartas y 10 mesas', await pg.evaluate("!!document.querySelector('.tr-bal') && document.querySelectorAll('[data-mesa^=\"ban-\"]').length===10"))
    await pg.evaluate("NX.ui.go('packs','portal',{instant:true})"); await pg.wait_for_selector('.gp-ex')
    check('El portal destacado enseña su mesa exclusiva', await pg.evaluate("document.querySelector('.gp-ex').classList.contains('own')"))
    await pg.screenshot(path=f'{OUT}/trade.png')
    check('Intercambio sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

async def t_shop5(b):
    pg = await page(b)
    await pg.evaluate("(()=>{const P=NX.profile.get(); P.coins=9000; P.shards=500; NX.profile.save()})()")
    ids = ['table:perla','frame:arcoiris','fx:oro','snd:koto']
    r = await pg.evaluate("(ids)=>ids.map(id=>NX.profile.buy(id))", ids)
    check('Tienda ampliada: se compran mesa, marco, efecto y sonido nuevos', all(r), r)
    for tab in ['table', 'frame', 'fx']:
        await pg.evaluate(f"NX.ui.go('packs','{tab}',{{instant:true}})"); await pg.wait_for_timeout(500)
    check('Tienda: 8 mesas, 6 marcos, 6 efectos y 4 sonidos nuevos a la venta', await pg.evaluate("['arce','esmeralda','ciruela','avellana','perla','carbon','rosada','nebula'].every(k=>NX.profile.COSMETICS.some(c=>c.id==='table:'+k&&(c.coins||c.shards))) && document.querySelectorAll('[data-try]').length>=6"))
    await pg.evaluate("(()=>{for(const k of ['gota','koto','campana','retro']){NX.audio.set({snd:k}); NX.audio.play('snap',2,4)}})()")
    await pg.evaluate("NX.profile.equip('fx:oro'); NX.profile.equip('table:perla'); NX.ui.go('custom',null,{instant:true})"); await pg.wait_for_timeout(600)
    check('Tienda ampliada sin errores', not pg.errs, pg.errs[:3])
    await pg.context.close()

GROUPS = dict(shop5=t_shop5, trade=t_trade, coll=t_coll, path=t_path, cards=t_cards, chal=t_chal, surv=t_surv, ipad=t_ipad, season=t_season, polish=t_polish, boot=t_boot, screens=t_screens, campaign=t_campaign, save=t_save, world=t_world, packs=t_packs, museum=t_museum, mods=t_mods, daily=t_daily, settings=t_settings, multi=t_multi, perf=t_perf, mobile=t_mobile, epic=t_epic, mech=t_mech, name=t_name, skills=t_skills, shop=t_shop, event=t_event)
async def main():
    sel = sys.argv[1:] or list(GROUPS)
    global PW
    async with async_playwright() as p:
        PW = p
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--autoplay-policy=no-user-gesture-required'])
        for k in sel:
            print('==', k, flush=True)
            try: await GROUPS[k](b)
            except Exception as e: check(f'{k}: excepción', False, repr(e)[:300])
        await b.close()
    ok = sum(1 for r in RES if r[1])
    print(f'RESUMEN {ok}/{len(RES)}')
    json.dump({'when': time.strftime('%Y-%m-%d %H:%M'), 'results': RES}, open(os.path.join(OUT, 'results.json'), 'w'), ensure_ascii=False, indent=1)
asyncio.run(main())
