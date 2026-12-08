# Percurso: Início → Campanha → missão 1 completa (desfazer, resumo do rival, estrelas, revelação) → escolha de rival.
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, 'scripts'); from pw_common import step, ended
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8787/'
out = 'evidencia/exp'; errors = []; seen = {'undo': 0, 'sum': 0, 'ping': 0}
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    ctx.add_init_script("localStorage.setItem('farol-story','1');localStorage.setItem('farol-tut','99')")
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'WebSocket' not in m.text and errors.append(m.text))
    pg.goto(URL); pg.wait_for_timeout(900); pg.screenshot(path=f'{out}/1-inicio.png')
    pg.locator('.tile.campanha').click(); pg.wait_for_timeout(400); pg.screenshot(path=f'{out}/2-campanha.png')
    assert pg.locator('.camp').nth(1).is_disabled(), 'missão 2 devia estar bloqueada'
    pg.locator('.camp').first.click(); pg.wait_for_timeout(300); pg.screenshot(path=f'{out}/3-briefing.png')
    pg.get_by_role('button', name='Começar missão').click(); pg.wait_for_timeout(800)
    pg.screenshot(path=f'{out}/4-farol.png')
    k = 0
    while k < 900 and not ended(pg):
        k += 1
        if pg.locator('.undo').count():
            seen['undo'] += 1
            if seen['undo'] == 1: pg.screenshot(path=f'{out}/5-desfazer.png'); pg.locator('.undo').click(); pg.wait_for_timeout(300); continue
        if pg.locator('.rival-sum').count():
            seen['sum'] += 1
            if seen['sum'] == 1: pg.screenshot(path=f'{out}/6-resumo-rival.png')
        if pg.locator('circle.ping').count(): seen['ping'] += 1
        if not step(pg, k): pg.wait_for_timeout(350)
    pg.wait_for_timeout(600); pg.screenshot(path=f'{out}/7-fim.png', full_page=True)
    has_camp = pg.locator('.camp-end').count() > 0
    won = 'Vitória' in pg.locator('.end-top h1').inner_text()
    pg.get_by_role('button', name='Ver a revelação').click(); pg.wait_for_timeout(500); pg.screenshot(path=f'{out}/8-revelacao.png')
    stars = pg.evaluate("localStorage.getItem('farol-campanha')")
    # escolha de rival no ecrã de modo
    pg.goto(URL); pg.wait_for_timeout(700)
    pg.locator('.play-big').click(); pg.wait_for_timeout(400)
    pg.locator('.rival', has_text='Capitã Sorva').click(); pg.wait_for_timeout(150)
    pg.locator('.rivals').scroll_into_view_if_needed(); pg.screenshot(path=f'{out}/9-rivais.png')
    pg.locator('.scr > .btn.wide').click(); pg.wait_for_timeout(500)
    persona = pg.evaluate("JSON.parse(localStorage.getItem('farol-solo-v2')).match.persona")
    print({'steps': k, 'won': won, 'campEnd': has_camp, 'stars': stars, 'seen': seen, 'persona': persona, 'errors': errors[:5]})
    b.close()
