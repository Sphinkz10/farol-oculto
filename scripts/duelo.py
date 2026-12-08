# Marco 2: dois browsers independentes, convite por link, ordens privadas, queda de rede, recarregar, desforra.
import sys, json, re
from playwright.sync_api import sync_playwright
from pw_common import step, ended, click
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080'
MODE = sys.argv[2] if len(sys.argv) > 2 else 'Equipas'
LAYOUT = sys.argv[3] if len(sys.argv) > 3 else '1 contra 1'
OUT = f"../evidencia/online-{MODE.split()[0].lower()}"
log = []; errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    A = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page()
    B = b.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=2).new_page()
    for pg in (A, B): pg.on('pageerror', lambda e: errors.append(str(e)))
    A.goto(BASE); A.evaluate("localStorage.setItem('farol-story','1')"); A.reload(); A.wait_for_timeout(800); A.screenshot(path=f'{OUT}-1-abertura.png')
    A.locator('.tile.amigos').click(); A.wait_for_timeout(200); A.get_by_role('button', name='Criar sala').click(); A.wait_for_timeout(200)
    A.locator('input.inp').fill('Rui Comandante')
    A.locator('.mode-card', has_text=MODE).click(); A.locator('.seg button', has_text=LAYOUT).click()
    A.screenshot(path=f'{OUT}-2-modo.png')
    A.get_by_role('button', name='Criar sala').click(); A.wait_for_timeout(1200)
    code = re.search(r'Sala ([A-Z0-9]+)', A.locator('h2').text_content()).group(1); log.append(f'sala {code}')
    # convidado: código inválido primeiro, depois o link
    B.goto(BASE); B.evaluate("localStorage.setItem('farol-story','1')"); B.reload(); B.wait_for_timeout(600); B.locator('.tile.amigos').click()
    B.locator('input.code').fill('ZZZZZ'); B.locator('input.inp').nth(1).fill('Ana dos Nomes Compridos Demais'); B.wait_for_timeout(300); B.get_by_role('button', name='Entrar', exact=True).click()
    B.wait_for_timeout(700)
    log.append('código inválido: ' + (B.get_by_role('alert').text_content() if B.get_by_role('alert').count() else 'SEM AVISO'))
    B.goto(f'{BASE}/s/{code}'); B.wait_for_timeout(900); B.screenshot(path=f'{OUT}-3-convite.png')
    log.append('nome preservado: ' + B.locator('input.inp').last.input_value())
    B.get_by_role('button', name='Entrar na sala').click(); B.wait_for_timeout(900)
    # lugares livres extra viram bots
    for i in range(10):
        bt = A.get_by_role('button', name='Pôr bot')
        if not bt.count(): break
        bt.first.click(); A.wait_for_timeout(250)
    A.screenshot(path=f'{OUT}-4-sala-anfitriao.png'); B.screenshot(path=f'{OUT}-4-sala-convidado.png')
    A.get_by_role('button', name='Estou pronto').click(); B.get_by_role('button', name='Estou pronto').click(); A.wait_for_timeout(700)
    A.get_by_role('button', name='Começar partida').click(); A.wait_for_timeout(1500)
    A.screenshot(path=f'{OUT}-5-jogo-A.png'); B.screenshot(path=f'{OUT}-5-jogo-B.png')
    shots = set(); k = 0; dropped = reloaded = False
    while k < 900 and not (ended(A) and ended(B)):
        k += 1
        a = step(A, k, shots, f'{OUT}-6-A'); bb = step(B, k)
        if k == 15 and not dropped:
            B.context.set_offline(True); B.wait_for_timeout(2500); B.screenshot(path=f'{OUT}-7-sem-rede.png'); B.context.set_offline(False); B.wait_for_timeout(3000); dropped = True; log.append('queda de rede: ' + ('voltou' if B.locator('.offline').count() == 0 else 'AINDA SEM LIGAÇÃO'))
        if k == 30 and not reloaded:
            B.reload(); B.wait_for_timeout(2500); B.screenshot(path=f'{OUT}-8-regresso.png'); reloaded = True
            log.append('recarregar: ' + ('mesmo lugar' if B.locator('.score, .end-top').count() else 'PERDEU O LUGAR'))
        if not a and not bb: A.wait_for_timeout(250)
    A.screenshot(path=f'{OUT}-9-fim-A.png'); B.screenshot(path=f'{OUT}-9-fim-B.png')
    log.append('fim A: ' + (A.locator('.end-top h1').text_content() if ended(A) else 'não acabou') + ' | fim B: ' + (B.locator('.end-top h1').text_content() if ended(B) else 'não acabou'))
    if ended(A):
        A.get_by_role('button', name='Desforra').click(); A.wait_for_timeout(1200)
        log.append('desforra: ' + A.locator('h2').first.text_content() + ' / B ' + (B.locator('h2').first.text_content() if B.locator('h2').count() else '?'))
        A.screenshot(path=f'{OUT}-10-desforra.png')
    print(json.dumps({'mode': MODE, 'layout': LAYOUT, 'steps': k, 'log': log, 'errors': errors[:5]}, ensure_ascii=False)); b.close()
