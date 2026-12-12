# Passo genérico de jogo para Playwright: faz uma ação possível no ecrã atual e devolve True se fez algo.
def click(pg, name, scope=None):
    loc = (scope or pg).get_by_role('button', name=name)
    try:
        if loc.count() and loc.first.is_enabled() and loc.first.is_visible():
            loc.first.click(timeout=2500); pg.wait_for_timeout(200); return True
    except Exception:
        return False
    return False

def marked(pg):
    return pg.evaluate("""() => [...document.querySelectorAll('[data-sys]')].filter(g => g.querySelector('circle[stroke="#91E6DD"][stroke-width="2"]')).map(g => g.getAttribute('data-sys'))""")

def step(pg, k=0, shots=None, prefix=None):
    dlg = pg.get_by_role('dialog')
    if dlg.count():
        label = dlg.first.get_attribute('aria-label') or ''
        if shots is not None and prefix and label.split(' ')[0] not in shots:
            shots.add(label.split(' ')[0]); pg.wait_for_timeout(250); pg.screenshot(path=f"{prefix}-{label.split(' ')[0]}.png")
        foot = dlg.locator('.sh-foot .btn:not(.sec)')
        if label == 'Atribuição':
            for li in range(dlg.locator('.pick').count() - 1, 0, -1):
                dlg.locator('.pick').nth(li).click()
                for c in range(dlg.locator('.opt').count()):
                    o = dlg.locator('.opt').nth(c)
                    if o.is_enabled() and o.get_attribute('aria-pressed') == 'false': o.click(); break
            foot.click(); return True
        if label == 'Revelar missão':
            dlg.locator('.opt').first.click()
            if not foot.is_enabled(): dlg.locator('.opt').last.click()
            (foot.click() if foot.is_enabled() else click(pg, 'Cancelar', dlg)); return True
        if label == 'Travar a missão?':
            return click(pg, 'Deixar', dlg) or (foot.click() or True)
        if label.startswith('Mover para'):
            foot.click(); return True
        if label in ('Tréguas', 'Registo', 'Classificação', 'Pausa'):
            return click(pg, 'Fechar', dlg) or click(pg, 'Continuar', dlg)
        if click(pg, 'Saltar animação', dlg): return True
        if foot.count(): foot.last.click(); return True
        return click(pg, 'Fechar', dlg)
    if pg.locator('.draft-card').count() and pg.get_by_role('button', name='Confirmar tripulação').count() == 0:
        for i in [0, 3, 4]: pg.locator('.draft-card').nth(i).click()
        return click(pg, 'Confirmar tripulação')
    if click(pg, 'Confirmar tripulação'): return True
    if click(pg, 'Atribuir líderes') or click(pg, 'Revelar missão'): return True
    go = pg.locator('.actions .btn:not(.sec)', has_text='Ir para')
    if go.count() and go.first.is_enabled(): go.first.click(); return True
    if click(pg, 'Ficar aqui'): return True
    mv = pg.locator('.actions .btn', has_text='Mover naves')
    if mv.count(): mv.first.click(); return True
    ids = marked(pg)
    if pg.locator('.actions .btn', has_text='Escolhe o destino').count() and ids:
        target = ids[(k * 7) % len(ids)]
        pg.locator(f'[data-sys={target}]').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(120)
        if k % 5 == 0: pg.locator('.seg button', has_text='Ataque').click()
        return click(pg, 'Ir para ' ) or pg.locator('.actions .btn:not(.sec)').first.click() or True
    if ids and pg.locator('.actions .btn', has_text='Escolhe um sistema').count() and k % 3 == 0:
        pg.locator(f'[data-sys={ids[-1]}]').focus(); pg.keyboard.press('Enter'); return True
    if pg.get_by_role('button', name='Esconder em').count() == 0 and pg.locator('h2', has_text='Esconde o Farol').count():
        cands = pg.locator('[data-sys][aria-label$="disponível"]')
        el = pg.locator('[data-sys=rocha][aria-label$="disponível"]')
        (el if el.count() else cands.first).focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(100); return click(pg, 'Esconder em')
    if click(pg, 'Passar'): return True
    return False

def ended(pg):
    return pg.locator('.end-top h1').count() > 0
