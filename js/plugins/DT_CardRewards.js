//=============================================================================
// DT_CardRewards.js
//=============================================================================

/*:
 * @plugindesc v1.4 Recompensas do duelo de cartas (TMCard): carta do baralho do
 * oponente, Victory Chain por NPC e animacao de revelacao da carta.
 * @author Digimon Tactics
 *
 * @param Chain Threshold
 * @text Vitorias para o Chain
 * @desc Vitorias consecutivas contra o mesmo NPC para ativar o Victory Chain.
 * @type number
 * @min 1
 * @default 10
 *
 * @param Deck Id Variable
 * @text Variavel do Deck do Oponente
 * @desc Variavel que diz qual baralho do Common Event 66 o NPC usou.
 * @type variable
 * @default 612
 *
 * @param Deck Common Event
 * @text Evento comum dos baralhos
 * @desc Evento com um "Se variavel do deck = N" por baralho (o mesmo que
 * monta o oponente). O premio sai das cartas gravadas nele.
 * @type common_event
 * @default 66
 *
 * @param Deck Card Variables
 * @text Variaveis das cartas do baralho
 * @desc Carta item e cartas que o evento comum grava em cada baralho,
 * separadas por espaco.
 * @default 623 624 625 626
 *
 * @param NPC Rewards
 * @text Recompensas por NPC
 * @desc Registro opcional por NPC. Sem registro, o plugin usa o baralho jogado.
 * @type struct<NpcReward>[]
 * @default []
 *
 * @param Mirror Streak Variable
 * @text Variavel Espelho do Streak
 * @desc Grava o streak atual nesta variavel (0 = desligado). Compatibilidade.
 * @type variable
 * @default 0
 *
 * @param Chain Active Switch
 * @text Switch do Informativo
 * @desc Ligado pelo comando "sync" para mostrar o HUD do Victory Chain.
 * O evento desliga quando quiser esconder. 0 = desligado.
 * @type switch
 * @default 0
 *
 * @param Chain Switch Rule
 * @text Quando Ligar o Switch
 * @desc streak = havendo qualquer vitoria seguida; threshold = so com o
 * chain ativo; always = sempre que o sync for chamado.
 * @type select
 * @option streak
 * @option threshold
 * @option always
 * @default streak
 *
 * @param Reward ME
 * @text ME da Recompensa
 * @desc ME tocado ao revelar a carta do gacha normal.
 * @type file
 * @dir audio/me
 * @default Victory2
 *
 * @param Chain ME
 * @text ME do Victory Chain
 * @desc ME tocado ao revelar a carta do Victory Chain.
 * @type file
 * @dir audio/me
 * @default Fanfare2
 *
 * @param All Owned SE
 * @text SE "Ja Tem Todas"
 * @desc SE tocado quando o jogador ja possui todas as cartas do NPC.
 * @type file
 * @dir audio/se
 * @default Buzzer2
 *
 * @param Flip SE
 * @text SE da Virada
 * @desc SE tocado no momento em que a carta vira.
 * @type file
 * @dir audio/se
 * @default Book1
 *
 * @param Reveal X
 * @text Posicao X
 * @desc Centro horizontal da carta revelada.
 * @type number
 * @default 408
 *
 * @param Reveal Y
 * @text Posicao Y
 * @desc Centro vertical da carta revelada.
 * @type number
 * @default 300
 *
 * @param Reveal Scale
 * @text Escala
 * @desc Escala final da carta (1.0 = tamanho original 192x288).
 * @default 1.0
 *
 * @param Hold Frames
 * @text Pausa Antes do Aviso
 * @desc Frames de pausa entre o fim da animacao e o aviso para confirmar
 * (ou a mensagem, com a caixa de texto ligada).
 * @type number
 * @default 20
 *
 * @param Use Card Composition
 * @text Compor Carta Completa
 * @desc ON: monta verso+arte+moldura+selo como no duelo. OFF: so a arte.
 * @type boolean
 * @default true
 *
 * @param Card Back Image
 * @text Imagem do Verso
 * @desc Verso mostrado antes da carta virar (192x288, em img/pictures).
 * Vazio = usa c_back_<tipo da carta>, igual ao duelo.
 * @type file
 * @dir img/pictures
 * @default
 *
 * @param Enable Screen Shake
 * @text Tremor de Tela
 * @desc Treme a tela ao revelar cartas raras.
 * @type boolean
 * @default true
 *
 * @param Shake Min Rarity
 * @text Raridade Minima do Tremor
 * @desc Raridade a partir da qual a tela treme (0=Comum ... 3=Lendaria).
 * @type number
 * @min 0
 * @max 3
 * @default 2
 *
 * @param Skippable
 * @text Permitir Pular
 * @desc Permite pular a animacao com OK/Cancelar.
 * @type boolean
 * @default true
 *
 * @param Show Text Box
 * @text Caixa de texto da carta
 * @desc OFF: so a carta e o aviso para confirmar. ON: depois da carta
 * aparece a mensagem "Texto da Recompensa" (como antes da v1.2).
 * @type boolean
 * @default false
 *
 * @param Continue Hint
 * @text Aviso para continuar
 * @desc Selo embaixo da carta revelada, esperando o jogador confirmar.
 * @default Confirmar: continuar
 *
 * @param Chain Badge
 * @text Selo do Victory Chain
 * @desc Selo acima da carta quando ela vem do Victory Chain. Vazio = sem selo.
 * @default VICTORY CHAIN
 *
 * @param Reward Message
 * @text Texto da Recompensa
 * @desc So com "Caixa de texto da carta" ligada.
 * %1 = nome da carta, %2 = nome da raridade.
 * @default Rolou um %2! Conseguiu \c[16]%1\c[0]!
 *
 * @param Chain Message
 * @text Texto do Victory Chain
 * @desc So com "Caixa de texto da carta" ligada.
 * %1 = nome da carta, %2 = nome da raridade.
 * @default Victory Chain! Conseguiu \c[16]%1\c[0]!
 *
 * @param All Owned Message
 * @text Texto "Ja Tem Todas"
 * @desc Mostrado quando o jogador ja tem todas as cartas do baralho do NPC.
 * @default Jogador ja tem todas as cartas do adversario!
 *
 * @help
 * ============================================================================
 * O que este plugin faz
 * ============================================================================
 * Centraliza a recompensa dos duelos do TMCard, que antes era feita por
 * comandos de evento copiados em cada NPC duelista.
 *
 * A recompensa sai SEMPRE do baralho que o adversario usou naquele duelo - o
 * baralho apontado pela variavel de deck (a mesma que o Common Event 66 le
 * para montar o oponente). Nunca de um sorteio geral de cartas do jogo.
 *
 *   - Vitoria normal: uma carta qualquer entre as que o oponente usou (pode
 *     ser uma que o jogador ja tenha).
 *   - Victory Chain: ao vencer N vezes seguidas o MESMO NPC, a recompensa
 *     passa a ser sempre uma carta daquele baralho que o jogador ainda NAO
 *     tenha. Quando ja tiver todas, recebe um aviso no lugar da carta.
 *   - Animacao de revelacao: a carta entra de verso, vira e brilha conforme
 *     a raridade. Depois aparece o aviso "Confirmar: continuar" embaixo dela
 *     (a carta ja mostra nome e raridade, sem caixa de texto). Carta do
 *     Victory Chain ganha um selo acima dela.
 *
 * O streak e contado por NPC e salvo no savegame.
 *
 * ============================================================================
 * Como usar
 * ============================================================================
 * Chame o comando logo APOS o "startDeckSelect" do TMCard:
 *
 *   DT_CardRewards process
 *
 * O plugin le sozinho a variavel de resultado do TMCard e decide tudo:
 * vitoria soma streak e da recompensa; derrota, empate e tempo esgotado zeram
 * o streak; cancelar no deck select nao altera nada.
 *
 * ---------------------------------------------------------------------------
 * Configuracao em 3 camadas (use so a que precisar)
 * ---------------------------------------------------------------------------
 * 1) Sem configuracao nenhuma:
 *
 *      DT_CardRewards process
 *
 *    A chave de streak sai do proprio evento (mapa+evento), entao cada NPC do
 *    jogo ja conta separado. O baralho premiado e o que a variavel de deck
 *    apontar no momento do duelo.
 *
 * 2) Direto no evento, sem abrir o Gerenciador de Plugins:
 *
 *      DT_CardRewards process cara_esquisito
 *      DT_CardRewards process rei deck=9 threshold=15
 *
 *      deck=       fixa um dos baralhos do Common Event 66, ignorando a
 *                  variavel de deck (util para NPC de baralho fixo)
 *      cards=      lista de IDs propria, para um baralho que nao esta no CE 66
 *      threshold=  sobrescreve as vitorias necessarias para este NPC
 *      streak=     usa outra chave de streak (para NPCs que compartilham
 *                  progresso, ou o mesmo NPC repetido em varios mapas)
 *
 * 3) No parametro "Recompensas por NPC", para NPCs importantes: da para
 *    definir baralho fixo, threshold e textos proprios.
 *
 * Precedencia: o que vier no comando vence o registro, que vence o automatico.
 * Uma chave nao registrada nunca da erro: cai no comportamento automatico.
 *
 * ---------------------------------------------------------------------------
 * Informativo para o jogador (HUD)
 * ---------------------------------------------------------------------------
 *   DT_CardRewards sync <chave>
 *
 * Chame no INICIO da conversa com o NPC, antes do dialogo. Ele grava quantas
 * vitorias seguidas o jogador tem com AQUELE NPC na variavel "Variavel Espelho
 * do Streak" e liga o "Switch do Informativo", para o HUD aparecer.
 *
 * O evento pode desligar o switch onde quiser (antes do duelo, ao recusar).
 * Quando o evento que chamou o "sync" termina, o plugin desliga o switch
 * sozinho; ao carregar um save ele tambem comeca desligado. Assim o
 * informativo fica visivel so enquanto o jogador esta falando com aquele NPC.
 *
 * Depois de um duelo, o comando "process" ja atualiza a variavel sozinho -
 * chame "sync" de novo se quiser reexibir o HUD com o numero atualizado.
 *
 * Isso substitui o esquema antigo com as variaveis 277/278: nao e mais preciso
 * marcar "de quem e o chain", porque cada NPC tem o seu proprio contador.
 *
 * ---------------------------------------------------------------------------
 * Outros comandos
 * ---------------------------------------------------------------------------
 *   DT_CardRewards streak <chave> <idDaVariavel>
 *     Grava o streak atual numa variavel, para usar em texto ou condicao.
 *
 *   DT_CardRewards reset <chave>
 *     Zera o streak daquele NPC.
 *
 * Nos dois, <chave> pode ser "auto" para usar a chave do evento atual.
 *
 * ============================================================================
 * Observacoes
 * ============================================================================
 * A checagem de "ja tem essa carta" considera tambem as cartas montadas nos
 * decks, e nao so o inventario. Isso importa porque o TMCard REMOVE a carta do
 * inventario quando ela e equipada num deck: uma checagem so por inventario
 * acha que o jogador nao tem a carta e a entrega de novo.
 *
 * ============================================================================
 * Ordem de carregamento
 * ============================================================================
 * Depois de TMCard.js.
 */

/*~struct~NpcReward:
 * @param key
 * @text Chave
 * @desc Identificador usado no comando de plugin.
 * @default
 *
 * @param label
 * @text Nome do NPC
 * @desc Apenas referencia, nao aparece no jogo.
 * @default
 *
 * @param chainCards
 * @text Baralho do NPC
 * @desc Cartas que este NPC pode dar. Vazio = usa o baralho que ele jogou.
 * @type item[]
 * @default []
 *
 * @param chainThreshold
 * @text Vitorias para o Chain
 * @desc 0 = usa o valor global do plugin.
 * @type number
 * @min 0
 * @default 0
 *
 * @param chainMessage
 * @text Texto do Chain
 * @desc Vazio = usa o texto global.
 * @default
 *
 * @param allOwnedMessage
 * @text Texto "Ja Tem Todas"
 * @desc Vazio = usa o texto global.
 * @default
 */

(function () {
    'use strict';

    var pluginName = 'DT_CardRewards';
    var parameters = PluginManager.parameters(pluginName);

    var _chainThreshold   = Number(parameters['Chain Threshold'] || 10);
    var _deckVariable     = Number(parameters['Deck Id Variable'] || 612);
    var _mirrorVariable   = Number(parameters['Mirror Streak Variable'] || 0);
    var _chainSwitch      = Number(parameters['Chain Active Switch'] || 0);
    var _chainSwitchRule  = String(parameters['Chain Switch Rule'] || 'streak');

    var _rewardMe  = String(parameters['Reward ME'] || 'Victory2');
    var _chainMe   = String(parameters['Chain ME'] || 'Fanfare2');
    var _allOwnedSe = String(parameters['All Owned SE'] || 'Buzzer2');
    var _flipSe    = String(parameters['Flip SE'] || 'Book1');

    var _revealX     = Number(parameters['Reveal X'] || 408);
    var _revealY     = Number(parameters['Reveal Y'] || 300);
    var _revealScale = Number(parameters['Reveal Scale'] || 1.0);
    var _holdFrames  = Number(parameters['Hold Frames'] || 20);
    var _useComposition = String(parameters['Use Card Composition'] || 'true') === 'true';
    var _cardBackImage  = String(parameters['Card Back Image'] || '').trim();
    var _enableShake = String(parameters['Enable Screen Shake'] || 'true') === 'true';
    var _shakeMinRare = Number(parameters['Shake Min Rarity'] || 2);
    var _skippable   = String(parameters['Skippable'] || 'true') === 'true';
    var _showTextBox = String(parameters['Show Text Box'] || 'false') === 'true';
    var _continueHint = parameters['Continue Hint'] === undefined ? 'Confirmar: continuar' : String(parameters['Continue Hint']);
    var _chainBadge  = parameters['Chain Badge'] === undefined ? 'VICTORY CHAIN' : String(parameters['Chain Badge']);

    var _rewardMessage   = String(parameters['Reward Message'] || 'Rolou um %2! Conseguiu \\c[16]%1\\c[0]!');
    var _chainMessage    = String(parameters['Chain Message'] || 'Victory Chain! Conseguiu \\c[16]%1\\c[0]!');
    var _allOwnedMessage = String(parameters['All Owned Message'] || 'Jogador ja tem todas as cartas do adversario!');

    var _npcRewards = parseNpcRewards(parameters['NPC Rewards']);
    var _deckEventId = Number(parameters['Deck Common Event'] || 66);
    var _deckCardVars = String(parameters['Deck Card Variables'] || '623 624 625 626').split(/[\s,]+/)
        .map(Number).filter(function (n) { return n > 0; });

    // Baralhos fixos de antes de ler o evento comum: so se ele nao existir.
    var LEGACY_DECKS = {
        1:  [1507, 1503],
        2:  [1506, 1510],
        3:  [1509, 1507, 1503],
        4:  [1523, 1509, 1508, 1522],
        5:  [1517, 1514, 1515],
        6:  [1524, 1506, 1517, 1502],
        7:  [1501, 1503, 1518],
        8:  [1524, 1503, 1522, 1525],
        9:  [1524, 1517, 1527],
        10: [1524, 1510, 1514, 1516],
        11: [1524, 1506, 1508, 1512],
        12: [1517, 1530, 1529],
        13: [1501, 1527, 1531],
        14: [1535, 1504, 1522, 1518],
        15: [1503, 1534, 1532],
        16: [1535, 1540, 1539, 1529],
        17: [1536, 1512, 1533],
        18: [1535, 1540, 1530, 1541],
        19: [1504, 1517, 1542],
        20: [1544, 1530, 1543]
    };

    // Baralhos do evento comum, indexados pelo valor da variavel de deck: o
    // "Se variavel = N" de cada um e as cartas (constantes) que ele grava,
    // item card junto. Assim o premio segue o baralho editado no evento (ou
    // no Criador de Cartas). Sorteio por script (deck 0) fica de fora.
    var _deckCache = null;

    function deckTable() {
        var ce = window.$dataCommonEvents ? $dataCommonEvents[_deckEventId] : null;
        if (!ce || !ce.list) return LEGACY_DECKS;
        var list = ce.list;
        if (_deckCache && _deckCache.list === list && _deckCache.length === list.length) return _deckCache.decks;
        var decks = {};
        for (var i = 0; i < list.length; i++) {
            var cmd = list[i];
            var p = cmd.parameters;
            if (cmd.code !== 111 || p[0] !== 1 || p[1] !== _deckVariable || p[2] !== 0 || p[4] !== 0) continue;
            var values = {};
            for (var j = i + 1; j < list.length && list[j].indent > cmd.indent; j++) {
                var c = list[j];
                var q = c.parameters;
                if (c.indent === cmd.indent + 1 && c.code === 122 && q[0] === q[1] && q[2] === 0 && q[3] === 0) {
                    values[q[0]] = Number(q[4]) || 0;
                }
            }
            if (decks[p[3]]) continue; // o primeiro "Se" com o numero e o que vale
            decks[p[3]] = _deckCardVars.map(function (v) { return values[v] || 0; }).filter(function (id) { return id > 0; });
        }
        _deckCache = { list: list, length: list.length, decks: decks };
        return decks;
    }

    var RARITY_COLORS = ['', '#66ccff', '#cc66ff', '#ffcc33'];

    function parseIdList(json) {
        try {
            return JSON.parse(json || '[]').map(Number).filter(function (n) { return n > 0; });
        } catch (e) {
            return [];
        }
    }

    function parseNpcRewards(json) {
        var map = {};
        var list;
        try {
            list = JSON.parse(json || '[]');
        } catch (e) {
            return map;
        }
        for (var i = 0; i < list.length; i++) {
            var data;
            try {
                data = JSON.parse(list[i]);
            } catch (e2) {
                continue;
            }
            var key = String(data.key || '').trim();
            if (!key) continue;
            map[key] = {
                label: String(data.label || key),
                chainCards: parseIdList(data.chainCards),
                chainThreshold: Number(data.chainThreshold || 0),
                chainMessage: String(data.chainMessage || ''),
                allOwnedMessage: String(data.allOwnedMessage || '')
            };
        }
        return map;
    }

    //-------------------------------------------------------------------------
    // Leitura de carta (espelha Game_Card do TMCard, que vive dentro da IIFE)
    //-------------------------------------------------------------------------

    function cardMeta(id, tag) {
        var item = $dataItems[id];
        if (!item || !item.meta) return 0;
        var v = +item.meta[tag];
        return isNaN(v) ? 0 : v;
    }

    function isCard(item) {
        return !!(item && item.meta && item.meta.cardCost != null);
    }

    function cardFileName(id) {
        var item = $dataItems[id];
        if (item && item.meta && item.meta.cardImage) return String(item.meta.cardImage);
        return 'card_' + id;
    }

    function cardName(id) {
        var item = $dataItems[id];
        return item ? item.name : '';
    }

    function rarityName(rare) {
        var names = (window.TMPlugin && TMPlugin.Card && TMPlugin.Card.RareNames) || [];
        return names[rare] || String(rare);
    }

    // Posse real: o TMCard tira a carta do inventario quando ela e montada num
    // deck, entao contar so numItems() daria "nao tem" para carta equipada.
    function hasCard(id) {
        var item = $dataItems[id];
        if (!item) return false;
        if ($gameParty.numItems(item) > 0) return true;
        var decks = $gameParty._deck;
        if (decks) {
            for (var d = 0; d < decks.length; d++) {
                var deck = decks[d];
                if (!deck) continue;
                for (var i = 0; i < deck.length; i++) {
                    if (deck[i] === id) return true;
                }
            }
        }
        var itemCards = $gameParty._itemCards;
        if (itemCards) {
            for (var k = 0; k < itemCards.length; k++) {
                if (itemCards[k] === id) return true;
            }
        }
        return false;
    }

    //-------------------------------------------------------------------------
    // Game_System - progresso salvo (lazy init, compativel com saves antigos)
    //-------------------------------------------------------------------------

    Game_System.prototype.dtCardStreak = function (key) {
        if (!this._dtCardStreaks) this._dtCardStreaks = {};
        if (this._dtCardStreaks[key] === undefined) this._dtCardStreaks[key] = 0;
        return this._dtCardStreaks[key];
    };

    Game_System.prototype.dtCardAddWin = function (key) {
        var value = this.dtCardStreak(key) + 1;
        this._dtCardStreaks[key] = value;
        return value;
    };

    Game_System.prototype.dtCardResetStreak = function (key) {
        this.dtCardStreak(key);
        this._dtCardStreaks[key] = 0;
    };

    //-------------------------------------------------------------------------
    // Captura do adversario (unica fonte de identidade apos o duelo)
    //-------------------------------------------------------------------------

    var _lastOpponent = null;

    var _DT_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _DT_pluginCommand.call(this, command, args);
        if (command === 'startDeckSelect' || command === 'startCardBattle') {
            captureOpponent(this, args);
        } else if (command === pluginName) {
            handleCommand(this, args);
        }
    };

    function captureOpponent(interpreter, args) {
        try {
            var arr = args.map(interpreter.convertEscapeCharactersTM, interpreter);
            var cards = String(arr[2] || '').split(',').map(Number);
            var itemCard = Number(arr[1] || 0);
            if (itemCard > 0) cards.unshift(itemCard);
            _lastOpponent = {
                name: String(arr[0] || ''),
                cards: cards.filter(function (n) { return n > 0; })
            };
        } catch (e) {
            _lastOpponent = null;
        }
    }

    function handleCommand(interpreter, args) {
        var sub = String(args[0] || '').toLowerCase();
        if (sub === 'process') {
            processResult(interpreter, args.slice(1));
        } else if (sub === 'sync') {
            var cfg = buildConfig(interpreter, args.slice(1));
            syncIndicator(cfg.streakKey, cfg.threshold);
            _chainOwner = interpreter;
        } else if (sub === 'streak') {
            var key = resolveKey(interpreter, args[1]);
            var varId = Number(args[2] || 0);
            if (varId > 0) $gameVariables.setValue(varId, $gameSystem.dtCardStreak(key));
        } else if (sub === 'reset') {
            $gameSystem.dtCardResetStreak(resolveKey(interpreter, args[1]));
        }
    }

    function autoKey(interpreter) {
        return 'm' + $gameMap.mapId() + 'e' + (interpreter ? interpreter.eventId() : 0);
    }

    function resolveKey(interpreter, raw) {
        var key = String(raw || '').trim();
        if (!key || key.toLowerCase() === 'auto') return autoKey(interpreter);
        return key;
    }

    //-------------------------------------------------------------------------
    // Resolucao da configuracao: inline > registro > automatico
    //-------------------------------------------------------------------------

    function buildConfig(interpreter, args) {
        var inline = {};
        var key = '';
        for (var i = 0; i < args.length; i++) {
            var token = String(args[i]);
            var eq = token.indexOf('=');
            if (eq > 0) {
                inline[token.slice(0, eq).toLowerCase()] = token.slice(eq + 1);
            } else if (!key) {
                key = token;
            }
        }

        var registered = key ? _npcRewards[key] : null;
        var cfg = {
            key: key || autoKey(interpreter),
            streakKey: key || autoKey(interpreter),
            cards: [],
            threshold: _chainThreshold,
            chainMessage: _chainMessage,
            allOwnedMessage: _allOwnedMessage
        };

        if (registered) {
            if (registered.chainCards.length > 0) cfg.cards = registered.chainCards;
            if (registered.chainThreshold > 0) cfg.threshold = registered.chainThreshold;
            if (registered.chainMessage) cfg.chainMessage = registered.chainMessage;
            if (registered.allOwnedMessage) cfg.allOwnedMessage = registered.allOwnedMessage;
        }

        if (inline.cards) {
            cfg.cards = String(inline.cards).split(',').map(Number);
        } else if (inline.deck) {
            cfg.cards = (deckTable()[Number(inline.deck)] || []).slice();
        }
        if (inline.threshold) cfg.threshold = Number(inline.threshold);
        if (inline.streak) cfg.streakKey = String(inline.streak);

        // Padrao: o baralho que o NPC acabou de usar, apontado pela variavel de
        // deck (a mesma que o Common Event 66 le para montar o adversario).
        if (cfg.cards.length === 0 && _deckVariable > 0) {
            cfg.cards = (deckTable()[$gameVariables.value(_deckVariable)] || []).slice();
        }
        // Ultimo recurso: as cartas capturadas na chamada do startDeckSelect.
        if (cfg.cards.length === 0 && _lastOpponent) {
            cfg.cards = _lastOpponent.cards.slice();
        }

        // Remove zeros, duplicatas e ids que nao sao carta. O ramo aleatorio do
        // CE 66 (deck 0) grava ids fora da faixa de cartas, e premiar aquilo
        // daria itens comuns em vez de cartas.
        var seen = {};
        cfg.cards = cfg.cards.filter(function (id) {
            if (!id || seen[id] || !isCard($dataItems[id])) return false;
            seen[id] = true;
            return true;
        });

        return cfg;
    }

    //-------------------------------------------------------------------------
    // Processamento do resultado
    //-------------------------------------------------------------------------

    function processResult(interpreter, args) {
        var resultVar = (window.TMPlugin && TMPlugin.Card && TMPlugin.Card.VNResult) || 601;
        var result = $gameVariables.value(resultVar);

        // -1 = cancelou no deck select: nao houve duelo.
        if (result === -1) return;

        var cfg = buildConfig(interpreter, args);

        if (result !== 2) {
            $gameSystem.dtCardResetStreak(cfg.streakKey);
            mirrorStreak(cfg.streakKey);
            return;
        }

        var streak = $gameSystem.dtCardAddWin(cfg.streakKey);
        mirrorStreak(cfg.streakKey);

        var queue = [];
        var pool = cfg.cards;
        if (pool.length === 0) return;

        if (streak >= cfg.threshold) {
            // Chain ativo: sempre uma carta do baralho dele que ainda falte.
            var missing = pool.filter(function (id) { return !hasCard(id); });
            if (missing.length > 0) {
                $gameParty.gainItem($dataItems[missing[0]], 1);
                queue.push({ kind: 'chain', cardId: missing[0], message: cfg.chainMessage, me: _chainMe });
            } else {
                queue.push({ kind: 'allOwned', message: cfg.allOwnedMessage });
            }
        } else {
            // Vitoria normal: uma carta qualquer entre as que o oponente usou.
            var card = pool[Math.floor(Math.random() * pool.length)];
            $gameParty.gainItem($dataItems[card], 1);
            queue.push({ kind: 'reward', cardId: card, message: _rewardMessage, me: _rewardMe });
        }

        if (queue.length > 0) {
            _queue = queue;
            _state = 'idle';
            interpreter.setWaitMode('dtCardReward');
        }
    }

    // Espelha o numero de vitorias seguidas na variavel lida pelo HUD.
    function mirrorStreak(key) {
        if (_mirrorVariable > 0) {
            $gameVariables.setValue(_mirrorVariable, $gameSystem.dtCardStreak(key));
        }
    }

    // Prepara o informativo do jogador: numero na variavel e switch que faz o
    // HUD aparecer. Quem esconde e o proprio evento, desligando o switch.
    function syncIndicator(key, threshold) {
        mirrorStreak(key);
        if (_chainSwitch > 0) {
            var streak = $gameSystem.dtCardStreak(key);
            var on = _chainSwitchRule === 'always' ? true
                : (_chainSwitchRule === 'threshold' ? streak >= threshold : streak > 0);
            $gameSwitches.setValue(_chainSwitch, on);
        }
    }

    // O informativo e da conversa com o NPC: quando o evento que chamou o
    // "sync" termina (fim da lista ou "Parar processamento"), o switch e
    // desligado aqui, mesmo que o evento tenha esquecido. Sem isso o switch
    // ficava ligado e o painel aparecia depois, em outras telas e batalhas.
    var _chainOwner = null;

    function hideIndicator() {
        _chainOwner = null;
        if (_chainSwitch > 0 && $gameSwitches) $gameSwitches.setValue(_chainSwitch, false);
    }

    var _DT_Interpreter_terminate = Game_Interpreter.prototype.terminate;
    Game_Interpreter.prototype.terminate = function () {
        _DT_Interpreter_terminate.call(this);
        if (_chainOwner === this) hideIndicator();
    };

    // Save feito no meio da conversa (ou com o switch preso de versoes
    // antigas): ao carregar, o informativo comeca escondido.
    var _DT_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function (contents) {
        _DT_extractSaveContents.call(this, contents);
        hideIndicator();
    };

    //-------------------------------------------------------------------------
    // Fila de apresentacao (animacao + mensagem), dirigida por wait mode
    //-------------------------------------------------------------------------

    var _queue = [];
    var _state = 'idle';
    var _current = null;
    var _reveal = null;

    function clearRewardState() {
        _queue = [];
        _state = 'idle';
        _current = null;
        disposeReveal();
    }

    function disposeReveal() {
        if (_reveal) {
            if (_reveal.parent) _reveal.parent.removeChild(_reveal);
            _reveal = null;
        }
    }

    function revealLayer() {
        var scene = SceneManager._scene;
        return (scene && scene._dtCardRevealLayer) ? scene._dtCardRevealLayer : null;
    }

    function startReveal(item) {
        var layer = revealLayer();
        if (!layer) return false;
        _reveal = new Sprite_DTCardReveal(item.cardId, item.kind);
        layer.addChild(_reveal);
        if (item.me) AudioManager.playMe({ name: item.me, volume: 90, pitch: 100, pan: 0 });
        return true;
    }

    function showRewardMessage(item) {
        var rare = item.cardId ? cardMeta(item.cardId, 'cardRare') : 0;
        var text = String(item.message || '')
            .replace(/%1/g, cardName(item.cardId))
            .replace(/%2/g, rarityName(rare));
        $gameMessage.add(text);
    }

    // Retorna true enquanto a apresentacao ainda esta ocupando o interpretador.
    function updateRewardQueue() {
        switch (_state) {
        case 'idle':
            if (_queue.length === 0) return false;
            _current = _queue.shift();
            if (_current.kind === 'allOwned') {
                if (_allOwnedSe) AudioManager.playSe({ name: _allOwnedSe, volume: 90, pitch: 100, pan: 0 });
                $gameMessage.add(String(_current.message || ''));
                _state = 'plainMessage';
            } else if (startReveal(_current)) {
                _state = 'reveal';
            } else {
                // Sem camada de sprite (cena inesperada): degrada para so o texto.
                showRewardMessage(_current);
                _state = 'plainMessage';
            }
            return true;
        case 'reveal':
            if (!_reveal) {
                _state = 'idle';
            } else if (_reveal.isAtHold()) {
                if (_showTextBox) {
                    showRewardMessage(_current);
                    _state = 'revealMessage';
                } else {
                    // A carta ja mostra nome e raridade: so o aviso.
                    _reveal.showHint();
                    _state = 'revealConfirm';
                }
            }
            return true;
        case 'revealConfirm':
            if (!_reveal || _reveal.isConfirmed()) {
                if (_reveal) _reveal.startExit();
                _state = 'revealExit';
            }
            return true;
        case 'revealMessage':
            if (!$gameMessage.isBusy()) {
                if (_reveal) _reveal.startExit();
                _state = 'revealExit';
            }
            return true;
        case 'revealExit':
            if (!_reveal || _reveal.isFinished()) {
                disposeReveal();
                _state = 'idle';
            }
            return true;
        case 'plainMessage':
            if (!$gameMessage.isBusy()) _state = 'idle';
            return true;
        default:
            return false;
        }
    }

    var _DT_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dtCardReward') {
            var waiting = updateRewardQueue();
            if (!waiting) {
                this._waitMode = '';
                clearRewardState();
            }
            return waiting;
        }
        return _DT_updateWaitMode.call(this);
    };

    //-------------------------------------------------------------------------
    // Sprite_DTCardReveal
    //
    // Replica a composicao do Sprite_Card do TMCard (que vive dentro da IIFE
    // daquele plugin e nao pode ser reaproveitado): verso, arte, moldura, selo
    // de raridade e os textos/icones por cima.
    //-------------------------------------------------------------------------

    function Sprite_DTCardReveal() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTCardReveal.prototype = Object.create(Sprite.prototype);
    Sprite_DTCardReveal.prototype.constructor = Sprite_DTCardReveal;

    Sprite_DTCardReveal.prototype.initialize = function (cardId, kind) {
        Sprite.prototype.initialize.call(this);
        this._cardId = cardId;
        this._kind = kind || 'reward';
        this._rare = cardMeta(cardId, 'cardRare');
        this._type = cardMeta(cardId, 'cardType');
        this._phase = 'load';
        this._count = 0;
        this._composed = false;
        this._hintTick = -1;
        this._confirmed = false;
        this.x = _revealX;
        this.y = _revealY;
        this.createAura();
        this.createCard();
        this.createBadge();
        this.createHint();
        this.loadBitmaps();
    };

    var _measureBitmap = null;

    function measureText(text, size) {
        if (!_measureBitmap) _measureBitmap = new Bitmap(1, 1);
        _measureBitmap.fontSize = size;
        return _measureBitmap.measureTextWidth(text);
    }

    // Selo arredondado no Visual DigiTati (DTUI do DT_DTerminal, carregado
    // depois deste plugin, por isso lido so na hora de desenhar).
    function makePillBitmap(text, color, withDot) {
        var ui = window.DTUI;
        var accent = color || (ui ? ui.ACCENT : '#4fd8ff');
        var left = withDot ? 24 : 12;
        var w = Math.ceil(measureText(text, 13) * 1.1) + left + 20;
        var bitmap = new Bitmap(w, 24);
        if (ui) {
            ui.fillRoundRect(bitmap, 1, 1, w - 2, 22, 11, withDot ? ui.PANEL_BG : 'rgba(8, 16, 34, 0.92)', accent, 1.5);
        } else {
            bitmap.fillAll('rgba(8, 16, 34, 0.88)');
        }
        if (withDot) {
            var ctx = bitmap._context;
            ctx.save();
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(14, 12, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            bitmap._setDirty();
        }
        bitmap.fontSize = 13;
        bitmap.textColor = withDot ? '#ffffff' : accent;
        bitmap.drawText(text, left, 0, w - left - (withDot ? 8 : 12), 24, withDot ? 'left' : 'center');
        return bitmap;
    }

    // Metade da altura da carta na tela (192x288 escalada).
    Sprite_DTCardReveal.prototype.halfHeight = function () {
        return Math.round(288 * _revealScale / 2);
    };

    // "Confirmar: continuar" embaixo da carta, igual ao cartao de resultado
    // da batalha (DT_BattleResults).
    Sprite_DTCardReveal.prototype.createHint = function () {
        this._hintSprite = new Sprite();
        this._hintSprite.anchor.x = 0.5;
        this._hintSprite.opacity = 0;
        this._hintSprite.y = this.halfHeight() + 14;
        if (_continueHint) this._hintSprite.bitmap = makePillBitmap(_continueHint, null, true);
        this.addChild(this._hintSprite);
    };

    // Carta do Victory Chain: selo dourado acima dela.
    Sprite_DTCardReveal.prototype.createBadge = function () {
        this._badgeSprite = new Sprite();
        this._badgeSprite.anchor.x = 0.5;
        this._badgeSprite.anchor.y = 1;
        this._badgeSprite.opacity = 0;
        this._badgeSprite.y = -this.halfHeight() - 12;
        if (this._kind === 'chain' && _chainBadge) {
            var ui = window.DTUI;
            this._badgeSprite.bitmap = makePillBitmap(_chainBadge, ui ? ui.GOLD : '#ffc440', false);
        }
        this.addChild(this._badgeSprite);
    };

    Sprite_DTCardReveal.prototype.showHint = function () {
        if (this._hintTick < 0) this._hintTick = 0;
    };

    Sprite_DTCardReveal.prototype.isConfirmed = function () {
        return this._confirmed;
    };

    // Espera alguns frames antes de aceitar o Confirmar, para o mesmo toque
    // que pulou a animacao nao fechar a carta.
    Sprite_DTCardReveal.prototype.updateHint = function () {
        if (this._hintTick < 0 || this._phase === 'exit' || this._phase === 'done') return;
        this._hintTick++;
        var fade = Math.min(1, this._hintTick / 10);
        var pulse = 150 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 105;
        this._hintSprite.opacity = Math.round(pulse * fade);
        this._hintSprite.y = this.halfHeight() + 14 + Math.round(Math.sin(Graphics.frameCount / 10));
        if (this._confirmed || this._hintTick < 12) return;
        if (Input.isTriggered('ok') || Input.isTriggered('cancel') ||
            TouchInput.isTriggered() || TouchInput.isCancelled()) {
            SoundManager.playOk();
            this._confirmed = true;
        }
    };

    Sprite_DTCardReveal.prototype.updateBadge = function () {
        if (!this._badgeSprite.bitmap) return;
        if (this._phase === 'impact' || this._phase === 'hold') {
            this._badgeSprite.opacity = Math.min(255, this._badgeSprite.opacity + 24);
        }
    };

    Sprite_DTCardReveal.prototype.createAura = function () {
        this._auraSprite = new Sprite();
        this._auraSprite.anchor.x = 0.5;
        this._auraSprite.anchor.y = 0.5;
        this._auraSprite.blendMode = Graphics.BLEND_ADD;
        this._auraSprite.opacity = 0;
        var dt = digiTatiCards();
        var color = dt ? dt.rarityColor(this._rare) : RARITY_COLORS[this._rare];
        if (this._rare > 0 && color) {
            this._auraSprite.bitmap = this.makeAuraBitmap(color);
        }
        this.addChild(this._auraSprite);
    };

    // Brilho radial: circulos concentricos com alpha baixo, que se acumulam do
    // centro para fora. paintOpacity define o globalAlpha usado pelo drawCircle.
    Sprite_DTCardReveal.prototype.makeAuraBitmap = function (color) {
        var size = 420;
        var bitmap = new Bitmap(size, size);
        var steps = 24;
        bitmap.paintOpacity = 14;
        for (var i = steps; i > 0; i--) {
            bitmap.drawCircle(size / 2, size / 2, size / 2 * (i / steps), color);
        }
        bitmap.paintOpacity = 255;
        return bitmap;
    };

    Sprite_DTCardReveal.prototype.createCard = function () {
        this._cardSprite = new Sprite();
        this._cardSprite.anchor.x = 0.5;
        this._cardSprite.anchor.y = 0.5;
        this._cardSprite.opacity = 0;
        this._cardSprite.scale.x = 0.2;
        this._cardSprite.scale.y = 0.2;
        this.addChild(this._cardSprite);
    };

    // Visual DigiTati (opcao "Visual das cartas" do DT_CardGame): a frente e
    // o verso vem do DT_CardGame, iguais aos do editor e do duelo.
    function digiTatiCards() {
        var dt = window.DTCardGame;
        return dt && dt.style() === 'digitati' ? dt : null;
    }

    Sprite_DTCardReveal.prototype.loadBitmaps = function () {
        var dt = digiTatiCards();
        if (dt) {
            this._dtFace = dt.faceBitmap(this._cardId, 192, 288);
            this._dtBack = dt.backBitmap(192, 288);
            return;
        }
        var useAutoText = !(window.TMPlugin && TMPlugin.Card) || TMPlugin.Card.UseAutoText;
        this._compose = _useComposition && useAutoText;
        this._artBitmap = ImageManager.loadPicture(cardFileName(this._cardId));
        if (this._compose) {
            if (this._type === 4) {
                this._backSource = ImageManager.loadPicture('c_back_i');
                this._frameBitmap = ImageManager.loadPicture('c_frame_i');
            } else {
                this._backSource = ImageManager.loadPicture('c_back_' + this._type);
                this._frameBitmap = ImageManager.loadPicture('c_frame_' + cardMeta(this._cardId, 'cardElement'));
            }
            this._rareBitmap = ImageManager.loadPicture('c_rare_' + this._rare);
        } else {
            this._backSource = ImageManager.loadPicture('card_0');
        }
        // O verso exibido antes do flip e independente da camada de base usada
        // na composicao da frente, que precisa continuar sendo a do TMCard.
        this._versoSource = _cardBackImage
            ? ImageManager.loadPicture(_cardBackImage)
            : this._backSource;
    };

    Sprite_DTCardReveal.prototype.buildBitmaps = function () {
        if (this._dtFace) {
            this._backBitmap = this._dtBack;
            this._faceBitmap = this._dtFace;
            this._cardSprite.bitmap = this._backBitmap;
            this._composed = true;
            return;
        }
        // Mesmo fallback do TMCard quando a arte da carta nao resolve.
        if (!this._artBitmap || this._artBitmap.width === 0) {
            this._artBitmap = ImageManager.loadPicture('card_0');
        }
        // Verso configuravel; se a imagem escolhida nao resolver, cai no padrao.
        var verso = this._versoSource;
        if (!verso || verso.width === 0) verso = this._backSource;
        this._backBitmap = new Bitmap(192, 288);
        this._backBitmap.smooth = true;
        this._backBitmap.blt(verso, 0, 0, 192, 288, 0, 0);

        this._faceBitmap = new Bitmap(192, 288);
        this._faceBitmap.smooth = true;
        if (this._compose) {
            this.composeFace(this._faceBitmap);
        } else {
            this._faceBitmap.blt(this._artBitmap, 0, 0, 192, 288, 0, 0);
        }
        this._cardSprite.bitmap = this._backBitmap;
        this._composed = true;
    };

    Sprite_DTCardReveal.prototype.composeFace = function (bitmap) {
        var id = this._cardId;
        bitmap.blt(this._backSource, 0, 0, 192, 288, 0, 0);
        bitmap.blt(this._artBitmap, 0, 0, 192, 288, 0, 0);
        bitmap.blt(this._frameBitmap, 0, 0, 192, 288, 0, 0);
        bitmap.blt(this._rareBitmap, 0, 0, 192, 288, 0, 0);

        var tm = (window.TMPlugin && TMPlugin.Card) ? TMPlugin.Card : null;
        var typeIcons = (tm && tm.TypeIcons) || [];
        var costIcon = (tm && tm.CostIcon) || 87;
        var costSpace = (tm && tm.CostIconSpace) || 20;

        this.drawIconOn(bitmap, typeIcons[this._type] || 0, 6, 4, 32, 32);
        var cost = cardMeta(id, 'cardCost');
        for (var i = 0; i < cost; i++) {
            this.drawIconOn(bitmap, costIcon, 158, i * costSpace + 36, 24, 24);
        }

        bitmap.fontSize = 18;
        bitmap.fontFace = (tm && tm.FontCardName) || 'Arial';
        bitmap.textColor = '#000000';
        bitmap.outlineWidth = 2;
        bitmap.outlineColor = '#ffffff';
        bitmap.drawText(cardName(id), 40, 10, 152, 24, 'left');

        var unitSkill = $dataSkills[cardMeta(id, 'unitSkill')];
        if (unitSkill) {
            this.drawIconOn(bitmap, unitSkill.iconIndex, 12, 226, 24, 24);
            bitmap.drawText(unitSkill.name, 40, 226, 152, 24, 'left');
        }
        var partySkill = $dataSkills[cardMeta(id, 'partySkill')];
        if (partySkill) {
            this.drawIconOn(bitmap, partySkill.iconIndex, 12, 254, 24, 24);
            bitmap.drawText(partySkill.name, 40, 254, 152, 24, 'left');
        }

        bitmap.fontSize = 28;
        bitmap.fontFace = (tm && tm.FontCardNumber) || 'Arial';
        bitmap.drawText(cardMeta(id, 'cardHp'), 10, 182, 48, 32, 'center');
        if (this._type < 4) {
            bitmap.drawText(cardMeta(id, 'cardAtk'), 134, 182, 48, 32, 'center');
        }
    };

    Sprite_DTCardReveal.prototype.drawIconOn = function (bitmap, iconIndex, x, y, width, height) {
        var icons = ImageManager.loadSystem('IconSet');
        var pw = Window_Base._iconWidth;
        var ph = Window_Base._iconHeight;
        var sx = iconIndex % 16 * pw;
        var sy = Math.floor(iconIndex / 16) * ph;
        bitmap.blt(icons, sx, sy, pw, ph, x, y, width, height);
    };

    Sprite_DTCardReveal.prototype.isAtHold = function () {
        return this._phase === 'hold' && this._count >= _holdFrames;
    };

    Sprite_DTCardReveal.prototype.isFinished = function () {
        return this._phase === 'done';
    };

    Sprite_DTCardReveal.prototype.startExit = function () {
        if (this._phase !== 'done') {
            this._phase = 'exit';
            this._count = 0;
            this._hintFrom = this._hintSprite.opacity;
            this._badgeFrom = this._badgeSprite.opacity;
        }
    };

    Sprite_DTCardReveal.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._count++;
        switch (this._phase) {
        case 'load':   this.updateLoad();   break;
        case 'enter':  this.updateEnter();  break;
        case 'flip':   this.updateFlip();   break;
        case 'impact': this.updateImpact(); break;
        case 'hold':   this.updateHold();   break;
        case 'exit':   this.updateExit();   break;
        }
        this.updateSkip();
        this.updateBadge();
        this.updateHint();
    };

    Sprite_DTCardReveal.prototype.setPhase = function (phase) {
        this._phase = phase;
        this._count = 0;
    };

    // O timeout evita que uma imagem que nunca carrega trave o evento.
    Sprite_DTCardReveal.prototype.updateLoad = function () {
        if (!ImageManager.isReady() && this._count < 120) return;
        if (this._dtFace && !(this._dtFace._dtReady && this._dtBack._dtReady) && this._count < 120) return;
        this.buildBitmaps();
        this.setPhase('enter');
    };

    Sprite_DTCardReveal.prototype.updateEnter = function () {
        var duration = 20;
        var t = Math.min(this._count / duration, 1);
        var eased = 1 - Math.pow(1 - t, 3);
        var overshoot = Math.sin(t * Math.PI) * 0.08;
        var scale = (0.2 + (_revealScale - 0.2) * eased) + overshoot;
        this._cardSprite.scale.x = scale;
        this._cardSprite.scale.y = scale;
        this._cardSprite.opacity = Math.floor(255 * Math.min(t * 1.5, 1));
        this._cardSprite.y = Math.floor(40 * (1 - eased));
        if (t >= 1) {
            this._cardSprite.y = 0;
            this.setPhase('flip');
        }
    };

    Sprite_DTCardReveal.prototype.updateFlip = function () {
        var half = 12;
        var t;
        if (this._count <= half) {
            t = 1 - (this._count / half);
        } else {
            if (this._cardSprite.bitmap !== this._faceBitmap) {
                this._cardSprite.bitmap = this._faceBitmap;
                if (_flipSe) AudioManager.playSe({ name: _flipSe, volume: 80, pitch: 110, pan: 0 });
            }
            t = (this._count - half) / half;
        }
        this._cardSprite.scale.x = _revealScale * Math.max(t, 0.02);
        this._cardSprite.scale.y = _revealScale;
        if (this._count >= half * 2) {
            this._cardSprite.scale.x = _revealScale;
            this.startImpact();
        }
    };

    Sprite_DTCardReveal.prototype.startImpact = function () {
        this.setPhase('impact');
        if (_enableShake && this._rare >= _shakeMinRare) {
            $gameScreen.startShake(3 + this._rare, 8, 20);
        }
    };

    Sprite_DTCardReveal.prototype.updateImpact = function () {
        var duration = 20;
        var t = Math.min(this._count / duration, 1);
        var pop = Math.sin(t * Math.PI) * 0.12;
        this._cardSprite.scale.x = _revealScale * (1 + pop);
        this._cardSprite.scale.y = _revealScale * (1 + pop);
        var flash = Math.floor(255 * (1 - t));
        this._cardSprite.setBlendColor([255, 255, 255, flash]);
        if (this._auraSprite.bitmap) {
            this._auraSprite.opacity = Math.floor(160 * t * (0.5 + this._rare * 0.2));
        }
        if (t >= 1) {
            this._cardSprite.setBlendColor([0, 0, 0, 0]);
            this._cardSprite.scale.x = _revealScale;
            this._cardSprite.scale.y = _revealScale;
            this.setPhase('hold');
        }
    };

    Sprite_DTCardReveal.prototype.updateHold = function () {
        if (this._auraSprite.bitmap) {
            var pulse = 0.85 + Math.sin(this._count * 0.08) * 0.15;
            this._auraSprite.opacity = Math.floor(160 * (0.5 + this._rare * 0.2) * pulse);
        }
    };

    Sprite_DTCardReveal.prototype.updateExit = function () {
        var duration = 20;
        var t = Math.min(this._count / duration, 1);
        this._cardSprite.opacity = Math.floor(255 * (1 - t));
        this._auraSprite.opacity = Math.floor(this._auraSprite.opacity * (1 - t));
        this._hintSprite.opacity = Math.floor((this._hintFrom || 0) * (1 - t));
        this._badgeSprite.opacity = Math.floor((this._badgeFrom || 0) * (1 - t));
        this._cardSprite.y = Math.floor(-30 * t);
        var scale = _revealScale * (1 + t * 0.15);
        this._cardSprite.scale.x = scale;
        this._cardSprite.scale.y = scale;
        if (t >= 1) this.setPhase('done');
    };

    // Pular adianta a animacao para o estado final, sem cortar a recompensa.
    Sprite_DTCardReveal.prototype.updateSkip = function () {
        if (!_skippable) return;
        if (this._phase !== 'enter' && this._phase !== 'flip' && this._phase !== 'impact') return;
        if (!Input.isTriggered('ok') && !Input.isTriggered('cancel') && !TouchInput.isTriggered()) return;
        if (!this._composed) return;
        this._cardSprite.bitmap = this._faceBitmap;
        this._cardSprite.opacity = 255;
        this._cardSprite.y = 0;
        this._cardSprite.scale.x = _revealScale;
        this._cardSprite.scale.y = _revealScale;
        this._cardSprite.setBlendColor([0, 0, 0, 0]);
        if (this._auraSprite.bitmap) {
            this._auraSprite.opacity = Math.floor(160 * (0.5 + this._rare * 0.2));
        }
        this.setPhase('hold');
    };

    //-------------------------------------------------------------------------
    // Scene_Map - camada da animacao, abaixo das janelas
    //-------------------------------------------------------------------------

    var _DT_Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function () {
        _DT_Scene_Map_createDisplayObjects.call(this);
        clearRewardState();
        this._dtCardRevealLayer = new Sprite();
        var index = this._windowLayer ? this.getChildIndex(this._windowLayer) : this.children.length;
        this.addChildAt(this._dtCardRevealLayer, index);
    };

    var _DT_Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        clearRewardState();
        this._dtCardRevealLayer = null;
        _DT_Scene_Map_terminate.call(this);
    };

})();
