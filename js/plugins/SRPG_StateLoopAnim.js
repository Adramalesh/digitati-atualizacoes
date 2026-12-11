//=============================================================================
// SRPG_StateLoopAnim.js
//=============================================================================
/*:
 * @plugindesc Vincula animações em loop a states: inicia ao aplicar, para ao
 * remover. Requer: Looping Animations (MV).js e SRPG_core.js
 * @author Digimon Tactics
 *
 * @param State1
 * @text State 1
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim1
 * @text Animação 1
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 1 estiver ativo.
 * @default 0
 *
 * @param Target1
 * @text Mostrar em 1
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State2
 * @text State 2
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim2
 * @text Animação 2
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 2 estiver ativo.
 * @default 0
 *
 * @param Target2
 * @text Mostrar em 2
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State3
 * @text State 3
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim3
 * @text Animação 3
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 3 estiver ativo.
 * @default 0
 *
 * @param Target3
 * @text Mostrar em 3
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State4
 * @text State 4
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim4
 * @text Animação 4
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 4 estiver ativo.
 * @default 0
 *
 * @param Target4
 * @text Mostrar em 4
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State5
 * @text State 5
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim5
 * @text Animação 5
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 5 estiver ativo.
 * @default 0
 *
 * @param Target5
 * @text Mostrar em 5
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State6
 * @text State 6
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim6
 * @text Animação 6
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 6 estiver ativo.
 * @default 0
 *
 * @param Target6
 * @text Mostrar em 6
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State7
 * @text State 7
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim7
 * @text Animação 7
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 7 estiver ativo.
 * @default 0
 *
 * @param Target7
 * @text Mostrar em 7
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State8
 * @text State 8
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim8
 * @text Animação 8
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 8 estiver ativo.
 * @default 0
 *
 * @param Target8
 * @text Mostrar em 8
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State9
 * @text State 9
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim9
 * @text Animação 9
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 9 estiver ativo.
 * @default 0
 *
 * @param Target9
 * @text Mostrar em 9
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State10
 * @text State 10
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim10
 * @text Animação 10
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 10 estiver ativo.
 * @default 0
 *
 * @param Target10
 * @text Mostrar em 10
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State11
 * @text State 11
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim11
 * @text Animação 11
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 11 estiver ativo.
 * @default 0
 *
 * @param Target11
 * @text Mostrar em 11
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State12
 * @text State 12
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim12
 * @text Animação 12
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 12 estiver ativo.
 * @default 0
 *
 * @param Target12
 * @text Mostrar em 12
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State13
 * @text State 13
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim13
 * @text Animação 13
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 13 estiver ativo.
 * @default 0
 *
 * @param Target13
 * @text Mostrar em 13
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State14
 * @text State 14
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim14
 * @text Animação 14
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 14 estiver ativo.
 * @default 0
 *
 * @param Target14
 * @text Mostrar em 14
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State15
 * @text State 15
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim15
 * @text Animação 15
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 15 estiver ativo.
 * @default 0
 *
 * @param Target15
 * @text Mostrar em 15
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State16
 * @text State 16
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim16
 * @text Animação 16
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 16 estiver ativo.
 * @default 0
 *
 * @param Target16
 * @text Mostrar em 16
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State17
 * @text State 17
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim17
 * @text Animação 17
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 17 estiver ativo.
 * @default 0
 *
 * @param Target17
 * @text Mostrar em 17
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State18
 * @text State 18
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim18
 * @text Animação 18
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 18 estiver ativo.
 * @default 0
 *
 * @param Target18
 * @text Mostrar em 18
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State19
 * @text State 19
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim19
 * @text Animação 19
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 19 estiver ativo.
 * @default 0
 *
 * @param Target19
 * @text Mostrar em 19
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State20
 * @text State 20
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim20
 * @text Animação 20
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 20 estiver ativo.
 * @default 0
 *
 * @param Target20
 * @text Mostrar em 20
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State21
 * @text State 21
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim21
 * @text Animação 21
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 21 estiver ativo.
 * @default 0
 *
 * @param Target21
 * @text Mostrar em 21
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State22
 * @text State 22
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim22
 * @text Animação 22
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 22 estiver ativo.
 * @default 0
 *
 * @param Target22
 * @text Mostrar em 22
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State23
 * @text State 23
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim23
 * @text Animação 23
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 23 estiver ativo.
 * @default 0
 *
 * @param Target23
 * @text Mostrar em 23
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State24
 * @text State 24
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim24
 * @text Animação 24
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 24 estiver ativo.
 * @default 0
 *
 * @param Target24
 * @text Mostrar em 24
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State25
 * @text State 25
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim25
 * @text Animação 25
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 25 estiver ativo.
 * @default 0
 *
 * @param Target25
 * @text Mostrar em 25
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State26
 * @text State 26
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim26
 * @text Animação 26
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 26 estiver ativo.
 * @default 0
 *
 * @param Target26
 * @text Mostrar em 26
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State27
 * @text State 27
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim27
 * @text Animação 27
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 27 estiver ativo.
 * @default 0
 *
 * @param Target27
 * @text Mostrar em 27
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State28
 * @text State 28
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim28
 * @text Animação 28
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 28 estiver ativo.
 * @default 0
 *
 * @param Target28
 * @text Mostrar em 28
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State29
 * @text State 29
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim29
 * @text Animação 29
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 29 estiver ativo.
 * @default 0
 *
 * @param Target29
 * @text Mostrar em 29
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State30
 * @text State 30
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim30
 * @text Animação 30
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 30 estiver ativo.
 * @default 0
 *
 * @param Target30
 * @text Mostrar em 30
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State31
 * @text State 31
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim31
 * @text Animação 31
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 31 estiver ativo.
 * @default 0
 *
 * @param Target31
 * @text Mostrar em 31
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State32
 * @text State 32
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim32
 * @text Animação 32
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 32 estiver ativo.
 * @default 0
 *
 * @param Target32
 * @text Mostrar em 32
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State33
 * @text State 33
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim33
 * @text Animação 33
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 33 estiver ativo.
 * @default 0
 *
 * @param Target33
 * @text Mostrar em 33
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State34
 * @text State 34
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim34
 * @text Animação 34
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 34 estiver ativo.
 * @default 0
 *
 * @param Target34
 * @text Mostrar em 34
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State35
 * @text State 35
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim35
 * @text Animação 35
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 35 estiver ativo.
 * @default 0
 *
 * @param Target35
 * @text Mostrar em 35
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State36
 * @text State 36
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim36
 * @text Animação 36
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 36 estiver ativo.
 * @default 0
 *
 * @param Target36
 * @text Mostrar em 36
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State37
 * @text State 37
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim37
 * @text Animação 37
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 37 estiver ativo.
 * @default 0
 *
 * @param Target37
 * @text Mostrar em 37
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State38
 * @text State 38
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim38
 * @text Animação 38
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 38 estiver ativo.
 * @default 0
 *
 * @param Target38
 * @text Mostrar em 38
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State39
 * @text State 39
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim39
 * @text Animação 39
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 39 estiver ativo.
 * @default 0
 *
 * @param Target39
 * @text Mostrar em 39
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @param State40
 * @text State 40
 * @type state
 * @desc State que ativa a animação em loop. Deixe em 0 (--nenhum--) para desativar.
 * @default 0
 *
 * @param Anim40
 * @text Animação 40
 * @type animation
 * @desc Animação que ficará em loop enquanto o state 40 estiver ativo.
 * @default 0
 *
 * @param Target40
 * @text Mostrar em 40
 * @type select
 * @option Alvo
 * @option Usuario
 * @default Alvo
 * @desc Alvo = animação em quem possui o state. Usuario = animação em quem aplicou o state.
 *
 * @help
 * Carregue este plugin após "Looping Animations (MV).js" e "SRPG_core.js".
 *
 * Configure cada slot com um par State + Animação + Mostrar em:
 *   State      - selecione o state da lista do banco de dados
 *   Animação   - selecione a animação da lista do banco de dados
 *   Mostrar em - Alvo:   animação aparece em quem possui o state
 *                Usuario: animação aparece em quem aplicou o state
 *
 * Slots com State = 0 (--nenhum--) são ignorados.
 *
 * As animações param automaticamente quando:
 *   - O state expira ou é removido
 *   - O battler morre ou tem todos os states limpos
 *   - O modo SRPG encerra
 *
 * Para mais de 10 slots, entre em contato com o desenvolvedor.
 */

(function () {
    'use strict';

    // =========================================================================
    // Parâmetros — leitura por slot (1 a 10)
    // =========================================================================
    var SLOT_COUNT = 40;
    var params = PluginManager.parameters('SRPG_StateLoopAnim');
    var _configMap = {};

    for (var s = 1; s <= SLOT_COUNT; s++) {
        var stateId = Number(params['State' + s] || 0);
        var animId  = Number(params['Anim'  + s] || 0);
        var target  = String(params['Target' + s] || 'Alvo');
        if (stateId > 0 && animId > 0) {
            _configMap[stateId] = { animId: animId, animTarget: target };
        }
    }

    // Verifica se o alvo é o Usuário (quem aplicou o state)
    function _isUserTarget(t) {
        return t === 'Usuario' || t === 'Usuário' || t === 'source';
    }

    // =========================================================================
    // Utilitários internos
    // =========================================================================

    function _getEventForBattler(battler) {
        if (!$gameSystem || !$gameSystem.isSRPGMode()) return null;
        var map = $gameSystem._EventToUnit;
        if (!map) return null;
        for (var i = 0; i < map.length; i++) {
            if (!map[i]) continue;
            var result = $gameSystem.EventToUnit(i);
            if (result && result[1] === battler) return $gameMap.event(i);
        }
        return null;
    }

    function _getBestActiveAnimForEvent(eventId, battler) {
        if (!battler || !battler._states || !battler._srpgStateAnims) return 0;
        var anims = battler._srpgStateAnims;
        var best = 0;
        battler._states.forEach(function (sid) {
            var entry = anims[sid];
            if (entry && entry.eventId === eventId) best = entry.animId;
        });
        return best;
    }

    // Opcao "Efeitos de estados" do DT_StateVisual (sem ele, sempre ligado).
    function _visualsOn() {
        return !window.DTSV || typeof window.DTSV.enabled !== 'function' || window.DTSV.enabled();
    }

    // Entre o eventBeforeBattle e o srpgAfterAction os loops ficam pausados
    // (Looping Animations): um loop tocando faria o waitingForSkill da batalha
    // no mapa esperar para sempre. O estado aplicado no meio da acao entra
    // como pausado e o resumeAllLoopAnims do fim da acao o inicia.
    var _inAction = false;

    function _applyAnim(event, animId) {
        if (!_visualsOn()) return;
        var isPaused = _inAction || (event._loopAnimId === 0 && event._pausedLoopAnimId > 0);
        if (isPaused) {
            event._pausedLoopAnimId = animId;
        } else {
            event.loopAnimStart(animId);
        }
    }

    // =========================================================================
    // Game_BattlerBase — hooks
    // =========================================================================

    var _initMembers = Game_BattlerBase.prototype.initMembers;
    Game_BattlerBase.prototype.initMembers = function () {
        _initMembers.call(this);
        this._srpgStateAnims = {};
    };

    var _clearStates = Game_BattlerBase.prototype.clearStates;
    Game_BattlerBase.prototype.clearStates = function () {
        this._srpgStateAnims = this._srpgStateAnims || {};
        var anims  = this._srpgStateAnims;
        var hasMap = !!$gameMap;
        _clearStates.call(this);
        if (hasMap) {
            Object.keys(anims).forEach(function (key) {
                var entry = anims[key];
                if (!entry) return;
                var event = $gameMap.event(entry.eventId);
                if (event) event.loopAnimClear();
            });
        }
        this._srpgStateAnims = {};
    };

    // O MV define addState em Game_Battler (nao em Game_BattlerBase).
    var _addState = Game_Battler.prototype.addState;
    Game_Battler.prototype.addState = function (stateId) {
        var wasActive = this.isStateAffected(stateId);
        _addState.call(this, stateId);

        if (!wasActive && this.isStateAffected(stateId)) {
            var cfg = _configMap[stateId];
            if (!cfg) return;
            this._srpgStateAnims = this._srpgStateAnims || {};

            var event = null;
            if (_isUserTarget(cfg.animTarget)) {
                var ae = ($gameTemp && typeof $gameTemp.activeEvent === 'function')
                    ? $gameTemp.activeEvent() : null;
                event = ae || null;
            } else {
                event = _getEventForBattler(this);
            }
            if (!event) return;

            _applyAnim(event, cfg.animId);
            this._srpgStateAnims[stateId] = { animId: cfg.animId, eventId: event.eventId() };
        }
    };

    var _eraseState = Game_BattlerBase.prototype.eraseState;
    Game_BattlerBase.prototype.eraseState = function (stateId) {
        this._srpgStateAnims = this._srpgStateAnims || {};
        var stored = this._srpgStateAnims[stateId];
        _eraseState.call(this, stateId);

        if (stored && $gameMap) {
            delete this._srpgStateAnims[stateId];
            var event = $gameMap.event(stored.eventId);
            if (event) {
                event.loopAnimClear();
                var next = _getBestActiveAnimForEvent(stored.eventId, this);
                if (next > 0) _applyAnim(event, next);
            }
        }
    };

    // =========================================================================
    // Re-aplicação após cada ação SRPG e ao carregar save
    // =========================================================================

    var _onEventBeforeBattle = Scene_Map.prototype.eventBeforeBattle;
    Scene_Map.prototype.eventBeforeBattle = function () {
        _onEventBeforeBattle.call(this);
        _inAction = true;
    };

    var _onSrpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        _inAction = false;
        _onSrpgAfterAction.call(this);
        _reapplyAllStateAnims();
    };

    var _onMapLoaded = Scene_Map.prototype.onMapLoaded;
    Scene_Map.prototype.onMapLoaded = function () {
        _onMapLoaded.call(this);
        _reapplyAllStateAnims();
    };

    function _reapplyAllStateAnims() {
        if (!$gameSystem || !$gameSystem.isSRPGMode()) return;
        var unitMap = $gameSystem._EventToUnit;
        if (!unitMap) return;

        for (var i = 0; i < unitMap.length; i++) {
            if (!unitMap[i]) continue;
            var result = $gameSystem.EventToUnit(i);
            if (!result) continue;
            var battler = result[1];
            if (!battler || !battler._states) continue;
            var event = $gameMap.event(i);
            if (!event) continue;

            battler._srpgStateAnims = {};
            var best = 0;
            var eid  = i;

            battler._states.forEach(function (sid) {
                var cfg = _configMap[sid];
                if (!cfg || _isUserTarget(cfg.animTarget)) return;
                best = cfg.animId;
                battler._srpgStateAnims[sid] = { animId: cfg.animId, eventId: eid };
            });

            if (best > 0 && _visualsOn()) {
                if (event._loopAnimId !== best && event._pausedLoopAnimId !== best) {
                    if (_inAction) event._pausedLoopAnimId = best;
                    else event.loopAnimStart(best);
                }
            } else {
                if (event._loopAnimId > 0 || event._pausedLoopAnimId > 0) {
                    event.loopAnimClear();
                }
            }
        }
    }

})();
