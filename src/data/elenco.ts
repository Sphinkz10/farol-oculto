// Fichas das personagens: quem são, como se jogam e com quem combinam. Texto original.
export interface Bio { story: string; role: string; play: string[]; pairs: string; vs: string }

export const BIOS: Record<string, Bio> = {
  ilda: {
    story: 'Cresceu a pilotar cargueiros de gelo pela Orla. Quando a Hegemonia confiscou a frota da família, levou a nave mais rápida e nunca mais voltou a pagar portagem.',
    role: 'Comandante de frota',
    play: ['Usa-a para mover naves: tem 2 de Comando, que são 2 dados extra nos combates.', 'Boa para defender o Farol quando a Hegemonia se aproxima.', 'Pode fazer missões simples, mas falha mais do que a Mira ou o Bento.'],
    pairs: 'Com a Mira em missões, a Ilda fica livre para as naves.',
    vs: 'A Vexa ganha-lhe em força bruta: não aceites combates em desvantagem.',
  },
  bento: {
    story: 'Contrabandista de segunda geração. Sabe que porto aceita suborno, que guarda adormece cedo e que rota a Hegemonia esqueceu de vigiar.',
    role: 'Faz-tudo',
    play: ['2 de Intriga: bom para Sabotagem e Propaganda.', 'Com 1 de Comando ainda move naves sem vergonha.', 'Guarda-o de reserva para travar uma missão da Hegemonia.'],
    pairs: 'Serve para tudo, por isso tapa o buraco que os outros deixarem.',
    vs: 'O Oren trava-lhe as missões quase sempre: espera que ele já tenha sido usado.',
  },
  mira: {
    story: 'Cartógrafa que desenhou metade dos mapas da Orla. Lembra-se de cada rota escondida, e de cada pessoa que lhe mentiu.',
    role: 'Especialista em missões',
    play: ['3 de Intriga: a melhor da Liga em missões, quase sempre resultam.', '0 de Comando: não a uses para combater.', 'Propaganda com ela é a forma mais segura de subir a Esperança.'],
    pairs: 'Com a Ilda nas naves, cada uma faz o que sabe.',
    vs: 'O Oren é o único que a trava com frequência.',
  },
  nadia: {
    story: 'Espiã que trabalhou para os dois lados até perceber de que lado queria acordar. Nunca dorme duas noites no mesmo porto.',
    role: 'Espiã · Sangue Novo',
    play: ['A missão Mudança leva o Farol para um sistema vizinho, uma vez por partida.', 'Guarda essa missão para quando a Hegemonia estiver a fechar o cerco.', 'A Hegemonia fica a saber a região, por isso não a uses cedo demais.'],
    pairs: 'Com o Saul, o Farol fica forte e ainda pode fugir.',
    vs: 'O Tobias descobre a região certa: muda-te antes de ele agir.',
  },
  saul: {
    story: 'Engenheiro de estaleiro que remenda cascos com sucata e paciência. Diz que nenhuma nave está perdida enquanto tiver um parafuso.',
    role: 'Engenheiro · Sangue Novo',
    play: ['O Farol começa com mais 1 nave quando ele está na tripulação.', '2 de Comando: bom para combates de defesa.', 'Joga mais seguro: aguenta melhor um ataque cedo.'],
    pairs: 'Com a Nadia, o Farol aguenta e foge.',
    vs: 'A Rhea tira o escudo ao Farol: a nave extra do Saul conta muito contra ela.',
  },
  oren: {
    story: 'Prefeito do Anel Interior. Nunca levanta a voz e nunca esquece um nome. Os rebeldes dizem que ele já sabe onde está o Farol e só espera.',
    role: 'Especialista em missões',
    play: ['3 de Intriga: o melhor para Varrimento e para travar missões da Liga.', 'Guarda-o de reserva quando a Mira está livre.', '1 de Comando: move naves só em último caso.'],
    pairs: 'Com a Vexa nas naves, um procura e a outra ataca.',
    vs: 'A Mira é a única que lhe ganha em missões.',
  },
  vexa: {
    story: 'Almirante que subiu de posto a ganhar batalhas que ninguém queria travar. Prefere uma frota a um argumento.',
    role: 'Comandante de frota',
    play: ['3 de Comando: a melhor em combate de todo o jogo.', 'Usa-a para o ataque final ao Farol.', '0 de Intriga: não a ponhas em missões.'],
    pairs: 'Com o Oren a descobrir, ela só precisa de chegar lá.',
    vs: 'A Liga foge dela: corta-lhe as rotas em vez de a perseguir.',
  },
  ines: {
    story: 'Comissária que conta tudo: naves, ordens, e quem não as cumpriu. Fiel à Hegemonia por convicção, não por medo.',
    role: 'Faz-tudo',
    play: ['2 de Comando e 1 de Intriga: equilibrada.', 'Boa para Repressão e para segurar sistemas leais.', 'Útil para mover uma segunda frota enquanto a Vexa ataca.'],
    pairs: 'Tapa o que faltar entre o Oren e a Vexa.',
    vs: 'A Ilda trava-a em combate: junta mais naves antes de atacar.',
  },
  tobias: {
    story: 'Inquisidor que faz perguntas a que já sabe responder. Ninguém sabe quantos informadores tem na Orla, e ele prefere assim.',
    role: 'Inquisidor · Sangue Novo',
    play: ['A missão Inquisição dá um sinal sempre verdadeiro sobre a região do Farol.', 'Usa-a cedo para cortar metade do mapa.', '2 de Intriga: também serve para travar missões.'],
    pairs: 'Com a Rhea, sabe-se onde está e ataca-se sem escudo.',
    vs: 'A Nadia pode mudar o Farol depois do sinal dele.',
  },
  rhea: {
    story: 'Caçadora de recompensas contratada pela Hegemonia. Segue rastos que mais ninguém vê e não aceita ficar a meio de uma caça.',
    role: 'Caçadora · Sangue Novo',
    play: ['Quando ataca, o Farol não tem escudo.', '3 de Comando: tão forte em combate como a Vexa.', 'Guarda-a para o ataque ao Farol, não a gastes em escaramuças.'],
    pairs: 'Com o Tobias, a caçada fica curta.',
    vs: 'O Saul dá uma nave extra ao Farol que lhe estraga as contas.',
  },
};

export const STAT_HELP = {
  comando: 'Comando: dados extra que o líder junta aos das naves quando há combate. Mais Comando, mais vitórias.',
  intriga: 'Intriga: dados que lança numa missão ou para travar a do rival. Cada dado acerta com 4, 5 ou 6.',
};

export const FACTION_HELP = {
  liga: 'A Liga Livre esconde o Farol e acende a Esperança. Ganha com Esperança suficiente ou se o Farol aguentar até ao fim da ronda 6.',
  heg: 'A Hegemonia Carmesim caça o Farol com sondas, sinais e frotas. Ganha se tomar o Farol.',
};
