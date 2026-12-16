//=============================================================================
// SRPG_TurnEndEffects.js
//=============================================================================
/*:
 * @plugindesc v1.1 Processa efeitos de estado ao final do turno SRPG.
 * Configurável no Plugin Manager sem editar código. Requer: SRPG_core.js
 * @author Digimon Tactics
 *
 * @param Efeito 1 — State
 * @text Efeito 1 — State
 * @type state
 * @desc State que a unidade deve ter para este efeito ser disparado. 0 = slot inativo.
 * @default 0
 *
 * @param Efeito 1 — Tipo
 * @text Efeito 1 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 1 — Fórmula
 * @text Efeito 1 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 1 — Animação
 * @text Efeito 1 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 1 — Unidade
 * @text Efeito 1 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 1 — Extra
 * @text Efeito 1 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 1 — Mortos?
 * @text Efeito 1 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 1 — Nome popup
 * @text Efeito 1 — Nome (popup GALV)
 * @type string
 * @desc Texto exibido sobre a unidade via GALV_TimedMessagePopups. Vazio = sem popup. Aceita \i[X] para ícones.
 * @default
 *
 * @param Efeito 1 — Condição
 * @text Efeito 1 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 1 — Tempo popup
 * @text Efeito 1 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 2 — State
 * @text Efeito 2 — State
 * @type state
 * @default 0
 *
 * @param Efeito 2 — Tipo
 * @text Efeito 2 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 2 — Fórmula
 * @text Efeito 2 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 2 — Animação
 * @text Efeito 2 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 2 — Unidade
 * @text Efeito 2 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 2 — Extra
 * @text Efeito 2 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 2 — Mortos?
 * @text Efeito 2 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 2 — Nome popup
 * @text Efeito 2 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 2 — Condição
 * @text Efeito 2 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 2 — Tempo popup
 * @text Efeito 2 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 3 — State
 * @text Efeito 3 — State
 * @type state
 * @default 0
 *
 * @param Efeito 3 — Tipo
 * @text Efeito 3 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 3 — Fórmula
 * @text Efeito 3 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 3 — Animação
 * @text Efeito 3 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 3 — Unidade
 * @text Efeito 3 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 3 — Extra
 * @text Efeito 3 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 3 — Mortos?
 * @text Efeito 3 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 3 — Nome popup
 * @text Efeito 3 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 3 — Condição
 * @text Efeito 3 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 3 — Tempo popup
 * @text Efeito 3 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 4 — State
 * @text Efeito 4 — State
 * @type state
 * @default 0
 *
 * @param Efeito 4 — Tipo
 * @text Efeito 4 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 4 — Fórmula
 * @text Efeito 4 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 4 — Animação
 * @text Efeito 4 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 4 — Unidade
 * @text Efeito 4 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 4 — Extra
 * @text Efeito 4 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 4 — Mortos?
 * @text Efeito 4 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 4 — Nome popup
 * @text Efeito 4 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 4 — Condição
 * @text Efeito 4 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 4 — Tempo popup
 * @text Efeito 4 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 5 — State
 * @text Efeito 5 — State
 * @type state
 * @default 0
 *
 * @param Efeito 5 — Tipo
 * @text Efeito 5 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 5 — Fórmula
 * @text Efeito 5 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 5 — Animação
 * @text Efeito 5 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 5 — Unidade
 * @text Efeito 5 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 5 — Extra
 * @text Efeito 5 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 5 — Mortos?
 * @text Efeito 5 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 5 — Nome popup
 * @text Efeito 5 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 5 — Condição
 * @text Efeito 5 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 5 — Tempo popup
 * @text Efeito 5 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 6 — State
 * @text Efeito 6 — State
 * @type state
 * @default 0
 *
 * @param Efeito 6 — Tipo
 * @text Efeito 6 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 6 — Fórmula
 * @text Efeito 6 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 6 — Animação
 * @text Efeito 6 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 6 — Unidade
 * @text Efeito 6 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 6 — Extra
 * @text Efeito 6 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 6 — Mortos?
 * @text Efeito 6 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 6 — Nome popup
 * @text Efeito 6 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 6 — Condição
 * @text Efeito 6 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 6 — Tempo popup
 * @text Efeito 6 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 7 — State
 * @text Efeito 7 — State
 * @type state
 * @default 0
 *
 * @param Efeito 7 — Tipo
 * @text Efeito 7 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 7 — Fórmula
 * @text Efeito 7 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 7 — Animação
 * @text Efeito 7 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 7 — Unidade
 * @text Efeito 7 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 7 — Extra
 * @text Efeito 7 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 7 — Mortos?
 * @text Efeito 7 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 7 — Nome popup
 * @text Efeito 7 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 7 — Condição
 * @text Efeito 7 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 7 — Tempo popup
 * @text Efeito 7 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 8 — State
 * @text Efeito 8 — State
 * @type state
 * @default 0
 *
 * @param Efeito 8 — Tipo
 * @text Efeito 8 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 8 — Fórmula
 * @text Efeito 8 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 8 — Animação
 * @text Efeito 8 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 8 — Unidade
 * @text Efeito 8 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 8 — Extra
 * @text Efeito 8 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 8 — Mortos?
 * @text Efeito 8 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 8 — Nome popup
 * @text Efeito 8 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 8 — Condição
 * @text Efeito 8 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 8 — Tempo popup
 * @text Efeito 8 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 9 — State
 * @text Efeito 9 — State
 * @type state
 * @default 0
 *
 * @param Efeito 9 — Tipo
 * @text Efeito 9 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 9 — Fórmula
 * @text Efeito 9 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 9 — Animação
 * @text Efeito 9 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 9 — Unidade
 * @text Efeito 9 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 9 — Extra
 * @text Efeito 9 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 9 — Mortos?
 * @text Efeito 9 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 9 — Nome popup
 * @text Efeito 9 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 9 — Condição
 * @text Efeito 9 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 9 — Tempo popup
 * @text Efeito 9 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 10 — State
 * @text Efeito 10 — State
 * @type state
 * @default 0
 *
 * @param Efeito 10 — Tipo
 * @text Efeito 10 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 10 — Fórmula
 * @text Efeito 10 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 10 — Animação
 * @text Efeito 10 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 10 — Unidade
 * @text Efeito 10 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 10 — Extra
 * @text Efeito 10 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 10 — Mortos?
 * @text Efeito 10 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 10 — Nome popup
 * @text Efeito 10 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 10 — Condição
 * @text Efeito 10 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 10 — Tempo popup
 * @text Efeito 10 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 11 — State
 * @text Efeito 11 — State
 * @type state
 * @default 0
 *
 * @param Efeito 11 — Tipo
 * @text Efeito 11 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 11 — Fórmula
 * @text Efeito 11 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 11 — Animação
 * @text Efeito 11 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 11 — Unidade
 * @text Efeito 11 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 11 — Extra
 * @text Efeito 11 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 11 — Mortos?
 * @text Efeito 11 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 11 — Nome popup
 * @text Efeito 11 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 11 — Condição
 * @text Efeito 11 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 11 — Tempo popup
 * @text Efeito 11 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 12 — State
 * @text Efeito 12 — State
 * @type state
 * @default 0
 *
 * @param Efeito 12 — Tipo
 * @text Efeito 12 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 12 — Fórmula
 * @text Efeito 12 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 12 — Animação
 * @text Efeito 12 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 12 — Unidade
 * @text Efeito 12 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 12 — Extra
 * @text Efeito 12 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 12 — Mortos?
 * @text Efeito 12 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 12 — Nome popup
 * @text Efeito 12 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 12 — Condição
 * @text Efeito 12 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 12 — Tempo popup
 * @text Efeito 12 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 13 — State
 * @text Efeito 13 — State
 * @type state
 * @default 0
 *
 * @param Efeito 13 — Tipo
 * @text Efeito 13 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 13 — Fórmula
 * @text Efeito 13 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 13 — Animação
 * @text Efeito 13 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 13 — Unidade
 * @text Efeito 13 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 13 — Extra
 * @text Efeito 13 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 13 — Mortos?
 * @text Efeito 13 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 13 — Nome popup
 * @text Efeito 13 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 13 — Condição
 * @text Efeito 13 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 13 — Tempo popup
 * @text Efeito 13 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 14 — State
 * @text Efeito 14 — State
 * @type state
 * @default 0
 *
 * @param Efeito 14 — Tipo
 * @text Efeito 14 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 14 — Fórmula
 * @text Efeito 14 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 14 — Animação
 * @text Efeito 14 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 14 — Unidade
 * @text Efeito 14 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 14 — Extra
 * @text Efeito 14 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 14 — Mortos?
 * @text Efeito 14 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 14 — Nome popup
 * @text Efeito 14 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 14 — Condição
 * @text Efeito 14 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 14 — Tempo popup
 * @text Efeito 14 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 15 — State
 * @text Efeito 15 — State
 * @type state
 * @default 0
 *
 * @param Efeito 15 — Tipo
 * @text Efeito 15 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 15 — Fórmula
 * @text Efeito 15 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 15 — Animação
 * @text Efeito 15 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 15 — Unidade
 * @text Efeito 15 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 15 — Extra
 * @text Efeito 15 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 15 — Mortos?
 * @text Efeito 15 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 15 — Nome popup
 * @text Efeito 15 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 15 — Condição
 * @text Efeito 15 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 15 — Tempo popup
 * @text Efeito 15 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 16 — State
 * @text Efeito 16 — State
 * @type state
 * @default 0
 *
 * @param Efeito 16 — Tipo
 * @text Efeito 16 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 16 — Fórmula
 * @text Efeito 16 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 16 — Animação
 * @text Efeito 16 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 16 — Unidade
 * @text Efeito 16 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 16 — Extra
 * @text Efeito 16 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 16 — Mortos?
 * @text Efeito 16 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 16 — Nome popup
 * @text Efeito 16 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 16 — Condição
 * @text Efeito 16 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 16 — Tempo popup
 * @text Efeito 16 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 17 — State
 * @text Efeito 17 — State
 * @type state
 * @default 0
 *
 * @param Efeito 17 — Tipo
 * @text Efeito 17 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 17 — Fórmula
 * @text Efeito 17 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 17 — Animação
 * @text Efeito 17 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 17 — Unidade
 * @text Efeito 17 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 17 — Extra
 * @text Efeito 17 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 17 — Mortos?
 * @text Efeito 17 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 17 — Nome popup
 * @text Efeito 17 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 17 — Condição
 * @text Efeito 17 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 17 — Tempo popup
 * @text Efeito 17 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 18 — State
 * @text Efeito 18 — State
 * @type state
 * @default 0
 *
 * @param Efeito 18 — Tipo
 * @text Efeito 18 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 18 — Fórmula
 * @text Efeito 18 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 18 — Animação
 * @text Efeito 18 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 18 — Unidade
 * @text Efeito 18 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 18 — Extra
 * @text Efeito 18 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 18 — Mortos?
 * @text Efeito 18 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 18 — Nome popup
 * @text Efeito 18 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 18 — Condição
 * @text Efeito 18 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 18 — Tempo popup
 * @text Efeito 18 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 19 — State
 * @text Efeito 19 — State
 * @type state
 * @default 0
 *
 * @param Efeito 19 — Tipo
 * @text Efeito 19 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 19 — Fórmula
 * @text Efeito 19 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 19 — Animação
 * @text Efeito 19 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 19 — Unidade
 * @text Efeito 19 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 19 — Extra
 * @text Efeito 19 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 19 — Mortos?
 * @text Efeito 19 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 19 — Nome popup
 * @text Efeito 19 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 19 — Condição
 * @text Efeito 19 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 19 — Tempo popup
 * @text Efeito 19 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 20 — State
 * @text Efeito 20 — State
 * @type state
 * @default 0
 *
 * @param Efeito 20 — Tipo
 * @text Efeito 20 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 20 — Fórmula
 * @text Efeito 20 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 20 — Animação
 * @text Efeito 20 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 20 — Unidade
 * @text Efeito 20 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 20 — Extra
 * @text Efeito 20 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 20 — Mortos?
 * @text Efeito 20 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 20 — Nome popup
 * @text Efeito 20 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 20 — Condição
 * @text Efeito 20 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 20 — Tempo popup
 * @text Efeito 20 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 21 — State
 * @text Efeito 21 — State
 * @type state
 * @default 0
 *
 * @param Efeito 21 — Tipo
 * @text Efeito 21 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 21 — Fórmula
 * @text Efeito 21 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 21 — Animação
 * @text Efeito 21 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 21 — Unidade
 * @text Efeito 21 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 21 — Extra
 * @text Efeito 21 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 21 — Mortos?
 * @text Efeito 21 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 21 — Nome popup
 * @text Efeito 21 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 21 — Condição
 * @text Efeito 21 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 21 — Tempo popup
 * @text Efeito 21 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 22 — State
 * @text Efeito 22 — State
 * @type state
 * @default 0
 *
 * @param Efeito 22 — Tipo
 * @text Efeito 22 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 22 — Fórmula
 * @text Efeito 22 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 22 — Animação
 * @text Efeito 22 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 22 — Unidade
 * @text Efeito 22 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 22 — Extra
 * @text Efeito 22 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 22 — Mortos?
 * @text Efeito 22 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 22 — Nome popup
 * @text Efeito 22 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 22 — Condição
 * @text Efeito 22 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 22 — Tempo popup
 * @text Efeito 22 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 23 — State
 * @text Efeito 23 — State
 * @type state
 * @default 0
 *
 * @param Efeito 23 — Tipo
 * @text Efeito 23 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 23 — Fórmula
 * @text Efeito 23 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 23 — Animação
 * @text Efeito 23 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 23 — Unidade
 * @text Efeito 23 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 23 — Extra
 * @text Efeito 23 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 23 — Mortos?
 * @text Efeito 23 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 23 — Nome popup
 * @text Efeito 23 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 23 — Condição
 * @text Efeito 23 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 23 — Tempo popup
 * @text Efeito 23 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 24 — State
 * @text Efeito 24 — State
 * @type state
 * @default 0
 *
 * @param Efeito 24 — Tipo
 * @text Efeito 24 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 24 — Fórmula
 * @text Efeito 24 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 24 — Animação
 * @text Efeito 24 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 24 — Unidade
 * @text Efeito 24 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 24 — Extra
 * @text Efeito 24 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 24 — Mortos?
 * @text Efeito 24 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 24 — Nome popup
 * @text Efeito 24 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 24 — Condição
 * @text Efeito 24 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 24 — Tempo popup
 * @text Efeito 24 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @param Efeito 25 — State
 * @text Efeito 25 — State
 * @type state
 * @default 0
 *
 * @param Efeito 25 — Tipo
 * @text Efeito 25 — Tipo de Efeito
 * @type select
 * @option CuraHP
 * @option DanoHP
 * @option CuraMP
 * @option AdicionarContador
 * @option DefinirContador
 * @option ContadorEmOutroState
 * @option ZerarContador
 * @option MorteInimigo
 * @option ExecutarScript
 * @default CuraHP
 *
 * @param Efeito 25 — Fórmula
 * @text Efeito 25 — Fórmula
 * @type string
 * @default 0
 *
 * @param Efeito 25 — Animação
 * @text Efeito 25 — Animação
 * @type animation
 * @default 0
 *
 * @param Efeito 25 — Unidade
 * @text Efeito 25 — Tipo de Unidade
 * @type select
 * @option Todos
 * @option Apenas Aliados
 * @option Apenas Inimigos
 * @default Todos
 *
 * @param Efeito 25 — Extra
 * @text Efeito 25 — Parâmetro Extra
 * @type string
 * @default
 *
 * @param Efeito 25 — Mortos?
 * @text Efeito 25 — Incluir Mortos?
 * @type boolean
 * @default false
 *
 * @param Efeito 25 — Nome popup
 * @text Efeito 25 — Nome (popup GALV)
 * @type string
 * @default
 *
 * @param Efeito 25 — Condição
 * @text Efeito 25 — Condição (JS)
 * @type string
 * @desc Expressão JS avaliada por unidade. Falso = unidade ignorada. Vazio = sempre processar.
 * @default
 *
 * @param Efeito 25 — Tempo popup
 * @text Efeito 25 — Tempo popup (frames)
 * @type number
 * @min 0
 * @desc Frames de espera após o popup, antes do efeito. 0 = usar padrão global (60).
 * @default 0
 *
 * @help
 * ============================================================
 * SRPG_TurnEndEffects.js
 * ============================================================
 * Substitui os blocos repetitivos do Common Event "Fim do Turno"
 * por uma lista de efeitos configurável no Plugin Manager.
 *
 * Configure até 25 slots. Cada slot define um efeito que será
 * disparado ao final do turno para unidades com o state indicado.
 * Slots com State = 0 (--nenhum--) são ignorados.
 *
 * === Plugin Command ===
 *   SRPG_TurnEndEffects processar
 *     Processa todos os efeitos para as unidades no mapa.
 *     Coloque no início do Common Event de fim de turno.
 *     O interpretador aguarda o processamento completo antes de continuar.
 *
 * === Ordem ===
 *   Unidade por unidade: todos os efeitos de uma unidade (na ordem dos
 *   slots) antes de passar para a próxima. A câmera só se move ao trocar
 *   de unidade. MorteInimigo com a unidade viva é pulado sem câmera, e os
 *   efeitos restantes de uma unidade que morreu no meio do lote também.
 *
 * === Tipos de Efeito ===
 *
 *   CuraHP
 *     Cura HP. Fórmula usa: unit, hp, mhp, mp, mmp
 *     Ex: mhp * 0.10  →  10% do HP máximo
 *
 *   DanoHP
 *     Dano de HP. Popup automático.
 *
 *   CuraMP
 *     Cura MP. Ex: 50
 *
 *   AdicionarContador
 *     addStateCounter no próprio state. Ex: 1 | -1
 *
 *   DefinirContador
 *     setStateCounter no próprio state. Ex: 4
 *
 *   ContadorEmOutroState
 *     Modifica stateCounter de outro state.
 *     Extra: "stateIdAlvo,delta"    Ex: "155,1"
 *
 *   ZerarContador
 *     setStateCounter(stateId, 0). Extra: "stateId"   Ex: "260"
 *
 *   MorteInimigo
 *     Processa morte por efeito de turno para inimigos com hp=0.
 *
 *   ExecutarScript
 *     JS livre. Vars: unit, event, hp, mhp, mp, mmp
 *     Também disponível: agendarEfeito(ev, unit, opcoes) para efeitos em outros alvos.
 *
 * === Nome popup ===
 *   Exibido via GALV_TimedMessagePopups antes do efeito (60 frames de antecedência).
 *   Aceita códigos de ícone: \i[X]
 *   Ex: \i[64] Veneno
 *   Se vazio, o efeito dispara logo após a câmera focar, sem fase de popup.
 *
 * === Condição (JS) ===
 *   Expressão JS avaliada para cada unidade antes de enfileirá-la.
 *   Se retornar falso, a unidade é completamente ignorada (sem câmera, sem popup).
 *   Vars: unit, hp, mhp, mp, mmp
 *   Ex: unit.getStateCounter(122) === 0
 *
 * === Efeitos na nota do estado (v1.1) ===
 *   Além dos slots, o próprio estado pode ter efeitos de fim de turno na
 *   nota, um bloco por efeito (o Criador do Banco de Dados edita na aba
 *   "Fim de turno" dos estados). Valem depois dos slots, na ordem dos IDs
 *   dos estados e dos blocos. Uma linha "chave: valor" por campo:
 *
 *   <SRPG Turn End Effect>
 *   tipo: DanoHP
 *   formula: Math.floor(mhp * 0.05)
 *   animacao: 298
 *   unidade: Todos            (Todos | Aliados | Inimigos)
 *   mortos: nao               (sim = inclui unidades mortas)
 *   popup: \i[64] Veneno
 *   condicao: unit.hp > 0
 *   espera: 0                 (frames depois do popup; 0 = padrão)
 *   extra: 155,1              (ContadorEmOutroState / ZerarContador)
 *   </SRPG Turn End Effect>
 *
 *   ExecutarScript: uma linha "script:" e o código nas linhas seguintes
 *   (vai até o fim do bloco). Mesmas variáveis dos slots.
 *
 * === Morte no fim do turno ===
 *   <SRPG End Turn Death Effect> código </SRPG End Turn Death Effect>
 *   Roda para cada estado da unidade que tiver o bloco, quando um efeito
 *   de fim de turno deixa o HP em 0. Vars: unit/a/user/target, event.
 *
 * ============================================================
 */

(function () {
    'use strict';

    // =========================================================================
    // Leitura de parâmetros (slots numerados)
    // =========================================================================

    var SLOT_COUNT = 25;
    var params     = PluginManager.parameters('SRPG_TurnEndEffects');
    var _effects   = [];

    for (var s = 1; s <= SLOT_COUNT; s++) {
        var sid = Number(params['Efeito ' + s + ' — State'] || 0);
        if (sid > 0) {
            _effects.push({
                stateId:       sid,
                effectType:    String(params['Efeito ' + s + ' — Tipo']        || 'CuraHP'),
                formula:       String(params['Efeito ' + s + ' — Fórmula'] || '0'),
                animId:        Number(params['Efeito ' + s + ' — Animação'] || 0),
                tipoUnidade:   String(params['Efeito ' + s + ' — Unidade']     || 'Todos'),
                extra:         String(params['Efeito ' + s + ' — Extra']       || ''),
                incluirMortos: String(params['Efeito ' + s + ' — Mortos?'])    === 'true',
                nomeEfeito:    String(params['Efeito ' + s + ' — Nome popup']  || ''),
                condicao:      String(params['Efeito ' + s + ' — Condição']    || ''),
                tempoPopup:    Number(params['Efeito ' + s + ' — Tempo popup']  || 0)
            });
        }
    }

    // =========================================================================
    // Efeitos na nota do estado: <SRPG Turn End Effect>...</SRPG Turn End Effect>
    // (um bloco por efeito). Valem depois dos slots, na ordem dos IDs dos
    // estados e dos blocos na nota.
    // =========================================================================

    var NOTE_BLOCK = /<SRPG Turn End Effect>([\s\S]*?)<\/SRPG Turn End Effect>/gi;
    var EFFECT_TYPES = ['CuraHP', 'DanoHP', 'CuraMP', 'AdicionarContador', 'DefinirContador',
        'ContadorEmOutroState', 'ZerarContador', 'MorteInimigo', 'ExecutarScript'];
    var KEY_FIELDS = {
        tipo: 'effectType', type: 'effectType',
        formula: 'formula',
        animacao: 'animId', animation: 'animId',
        unidade: 'tipoUnidade', unit: 'tipoUnidade',
        extra: 'extra',
        mortos: 'incluirMortos', incluirmortos: 'incluirMortos',
        popup: 'nomeEfeito', nomepopup: 'nomeEfeito',
        condicao: 'condicao', condition: 'condicao',
        espera: 'tempoPopup', tempopopup: 'tempoPopup'
    };

    function _plainKey(text) {
        var s = String(text || '').toLowerCase();
        if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return s.replace(/[^a-z0-9]/g, '');
    }

    function _effectType(value) {
        var key = _plainKey(value);
        for (var i = 0; i < EFFECT_TYPES.length; i++) {
            if (_plainKey(EFFECT_TYPES[i]) === key) return EFFECT_TYPES[i];
        }
        return '';
    }

    function _unitType(value) {
        var key = _plainKey(value);
        if (/aliad|actor|ally|allies/.test(key)) return 'Apenas Aliados';
        if (/inimig|enem/.test(key)) return 'Apenas Inimigos';
        return 'Todos';
    }

    // Um bloco -> efeito (mesmos campos dos slots). "script:" numa linha: o
    // resto do bloco e o codigo. invalid = sem tipo conhecido (nao roda).
    function parseEffectBlock(text, stateId) {
        var eff = { stateId: stateId, effectType: '', formula: '0', animId: 0, tipoUnidade: 'Todos', extra: '',
            incluirMortos: false, nomeEfeito: '', condicao: '', tempoPopup: 0, fromNote: true, unknown: [], invalid: false };
        var lines = String(text || '').split(/\r?\n/);
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            if (/^\s*(\/\/.*)?$/.test(line)) continue;
            var m = /^\s*([^:]+?)\s*:(.*)$/.exec(line);
            var key = m ? _plainKey(m[1]) : '';
            if (key === 'script' || key === 'codigo') {
                eff.formula = [m[2]].concat(lines.slice(i + 1)).join('\n').replace(/^\s+|\s+$/g, '');
                if (!eff.effectType) eff.effectType = 'ExecutarScript';
                break;
            }
            var field = KEY_FIELDS[key];
            if (!field) {
                eff.unknown.push(line.trim());
                continue;
            }
            var value = m[2].trim();
            if (field === 'effectType') {
                eff.effectType = _effectType(value);
                if (!eff.effectType) eff.unknown.push(line.trim());
            } else if (field === 'animId') {
                eff.animId = Number(value) || 0;
            } else if (field === 'tipoUnidade') {
                eff.tipoUnidade = _unitType(value);
            } else if (field === 'incluirMortos') {
                eff.incluirMortos = /^(sim|s|true|yes|1|on)$/.test(_plainKey(value));
            } else if (field === 'tempoPopup') {
                eff.tempoPopup = Math.max(0, Number(value) || 0);
            } else {
                eff[field] = value;
            }
        }
        if (!eff.effectType) eff.invalid = true;
        if (eff.formula === '') eff.formula = '0';
        return eff;
    }

    function parseNoteEffects(note, stateId) {
        var out = [];
        var re = NOTE_BLOCK;
        var m;
        re.lastIndex = 0;
        while ((m = re.exec(String(note || '')))) out.push(parseEffectBlock(m[1], stateId));
        return out;
    }

    // Relido por estado quando a nota muda (o Criador troca $dataStates[id]).
    var _noteCache = { states: null, byId: {} };

    function _noteEffects() {
        if (typeof $dataStates === 'undefined' || !$dataStates) return [];
        if (_noteCache.states !== $dataStates) _noteCache = { states: $dataStates, byId: {} };
        var list = [];
        for (var id = 1; id < $dataStates.length; id++) {
            var note = $dataStates[id] ? String($dataStates[id].note || '') : '';
            var c = _noteCache.byId[id];
            if (!c || c.note !== note) {
                c = _noteCache.byId[id] = { note: note, list: [] };
                if (/<SRPG Turn End Effect>/i.test(note)) {
                    c.list = parseNoteEffects(note, id).filter(function (eff) {
                        if (eff.invalid) console.warn('SRPG_TurnEndEffects: <SRPG Turn End Effect> sem tipo válido no state ' + eff.stateId);
                        return !eff.invalid;
                    });
                }
            }
            if (c.list.length) list = list.concat(c.list);
        }
        return list;
    }

    function _allEffects() {
        return _effects.concat(_noteEffects());
    }

    // Previa do Criador do Banco de Dados: so os eventos dados, sem camera;
    // MorteInimigo so anota. { events, stateId, log }
    var _preview = null;

    function _plog(entry) {
        if (_preview && _preview.log.length < 200) _preview.log.push(entry);
    }

    // =========================================================================
    // Fila de processamento sequencial
    // =========================================================================

    var _queue       = [];
    var _state       = 'idle';   // 'idle' | 'pending' | 'camera' | 'popup' | 'animating' | 'post' | 'waitingResult'
    var _curItem     = null;
    var _cameraTimer  = 0;
    var _cameraMoving = false;
    var _popupTimer   = 0;
    var _animTimer   = 0;
    var _animMax     = 0;
    var _postTimer   = 0;

    var CAMERA_WAIT  = 20;   // frames após câmera centralizar
    var POPUP_WAIT   = 30;   // frames após popup aparecer, antes do efeito
    var POST_WAIT    = 25;   // frames após animação terminar
    var ANIM_WARMUP  = 3;
    var ANIM_MAX     = 300;

    function _moveCamera(ev) {
        if (!ev) return;
        $gameTemp.setAutoMoveDestinationValid(true);
        $gameTemp.setAutoMoveDestination(ev.x, ev.y);
    }

    function _showPopup(nome) {
        if (nome) _plog({ popup: nome });
        if (!nome || !SceneManager._scene || !SceneManager._scene.createCaptionWindow) return;
        SceneManager._scene.createCaptionWindow(
            [408, 0],
            90,
            [nome],
            ['', 0, 1, 0],
            0
        );
    }

    // Fila agrupada por unidade (todos os efeitos de uma unidade em sequência,
    // na ordem dos slots): a câmera vai a cada unidade uma vez, em vez de
    // alternar entre elas a cada slot.
    function _buildQueue() {
        _queue   = [];
        _curItem = null;
        $gameMap.events().forEach(function (ev) {
            var bu = $gameSystem.EventToUnit(ev.eventId());
            if (!bu) return;
            if (bu[0] !== 'actor' && bu[0] !== 'enemy') return;
            var unit = bu[1];
            if (_preview && _preview.events.indexOf(ev.eventId()) < 0) return;
            _allEffects().forEach(function (eff) {
                if (_preview && _preview.stateId && eff.stateId !== _preview.stateId) return;
                if (!eff.incluirMortos && unit.isDead()) return;
                if (eff.tipoUnidade === 'Apenas Inimigos' && bu[0] !== 'enemy') return;
                if (eff.tipoUnidade === 'Apenas Aliados'  && bu[0] !== 'actor') return;
                if (!unit.isStateAffected(eff.stateId)) return;
                if (eff.condicao) {
                    /* jshint ignore:start */
                    try {
                        var hp = unit.hp, mhp = unit.mhp, mp = unit.mp, mmp = unit.mmp;
                        if (!eval(eff.condicao)) return;
                    } catch (_ex) {
                        _plog({ error: 'Condição: ' + (_ex && _ex.message || _ex) });
                        console.warn('SRPG_TurnEndEffects: Condição inválida: "' + eff.condicao + '"', _ex);
                        return;
                    }
                    /* jshint ignore:end */
                }
                _queue.push({ ev: ev, unit: unit, buType: bu[0], eff: eff });
            });
        });
    }

    // Itens que não fariam nada visível: pulados sem câmera nem espera.
    //  - MorteInimigo só age com HP 0, e num inimigo ainda não apagado por
    //    outra morte do mesmo lote;
    //  - a unidade morreu (ou o evento foi apagado) depois de a fila ser
    //    montada, ex.: o Veneno matou e o Veneno Especial viria em seguida.
    function _isUselessItem(item) {
        var eff = item.eff;
        if (eff.effectType === 'MorteInimigo') {
            if (item.unit.hp !== 0) return true;
            return item.buType === 'enemy' && item.ev.isErased();
        }
        return !eff.incluirMortos && (item.unit.isDead() || item.ev.isErased());
    }

    function _startNext() {
        var prevEv = _curItem ? _curItem.ev : null;
        while (_queue.length > 0 && _isUselessItem(_queue[0])) _queue.shift();
        if (_queue.length === 0) {
            _state = 'idle';
            return;
        }
        _curItem = _queue.shift();
        // Mesma unidade do item anterior: a câmera já está nela.
        if (_curItem.ev === prevEv || _preview) {
            _startPopupPhase();
            return;
        }
        _cameraTimer  = CAMERA_WAIT;
        _cameraMoving = true;
        _moveCamera(_curItem.ev);
        _state        = 'camera';
    }

    function _startPopupPhase() {
        var eff  = _curItem.eff;
        var wait = eff.tempoPopup > 0 ? eff.tempoPopup : (eff.nomeEfeito ? POPUP_WAIT : 0);
        if (eff.nomeEfeito) _showPopup(eff.nomeEfeito);
        if (wait > 0) { _popupTimer = wait; _state = 'popup'; }
        else          { _fireEffect(); }
    }

    function _fireEffect() {
        var eff = _curItem.eff;
        var u = _curItem.unit;
        var before = _preview ? { hp: u.hp, mp: u.mp, at: _preview.log.length } : null;
        // previa fora do modo SRPG: o efeito roda como no SRPG (a morte com
        // HP 0 segue as regras do modo SRPG)
        var forceSrpg = _preview && $gameSystem && !$gameSystem._SRPGMode;
        if (forceSrpg) $gameSystem._SRPGMode = true;
        try {
            _applyEffect(eff, u, _curItem.ev, _curItem.buType);
        } finally {
            if (forceSrpg) $gameSystem._SRPGMode = false;
        }
        // (antes do que o efeito disparou, ex.: o bloco de morte)
        if (before) _preview.log.splice(before.at, 0, { unit: u.name(), stateId: eff.stateId, type: eff.effectType, hp: [before.hp, u.hp, u.mhp], mp: [before.mp, u.mp, u.mmp], anim: eff.animId });

        if (_state === 'waitingResult') return;

        if (eff.animId > 0) {
            _curItem.ev.requestAnimation(eff.animId);
            _animTimer = ANIM_WARMUP;
            _animMax   = ANIM_MAX;
            _state     = 'animating';
        } else {
            _state     = 'post';
            _postTimer = POST_WAIT;
        }
    }

    function _updateQueue() {
        if (_state === 'idle') return;

        if (_state === 'pending') { _startNext(); return; }

        if (_state === 'waitingResult') return;

        if (_state === 'camera') {
            if (_cameraMoving) {
                if ($gameTemp.isAutoMoveDestinationValid()) return;
                _cameraMoving = false;
            }
            if (--_cameraTimer <= 0) _startPopupPhase();
            return;
        }

        if (_state === 'popup') {
            if (--_popupTimer <= 0) _fireEffect();
            return;
        }

        if (_state === 'animating') {
            if (_animTimer > 0) { _animTimer--; return; }
            _animMax--;
            if (_animMax <= 0 || !_curItem.ev.isAnimationPlaying()) {
                _state     = 'post';
                _postTimer = POST_WAIT;
            }
            return;
        }

        if (_state === 'post') {
            if (--_postTimer <= 0) _startNext();
        }
    }

    // =========================================================================
    // Utilitários
    // =========================================================================

    function _evalFormula(formula, unit, event) {
        /* jshint ignore:start */
        var hp  = unit.hp;
        var mhp = unit.mhp;
        var mp  = unit.mp;
        var mmp = unit.mmp;
        try {
            return Number(eval(formula)) || 0;
        } catch (ex) {
            _plog({ error: 'Fórmula: ' + (ex && ex.message || ex) });
            console.warn('SRPG_TurnEndEffects: Fórmula inválida: "' + formula + '"', ex);
            return 0;
        }
        /* jshint ignore:end */
    }

    // Tag genérica de state: <SRPG End Turn Death Effect>...</SRPG End Turn Death Effect>
    // Roda para QUALQUER state ativo que tiver essa tag, sempre que a unidade
    // chegar a 0 HP por qualquer efeito de fim de turno (DanoHP, ExecutarScript, etc).
    var DEATH_EFFECT_TAG = /<SRPG End Turn Death Effect>([\s\S]*?)<\/SRPG End Turn Death Effect>/i;
    var _deathEffectCache = {};

    function _getEndTurnDeathEffect(stateId) {
        // relida se a nota mudar (previa do Criador troca o estado)
        var state = $dataStates[stateId];
        var note = state ? String(state.note || '') : '';
        var cached = _deathEffectCache[stateId];
        if (cached && cached.note === note) return cached.code;
        var match = note.match(DEATH_EFFECT_TAG);
        var code = match ? match[1] : null;
        _deathEffectCache[stateId] = { note: note, code: code };
        return code;
    }

    function _checkEndTurnDeathEffects(unit, ev) {
        if (unit.hp >= 1) return;
        unit.states().forEach(function (state) {
            var code = _getEndTurnDeathEffect(state.id);
            if (!code) return;
            _plog({ death: state.id });
            /* jshint ignore:start */
            try {
                var a = unit, user = unit, target = unit, event = ev;
                eval(code);
            } catch (ex) {
                _plog({ error: '<SRPG End Turn Death Effect> do estado ' + state.id + ': ' + (ex && ex.message || ex) });
                console.warn('SRPG_TurnEndEffects: Erro em <SRPG End Turn Death Effect> do state ' + state.id, ex);
            }
            /* jshint ignore:end */
        });
    }

    function _applyEffect(eff, unit, ev, buType) {
        var value, parts, targetStateId, delta;

        switch (eff.effectType) {

            case 'CuraHP':
                value = Math.floor(_evalFormula(eff.formula, unit, ev));
                unit.gainHp(value);
                unit.startDamagePopup();
                break;

            case 'DanoHP':
                value = Math.floor(_evalFormula(eff.formula, unit, ev));
                // My Favorite (283): só o Veneno (2) vira cura
                if (eff.stateId === 2 && unit.isStateAffected(283)) {
                    unit.gainHp(value);
                } else {
                    unit.gainHp(-value);
                }
                unit.startDamagePopup();
                break;

            case 'CuraMP':
                value = Math.floor(_evalFormula(eff.formula, unit, ev));
                unit.gainMp(value);
                unit.startDamagePopup();
                break;

            case 'AdicionarContador':
                value = Math.floor(_evalFormula(eff.formula, unit, ev));
                if (unit.isStateAffected(eff.stateId)) {
                    unit.addStateCounter(eff.stateId, value);
                }
                break;

            case 'DefinirContador':
                value = Math.floor(_evalFormula(eff.formula, unit, ev));
                if (unit.isStateAffected(eff.stateId)) {
                    unit.setStateCounter(eff.stateId, value);
                }
                break;

            case 'ContadorEmOutroState':
                parts = eff.extra.split(',');
                targetStateId = Number(parts[0]) || 0;
                delta = Number(parts[1]) || 0;
                if (targetStateId > 0 && unit.isStateAffected(targetStateId)) {
                    unit.addStateCounter(targetStateId, delta);
                }
                break;

            case 'ZerarContador':
                targetStateId = Number(eff.extra) || 0;
                if (targetStateId > 0) {
                    unit.setStateCounter(targetStateId, 0);
                }
                break;

            case 'MorteInimigo':
                if (_preview) {
                    _plog({ note: 'MorteInimigo: a unidade morreria aqui (EXP, estilhaço)' });
                } else if (buType === 'enemy') {
                    _processDeathReward(unit, ev);
                } else if (unit.hp === 0) {
                    $gameTemp.noActionDeath();
                }
                break;

            case '_ExpDisplay':
                var _expVal = Number(eff.formula) || 0;
                if (unit && _expVal > 0) {
                    _state = 'waitingResult';
                    showSRPGEndTurnResult(unit, { exp: _expVal, gold: 0, items: [] }).then(function() {
                        _state = 'post';
                        _postTimer = POST_WAIT;
                    }).catch(function(ex) {
                        // Nunca deixar _state preso em 'waitingResult': uma falha aqui
                        // travava o interpreter do SRPG para sempre, sem nenhum aviso.
                        console.error('SRPG_TurnEndEffects: erro em showSRPGEndTurnResult', ex);
                        _state = 'post';
                        _postTimer = POST_WAIT;
                    });
                }
                break;

            case 'ExecutarScript':
                /* jshint ignore:start */
                try {
                    var hp    = unit.hp;
                    var mhp   = unit.mhp;
                    var mp    = unit.mp;
                    var mmp   = unit.mmp;
                    var event = ev;
                    var _subs = [];
                    var agendarEfeito = function(evAlvo, unitAlvo, opcoes) {
                        var bu2 = $gameSystem.EventToUnit(evAlvo.eventId());
                        _subs.push({
                            ev:     evAlvo,
                            unit:   unitAlvo,
                            buType: bu2 ? bu2[0] : 'actor',
                            eff: {
                                effectType:    String(opcoes.effectType  || 'CuraHP'),
                                stateId:       0,
                                formula:       String(opcoes.formula !== undefined ? opcoes.formula : '0'),
                                animId:        Number(opcoes.animId    || 0),
                                tipoUnidade:   'Todos',
                                extra:         String(opcoes.extra     || ''),
                                incluirMortos: true,
                                nomeEfeito:    String(opcoes.nomeEfeito || '')
                            }
                        });
                    };
                    eval(eff.formula);
                    for (var _i = _subs.length - 1; _i >= 0; _i--) {
                        _queue.unshift(_subs[_i]);
                    }
                } catch (ex) {
                    _plog({ error: 'Script: ' + (ex && ex.message || ex) });
                    console.warn('SRPG_TurnEndEffects: Erro em ExecutarScript: "' + eff.formula + '"', ex);
                }
                /* jshint ignore:end */
                break;
        }

        _checkEndTurnDeathEffects(unit, ev);
    }

    function _processDeathReward(unit, event) {
        if (unit.hp !== 0) return;
        if (event.isErased()) return; // já processado por noActionDeath() de outra morte no mesmo lote

        if (unit.isStateAffected(19)) {
            unit.addState(20);
        }

        if (!unit.isStateAffected(1)) return;
        if (unit.isStateAffected(26) || unit.isStateAffected(92)) return;

        var eventId = event.eventId();

        AudioManager.playSe({ name: 'Morte', volume: 90, pitch: 100, pan: 0 });

        var enemyId = unit._enemyId;
        var exp = 0;
        if ($dataEnemies[enemyId] && $dataEnemies[enemyId].meta.exp_ganha) {
            exp = parseInt($dataEnemies[enemyId].meta.exp_ganha) || 0;
        }
        $gameVariables.setValue(272, exp);

        var exploder = new Game_Interpreter();
        exploder.pluginCommand('shatter_event_id', [':', eventId, ':', 1, ':', 1, ':', 1]);

        $gameVariables.setValue(21, $gameVariables.value(21) - 1);

        $gameTemp.noActionDeath();

        if (exp > 0) {
            var expItems = [];
            $gameMap.events().forEach(function (evAlvo) {
                var bu = $gameSystem.EventToUnit(evAlvo.eventId());
                if (bu && bu[0] === 'actor' && !bu[1].isDead()) {
                    expItems.push({
                        ev: evAlvo, unit: bu[1], buType: 'actor',
                        eff: {
                            effectType: '_ExpDisplay', stateId: 0,
                            formula: String(exp), animId: 0,
                            tipoUnidade: 'Todos', extra: '',
                            incluirMortos: false, nomeEfeito: '',
                            condicao: '', tempoPopup: 60
                        }
                    });
                }
            });
            for (var _di = expItems.length - 1; _di >= 0; _di--) {
                _queue.unshift(expItems[_di]);
            }
        }
    }

    // =========================================================================
    // Hooks
    // =========================================================================

    var _alias_sceneUpdate = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _alias_sceneUpdate.call(this);
        _updateQueue();
    };

    var _alias_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'srpgTurnEffect') {
            return (_state !== 'idle');
        }
        return _alias_updateWaitMode.call(this);
    };

    var _alias_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _alias_pluginCommand.call(this, command, args);
        if (command === 'SRPG_TurnEndEffects' && args[0] === 'processar') {
            if (!$gameSystem || !$gameSystem.isSRPGMode()) return;
            _preview = null;
            if (_allEffects().length === 0) return;
            _buildQueue();
            if (_queue.length > 0) {
                _state = 'pending';
                this.setWaitMode('srpgTurnEffect');
            }
        }
    };

    // =========================================================================
    // API (Criador do Banco de Dados e outros plugins)
    // =========================================================================

    window.SRPGTurnEndEffects = {
        version: 1.1,
        BLOCK: 'SRPG Turn End Effect',
        DEATH_BLOCK: 'SRPG End Turn Death Effect',
        TYPES: EFFECT_TYPES.slice(),
        parseBlock: parseEffectBlock,
        parseNote: parseNoteEffects,
        slots: function () {
            return _effects.slice();
        },
        effects: _allEffects,
        // Roda agora, so nos eventos dados e so os efeitos do estado (0 =
        // todos), sem exigir o modo SRPG e sem mexer na camera. Devolve
        // quantos efeitos entraram na fila.
        preview: function (eventIds, stateId) {
            _preview = { events: (eventIds || []).slice(), stateId: Number(stateId) || 0, log: [] };
            _buildQueue();
            _state = _queue.length ? 'pending' : 'idle';
            return _queue.length;
        },
        previewLog: function () {
            return _preview ? { log: _preview.log.slice(), done: _state === 'idle' } : null;
        },
        // Dentro de um ExecutarScript: a fila espera a promessa terminar
        // (ex.: janela que aguarda o jogador). A animacao do efeito nao roda.
        waitFor: function (promise) {
            _state = 'waitingResult';
            var resume = function () {
                _state = 'post';
                _postTimer = POST_WAIT;
            };
            promise.then(resume, function (ex) {
                console.error('SRPG_TurnEndEffects: erro em waitFor', ex);
                resume();
            });
        },
        stop: function () {
            _queue = [];
            _curItem = null;
            _state = 'idle';
        },
        isBusy: function () {
            return _state !== 'idle';
        }
    };

})();
