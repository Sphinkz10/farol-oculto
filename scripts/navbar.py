import sys
sys.path.insert(0,'scripts'); from pw_common import step
from playwright.sync_api import sync_playwright
out='evidencia/nav'; import os; os.makedirs(out,exist_ok=True); errs=[]
with sync_playwright() as p:
  b=p.chromium.launch()
  for (w,h) in [(360,640),(412,915)]:
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True)
    c.add_init_script("localStorage.setItem('farol-story','1');localStorage.setItem('farol-tut','99')")
    pg=c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8787/'); pg.wait_for_timeout(800)
    res={}
    def chk(name):
        n=pg.locator('nav.tabbar'); box=n.bounding_box() if n.count() else None
        res[name]= bool(box) and box['y']+box['height']<=h+1
        pg.screenshot(path=f'{out}/{w}-{name}.png')
    chk('inicio')
    pg.locator('nav.tabbar button',has_text='Elenco').click(); pg.wait_for_timeout(300); chk('elenco')
    pg.locator('.roster-row').first.click(); pg.wait_for_timeout(300); chk('ficha')
    pg.get_by_role('button',name='Fechar').last.click()
    pg.locator('nav.tabbar button',has_text='Início').click(); pg.wait_for_timeout(300)
    pg.locator('.play-big').click(); pg.wait_for_timeout(300); chk('modo')
    pg.locator('.scr > .btn.wide').click(); pg.wait_for_timeout(700); chk('farol')
    for k in range(14): step(pg,k) or pg.wait_for_timeout(300)
    pg.wait_for_timeout(500)
    for k in range(10):
        if pg.get_by_role('dialog').count(): step(pg,k); pg.wait_for_timeout(300)
    chk('jogo')
    pg.locator('.lead').first.click(); pg.wait_for_timeout(300); chk('ficha-jogo')
    pg.get_by_role('button',name='Voltar ao jogo').click()
    pg.locator('nav.tabbar button',has_text='Elenco').click(); pg.wait_for_timeout(300); chk('saiu')
    res['retomar']=pg.locator('nav.tabbar button',has_text='Início').count()>0
    pg.locator('nav.tabbar button',has_text='Início').click(); pg.wait_for_timeout(300); res['resume']=pg.locator('.resume').count()
    print(w,h,res)
  print(errs[:3])
