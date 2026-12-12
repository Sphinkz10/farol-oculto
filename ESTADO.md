# ESTADO — Farol Oculto

**Marco atual:** 2 · Primeiro duelo online — **publicado e validado** em https://jogo-production-707dda28.up.railway.app (versão 0114f54, 8 dez 2026 14:50). Próximo: marco 3 (mesas de 3–8 humanos reais) e 4 (piloto com estreantes e telemóveis reais).

## Prova do marco 1

| Critério | Prova |
|---|---|
| Partida solo de 4–6 rondas contra bot | 6 rondas; `python3 journey.py <viewport> <fação>` joga uma partida inteira pela interface |
| Duas escolhas plausíveis por ronda | Atribuição (4 missões × 3 líderes) e Comando (revelar, ativar sistema a 1–2 saltos, passar, opor-se) |
| Vitória e derrota | Liga: Esperança 6 ou Farol por tomar no fim da ronda 6. Hegemonia: tomar o Farol. Ecrã de fim com motivo, jogada decisiva e estatísticas; «Desforra» |
| Som | Web Audio sintetizado (`src/ui/sound.ts`): ambiente de ponte, identidade de cada fação, selecionar, selar, revelar, intercetar, mover, combate, produzir, alarme, vitória/derrota. Todos os sinais têm equivalente visual (avisos, registo, folhas) |
| Testes do motor | `npm test` → 9/9 verdes (determinismo, fim garantido, ilegalidades, idempotência, segredos na vista, bot igual em posições indistinguíveis) |
| Capturas nos quatro viewports | `evidencia/` — 360×640, 390×844, 440×956, desktop 1280×800; Liga e Hegemonia. Sem erros de consola. Teste emulado em Chromium (Playwright 1.63), não dispositivo físico |
| Equilíbrio | `npm run sim 500` → Liga 51 %, Hegemonia 49 %; 4,4 rondas em média |

## Decisões (reversíveis até ao primeiro ensaio)

- Premissa «esconder e caçar»: Liga Livre (laranja/areia, círculo) contra Hegemonia Carmesim (vinho/aço, losango). Mascote: Lume, coruja-cartógrafa de latão.
- Direção visual: estudo **A** de `evidencia/estudos-mapa.png` (planetas médios, peças junto ao planeta, mapa inteiro visível). B apertava a Orla; C separava demasiado peças e planetas.
- Stack: React 18 + Vite 5 + TypeScript 5, SVG para o grafo, DOM para comandos. Motor puro em `src/engine`, dados em `src/data/regras.ts`, regras em `docs/regras.md`.

## Afinação (500 partidas veterano×veterano por variante; 200–300 nas exploratórias)

| Variante | Liga |
|---|---|
| Original (1 salto, Esperança 5, Hegemonia ganha no fim) | 94 % — a caça não pesava |
| Sem esperança por Sabotagem, Esperança 6 | 18 % |
| Movimento a 2 saltos, 2 sondas, +2 naves Hegemonia, escudo 1, Farol com 1 nave, Liga ganha se aguentar | **51 %** (adotada) |

## Competências usadas

| Skill | Origem | Uso | Resultado |
|---|---|---|---|
| diretor-galactico | utilizador | instrução de direção | seguida |
| frontend-design | Anthropic | plano estético antes de construir | sistema de metal, Lilita One + Nunito, ciano só para interação |
| Impeccable | — | não instalado nesta sessão | fica para o polimento do marco 4 |

## Problemas abertos

1. O conselheiro tapa parte da Orla em ecrãs baixos; está recolhido por omissão abaixo de 700 px de altura.
2. Retratos são vetoriais simples; a fila de ilustrações (prancha-mestra, poses, 4K) espera por uma ferramenta de geração raster.
3. O guião de teste joga mal de propósito; falta observar humanos (marco 4).
4. Sem PWA offline verificada (o service worker só regista em HTTPS próprio).

## Próximo passo

Marco 2: servidor Colyseus local com a mesma `apply()` e `viewFor()`, convite por código, dois clientes Playwright independentes, queda de ligação e ordem repetida. Alojamento (Railway/Supabase) só com aprovação do Rui.

## Retoma

```
cd farol-oculto && npm install && npm test && npm run build && npx vite preview
python3 ../journey.py 390x844 liga   # jornada completa com capturas
```

## Interface v2 (8 dez 2026, após crítica do Rui: desorganizada, assimétrica, difícil de encontrar as coisas)

- Layout fixo em 4 faixas: placar simétrico (Liga · ronda e fase · Hegemonia), mapa, consola (o que está a acontecer, o que podes fazer, líderes), barra de ação (secundária à esquerda, principal à direita).
- Removido tudo o que flutuava sobre o mapa: avisos passam para uma faixa de notícias que abre o registo; o conselheiro passa para a consola.
- Paleta reduzida: planetas dessaturados, rotas contínuas, ciano só para seleção e sistemas jogáveis, laranja e vinho só para as fações.
- Folhas de meia altura iguais em todo o jogo: título ao centro, fechar à direita, ação no rodapé.
- Prova: `python3 scripts/jornada.py` em 390×844, 360×640, 440×956 e desktop, Liga e Hegemonia, sem erros; `evidencia/antes-depois.png`.

## Marco 2 e três modos (8 dez 2026)

| Prova | Comando | Resultado |
|---|---|---|
| Motor dos três modos | `npm test` | 20/20: Equipas 1×1, 2×2, 3×3; Guerra 3 fações, 3 duplas, 4 duplas; Cada um por si 3, 6, 8 frotas; colegas só usam os seus líderes; ordens alheias não aparecem na vista |
| Duelo online, dois browsers independentes | `cd scripts && python3 duelo.py http://localhost:8080 "Equipas" "2 contra 2"` | sala criada, código inválido avisado, convite por link com nome preservado, queda de rede recuperada, recarregar volta ao mesmo lugar, partida até ao fim, desforra com o mesmo grupo |
| Guerra de Fações online | `duelo.py … "Guerra de Fações" "4 duplas"` | igual, sem erros |
| Cada um por si online | `duelo.py … "Cada um por si" "6 frotas"` | igual, sem erros |

Teste emulado (Chromium, 390×844 e 360×640), servidor local com persistência em ficheiro. Ainda não testado em equipamento físico nem entre redes.

**Servidor:** Node `http` + `ws` em vez de Colyseus. Motivo: o motor já é autoritário, idempotente e tem vista por lugar; o esquema de estado do Colyseus duplicaria isso. Revisitar se for preciso matchmaking público.

**Railway:** projeto `farol-oculto` (4c6a567a-bb74-4909-a860-2325193aa962) criado com PostgreSQL (SUCCESS). Falta o serviço do jogo, que precisa do repositório.

**Retoma:** `npm install && npm test && npm run build && PORT=8080 npm start`, depois `cd scripts && python3 duelo.py`.

## Publicação no Railway (8 dez 2026)

- Repositório `Sphinkz10/farol-oculto`, ramo `main`. Projeto Railway `farol-oculto`: serviço `jogo` (Railpack, Node 20, `npm run build` → `npm start`, healthcheck `/health`) e PostgreSQL privado (`DATABASE_URL` por referência; credenciais só no servidor).
- Endereço: https://jogo-production-707dda28.up.railway.app · `/health` → `{"ok":true,"version":"0114f54"}`.
- Falhas corrigidas no deploy: `npm ci` em duplicado com o Railpack; `.gitignore` excluía `src/data`.

| Prova no endereço público | Resultado |
|---|---|
| Equipas 1×1, dois clientes WebSocket independentes (tokens distintos) | sala, código inválido avisado, queda e regresso ao mesmo lugar, fim de partida, desforra com as 2 pessoas |
| Guerra de Fações 3 duplas (2 humanos + 4 bots) | igual; Hegemonia venceu com 15 pontos |
| Cada um por si, 6 frotas (2 humanos + 4 bots) | igual |
| Partida a meio após nova versão (0114f54) | mesma sala, mesmo lugar, ronda 2 e histórico preservados |
| Interface no telemóvel emulado (375×812) | abertura carrega com o tipo de letra e ações ao polegar |

Os dois clientes correram dentro do browser integrado do Rui (sessões WebSocket independentes), não em aparelhos físicos nem em redes distintas. Os testes de interface completos com Playwright foram feitos no servidor local (o ambiente de trabalho não alcança `railway.app`).

## Marco 3 · Mesa de amigos (8 dez 2026, endereço público, versão e5bbd6f)

Clientes WebSocket independentes (um token por pessoa) a partir do browser integrado do Rui:

| Mesa | Sala cheia recusada | Reconexão do último lugar | Fim | Fugas de segredo | Desforra noutro modo |
|---|---|---|---|---|---|
| Equipas 3×3, 6 humanos (nome longo incluído) | sim | mesmo lugar | Liga por resistência | 0 em 1 071 mensagens | Guerra 3 duplas, 6 pessoas mantidas |
| Guerra de Fações 4 duplas, 8 humanos | sim | mesmo lugar | desempate visível | 0 em 11 096 mensagens | Cada um por si 8, 8 pessoas mantidas |
| Cada um por si, 8 humanos | sim | mesmo lugar | desempate visível | 0 em 6 449 mensagens | Guerra 4 duplas, 8 pessoas mantidas |

Fuga verificada = Farol na vista da Hegemonia antes de revelado, ordens de outros lugares, semente ou baralho de sondas em qualquer mensagem. Os jogadores automáticos ficam parados (ordens neutras), por isso os resultados testam regras e rede, não a diversão.

**Falta para fechar o marco 3:** uma mesa com pessoas reais. **Marco 4:** telemóveis físicos, redes distintas, 3–5 estreantes observados.

**Decisão pendente do Rui:** gerar retratos raster com Figma AI tem custo em créditos.

## Versão 4 · jogo premium (8 dez 2026)
- Direção de arte em `docs/direcao-arte.md`: miniaturas pintadas sob a luz do Farol. Seis retratos novos, emblemas das quatro fações e ilustração da abertura, tudo em SVG original (`src/ui/portraits.tsx`, `src/ui/hero.tsx`). Sem créditos Figma.
- Barra de navegação: Início, Academia, Elenco, Opções.
- Tutorial: partida de treino guiada (Liga contra bot cadete) com 5 dicas da Lume que destacam a zona certa do ecrã e pausam o bot; lições ilustradas de Equipas, Rotas de Contrato e dados.
- Prova: `npm test` 20/20; treino jogado até ao fim com as 5 dicas (Playwright 390×844); duelo online repetido sem erros; capturas em `evidencia/v4-*`.

## 2026-12-08 — Expansão Sangue Novo lançada
- 4 líderes novos com habilidades, 6 missões novas, draft 3 de 5, meta de esperança 7 (ver docs/expansao-sangue-novo.md).
- Equilíbrio: 49 % Liga em 500 simulações; base inalterada (~51,7 %).
- Validado: 25/25 testes, partida solo completa pela interface com draft, duelo online sem regressões.
- Evidência: evidencia/v9-sangue-novo.png

## 2026-12-08 — Mapas que mudam
- Três mapas, à escolha no ecrã de modo e na sala: Galáxia nova (gerada em cada partida, com 3 formas), Nebulosa Partida (tempestades fecham rotas em cada ronda) e Clássico. Ver docs/mapas.md.
- O motor, os bots e as Rotas de Contrato leem o mapa do estado da partida. Partidas antigas continuam no Clássico.
- Equilíbrio medido entre 45 e 55 % para a Liga em todos os mapas, com e sem expansão.
- Validado: 30/30 testes, partidas completas pela interface na Nebulosa e numa Galáxia nova, duelo online numa Galáxia nova com reconexão e desforra.
- Evidência: evidencia/v10-mapas.png

## 2026-12-08 — Partilhar galáxias
- Código de 7 letras por Galáxia nova; Guardar e Partilhar no fim da partida (Farol e Rotas); "Surpresa", galáxias guardadas e "Tenho um código" no seletor; link /?galaxia=CÓDIGO.
- Salas guardam a galáxia escolhida (mapSeed) e as desforras repetem-na.
- Validado: 31/31 testes, partida completa → guardar → código → link noutro aparelho dá o mesmo mapa; servidor cria a partida na galáxia pedida; duelo online sem regressões.
- Evidência: evidencia/v11-partilhar-galaxia.png

## 2026-12-08 — Regras v2: mais profundo e mais claro
- Poderes dos planetas (Estaleiro, Antena, Fortaleza, Santuário, Grutas), controlo de sistemas, 2 planos secretos por lado (baralhos de 8), meta da Liga 10.
- Ajudas: faixa de Meta e planos, folha "Meta e planos", passos da ronda nos títulos, probabilidades exatas, botão «?» com sugestão explicada e "Fazer isto"; probabilidades e sugestão desligáveis na pausa.
- Bots jogam os planos e os poderes; equilíbrio entre 42 e 56 % em todos os mapas (docs/regras-v2.md).
- Validado: 38/38 testes, partidas completas pela interface (Liga e Hegemonia, três mapas, com sugestões), duelo online sem regressões.
- Evidência: evidencia/v12-regras-v2.png

## 2026-12-08 — Identidade v3 «ópera espacial»
- Escolhida depois de 3 propostas (evidencia/identidade-*.png). Novo sistema visual em todo o jogo: placas chanfradas, Saira, ícones sólidos, hangar no Início, mesa tática holográfica, 10 retratos redesenhados, Lume como sonda.
- Feitos: perfil local com experiência, 10 patentes, 11 feitos com títulos, aviso de experiência no fim da partida, Galáxia da semana.
- Validado: 38/38 testes, partidas completas pela interface (Clássico, Nebulosa, expansão), duelo online, salas, Feitos.
- Evidência: evidencia/v13-ecras-*.png

## 2026-12-08 — Instalação: APK Android e app web para iPhone
- APK: Capacitor 7 compilado no GitHub Actions (.github/workflows/apk.yml) a cada push; o workflow publica public/farol-oculto.apk e public/apk.json no próprio repositório, e o Railway serve-os. Se falhar, o registo vai para o ramo ci-log.
- A app Android traz o jogo dentro (solo sem internet) e liga-se ao servidor do Railway (VITE_SERVER_ORIGIN) para jogar com amigos.
- Assinatura: chave própria só para distribuição direta (ci/farol-oculto.keystore, palavra-passe no workflow). Não serve para a Play Store; para lá, criar uma chave de upload guardada como segredo.
- iPhone/iPad: app web (ícones PNG, meta Apple, manifest); instruções em /instalar. O iOS não permite instalar fora da App Store.
- Página /instalar com separadores Android / iPhone; botão "Instalar" no Início (quando não está instalada) e nas Opções.
- Railway: os commits do robô (github-actions) ficam "à espera de aprovação" porque quem faz push não é membro do projeto. O site recebe o APK novo no push humano seguinte (que já o inclui). Para ficar 100% automático: um token do GitHub do Rui como segredo do workflow (push em nome dele) ou aprovar no painel do Railway.

## 2026-12-08 — Experiência de jogo: tutorial, introdução, campanha, rivais, turnos
- **Introdução** em 6 quadros (história, elenco, os três passos) que acaba no treino guiado.
- **Tutorial guiado** (`src/ui/Tutorial.tsx`): 11 passos que acendem o elemento certo e só avançam quando o jogador faz a ação. Repete-se em Academia/Opções.
- **Revelação no fim** (`Revelacao.tsx`): onde estava o Farol, ronda a ronda o que cada lado sabia, e os planos secretos dos dois lados.
- **Vez do rival mais clara**: resumo «A Hegemonia jogou» com as últimas 3 jogadas, pulso no mapa onde o rival mexeu, bot mais rápido nas jogadas simples.
- **Desfazer** a última jogada sem sorte (mover, passar, atribuir). Não desfaz dados nem revelações.
- **Vibração** em combates, missões, planos e revelação (Android); interruptor na pausa.
- **Rivais com estilo** (`PERSONAS` em bot.ts): Comodoro Aurel (equilibrado), Capitã Sorva (agressiva), Mestre Ilo (caçador), Doutora Velan (planos). Só muda pesos, não regras. Bot contra bot: Liga 48–58 % em todos.
- **Campanha** (`src/data/campanha.ts`): 7 missões alternando lados, cada uma com rival, mapa e 3 estrelas; a seguinte abre com 1 estrela.
- **Partidas por turnos**: «As tuas partidas» em Com amigos (servidor `mine`), aviso `turn` empurrado quando chega a tua vez noutra sala, notificação do navegador com a app em segundo plano, contador no mosaico do Início.
- Provas: 43 testes; `scripts/experiencia.py` (campanha completa com desfazer, resumo e revelação); teste de turnos por WebSocket; capturas em `evidencia/exp/`.
- Limite: no iPhone os avisos web só funcionam com a app instalada no ecrã principal (iOS 16.4+) e com ela aberta em segundo plano; avisos com a app fechada pedem push com service worker (próximo passo, sem custos).

## 2026-12-08 — Barra sempre presente e fichas das personagens
- A barra de navegação passou do Início para o `App`: aparece em todos os ecrãs (modo, campanha, salas, partida). Dentro do jogo fica compacta; tocar num separador sai para esse separador e a partida fica guardada para retomar.
- Elenco novo: separador Liga/Hegemonia, linha a explicar cada fação, lista com retrato e valores, e ficha completa (`src/ui/Ficha.tsx`, textos em `src/data/elenco.ts`): história, papel, como jogar, com quem combina, cuidado com quem, o que são Comando e Intriga. Também mostra os 4 comandantes rivais.
- A mesma ficha abre ao tocar num líder durante o jogo e no botão «Ficha» da escolha de tripulação (Sangue Novo).
- Prova: `scripts/navbar.py` confirma a barra visível em 9 ecrãs a 360×640 e 412×915; capturas em `evidencia/nav/`.

## 2026-12-08 — App Android atualiza-se sozinha
- Problema: o APK levava o jogo lá dentro, por isso cada melhoria pedia reinstalar.
- Agora a app Capacitor abre o jogo a partir do site (`server.url`); se não houver rede, abre a cópia guardada no APK (`errorPath`). Cada publicação no Railway chega à app na próxima vez que é aberta.
- O APK só se recompila quando muda a parte nativa (config, ícones, assinatura). A casca identifica-se no user agent (`FarolOcultoApp/N`); se houver casca nova, o Início mostra «Atualizar», que descarrega pelo GitHub (abre no navegador do telemóvel).
- Quem tem uma versão antiga tem de instalar o APK novo uma última vez.

## 2026-12-12 — Fatia vertical da Fuga do Farol
- Brainstorm com o Rui e documento de design: https://claude.ai/artifact/DF1MVvijxHwmAeGAEyVaTm
- Fatia jogável no Início («A Fuga do Farol»): mapa de setores, 14 cartas, objetivos aguentar/saída, 6 encontros, tripulação com moral e ferimentos, mercado, estaleiro, o Caçador que aprende, cenas de salto e de combate. Detalhes em `docs/fuga.md`.
- Provas: 50 testes; `scripts/sim-fuga.ts` (46% de fugas ganhas pelo bot); `scripts/fuga.py` percorre uma fuga inteira no ecrã a 390×844 e 360×640 sem erros; capturas em `evidencia/fuga/`.
- Arte: provisória (vetorial). A geração por IA no Figma gasta créditos; à espera de autorização do Rui.
