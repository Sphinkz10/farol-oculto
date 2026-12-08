# Auditoria de menus e jornadas

## Estado antes desta tarefa (interface v2, 8 dez 2026)

| Ecrã | Objetivo do jogador | Entrada | Ação dominante | Saída | Voltar | Falhas |
|---|---|---|---|---|---|---|
| Abertura | Começar ou retomar | Abrir a app | Nova partida | Configuração | — | Sem jogo com amigos; «Retomar» só aparece se houver partida local |
| Configuração | Escolher fação e bot | Nova partida | Começar como … | Esconder o Farol / mapa | Seta | Sem escolha de modo; sem lugares |
| Esconder o Farol | Escolher a base | Começar (Liga) | Esconder em … | Mapa | — (sem volta) | — |
| Mapa | Jogar | — | Contextual em baixo | Folhas, fim | Pausa → Sair | — |
| Fim | Ver resultado | Vitória/derrota | Desforra | Nova partida com a mesma fação | Menu | Desforra não permite mudar de modo |

**Jornadas em falta:** anfitrião (criar sala), convidado (link ou código), regresso a uma sala online, desforra com troca de modo, escolha entre os três modos.

**Escolhas repetidas encontradas:** a dificuldade do bot e a fação estavam no mesmo ecrã sem dizer o modo; «Nova partida» e «Retomar» competiam com o mesmo peso.

## As três composições estudadas (mesmo conteúdo real)

Ver `evidencia/composicoes.png`.

| | A · Ponte de comando | B · Mesa tática | C · Tripulação |
|---|---|---|---|
| Abertura | Ilustração em cima, três ações no rodapé (Retomar, Jogar com amigos, Jogar a solo) | Cartão da partida atual ao centro, ações secundárias numa lista | Campo do código de convite em destaque e lista de amigos |
| Escolha de modo | Três cartões verticais com frase, exemplo de lugares e condição de vitória | Mapa com os modos como fichas sobrepostas | Modos como abas na própria sala |
| Sala | Lugares agrupados por equipa, prontidão à direita, «Estou pronto» fixo em baixo | Lugares à volta de uma mesa desenhada | Lista única de tripulantes com etiquetas |
| Primeiro toque | Rodapé, ao polegar | Centro do ecrã | Campo de texto (abre teclado) |
| «Retomar» | Primeira ação do rodapé quando existe | Cartão principal | Escondido atrás do código |
| Espaço para arte | Metade superior | Pouco: o cartão ocupa o centro | Pouco |

**Escolhida: A · Ponte de comando.** Responde às três entradas sem mudar de layout: o estreante toca «Jogar a solo», o convidado entra diretamente na sala pelo link (a abertura nem aparece), quem regressa vê «Retomar» como primeira ação. As ações ficam ao polegar como no Diner Dinastia e a ilustração da Lume identifica o sítio. B escondia os modos atrás do mapa; C obrigava a abrir o teclado logo no primeiro toque.

## Percursos implementados

| Jornada | Percurso | Ações até à primeira decisão |
|---|---|---|
| Primeira partida | Abertura → Jogar a solo → Modo (valores sugeridos) → Começar | 3 |
| Anfitrião | Abertura → Jogar com amigos → Modo e lugares → Criar sala → Partilhar convite | 3 até ao convite |
| Convidado | Link `/s/CÓDIGO` abre a sala → Nome → Entrar → Estou pronto | 2 |
| Convidado por código | Abertura → Tenho um código → Código e nome → Entrar | 3 |
| Regresso | Abertura → Retomar (ou link da sala) → resumo do que mudou → mesmo lugar | 1 |
| Desforra | Fim → Desforra → sala com o mesmo grupo, modo e lugares editáveis → Começar | 2 |
