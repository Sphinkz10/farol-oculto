# Jornada principal pela interface: menu -> configuração -> Farol -> partida completa contra o bot.
import sys, json
from playwright.sync_api import sync_playwright
VPS = {'360x640': (360, 640), '390x844': (390, 844), '440x956': (440, 956), 'desktop': (1280, 800)}
which = sys.argv[1] if len(sys.argv) > 1 else '390x844'; faction = sys.argv[2] if len(sys.argv) > 2 else 'liga'
w, h = VPS[which]; out = f'evidencia/{which}-{faction}'; errors = []
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=which != 'desktop')
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(700); pg.screenshot(path=f'{out}-1-menu.png')
    pg.get_by_role('button', name='Nova partida').click(); pg.wait_for_timeout(300)
    if faction == 'heg': pg.locator('.fac-card').nth(1).click()
    pg.get_by_role('switch', name='Modo breve').click(); pg.screenshot(path=f'{out}-2-config.png')
    pg.locator('.scr > .btn.wide').click(); pg.wait_for_timeout(500)
    if faction == 'liga':
        pg.locator('[data-sys=rocha]').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{out}-3-farol.png'); pg.get_by_role('button', name='Esconder em Rocha Calma').click()
    pg.wait_for_timeout(1400); pg.screenshot(path=f'{out}-4-mapa.png')
    shots = set(); steps = 0
    def click(name, scope=None):
        loc = (scope or pg).get_by_role('button', name=name)
        if loc.count() and loc.first.is_enabled(): loc.first.click(); pg.wait_for_timeout(220); return True
        return False
    while steps < 500:
        steps += 1
        if pg.locator('.end-top h1').count(): break
        dlg = pg.get_by_role('dialog')
        if dlg.count():
            label = dlg.first.get_attribute('aria-label') or ''; key = label.split(' ')[0]
            if key not in shots: shots.add(key); pg.wait_for_timeout(250); pg.screenshot(path=f'{out}-5-{key}.png')
            foot = dlg.locator('.sh-foot .btn:not(.sec)')
            if label == 'Atribuição':
                for li in [2, 1]:
                    dlg.locator('.pick').nth(li).click(); pg.wait_for_timeout(80)
                    for c in range(dlg.locator('.opt').count()):
                        o = dlg.locator('.opt').nth(c)
                        if o.is_enabled() and o.get_attribute('aria-pressed') == 'false': o.click(); break
                if 'cheia' not in shots: shots.add('cheia'); pg.screenshot(path=f'{out}-5-atribuicao-cheia.png')
                foot.click(); pg.wait_for_timeout(250); continue
            if label == 'Revelar missão':
                dlg.locator('.opt').first.click(); pg.wait_for_timeout(80)
                if dlg.locator('.opt').count() > 1 and not foot.is_enabled(): dlg.locator('.opt').last.click()
                if 'rev2' not in shots: shots.add('rev2'); pg.screenshot(path=f'{out}-5-revelar-alvo.png')
                foot.click() if foot.is_enabled() else click('Cancelar', dlg); pg.wait_for_timeout(250); continue
            if label.startswith('Mover para'): foot.click(); pg.wait_for_timeout(250); continue
            if label == 'Travar a missão?': (foot.click() if foot.is_enabled() else click('Deixar', dlg)); pg.wait_for_timeout(250); continue
            if not click('Saltar animação', dlg): foot.last.click() if foot.count() else click('Fechar', dlg)
            pg.wait_for_timeout(200); continue
        if click('Atribuir líderes'): continue
        if click('Revelar missão'): continue
        mv = pg.locator('.actions .btn', has_text='Mover naves')
        if mv.count(): mv.first.click(); pg.wait_for_timeout(200); continue
        if steps % 3 == 0 and pg.locator('.actions .btn', has_text='Escolhe um sistema').count():
            ids = pg.evaluate("""() => [...document.querySelectorAll('[data-sys]')].filter(g => g.querySelector('circle[stroke=\"#91E6DD\"][stroke-width=\"2\"]')).map(g => g.getAttribute('data-sys'))""")
            if ids:
                pg.locator(f'[data-sys={ids[-1]}]').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
                if 'sel' not in shots: shots.add('sel'); pg.screenshot(path=f'{out}-6-selecao.png')
                continue
        if click('Passar'): continue
        pg.wait_for_timeout(300)
    pg.wait_for_timeout(500); pg.screenshot(path=f'{out}-9-fim.png')
    res = pg.locator('.end-top h1').inner_text() if pg.locator('.end-top h1').count() else 'sem fim'
    print(json.dumps({'viewport': which, 'faction': faction, 'steps': steps, 'result': res, 'errors': errors[:5]})); b.close()
