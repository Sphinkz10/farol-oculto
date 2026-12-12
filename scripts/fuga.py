# Percurso da Fuga no ecrã: início, Caçador, mapa, salto, encontro/partida com cartas, recompensa.
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, 'scripts'); from pw_common import step, ended
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8787/'
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (390, 844)
out = 'evidencia/fuga'; errors = []; shots = {}
def shot(pg, name): pg.screenshot(path=f'{out}/{W}-{name}.png'); shots[name] = 1
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True)
    ctx.add_init_script("localStorage.setItem('farol-story','1');localStorage.setItem('farol-tut','99')")
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and 'WebSocket' not in m.text and errors.append(m.text))
    import atexit; atexit.register(lambda: print('ERR', errors[:4]))
    pg.goto(URL); pg.wait_for_timeout(800); shot(pg, '1-inicio')
    pg.locator('.fuga-tile').click(); pg.wait_for_timeout(400); shot(pg, '2-start')
    pg.get_by_role('button', name='Começar a fuga').click(); pg.wait_for_timeout(500); shot(pg, '3-cacador')
    pg.get_by_role('button', name='Fugir').click(); pg.wait_for_timeout(400); shot(pg, '4-mapa')
    played = 0; battles = 0; events = 0
    for hop in range(8):
        if pg.locator('.end-run').count(): break
        if pg.locator('.sm-node.ok').count():
            pg.locator('.sm-node.ok').first.click(); pg.wait_for_timeout(250)
            if hop == 0: shot(pg, '5-no')
            pg.get_by_role('button', name='Saltar para aqui').click(); pg.wait_for_timeout(500)
            if hop == 0: shot(pg, '6-salto')
            pg.wait_for_timeout(1300)
        if pg.get_by_role('button', name='Enfrentá-lo').count(): shot(pg, f'7-hunter-{hop}'); pg.get_by_role('button', name='Enfrentá-lo').click(); pg.wait_for_timeout(300)
        if pg.locator('.choices').count():
            events += 1; shot(pg, f'8-encontro-{hop}'); pg.locator('.choice:not([disabled])').first.click(); pg.wait_for_timeout(300); pg.get_by_role('button', name='Continuar').click(); pg.wait_for_timeout(300); continue
        if pg.locator('.shop-list').count() and pg.get_by_role('button', name='Sair do mercado').count(): shot(pg, f'9-mercado-{hop}'); pg.get_by_role('button', name='Sair do mercado').click(); pg.wait_for_timeout(300); continue
        if pg.get_by_role('button', name='Reparar o casco').count() and pg.locator('.shop-list').count(): shot(pg, f'9-estaleiro-{hop}'); pg.get_by_role('button', name='Reparar o casco').click(); pg.wait_for_timeout(200); pg.get_by_role('button', name='Voltar ao mapa').click(); pg.wait_for_timeout(300); continue
        if pg.locator('.board').count():
            battles += 1; k = 0
            while k < 500 and not ended(pg):
                k += 1
                # joga uma carta sem alvo quando houver
                if pg.locator('.mini-card:not(.off)').count() and played < 40:
                    pg.locator('.mini-card:not(.off)').first.click(); pg.wait_for_timeout(200)
                    if battles == 1 and played == 0: shot(pg, '10-carta')
                    btn = pg.locator('.sheet .btn.wide')
                    if btn.count() and btn.is_enabled():
                        lbl = btn.inner_text(); btn.click(); pg.wait_for_timeout(250)
                        if 'alvo' in lbl.lower():
                            if battles == 1: shot(pg, '11-alvo')
                            marks = pg.locator('.sys.mark, .mark-ring, g[data-mark="1"]')
                            if pg.get_by_role('button', name='Cancelar').count(): 
                                # tocar no primeiro sistema marcado através do script da página
                                ok = pg.evaluate("() => { const g = document.querySelector('.board svg g.target, .board svg .is-mark'); if (g) { g.dispatchEvent(new MouseEvent('click', {bubbles:true})); return true } return false }")
                                if not ok: pg.get_by_role('button', name='Cancelar').click()
                        played += 1; continue
                    else:
                        pg.keyboard.press('Escape'); pg.locator('.sheet .icon-btn').first.click() if pg.locator('.sheet .icon-btn').count() else None; pg.wait_for_timeout(150)
                if battles == 1 and k == 6: shot(pg, '12-partida')
                if not step(pg, k): pg.wait_for_timeout(300)
            shot(pg, f'13-fim-partida-{hop}')
            pg.get_by_role('button', name='Continuar a fuga').click(); pg.wait_for_timeout(500); shot(pg, f'14-recompensa-{hop}')
            if pg.locator('.pick-row .pick').count(): pg.locator('.pick-row .pick').first.click()
            else: pg.get_by_role('button', name='Voltar ao mapa').click()
            pg.wait_for_timeout(400)
    shot(pg, '15-final')
    print({'battles': battles, 'events': events, 'cards': played, 'end': pg.locator('.end-run').count(), 'errors': errors[:5]})
    b.close()
