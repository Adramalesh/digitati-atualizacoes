/*:
 * @plugindesc v1.0 Sistema de Bond entre Tamer e Digimon parceiro: pontos por
 * batalha SRPG, niveis e arvore de desbloqueios escolhidos pelo jogador.
 * Carregar DEPOIS de SRPG_VictoryBattle.js.
 * @author Digimon Tactics
 *
 * @param Bond Pairs
 * @text Pares de Bond
 * @desc Cada par Tamer + linha evolutiva completa do Digimon parceiro.
 * @type struct<BondPair>[]
 * @default ["{\"name\":\"Senji & Koemon\",\"tamerId\":\"1\",\"digimonIds\":\"[\\\"2\\\",\\\"6\\\",\\\"24\\\"]\",\"icon\":\"0\"}","{\"name\":\"Senji & Thunderballmon\",\"tamerId\":\"1\",\"digimonIds\":\"[\\\"5\\\",\\\"26\\\"]\",\"icon\":\"0\"}","{\"name\":\"Shimazu & Plotmon\",\"tamerId\":\"3\",\"digimonIds\":\"[\\\"4\\\",\\\"17\\\",\\\"18\\\"]\",\"icon\":\"0\"}","{\"name\":\"Shimazu & Tsukaimon\",\"tamerId\":\"3\",\"digimonIds\":\"[\\\"7\\\",\\\"29\\\",\\\"30\\\"]\",\"icon\":\"0\"}","{\"name\":\"Licht & Psychemon\",\"tamerId\":\"8\",\"digimonIds\":\"[\\\"9\\\",\\\"32\\\",\\\"33\\\"]\",\"icon\":\"0\"}","{\"name\":\"Licht & Dokunemon\",\"tamerId\":\"8\",\"digimonIds\":\"[\\\"16\\\",\\\"35\\\"]\",\"icon\":\"0\"}","{\"name\":\"Nimo & Hyokomon\",\"tamerId\":\"10\",\"digimonIds\":\"[\\\"11\\\",\\\"38\\\",\\\"39\\\"]\",\"icon\":\"0\"}","{\"name\":\"Nimo & Alraumon\",\"tamerId\":\"10\",\"digimonIds\":\"[\\\"57\\\",\\\"19\\\"]\",\"icon\":\"0\"}"]
 *
 * @param Level Thresholds
 * @text Limiares de nivel (batalhas)
 * @desc Quantas batalhas (cumulativas) sao necessarias para alcancar cada
 * nivel. A posicao na lista define o nivel (1a = nivel 1, 2a = nivel 2...).
 * O numero de niveis e o tamanho desta lista.
 * @type number[]
 * @default ["10","20","30","40","50","60","70","80","90","100"]
 *
 * @param Level Locks
 * @text Travas de nivel por capitulo
 * @desc Niveis que so podem ser alcancados com uma switch ligada (a do
 * capitulo). Os pontos continuam somando enquanto o nivel esta travado.
 * @type struct<LevelLock>[]
 * @default ["{\"level\":\"5\",\"switchId\":\"2002\",\"text\":\"Capítulo 3\"}","{\"level\":\"6\",\"switchId\":\"2002\",\"text\":\"Capítulo 3\"}","{\"level\":\"7\",\"switchId\":\"2003\",\"text\":\"Capítulo 4\"}","{\"level\":\"8\",\"switchId\":\"2003\",\"text\":\"Capítulo 4\"}","{\"level\":\"9\",\"switchId\":\"2004\",\"text\":\"Capítulo 5\"}","{\"level\":\"10\",\"switchId\":\"2004\",\"text\":\"Capítulo 5\"}"]
 *
 * @param Points Per Battle
 * @text Pontos por batalha
 * @desc Quantos pontos de bond sao ganhos por batalha valida.
 * @type number
 * @min 1
 * @default 1
 *
 * @param Bond Nodes
 * @text Nos da arvore de bond
 * @desc Lista de opcoes desbloqueaveis. Cada no pertence a um par (pelo
 * indice em "Pares de Bond", comecando em 0) e a um nivel. Cada no e
 * exclusivo do par a que pertence — nunca afeta outros pares.
 * @type struct<BondNode>[]
 * @default []
 *
 * @param Show Bond Gain Window
 * @text Mostrar janela de ganho de bond
 * @desc Ao fim de cada batalha SRPG, adiciona um passo extra na Victory
 * Phase (Scene_VictoryBattle, depois de EXP/Drops/Level Up) mostrando os
 * bonds que ganharam ponto, com sprites do Tamer e do Digimon, coracao e
 * barra de progresso.
 * @type boolean
 * @default true
 *
 * @param Bond Gauge Ticks
 * @text Ticks da animacao da barra
 * @desc Velocidade da animacao de enchimento da barra de bond (mesmo
 * padrao do Window_VictoryExp do SRPG_VictoryBattle.js). Mais ticks =
 * animacao mais lenta. Segurar OK acelera/pula a animacao.
 * @type number
 * @min 1
 * @default 5
 *
 * @param Bond Fill SE
 * @text SE da barra enchendo
 * @desc SE tocado quando a barra de bond comeca a encher na janela de
 * Vinculo pos-batalha. Deixe vazio para nao tocar nada.
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Absorb2
 *
 * @param Bond Level Up SE
 * @text SE de subida de nivel
 * @desc SE tocado quando o bond sobe de nivel na janela de Vinculo
 * pos-batalha. Deixe vazio para nao tocar nada.
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Up4
 *
 * @help
 * ============================================================================
 * Sistema de Bond
 * ============================================================================
 * Cada par Tamer + Digimon parceiro ganha pontos de bond ao final de cada
 * batalha SRPG em que ambos estiverem implantados e vivos no momento em que
 * a batalha termina. O nivel de bond e definido por "Limiares de nivel": o
 * nivel N e alcancado quando o numero de batalhas acumuladas atinge o N-esimo
 * valor da lista (cada nivel pode exigir uma quantidade diferente).
 *
 * Em cada nivel alcancado, o jogador escolhe UMA entre as opcoes configuradas
 * em "Nos da arvore de bond" para aquele nivel, especificas daquele par —
 * nunca afetam ou sao afetadas por outro par (mesmo quando o mesmo Tamer tem
 * mais de um parceiro Digimon, cada bond progride e concede bonus de forma
 * totalmente independente). Recomendado: configure exatamente 3 opcoes por
 * nivel. A escolha e definitiva — ao confirmar uma opcao, as outras ficam
 * bloqueadas para sempre (nem aparecem mais na lista).
 *
 * Cada opcao (no) pode conceder uma skill, um bonus passivo (state aplicado
 * permanentemente, sem poder ser removido por cura/dispel/morte) ou os dois,
 * e pode afetar o Tamer, o Digimon (todos os estagios da linha evolutiva) ou
 * ambos.
 *
 * Os IDs do Digimon na lista da linha evolutiva devem cobrir TODOS os
 * estagios (ex.: Koemon, Hanumon, Grappu Leomon), pois a evolucao troca o ID
 * do ator e o bond precisa continuar valendo para a nova forma.
 *
 * IMPORTANTE: os bonus de um bond (passivos OU skills concedidas) so ficam
 * ATIVOS enquanto o Tamer E o Digimon parceiro (qualquer estagio) estiverem
 * AMBOS implantados e vivos na missao SRPG atual — mesma regra do ganho de
 * ponto, so que checada continuamente. Se o parceiro cair em combate ou nao
 * foi levado pra aquela missao, o bonus do outro lado desliga ate a proxima
 * batalha em que os dois estiverem juntos. Fora de uma batalha SRPG, nenhum
 * bonus de bond se aplica (so o progresso/escolhas salvos continuam intactos).
 *
 * Esta plugin nao adiciona um acesso proprio de menu: a tela de bond
 * (Scene_BondDetail, exposta globalmente) e aberta a partir do DigiArchive,
 * via DT_AgentSelectLayout.js, que mostra o comando "Vinculo" no lugar de
 * "Voltar" quando o Digimon selecionado pertence a um par de bond.
 *
 * Se "Mostrar janela de ganho de bond" estiver ativo, os bonds que ganharam
 * ponto na batalha aparecem como um passo extra (BOND) ao final da Victory
 * Phase do SRPG_VictoryBattle.js — a mesma tela de EXP/Drops/Level Up que ja
 * existe no projeto, acionada por $gameSystem.srpgStartVictoryPhase() (que
 * so faz algo se a Switch 61 estiver ligada; se estiver desligada, nenhuma
 * Victory Phase aparece e o aviso de bond tambem fica oculto, igual ao
 * resto da tela). Se varios bonds ganharem ponto na mesma batalha, aparecem
 * um de cada vez (o jogador aperta OK para avancar), do mesmo jeito que o
 * passo de Level Up ja faz com varios atores.
 * ============================================================================
 * Niveis travados por capitulo
 * ============================================================================
 * "Travas de nivel por capitulo" liga um nivel a uma switch. Enquanto ela
 * estiver desligada, o nivel (e todos acima dele) nao e alcancado, mesmo com
 * batalhas suficientes; os pontos continuam somando e, ao ligar a switch, o
 * vinculo sobe direto para o nivel que os pontos ja permitem. Neste projeto:
 * niveis 1-4 sempre liberados; 5-6 com a switch 2002 (Capitulo 3); 7-8 com a
 * 2003 (Capitulo 4); 9-10 com a 2004 (Capitulo 5). A 2001 e ligada no inicio
 * do Capitulo 2 e a 2002 no inicio do Capitulo 3 (mapas 52 e 273).
 * ============================================================================
 * Multiplicar os pontos ganhos (Digicore Lacos Profundos)
 * ============================================================================
 * Notetag em armadura/arma/state: <bondGainRate:2>
 * Se o Digimon implantado do par tiver esse objeto (equipado ou como state),
 * o par ganha "Pontos por batalha" x N. Vale o maior N; nao acumula. A janela
 * de Vinculo mostra um selo com o icone e o nome do objeto. Armor 123
 * (Lacos Profundos) usa <bondGainRate:2>.
 * ============================================================================
 * Adicionar pontos de bond manualmente (via Script / Evento)
 * ============================================================================
 * Use o comando Script no editor ou um Script Call no evento:
 *
 *   $gameSystem.addBondBattle(pairIndex, amount);
 *
 *   pairIndex — indice do par em "Pares de Bond" (comecando em 0).
 *   amount    — quantos pontos adicionar. Um ponto equivale a uma batalha
 *               valida. Nao ultrapassa o teto do ultimo nivel.
 *
 * Para consultar o estado atual:
 *
 *   $gameSystem.bondBattles(pairIndex)  // pontos acumulados
 *   $gameSystem.bondLevel(pairIndex)    // nivel atual (0 = sem nivel ainda)
 *
 * Indice dos pares configurados neste projeto:
 *   0 = Senji & Koemon
 *   1 = Senji & Thunderballmon
 *   2 = Shimazu & Plotmon
 *   3 = Shimazu & Tsukaimon
 *   4 = Licht & Psychemon
 *   5 = Licht & Dokunemon
 *   6 = Nimo & Hyokomon
 *   7 = Nimo & Alraumon
 *
 * Exemplos:
 *   // Dar 10 pontos ao bond Licht & Psychemon:
 *   $gameSystem.addBondBattle(4, 10);
 *
 *   // Levar o bond Senji & Koemon direto ao nivel 3 (30 batalhas):
 *   $gameSystem.addBondBattle(0, 30 - $gameSystem.bondBattles(0));
 *
 *   // Buscar o pairIndex a partir do ID de um ator (ex.: Licht = actor 8):
 *   var keys = $gameSystem.bondPairKeysForActor(8);
 *   // keys e um array de { pairIndex, role } — um por par em que o ator aparece.
 *   $gameSystem.addBondBattle(keys[0].pairIndex, 5);
 * ============================================================================
 */
/*~struct~BondPair:
 * @param name
 * @text Nome do par
 * @type string
 *
 * @param tamerId
 * @text ID do Tamer
 * @type actor
 *
 * @param digimonIds
 * @text IDs da linha evolutiva do Digimon
 * @type actor[]
 *
 * @param icon
 * @text Icone
 * @type number
 * @default 0
 */
/*~struct~LevelLock:
 * @param level
 * @text Nivel
 * @type number
 * @min 1
 * @default 5
 *
 * @param switchId
 * @text Switch que libera
 * @type switch
 * @default 0
 *
 * @param text
 * @text Texto na tela
 * @desc Aparece como "Libera no <texto>" na tela de Vinculo.
 * @type string
 * @default Capítulo 3
 */
/*~struct~BondNode:
 * @param pairIndex
 * @text Indice do par
 * @desc Posicao (comecando em 0) do par em "Pares de Bond".
 * @type number
 * @min 0
 * @default 0
 *
 * @param level
 * @text Nivel de bond
 * @desc Deve corresponder a uma posicao valida em "Limiares de nivel".
 * @type number
 * @min 1
 * @default 1
 *
 * @param name
 * @text Nome da opcao
 * @type string
 *
 * @param description
 * @text Descricao
 * @type note
 * @default ""
 *
 * @param icon
 * @text Icone
 * @type number
 * @default 0
 *
 * @param applyTo
 * @text Aplica em
 * @type select
 * @option tamer
 * @option digimon
 * @option both
 * @default both
 *
 * @param skillId
 * @text Skill concedida
 * @type skill
 * @default 0
 *
 * @param stateId
 * @text State passivo concedido
 * @type state
 * @default 0
 *
 * @param itemId
 * @text Item unico concedido
 * @desc Item (normalmente Item Chave) dado ao grupo uma unica vez, ao
 * escolher este no. Independente de applyTo.
 * @type item
 * @default 0
 */

(function () {
    'use strict';

    var pluginName = 'SRPG_BondSystem';
    var parameters = PluginManager.parameters(pluginName);

    var _levelThresholds = JSON.parse(parameters['Level Thresholds'] || '[]').map(Number);
    if (_levelThresholds.length === 0) _levelThresholds = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    var _maxLevel = _levelThresholds.length;
    // nivel -> { switchId, text }. Parametro ausente (plugins.js antigo) = sem trava.
    var _levelLocks = {};
    JSON.parse(parameters['Level Locks'] || '[]').forEach(function (json) {
        var data = JSON.parse(json);
        var switchId = Number(data.switchId || 0);
        if (switchId) _levelLocks[Number(data.level)] = { switchId: switchId, text: String(data.text || '') };
    });
    var _pointsPerBattle = Number(parameters['Points Per Battle'] || 1);
    var _showBondGainWindow = String(parameters['Show Bond Gain Window'] || 'true') === 'true';
    var _bondGaugeTicks = Number(parameters['Bond Gauge Ticks'] || 5);
    // Parametro ausente (plugins.js antigo) cai no default; string vazia
    // explicita no editor desliga o som.
    var _bondFillSe = parameters['Bond Fill SE'] !== undefined ? String(parameters['Bond Fill SE']) : 'Absorb2';
    var _bondLevelUpSe = parameters['Bond Level Up SE'] !== undefined ? String(parameters['Bond Level Up SE']) : 'Up4';

    var _bondPairs = JSON.parse(parameters['Bond Pairs'] || '[]').map(function (json) {
        var data = JSON.parse(json);
        return {
            name: String(data.name || ''),
            tamerId: Number(data.tamerId || 0),
            digimonIds: JSON.parse(data.digimonIds || '[]').map(Number),
            icon: Number(data.icon || 0)
        };
    });

    var _bondNodesByPairLevel = {};
    // skillId -> lista de pairIndex que concedem essa skill via bond. Usado
    // pra travar o USO da skill (nao so a aprendizagem) ao par estar ativo
    // — ver Game_BattlerBase.prototype.meetsSkillConditions mais abaixo.
    var _bondSkillPairs = {};
    JSON.parse(parameters['Bond Nodes'] || '[]').forEach(function (json) {
        var data = JSON.parse(json);
        var node = {
            pairIndex: Number(data.pairIndex || 0),
            level: Number(data.level || 1),
            name: String(data.name || ''),
            description: String(data.description || ''),
            icon: Number(data.icon || 0),
            applyTo: String(data.applyTo || 'both'),
            skillId: Number(data.skillId || 0),
            stateId: Number(data.stateId || 0),
            itemId: Number(data.itemId || 0)
        };
        var key = node.pairIndex + '_' + node.level;
        if (!_bondNodesByPairLevel[key]) _bondNodesByPairLevel[key] = [];
        _bondNodesByPairLevel[key].push(node);
        if (node.skillId) {
            if (!_bondSkillPairs[node.skillId]) _bondSkillPairs[node.skillId] = [];
            _bondSkillPairs[node.skillId].push(node.pairIndex);
        }
    });

    //-------------------------------------------------------------------------
    // Game_System — dados estaticos de configuracao
    //-------------------------------------------------------------------------

    Game_System.prototype.bondPairs = function () {
        return _bondPairs;
    };

    Game_System.prototype.bondPair = function (pairIndex) {
        return _bondPairs[pairIndex];
    };

    Game_System.prototype.bondNodesForLevel = function (pairIndex, level) {
        return _bondNodesByPairLevel[pairIndex + '_' + level] || [];
    };

    // Primeiro par em que o actorId aparece (Tamer ou Digimon). Usar so onde
    // a ambiguidade nao importa (ex.: um Digimon so esta em UM par). Tamers
    // costumam ter 2 parceiros — para esses, usar bondPairKeysForActor.
    Game_System.prototype.bondKeyForActor = function (actorId) {
        return this.bondPairKeysForActor(actorId)[0] || null;
    };

    // Todos os pares em que o actorId aparece. Um Tamer pode ter mais de um
    // parceiro Digimon (ex.: Senji com Koemon e com Thunderballmon) — cada
    // bond e independente, entao bonus passivos precisam considerar TODOS.
    Game_System.prototype.bondPairKeysForActor = function (actorId) {
        var keys = [];
        for (var i = 0; i < _bondPairs.length; i++) {
            var pair = _bondPairs[i];
            if (pair.tamerId === actorId) keys.push({ pairIndex: i, role: 'tamer' });
            if (pair.digimonIds.indexOf(actorId) >= 0) keys.push({ pairIndex: i, role: 'digimon' });
        }
        return keys;
    };

    // Estagio da linha evolutiva que esta atualmente no grupo (qualquer
    // composicao), usado so para escolher qual face desenhar na UI.
    Game_System.prototype.bondCurrentDigimonId = function (pairIndex) {
        var pair = this.bondPair(pairIndex);
        if (!pair) return 0;
        var memberIds = $gameParty.allMembers().map(function (a) { return a.actorId(); });
        for (var i = pair.digimonIds.length - 1; i >= 0; i--) {
            if (memberIds.indexOf(pair.digimonIds[i]) >= 0) return pair.digimonIds[i];
        }
        return pair.digimonIds[0];
    };

    //-------------------------------------------------------------------------
    // Game_System — progresso salvo
    //-------------------------------------------------------------------------

    Game_System.prototype.bondData = function (pairIndex) {
        if (!this._bondProgress) this._bondProgress = {};
        if (!this._bondProgress[pairIndex]) {
            this._bondProgress[pairIndex] = { battles: 0, chosen: {} };
        }
        return this._bondProgress[pairIndex];
    };

    Game_System.prototype.bondBattles = function (pairIndex) {
        return this.bondData(pairIndex).battles;
    };

    Game_System.prototype.addBondBattle = function (pairIndex, amount) {
        var data = this.bondData(pairIndex);
        var maxBattles = _levelThresholds[_levelThresholds.length - 1];
        data.battles = Math.min(maxBattles, data.battles + amount);
    };

    // Texto do capitulo que libera o nivel ("" se ja esta liberado).
    Game_System.prototype.bondLevelLockText = function (level) {
        var lock = _levelLocks[level];
        return lock && !$gameSwitches.value(lock.switchId) ? lock.text || ' ' : '';
    };

    // Nivel = limiares alcancados, parando antes do primeiro nivel travado
    // pelo capitulo. Os pontos continuam somando: ao ligar a switch o nivel
    // pode subir varios de uma vez.
    Game_System.prototype.bondLevel = function (pairIndex) {
        var battles = this.bondBattles(pairIndex);
        var level = 0;
        for (var i = 0; i < _levelThresholds.length; i++) {
            if (battles < _levelThresholds[i] || this.bondLevelLockText(i + 1)) break;
            level = i + 1;
        }
        return level;
    };

    // Progresso (batalhas/necessarias/taxa) dentro do nivel atual, para a
    // barra de progresso na UI. No nivel maximo, retorna taxa 1 (completo).
    // lockText = capitulo que libera o proximo nivel, se estiver travado.
    Game_System.prototype.bondLevelProgress = function (pairIndex) {
        var battles = this.bondBattles(pairIndex);
        var level = this.bondLevel(pairIndex);
        if (level >= _maxLevel) {
            return { current: battles, needed: battles, rate: 1, lockText: '' };
        }
        var prevThreshold = level === 0 ? 0 : _levelThresholds[level - 1];
        var nextThreshold = _levelThresholds[level];
        var span = nextThreshold - prevThreshold;
        var into = Math.min(battles - prevThreshold, span);
        return { current: into, needed: span, rate: span > 0 ? into / span : 1, lockText: this.bondLevelLockText(level + 1) };
    };

    // Taxa de enchimento da barra de UM nivel especifico, dado um numero de
    // batalhas — usado para animar a transicao "antes -> depois" do ganho
    // (Window_VictoryBond), em vez de so mostrar o valor final ja calculado.
    Game_System.prototype.bondRateForBattlesAtLevel = function (level, battles) {
        if (level >= _maxLevel) return 1;
        var prevThreshold = level === 0 ? 0 : _levelThresholds[level - 1];
        var nextThreshold = _levelThresholds[level];
        var span = nextThreshold - prevThreshold;
        if (span <= 0) return 1;
        return ((battles - prevThreshold) / span).clamp(0, 1);
    };

    Game_System.prototype.bondLevelSpan = function (level) {
        if (level >= _maxLevel) return 0;
        var prevThreshold = level === 0 ? 0 : _levelThresholds[level - 1];
        return _levelThresholds[level] - prevThreshold;
    };

    Game_System.prototype.bondChosenNodeIndex = function (pairIndex, level) {
        var chosen = this.bondData(pairIndex).chosen[level];
        return chosen === undefined ? -1 : chosen;
    };

    Game_System.prototype.bondChosenNode = function (pairIndex, level) {
        var index = this.bondChosenNodeIndex(pairIndex, level);
        if (index < 0) return null;
        return this.bondNodesForLevel(pairIndex, level)[index] || null;
    };

    Game_System.prototype.bondChooseNode = function (pairIndex, level, nodeIndex) {
        if (this.bondChosenNodeIndex(pairIndex, level) >= 0) return;
        var node = this.bondNodesForLevel(pairIndex, level)[nodeIndex];
        if (!node) return;
        this.bondData(pairIndex).chosen[level] = nodeIndex;
        this.applyBondNode(pairIndex, node);
    };

    Game_System.prototype.applyBondNode = function (pairIndex, node) {
        if (node.itemId) $gameParty.gainItem($dataItems[node.itemId], 1, false);
        if (!node.skillId) return;
        var pair = this.bondPair(pairIndex);
        var targetIds = [];
        if (node.applyTo === 'tamer' || node.applyTo === 'both') targetIds.push(pair.tamerId);
        if (node.applyTo === 'digimon' || node.applyTo === 'both') targetIds = targetIds.concat(pair.digimonIds);
        targetIds.forEach(function (actorId) {
            $gameActors.actor(actorId).learnSkill(node.skillId);
        });
    };

    // IDs de actor implantados E vivos na missao SRPG atual (vazio se nao
    // estiver em modo SRPG). Base de "isBondPairActive" — qualquer bonus de
    // bond (passivo ou skill) so vale enquanto os dois lados do par
    // estiverem aqui dentro.
    //
    // states() consulta isto a cada chamada (barra de HP, IA, auras: milhares
    // de vezes por quadro). O resultado fica guardado ate o proximo quadro ou
    // ate algo que muda quem esta vivo/implantado ou os nos escolhidos. Fica
    // fora do $gameSystem para nao ir ao save.
    var _bondMemo = null;
    var _bondMemoDepth = 0;

    function bondMemoClear() {
        _bondMemo = null;
    }

    function bondMemo(system) {
        if (!_bondMemo || _bondMemo.system !== system) {
            _bondMemo = { system: system, ids: null, states: {} };
        }
        return _bondMemo;
    }

    function bondClearsMemo(proto, names) {
        names.forEach(function (name) {
            var original = proto[name];
            if (typeof original !== 'function') return;
            proto[name] = function () {
                bondMemoClear();
                try {
                    return original.apply(this, arguments);
                } finally {
                    bondMemoClear();
                }
            };
        });
    }

    bondClearsMemo(Game_BattlerBase.prototype,
        ['addNewState', 'eraseState', 'clearStates', 'die', 'revive', 'hide', 'appear']);
    bondClearsMemo(Game_System.prototype,
        ['setEventToUnit', 'clearData', 'pushSrpgAllActors', 'clearSrpgAllActors', 'startSRPG', 'endSRPG',
            'addBondBattle', 'bondChooseNode']);

    var _SceneManager_updateScene_bond = SceneManager.updateScene;
    SceneManager.updateScene = function () {
        bondMemoClear();
        _SceneManager_updateScene_bond.call(this);
    };

    Game_System.prototype.bondDeployedAliveActorIds = function () {
        var memo = bondMemo(this);
        if (memo.ids) return memo.ids;
        _bondMemoDepth++;
        try {
            var ids = this.bondFindDeployedAliveActorIds();
        } finally {
            _bondMemoDepth--;
        }
        // Chamada feita de dentro do proprio calculo (isAlive -> passivas ->
        // equips -> isBondPairActive): so a de fora guarda o resultado.
        if (_bondMemoDepth === 0 && _bondMemo === memo) memo.ids = ids;
        return ids;
    };

    Game_System.prototype.bondFindDeployedAliveActorIds = function () {
        var ids = [];
        if (!this.isSRPGMode()) return ids;
        this.srpgAllActors().forEach(function (eventId) {
            var battlerArray = this.EventToUnit(eventId);
            if (battlerArray && battlerArray[0] === 'actor' && battlerArray[1] && battlerArray[1].isAlive()) {
                ids.push(battlerArray[1].actorId());
            }
        }, this);
        return ids;
    };

    // Um bond so esta "ativo" (concedendo bonus) se o Tamer E ao menos um
    // estagio do Digimon da linha estiverem ambos implantados e vivos AGORA
    // — mesma regra ja usada pra ganhar ponto no fim da batalha, mas
    // checada continuamente (cobre o caso do parceiro cair em combate).
    Game_System.prototype.isBondPairActive = function (pairIndex) {
        var pair = this.bondPair(pairIndex);
        if (!pair) return false;
        var ids = this.bondDeployedAliveActorIds();
        var tamerPresent = ids.indexOf(pair.tamerId) >= 0;
        var digimonPresent = pair.digimonIds.some(function (id) {
            return ids.indexOf(id) >= 0;
        });
        return tamerPresent && digimonPresent;
    };

    // O estagio da linha evolutiva que esta de fato implantado e vivo AGORA
    // (0 se o par nao estiver ativo) — usado pra mandar bonus "derivados"
    // (ex.: XP compartilhado do Tamer) pro Digimon que realmente esta lutando.
    Game_System.prototype.bondActiveDigimonActorId = function (pairIndex) {
        if (!this.isBondPairActive(pairIndex)) return 0;
        var pair = this.bondPair(pairIndex);
        var ids = this.bondDeployedAliveActorIds();
        for (var i = 0; i < pair.digimonIds.length; i++) {
            if (ids.indexOf(pair.digimonIds[i]) >= 0) return pair.digimonIds[i];
        }
        return 0;
    };

    Game_System.prototype.bondPassiveStatesForActor = function (actorId) {
        var memo = bondMemo(this);
        if (memo.states[actorId]) return memo.states[actorId];
        var states = this.bondFindPassiveStatesForActor(actorId);
        if (_bondMemoDepth === 0 && _bondMemo === memo) memo.states[actorId] = states;
        return states;
    };

    Game_System.prototype.bondFindPassiveStatesForActor = function (actorId) {
        var states = [];
        // Um Tamer pode ter mais de um bond (par): cada um e somado
        // separadamente, nenhum bond "vaza" bonus para o outro.
        this.bondPairKeysForActor(actorId).forEach(function (key) {
            if (!this.isBondPairActive(key.pairIndex)) return;
            var level = this.bondLevel(key.pairIndex);
            for (var lv = 1; lv <= level; lv++) {
                var node = this.bondChosenNode(key.pairIndex, lv);
                if (!node || !node.stateId) continue;
                if (node.applyTo !== key.role && node.applyTo !== 'both') continue;
                var state = $dataStates[node.stateId];
                if (state) states.push(state);
            }
        }, this);
        return states;
    };

    //-------------------------------------------------------------------------
    // Contagem de batalha — hook no fim da batalha SRPG inteira
    //-------------------------------------------------------------------------

    // Multiplicador de pontos de bond do Digimon implantado do par: maior
    // <bondGainRate:N> entre os equipamentos/states dele (Digicore Lacos
    // Profundos, armor 123). Nao acumula. Devolve tambem o objeto que deu o
    // bonus, para a janela de Vinculo mostrar nome e icone.
    Game_System.prototype.bondGainBoost = function (pairIndex, deployedActorIds) {
        var pair = this.bondPair(pairIndex);
        var best = { rate: 1, source: null };
        if (!pair) return best;
        pair.digimonIds.forEach(function (id) {
            if (deployedActorIds.indexOf(id) < 0) return;
            $gameActors.actor(id).traitObjects().forEach(function (obj) {
                var rate = obj && obj.meta ? Number(obj.meta.bondGainRate || 0) : 0;
                if (rate > best.rate) best = { rate: rate, source: obj };
            });
        });
        return best;
    };

    Game_System.prototype.processBondBattleEnd = function () {
        var deployedActorIds = this.bondDeployedAliveActorIds();
        var gains = [];
        _bondPairs.forEach(function (pair, pairIndex) {
            var tamerPresent = deployedActorIds.indexOf(pair.tamerId) >= 0;
            var digimonPresent = pair.digimonIds.some(function (id) {
                return deployedActorIds.indexOf(id) >= 0;
            });
            if (!tamerPresent || !digimonPresent) return;
            var levelBefore = this.bondLevel(pairIndex);
            var battlesBefore = this.bondBattles(pairIndex);
            var boost = this.bondGainBoost(pairIndex, deployedActorIds);
            this.addBondBattle(pairIndex, Math.round(_pointsPerBattle * boost.rate));
            var levelAfter = this.bondLevel(pairIndex);
            var battlesAfter = this.bondBattles(pairIndex);
            gains.push({
                pair: pair,
                pairIndex: pairIndex,
                boostRate: boost.rate,
                boostName: boost.source ? boost.source.name : '',
                boostIcon: boost.source ? boost.source.iconIndex : 0,
                leveledUp: levelAfter > levelBefore,
                newLevel: levelAfter,
                lockText: levelAfter < _maxLevel ? this.bondLevelLockText(levelAfter + 1) : '',
                levelBefore: levelBefore,
                needed: this.bondLevelSpan(levelBefore),
                rateBefore: this.bondRateForBattlesAtLevel(levelBefore, battlesBefore),
                rateAfter: this.bondRateForBattlesAtLevel(levelBefore, battlesAfter)
            });
        }, this);
        if (_showBondGainWindow && gains.length > 0) {
            this._pendingBondGains = gains;
        }
    };

    // Precisa rodar AQUI, nao em endSRPG: no Common Event de fim de batalha,
    // srpgStartVictoryPhase() (que empilha a Scene_VictoryBattle e monta a
    // fila de steps) e chamado ANTES do plugin command "SRPGBattle End" (que
    // dispara endSRPG). Se _pendingBondGains so existisse depois de endSRPG,
    // createVictorySteps() já teria passado sem nunca ver o step 'BOND'. Isso
    // tambem roda antes de $gameSystem.clearData(), entao EventToUnit ainda
    // tem os dados da batalha que processBondBattleEnd precisa ler.
    var _Game_System_srpgStartVictoryPhase = Game_System.prototype.srpgStartVictoryPhase;
    Game_System.prototype.srpgStartVictoryPhase = function () {
        this.processBondBattleEnd();
        _Game_System_srpgStartVictoryPhase.call(this);
    };

    //-------------------------------------------------------------------------
    // "Ficou parado no turno passado" — snapshot de posicao tirado uma vez
    // por rodada (srpgTurnEnd, chamado uma vez por turno completo, nao por
    // unidade), comparado com o snapshot da rodada anterior. O resultado
    // vale durante a PROXIMA rodada (Bond: Katiau), ate o snapshot seguinte.
    //-------------------------------------------------------------------------

    var _Game_System_srpgTurnEnd = Game_System.prototype.srpgTurnEnd;
    Game_System.prototype.srpgTurnEnd = function () {
        this.bondUpdateStayedFlags();
        // Sequencia de turno (Mira Certeira): a marca do alvo so vale enquanto
        // _bondTurnSeq nao mudar, ou seja, durante o mesmo turno em que foi feita.
        this._bondTurnSeq = (this._bondTurnSeq || 0) + 1;
        _Game_System_srpgTurnEnd.call(this);
    };

    Game_System.prototype.bondTurnSeq = function () {
        return this._bondTurnSeq || 0;
    };

    Game_System.prototype.bondUpdateStayedFlags = function () {
        this.srpgAllActors().forEach(function (eventId) {
            var battlerArray = this.EventToUnit(eventId);
            if (!battlerArray || battlerArray[0] !== 'actor' || !battlerArray[1]) return;
            var actor = battlerArray[1];
            var event = $gameMap.event(eventId);
            if (!event) return;
            var x = event.posX();
            var y = event.posY();
            var last = actor._bondLastTurnPos;
            actor._bondStayedLastTurn = !!(last && last.x === x && last.y === y);
            actor._bondLastTurnPos = { x: x, y: y };
            // Indomavel: fecha a contagem de evasoes do turno que terminou e
            // zera o acumulador para o proximo (limitado em BOND_EVADE_CAP).
            actor._bondEvadeLastTurn = Math.min(actor._bondEvadeThisTurn || 0, BOND_EVADE_CAP);
            actor._bondEvadeThisTurn = 0;
        }, this);
    };

    Game_BattlerBase.prototype.bondEvadeLastTurnCount = function () {
        return Math.min(this._bondEvadeLastTurn || 0, BOND_EVADE_CAP);
    };

    Game_BattlerBase.prototype.bondStayedLastTurn = function () {
        return !!this._bondStayedLastTurn;
    };

    //-------------------------------------------------------------------------
    // "Ganha X% do XP ganho pelo parceiro" — quando o Tamer ganha XP (gainExp
    // padrao do RPG Maker, ja usado pelo SRPG_core pra distribuir XP no fim
    // da batalha), o Digimon parceiro implantado e vivo ganha XP extra
    // proporcional, lido do seu proprio state de bond (bondPartnerExpShare).
    //-------------------------------------------------------------------------

    // Bond: Estudo de Campo — bonus de XP so vale pro XP ganho AO ATACAR
    // (Scene_Map.gainExp/BattleManager.gainExp, chamados por gainRewards),
    // nunca pra XP de outras origens (evento, distribuicao de fim de batalha).
    // O flag marca que estamos dentro dessa chamada; o alvo do ataque vem de
    // $gameTemp.targetEvent(). Scene_Map.prototype.gainExp e uma COPIA de
    // BattleManager.gainExp feita no load do SRPG_core/AoEAnimation, entao
    // precisa ser embrulhada separadamente.
    var _bondAttackExpContext = false;

    function bondWrapAttackExp(owner) {
        var original = owner.gainExp;
        if (!original) return;
        owner.gainExp = function () {
            var previous = _bondAttackExpContext;
            _bondAttackExpContext = true;
            try {
                return original.apply(this, arguments);
            } finally {
                _bondAttackExpContext = previous;
            }
        };
    }
    bondWrapAttackExp(Scene_Map.prototype);
    bondWrapAttackExp(BattleManager);

    function bondAttackExpWithBonus(actor, exp) {
        if (exp <= 0 || !$gameSystem.isSRPGMode() || !actor.tagValue) return exp;
        var rate = actor.tagValue('bondExpRateVsVaccineVirus');
        if (!rate) return exp;
        var activeEvent = $gameTemp.activeEvent();
        var targetEvent = $gameTemp.targetEvent();
        if (!activeEvent || !targetEvent) return exp;
        var active = $gameSystem.EventToUnit(activeEvent.eventId());
        var target = $gameSystem.EventToUnit(targetEvent.eventId());
        if (!active || active[1] !== actor || !target || !target[1]) return exp;
        if (!target[1].isStateAffected(83) && !target[1].isStateAffected(85)) return exp;
        return Math.round(exp * (1 + rate / 100));
    }

    var _Game_Actor_gainExp = Game_Actor.prototype.gainExp;
    Game_Actor.prototype.gainExp = function (exp) {
        if (_bondAttackExpContext) exp = bondAttackExpWithBonus(this, exp);
        var actualExp = Math.round(exp * this.finalExpRate());
        _Game_Actor_gainExp.call(this, exp);
        $gameSystem.bondPairKeysForActor(this.actorId()).forEach(function (key) {
            if (key.role !== 'tamer') return;
            var digimonId = $gameSystem.bondActiveDigimonActorId(key.pairIndex);
            if (!digimonId) return;
            var digimonActor = $gameActors.actor(digimonId);
            var share = digimonActor.tagValue ? digimonActor.tagValue('bondPartnerExpShare') : 0;
            if (share) digimonActor.gainExp(Math.round(actualExp * share / 100));
        });
    };

    //-------------------------------------------------------------------------
    // Bonus passivo — states do bond entram em states() sem addState/removeState,
    // entao nao podem ser dispelados, removidos por morte ou cura.
    //-------------------------------------------------------------------------

    var _Game_BattlerBase_states = Game_BattlerBase.prototype.states;
    Game_BattlerBase.prototype.states = function () {
        var states = _Game_BattlerBase_states.call(this);
        if (this.isActor && this.isActor()) {
            var bondStates = $gameSystem.bondPassiveStatesForActor(this.actorId());
            if (bondStates.length > 0) states = states.concat(bondStates);
        }
        return states;
    };

    // YEP_BaseParamControl guarda o param() inteiro ate o proximo refresh(), e
    // os states de bond entram e saem sem refresh (par fica ativo/inativo,
    // no escolhido). O cache do ator e descartado quando essa assinatura muda.
    var _bondParamSigState = { frame: -1, value: '' };
    var _bondParamSigBusy = false;

    function bondParamSignature() {
        if (_bondParamSigState.frame === Graphics.frameCount || _bondParamSigBusy || !$gameSystem) return _bondParamSigState.value;
        _bondParamSigBusy = true;
        try {
            var progress = $gameSystem._bondProgress || {};
            var parts = [];
            for (var i = 0; i < _bondPairs.length; i++) {
                parts.push(($gameSystem.isBondPairActive(i) ? 1 : 0) + ':' + $gameSystem.bondLevel(i) + ':' +
                    (progress[i] ? JSON.stringify(progress[i].chosen) : ''));
            }
            _bondParamSigState = { frame: Graphics.frameCount, value: parts.join('|') };
        } finally {
            _bondParamSigBusy = false;
        }
        return _bondParamSigState.value;
    }

    var _Game_BattlerBase_param_bond = Game_BattlerBase.prototype.param;
    Game_BattlerBase.prototype.param = function (paramId) {
        if (this.isActor && this.isActor()) {
            var sig = bondParamSignature();
            if (this._bondParamSig !== sig) {
                this._baseParamCache = undefined;
                this._bondParamSig = sig;
            }
        }
        return _Game_BattlerBase_param_bond.call(this, paramId);
    };

    // Skills concedidas por bond (campo skillId de um no) ficam aprendidas
    // pra sempre (learnSkill), mas so ficam USAVEIS enquanto o par que as
    // concedeu estiver ativo (os dois implantados e vivos) — mesma regra
    // dos bonus passivos, so que aplicada ao USO da skill em vez de a um
    // trait. Sem efeito hoje (nenhum no configurado usa skillId ainda).
    var _Game_BattlerBase_meetsSkillConditions = Game_BattlerBase.prototype.meetsSkillConditions;
    Game_BattlerBase.prototype.meetsSkillConditions = function (skill) {
        if (!_Game_BattlerBase_meetsSkillConditions.call(this, skill)) return false;
        var pairIndices = _bondSkillPairs[skill.id];
        if (pairIndices && this.isActor && this.isActor()) {
            var anyActive = pairIndices.some(function (pairIndex) {
                return $gameSystem.isBondPairActive(pairIndex);
            });
            if (!anyActive) return false;
        }
        return true;
    };

    //-------------------------------------------------------------------------
    // Bonus mecanicos de bond que nao sao traits nativos de state (dano %,
    // dano critico %, evasao/critico condicionados a estar cercado, alcance
    // condicionado ao formato do ataque). Todos lidos via tagValue(), que ja
    // soma a partir de this.states() — e por isso ja inclui os states de
    // bond injetados acima, sem precisar de nenhuma soma propria aqui.
    // Bonus simples (EXP rate, evasao fixa) usam traits nativos (sparam/
    // xparam) direto no state, e nao precisam de nada disto.
    //-------------------------------------------------------------------------

    // Quebra de linha manual: drawTextEx respeita "\n" (processNewLine), mas
    // nao quebra automatico quando uma palavra passa da largura da janela.
    // Aqui montamos o texto com "\n" nos pontos certos, medindo a largura
    // real (fonte) via window.textWidth, antes de mandar pra setText.
    function bondWrapText(win, text, maxWidth) {
        if (!text) return '';
        var words = text.split(' ');
        var lines = [];
        var current = '';
        words.forEach(function (word) {
            var candidate = current ? current + ' ' + word : word;
            if (current && win.textWidth(candidate) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines.join('\n');
    }

    // Totalmente cercado = os 4 lados ortogonais ocupados por inimigos vivos.
    function bondIsSurrounded(actor) {
        if (!actor || !actor.event) return false;
        var event = actor.event();
        if (!event) return false;
        var x = event.posX();
        var y = event.posY();
        var count = 0;
        $gameSystem.srpgAllActors().forEach(function (eventId) {
            var battlerArray = $gameSystem.EventToUnit(eventId);
            if (!battlerArray || battlerArray[0] !== 'enemy' || !battlerArray[1] || !battlerArray[1].isAlive()) return;
            var enemyEvent = $gameMap.event(eventId);
            if (!enemyEvent) return;
            if ($gameMap.distTo(x, y, enemyEvent.posX(), enemyEvent.posY()) === 1) count++;
        });
        return count >= 4;
    }

    // Distancia (Manhattan, via Game_Map.distTo) entre os eventos de dois
    // battlers no mapa SRPG. Infinity se qualquer um nao tiver evento.
    // Usado por Visao Materna (>=3), Mira Certeira (>=5) e Golpes Certeiro.
    function bondDistBetween(a, b) {
        if (!a || !b || !a.event || !b.event) return Infinity;
        var ea = a.event();
        var eb = b.event();
        if (!ea || !eb) return Infinity;
        return $gameMap.distTo(ea.posX(), ea.posY(), eb.posX(), eb.posY());
    }

    var BOND_VISAO_DIST = 3;   // Visao Materna I/II: bonus de dano a esta distancia ou mais
    var BOND_MIRA_DIST = 5;    // Mira Certeira: acerto garantido a esta distancia ou mais
    var BOND_MIRA_MARK_CRIT = 0.10; // +10% de critico de qualquer aliado no alvo marcado
    var BOND_EVADE_CAP = 10;   // Indomavel: acumula ate 10 evasoes do turno passado

    // O ALVO esta adjacente (distancia 1) ao Tamer de ALGUM bond em que o
    // atacante e o lado "digimon" — usado por bonus tipo "Meu Servo, Comigo!"
    // (bonus de proteger/atacar quem esta perto do Tamer, nao de o Digimon
    // estar perto do Tamer).
    function bondIsTargetAdjacentToPairTamer(subject, target) {
        if (!subject || !subject.isActor || !subject.isActor()) return false;
        if (!target || !target.event) return false;
        var targetEvent = target.event();
        if (!targetEvent) return false;
        return $gameSystem.bondPairKeysForActor(subject.actorId()).some(function (key) {
            if (key.role !== 'digimon') return false;
            var pair = $gameSystem.bondPair(key.pairIndex);
            var tamer = $gameActors.actor(pair.tamerId);
            var tamerEvent = tamer.event && tamer.event();
            if (!tamerEvent) return false;
            return $gameMap.distTo(targetEvent.posX(), targetEvent.posY(), tamerEvent.posX(), tamerEvent.posY()) === 1;
        });
    }

    // Bond: O Rei e o Servo IV — bonus de dano para o Tamer proporcional ao
    // level do Digimon parceiro ativo. Percorre todos os bonds em que o subject
    // e Tamer; para cada um pega o Digimon ativo e soma rate*level/100.
    function bondTamerDmgFromDigimonLevel(subject) {
        if (!subject || !subject.isActor || !subject.isActor()) return 0;
        var total = 0;
        $gameSystem.bondPairKeysForActor(subject.actorId()).forEach(function (key) {
            if (key.role !== 'tamer') return;
            var digimonId = $gameSystem.bondActiveDigimonActorId(key.pairIndex);
            if (!digimonId) return;
            var digimon = $gameActors.actor(digimonId);
            if (!digimon || !digimon.tagValue) return;
            var rate = digimon.tagValue('bondTamerDmgPerDigimonLevel');
            if (rate) total += rate * digimon.level / 100;
        });
        return total;
    }

    // Bond: @Everyone — bonus de evasao para o Tamer quando o Digimon parceiro
    // ativo esta com 50% ou mais de HP. Lido do tagValue do Digimon (o state
    // e aplicado em "digimon" e acumula a cada nivel desbloqueado).
    function bondTamerEvaFromHealthyDigimon(actor) {
        if (!actor || !actor.isActor || !actor.isActor()) return 0;
        var total = 0;
        $gameSystem.bondPairKeysForActor(actor.actorId()).forEach(function (key) {
            if (key.role !== 'tamer') return;
            var digimonId = $gameSystem.bondActiveDigimonActorId(key.pairIndex);
            if (!digimonId) return;
            var digimon = $gameActors.actor(digimonId);
            if (!digimon || !digimon.tagValue) return;
            if (digimon.hp < digimon.mhp * 0.5) return;
            total += digimon.tagValue('bondTamerEvaIfDigimonHealthy') / 100;
        });
        return total;
    }

    // Bond: Pacto de Sangue — enquanto o Digimon parceiro ativo estiver sob o
    // state que concede bondBloodPactRate (aplicado pela propria skill, com
    // duracao limitada), uma parte do dano recebido pelo Tamer e redirecionada
    // pro Digimon parceiro, que recupera esse valor como HP (a parte
    // redirecionada nunca chega a tirar HP do Digimon, so cura). Percorre
    // todos os bonds em que o alvo e Tamer, entao mais de um bond ativo com
    // o efeito soma as reducoes. apply = false so calcula o dano que sobra
    // (previsao de combate), sem curar o Digimon.
    function bondApplyBloodPact(target, damageValue, apply) {
        if (!target || !target.isActor || !target.isActor() || damageValue <= 0) return damageValue;
        var remaining = damageValue;
        $gameSystem.bondPairKeysForActor(target.actorId()).forEach(function (key) {
            if (key.role !== 'tamer') return;
            var digimonId = $gameSystem.bondActiveDigimonActorId(key.pairIndex);
            if (!digimonId) return;
            var digimon = $gameActors.actor(digimonId);
            if (!digimon || !digimon.tagValue) return;
            var rate = digimon.tagValue('bondBloodPactRate');
            if (!rate) return;
            var transferred = Math.round(remaining * rate / 100);
            if (transferred > 0) {
                remaining -= transferred;
                if (!apply) return;
                // limpa o _result antes: o Digimon nao e o alvo real da acao
                // (quem levou o ataque foi o Tamer), entao seu _result pode
                // estar com lixo de uma acao anterior. gainHp() marca
                // hpAffected/hpDamage; startDamagePopup() le isso e enfileira
                // o popup "hp_recovery" (mesmo padrao documentado em
                // SRPG_RG_Effects.js: startDamagePopup() sempre depois de gainHp()).
                digimon.clearResult();
                digimon.gainHp(transferred);
                digimon.startDamagePopup();
            }
        });
        return remaining;
    }

    // Dano causado/recebido: bonus genericos, condicionados ao tipo do
    // Digimon oponente (states marcadores 83 Vacina, 84 Data, 85 Virus),
    // a estar adjacente ao Tamer do bond, a nao ter se movido na rodada
    // anterior (Bond: Katiau), ou ao nivel do Digimon (Bond: O Rei e o Servo IV).
    //
    // Isto fica em executeHpDamage (nao em makeDamageValue) de proposito:
    // QuasiParamsPlus.js (carregado DEPOIS deste plugin) substitui
    // Game_Action.prototype.makeDamageValue inteiro e so encadeia pro alias
    // anterior quando Imported.YEP_DamageCore existe — o que nunca acontece
    // neste projeto (YEP_DamageCore.js nao esta em plugins.js). Um hook em
    // makeDamageValue aqui ficaria morto silenciosamente. executeHpDamage
    // recebe o valor ja calculado e nao e sobrescrito de forma destrutiva por
    // nenhum plugin carregado neste projeto. Nao reintroduzir esse hook em
    // makeDamageValue.
    //
    // A conta fica em bondHpDamageValue para a previsao de combate
    // (DT_BattlePrediction) usar a mesma regra: apply = false nao mexe em
    // ninguem (o Pacto de Sangue so calcula quanto sobra para o Tamer).
    var _Game_Action_executeHpDamage = Game_Action.prototype.executeHpDamage;
    Game_Action.prototype.executeHpDamage = function (target, value) {
        value = this.bondHpDamageValue(target, value, true);
        _Game_Action_executeHpDamage.call(this, target, value);
    };

    Game_Action.prototype.bondHpDamageValue = function (target, value, apply) {
        var subject = this.subject();
        if (value > 0 && subject && target && subject.tagValue && target.tagValue) {
            var rate = 1;
            rate += subject.tagValue('bondDamageRate') / 100;
            if (target.isStateAffected(83)) rate += subject.tagValue('bondDamageRateVsVaccine') / 100;
            if (target.isStateAffected(84)) rate += subject.tagValue('bondDamageRateVsData') / 100;
            if (target.isStateAffected(85)) rate += subject.tagValue('bondDamageRateVsVirus') / 100;
            if (subject.isStateAffected(83)) rate += target.tagValue('bondDamageReceivedRateVsVaccine') / 100;
            if (subject.isStateAffected(84)) rate += target.tagValue('bondDamageReceivedRateVsData') / 100;
            if (subject.isStateAffected(85)) rate += target.tagValue('bondDamageReceivedRateVsVirus') / 100;
            if (bondIsTargetAdjacentToPairTamer(subject, target)) rate += subject.tagValue('bondAdjacentTamerDamageRate') / 100;
            // Bond: Promessa — dano no turno extra de "Por Amor, Ate o Fim!".
            if (bondInExtraTurn(subject, apply)) rate += subject.tagValue('bondExtraTurnDamageRate') / 100;
            // Bond: Instinto Predador — dano contra Digimon abaixo de 50% de HP.
            if (bondIsDigimon(target) && target.hp < target.mhp * 0.5) {
                rate += subject.tagValue('bondDamageRateVsLowHpDigimon') / 100;
            }
            if (subject.bondStayedLastTurn && subject.bondStayedLastTurn()) {
                rate += subject.tagValue('bondStayedDamageRate') / 100;
            }
            // Bond: Visao Materna I/II — bonus de dano so quando o alvo esta a
            // 3 ou mais de distancia do atacante.
            if (bondDistBetween(subject, target) >= BOND_VISAO_DIST) {
                rate += subject.tagValue('bondDamageRateAtDist3') / 100;
            }
            rate += bondTamerDmgFromDigimonLevel(subject);
            value = Math.round(value * Math.max(rate, 0));
        }
        if (value > 0 && target) {
            value = bondApplyBloodPact(target, value, apply);
        }
        // Bond: Reserva Interior — cura de habilidade +X% por contador de Chakra.
        if (value < 0 && this.isSkill() && subject && subject.tagValue) {
            var healPerChakra = subject.tagValue('bondHealPerChakra');
            if (healPerChakra) value = Math.round(value * (1 + healPerChakra * bondChakraCount(subject) / 100));
            // Bond: Luz Curativa / Milagre — cura de habilidade +X%.
            var healRate = subject.tagValue('bondHealRate');
            if (healRate) value = Math.round(value * (1 + healRate / 100));
        }
        return value;
    };

    // Dano critico: bonus percentual aplicado so na parte extra do critico
    // (preserva o dano base, so amplia o "extra" do golpe critico). Inclui
    // o bonus condicional de nao ter se movido na rodada anterior.
    var _Game_Action_applyCritical = Game_Action.prototype.applyCritical;
    Game_Action.prototype.applyCritical = function (damage) {
        var result = _Game_Action_applyCritical.call(this, damage);
        var subject = this.subject();
        if (subject && subject.tagValue) {
            var rate = subject.tagValue('bondCritDamageRate') / 100;
            if (subject.bondStayedLastTurn && subject.bondStayedLastTurn()) {
                rate += subject.tagValue('bondStayedCritDamageRate') / 100;
            }
            if (rate) result = damage + (result - damage) * (1 + rate);
        }
        return result;
    };

    //-------------------------------------------------------------------------
    // Bond: Golpes Certeiro (taxa de critico por distancia) e Mira Certeira
    // (acerto garantido a 5+ de distancia + marca do alvo). A taxa de critico
    // depende do ALVO (distancia / marca), entao vai em itemCri (nao em xparam).
    //-------------------------------------------------------------------------

    // Alvo marcado pela Mira Certeira neste turno (seq de turno guardada no
    // proprio alvo). Qualquer aliado ganha +10% de critico contra ele.
    function bondIsMiraMarked(target) {
        return !!(target && $gameSystem && target._bondMiraMarkTurn !== undefined &&
            target._bondMiraMarkTurn === $gameSystem.bondTurnSeq());
    }

    var _Game_Action_itemCri_bond = Game_Action.prototype.itemCri;
    Game_Action.prototype.itemCri = function (target) {
        var value = _Game_Action_itemCri_bond.call(this, target);
        var subject = this.subject();
        var item = this.item();
        if (item && item.damage && item.damage.critical && subject && target) {
            // Golpes Certeiro: +X% por 2 de distancia do alvo.
            if (subject.tagValue) {
                var per2 = subject.tagValue('bondCritRatePer2Dist');
                if (per2) {
                    var d = bondDistBetween(subject, target);
                    if (isFinite(d)) value += per2 / 100 * Math.floor(d / 2);
                }
            }
            // Mira Certeira: +10% de critico de qualquer aliado no alvo marcado.
            if (subject.isActor && subject.isActor() && bondIsMiraMarked(target)) {
                value += BOND_MIRA_MARK_CRIT;
            }
        }
        return value;
    };

    // Mira Certeira: acerto garantido quando o atacante tem o state e o alvo
    // esta a BOND_MIRA_DIST (5) ou mais de distancia. Consultado pelo
    // DT_HitFormula (autoridade final do acerto), que carrega por ultimo.
    Game_Action.prototype.bondMiraGuaranteedHit = function (target) {
        var subject = this.subject();
        if (!subject || !subject.tagValue || !this.isForOpponent()) return false;
        if (!subject.tagValue('bondMiraAlwaysHit')) return false;
        var d = bondDistBetween(subject, target);
        return isFinite(d) && d >= BOND_MIRA_DIST;
    };

    // Conta evasoes do turno (Indomavel) e aplica a marca da Mira Certeira.
    // Roda depois do apply padrao, com result() ja resolvido.
    var _Game_Action_apply_bond = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _Game_Action_apply_bond.call(this, target);
        if (!target || !target.isActor || !this.isForOpponent || !this.isForOpponent()) return;
        var subject = this.subject();
        // Marca da Mira Certeira: ao mirar um alvo a 5+ de distancia, marca-o
        // ate o fim do turno (independe de acertar). Alvo pode ser ator ou inimigo.
        if (subject && this.bondMiraGuaranteedHit && this.bondMiraGuaranteedHit(target)) {
            target._bondMiraMarkTurn = $gameSystem.bondTurnSeq();
        }
        // Contagem de evasoes (Indomavel): ataque hostil incerto que nao
        // conectou no Digimon conta como uma evasao do turno atual.
        if (target.isActor() && !this.isCertainHit()) {
            var r = target.result();
            if (r && (r.missed || r.evaded)) {
                target._bondEvadeThisTurn = (target._bondEvadeThisTurn || 0) + 1;
            }
        }
    };

    // Evasao/critico extras quando o battler esta totalmente cercado, e
    // Accuracy extra quando nao se moveu na rodada anterior — condicionais,
    // por isso nao podem ser traits estaticos de state.
    var _Game_BattlerBase_xparam = Game_BattlerBase.prototype.xparam;
    Game_BattlerBase.prototype.xparam = function (paramId) {
        var value = _Game_BattlerBase_xparam.call(this, paramId);
        if (paramId === 0 && this.isActor && this.isActor() && this.tagValue &&
                this.bondStayedLastTurn && this.bondStayedLastTurn()) {
            value += this.tagValue('bondStayedHitRate') / 100;
        }
        if ((paramId === 1 || paramId === 2) && this.isActor && this.isActor() && this.tagValue && bondIsSurrounded(this)) {
            if (paramId === 1) value += this.tagValue('bondSurroundedEvaRate') / 100;
            if (paramId === 2) value += this.tagValue('bondSurroundedCritRate') / 100;
        }
        // Bond: Indomavel — evasao (xparam 1) e critico (xparam 2) crescem
        // +5% por evasao dada no turno passado, ate BOND_EVADE_CAP (10) vezes.
        if ((paramId === 1 || paramId === 2) && this.isActor && this.isActor() && this.tagValue) {
            var evades = this.bondEvadeLastTurnCount ? this.bondEvadeLastTurnCount() : 0;
            if (evades > 0) {
                if (paramId === 1) value += this.tagValue('bondEvaPerEvade') / 100 * evades;
                if (paramId === 2) value += this.tagValue('bondCritPerEvade') / 100 * evades;
            }
        }
        if (paramId === 1 && this.isActor && this.isActor()) {
            value += bondTamerEvaFromHealthyDigimon(this);
            // Bond: Nao Vamos Nos Separar! — evasao adjacente ao proprio Tamer.
            var adjTamerEva = this.tagValue ? this.tagValue('bondEvaAdjTamer') : 0;
            if (adjTamerEva && $gameSystem.isSRPGMode() && bondIsAdjacentToOwnTamer(this)) value += adjTamerEva / 100;
        }
        // Bond: Minha Lamina (critico por contador de Motivado em campo) e
        // Postura Firme (critico com 5+ contadores no proprio battler).
        if (paramId === 2 && this.isActor && this.isActor() && this.tagValue && $gameSystem.isSRPGMode()) {
            var perMotivado = this.tagValue('bondCritPerMotivado');
            if (perMotivado) value += perMotivado * bondMotivadoOnField() / 100;
            if (bondMotivadoCount(this) >= 5) value += this.tagValue('bondCritIfMotivado5') / 100;
        }
        return value;
    };

    // Bond: Evasao vs Area — bonus de evasao para o Tamer ao receber um ataque
    // em area (srpgAreaRange > 0). O tag bondEvaVsArea fica no state do Tamer.
    // So acao hostil: cura em area de aliado (.WMV, .AVI) nao e evitada.
    var _Game_Action_itemEva = Game_Action.prototype.itemEva;
    Game_Action.prototype.itemEva = function (target) {
        var value = _Game_Action_itemEva.call(this, target);
        if (target && target.isActor && target.isActor() && target.tagValue && this.isForOpponent() &&
                this.item() && Number(this.item().meta.srpgAreaRange || 0) > 0) {
            value += target.tagValue('bondEvaVsArea') / 100;
        }
        // Bond: Minha Nossa — evasao extra contra atacantes tipo Vacina/Virus.
        // So acao hostil: cura/buff de aliado desses tipos nao e evitado.
        var attacker = this.subject();
        if (target && target.isActor && target.isActor() && target.tagValue && attacker && this.isForOpponent() &&
                (attacker.isStateAffected(83) || attacker.isStateAffected(85))) {
            value += target.tagValue('bondEvaVsVaccineVirus') / 100;
        }
        // Bond: Matarei Por Voce! (Vacina) e Anjo da Guarda (Virus). So contra
        // acao hostil que pode errar: cura/buff de aliado e acerto garantido
        // nunca sao evitados.
        if (target && target.isActor && target.isActor() && target.tagValue && attacker &&
                this.isForOpponent() && !this.isCertainHit()) {
            if (attacker.isStateAffected(BOND_TYPE_VACCINE)) value += target.tagValue('bondEvaVsVaccine') / 100;
            if (attacker.isStateAffected(BOND_TYPE_VIRUS)) value += target.tagValue('bondEvaVsVirus') / 100;
        }
        return value;
    };

    // Bond: Adaptado — ao atingir um Digimon Virus, o atacante ganha o state
    // cujo id esta em bondOnAttackVirusAddState (+10% ATK por 2 turnos).
    // Independe da passiva Reprogramado (state 128): os skills do Dokunemon
    // causam 0 de dano em Virus, entao o gatilho e "acertou", nao "causou dano".
    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _Game_Action_apply.call(this, target);
        var subject = this.subject();
        if (subject && target && subject !== target && subject.isActor && subject.isActor() && subject.tagValue &&
                this.isForOpponent() && target.isStateAffected(85) && target.result().isHit()) {
            var stateId = subject.tagValue('bondOnAttackVirusAddState');
            if (stateId) subject.addState(stateId);
        }
        // Bond: Bug Milenar — skills com <bondTypeShift> trocam o tipo do alvo
        // que foi atingido (ver bondShiftEnemyType).
        var item = this.item();
        if (item && item.meta && item.meta.bondTypeShift && target && target !== subject &&
                this.isForOpponent() && target.result().isHit()) {
            bondShiftEnemyType(target);
        }
    };

    //-------------------------------------------------------------------------
    // Bond: Bug Milenar — troca o tipo (Vacina/Data/Virus) de um inimigo pelo
    // tipo CONTRA O QUAL ele e forte: Data -> Vacina, Vacina -> Virus,
    // Virus -> Data (Data > Vacina > Virus > Data). O tipo original vem de
    // passive states (83/84/85) que nao podem ser removidos, entao a troca e
    // feita por 3 states marcadores temporarios (376 = vira Vacina, 377 =
    // vira Virus, 378 = vira Data) que isStateAffected() consulta ANTES do
    // tipo original. Duracao = a do proprio state marcador.
    //-------------------------------------------------------------------------

    // isStateAffected original (antes dos overrides deste plugin), pra ler o
    // tipo "de fabrica" sem passar pelas trocas/aura.
    var bondRawIsStateAffected = Game_BattlerBase.prototype.isStateAffected;
    var BOND_TYPE_VACCINE = 83;
    var BOND_TYPE_DATA = 84;
    var BOND_TYPE_VIRUS = 85;
    // marcador -> tipo que ele impoe
    var BOND_TYPE_OVERRIDES = { 376: BOND_TYPE_VACCINE, 377: BOND_TYPE_VIRUS, 378: BOND_TYPE_DATA };
    // tipo atual -> marcador que troca pro tipo que ele vence
    var BOND_TYPE_SHIFT_MARKER = {};
    BOND_TYPE_SHIFT_MARKER[BOND_TYPE_DATA] = 376;
    BOND_TYPE_SHIFT_MARKER[BOND_TYPE_VACCINE] = 377;
    BOND_TYPE_SHIFT_MARKER[BOND_TYPE_VIRUS] = 378;

    // Tipo imposto por um marcador ativo (0 se nao ha). Le _states direto:
    // isStateAffected() chama isto, e marcadores nunca sao passive states.
    function bondTypeOverride(battler) {
        for (var markerId in BOND_TYPE_OVERRIDES) {
            if (battler._states.indexOf(Number(markerId)) >= 0) return BOND_TYPE_OVERRIDES[markerId];
        }
        return 0;
    }

    function bondShiftEnemyType(target) {
        // Tipo efetivo atual, sem a aura de Minha Redencao (que e aditiva).
        var current = bondTypeOverride(target);
        if (!current) {
            [BOND_TYPE_VACCINE, BOND_TYPE_DATA, BOND_TYPE_VIRUS].some(function (typeId) {
                if (bondRawIsStateAffected.call(target, typeId)) {
                    current = typeId;
                    return true;
                }
                return false;
            });
        }
        if (!current) return;
        Object.keys(BOND_TYPE_OVERRIDES).forEach(function (markerId) {
            target.removeState(Number(markerId));
        });
        target.addState(BOND_TYPE_SHIFT_MARKER[current]);
    }

    //-------------------------------------------------------------------------
    // Debuffs: chance de aplicar (Minha Culpa) e resistencia reduzida (Minha
    // Culpa III). "Debuff" aqui = state/debuff aplicado por uma acao contra
    // OPONENTES — o projeto nao marca states de debuff com <Category>, so os
    // buffs. Ambos os bonus sao multiplicativos sobre a chance final, no mesmo
    // estilo da Quarentena (State Rate 0.9 = "+10% de resistencia").
    //-------------------------------------------------------------------------

    function bondIsBuffState(stateId) {
        var state = $dataStates[stateId];
        return !!(state && /<Category:\s*buff/i.test(state.note));
    }

    function bondDebuffChanceMult(action) {
        var subject = action.subject();
        if (!subject || !subject.tagValue || !action.isForOpponent()) return 1;
        var rate = subject.tagValue('bondDebuffChanceRate');
        return rate ? 1 + rate / 100 : 1;
    }

    var _Game_Action_itemEffectAddNormalState = Game_Action.prototype.itemEffectAddNormalState;
    Game_Action.prototype.itemEffectAddNormalState = function (target, effect) {
        var mult = bondDebuffChanceMult(this);
        if (mult !== 1) {
            effect = { code: effect.code, dataId: effect.dataId, value1: effect.value1 * mult, value2: effect.value2 };
        }
        _Game_Action_itemEffectAddNormalState.call(this, target, effect);
    };

    // Debuff de parametro (effect code 32): a chance sai de debuffRate() do
    // alvo, entao o multiplicador da acao entra la enquanto a acao roda.
    var _bondActionDebuffMult = 1;
    var _Game_Action_itemEffectAddDebuff = Game_Action.prototype.itemEffectAddDebuff;
    Game_Action.prototype.itemEffectAddDebuff = function (target, effect) {
        _bondActionDebuffMult = bondDebuffChanceMult(this);
        try {
            _Game_Action_itemEffectAddDebuff.call(this, target, effect);
        } finally {
            _bondActionDebuffMult = 1;
        }
    };

    // Auras de Tamer: bonus que afetam unidades ADJACENTES ao Tamer (qualquer
    // par ativo cujo state de bond carregue o tag). Fontes = Tamers implantados
    // e vivos (srpgAllActors so lista actors); lidas direto de
    // bondPassiveStatesForActor — nao de tagValue — pra nao recursar em
    // states()/isStateAffected. Cache por frame: isStateAffected(84) e
    // chamado o tempo todo.
    var _bondAuraCache = { frame: -1, data: {} };
    var _bondAuraBusy = false;

    function bondAuraSources(tag) {
        if (!$gameSystem || !$gameSystem.isSRPGMode()) return [];
        if (_bondAuraCache.frame !== Graphics.frameCount) _bondAuraCache = { frame: Graphics.frameCount, data: {} };
        if (_bondAuraCache.data[tag]) return _bondAuraCache.data[tag];
        if (_bondAuraBusy) return [];
        _bondAuraBusy = true;
        var sources = [];
        try {
            ($gameSystem.srpgAllActors() || []).forEach(function (eventId) {
                var battlerArray = $gameSystem.EventToUnit(eventId);
                if (!battlerArray || battlerArray[0] !== 'actor' || !battlerArray[1] || !battlerArray[1].isAlive()) return;
                var value = 0;
                $gameSystem.bondPassiveStatesForActor(battlerArray[1].actorId()).forEach(function (state) {
                    if (state.meta[tag]) value += Number(state.meta[tag]);
                });
                var event = $gameMap.event(eventId);
                if (value && event) sources.push({ eventId: eventId, x: event.posX(), y: event.posY(), value: value });
            });
        } finally {
            _bondAuraBusy = false;
        }
        _bondAuraCache.data[tag] = sources;
        return sources;
    }

    // Evento de um battler achado por identidade em _EventToUnit — nao usa
    // battler.event(): Game_Actor.prototype.event (SRPG_core/PositionEffects)
    // compara o objeto do actor com actorId() e nunca acha nada.
    // Atores ficam em _EventToUnit pelo ID (o EventToUnit do SRPG_core
    // troca pelo objeto); inimigos ficam pelo proprio objeto.
    function bondEventOfBattler(battler) {
        var eventId = 0;
        var actorId = battler && battler.isActor && battler.isActor() ? battler.actorId() : 0;
        $gameSystem._EventToUnit.forEach(function (battleArray, index) {
            if (!battleArray) return;
            if (battleArray[1] === battler || (actorId && battleArray[0] === 'actor' && battleArray[1] === actorId)) eventId = index;
        });
        return eventId ? $gameMap.event(eventId) : null;
    }

    // Soma do valor do tag entre as fontes adjacentes (dist 1) ao battler.
    // A propria fonte nunca conta como adjacente a si mesma.
    function bondAdjacentAuraValue(battler, tag) {
        var sources = bondAuraSources(tag);
        if (sources.length === 0) return 0;
        var event = bondEventOfBattler(battler);
        if (!event) return 0;
        var total = 0;
        sources.forEach(function (source) {
            if (source.eventId === event.eventId()) return;
            if ($gameMap.distTo(event.posX(), event.posY(), source.x, source.y) === 1) total += source.value;
        });
        return total;
    }

    // Bond: Minha Culpa III — inimigos adjacentes ao Licht perdem resistencia
    // a debuffs (state e debuff de parametro), na mesma escala multiplicativa.
    function bondAdjEnemyResistMult(battler) {
        if (!battler.isEnemy || !battler.isEnemy()) return 1;
        var value = bondAdjacentAuraValue(battler, 'bondAdjEnemyDebuffResist');
        return value ? 1 + value / 100 : 1;
    }

    var _Game_BattlerBase_stateRate = Game_BattlerBase.prototype.stateRate;
    Game_BattlerBase.prototype.stateRate = function (stateId) {
        var rate = _Game_BattlerBase_stateRate.call(this, stateId);
        if (rate > 0 && !bondIsBuffState(stateId)) rate *= bondAdjEnemyResistMult(this);
        return rate;
    };

    var _Game_BattlerBase_debuffRate = Game_BattlerBase.prototype.debuffRate;
    Game_BattlerBase.prototype.debuffRate = function (paramId) {
        var rate = _Game_BattlerBase_debuffRate.call(this, paramId);
        if (rate > 0) rate *= bondAdjEnemyResistMult(this) * _bondActionDebuffMult;
        return rate;
    };

    // Bond: Minha Redencao — personagens adjacentes ao Licht tambem contam
    // como Data (state marcador 84), ALEM do tipo original (nao o substitui:
    // o Dokunemon so causa dano em Data, mas os efeitos "ao atacar Vacina/
    // Virus" da passiva dele continuam disparando pelo tipo original).
    var _Game_BattlerBase_isStateAffected = bondRawIsStateAffected;
    Game_BattlerBase.prototype.isStateAffected = function (stateId) {
        if (stateId >= BOND_TYPE_VACCINE && stateId <= BOND_TYPE_VIRUS) {
            // Bug Milenar: tipo trocado vale no lugar do original; a aura de
            // Minha Redencao (Data) continua somando por cima.
            var overrideType = bondTypeOverride(this);
            if (overrideType) {
                return stateId === overrideType ||
                    (stateId === BOND_TYPE_DATA && bondAdjacentAuraValue(this, 'bondAdjacentBecomeData') > 0);
            }
        }
        var result = _Game_BattlerBase_isStateAffected.call(this, stateId);
        if (result || stateId !== BOND_TYPE_DATA) return result;
        return bondAdjacentAuraValue(this, 'bondAdjacentBecomeData') > 0;
    };

    // Bond: Ainda Estou Aqui — se um ataque levar Licht de >=50% HP para 0,
    // ele sobrevive com 1 HP. Condicoes: o Tamer tem o tag, HP atual >= 50%
    // do maximo, e o dano mataria. Nao impede mortes subsequentes (HP ja estara
    // abaixo de 50%, entao a condicao nao se repete ate curar acima do limite).
    var _Game_Actor_gainHp = Game_Actor.prototype.gainHp;
    Game_Actor.prototype.gainHp = function (value) {
        if (value < 0 && this._hp >= Math.round(this.mhp * 0.5) &&
                this._hp + value <= 0 &&
                this.tagValue && this.tagValue('bondSurviveLethalAtHighHp')) {
            value = 1 - this._hp;
            // Banner no topo da tela, mesmo padrao usado pro nome da skill ao
            // atacar (SRPG_SkillNamePopup.js) e pros efeitos de fim de turno
            // (SRPG_TurnEndEffects.js) — via GALV_TimedMessagePopups.
            if (SceneManager._scene && SceneManager._scene.createCaptionWindow) {
                SceneManager._scene.createCaptionWindow(
                    [408, 0], 90, ['\\i[' + HEART_ICON_INDEX + '] Ainda Estou Aqui!'], ['', 0, 1, 0], 0
                );
            }
        }
        _Game_Actor_gainHp.call(this, value);
    };

    // Bond: Sangue por Sangue — amplifica o HP roubado em skills que ja tenham
    // drain nativo (HP Drain). O extra e dado ao sujeito como gainHp adicional,
    // sem alterar o dano causado ao alvo. So executa se isDrain() for verdadeiro.
    var _Game_Action_gainDrainedHp = Game_Action.prototype.gainDrainedHp;
    Game_Action.prototype.gainDrainedHp = function (value) {
        if (this.isDrain() && value > 0) {
            var subject = this.subject();
            if (subject && subject.tagValue) {
                var bonus = subject.tagValue('bondDrainHpRate');
                if (bonus) subject.gainHp(Math.round(value * bonus / 100));
            }
        }
        _Game_Action_gainDrainedHp.call(this, value);
    };

    // Uma skill conta como "em linha" de duas formas independentes do
    // SRPG_core/SRPG_RangeControl: <srpgAreaType:line> (formato da explosao
    // de AoE em volta do alvo) OU <specialRange:rook>/<specialRange:luke>
    // (formato do ALCANCE em si — so pode alvejar em linha recta a partir
    // do usuario, como uma torre de xadrez; "luke" e so o nome antigo de
    // "rook" que o SRPG_core ainda aceita por compatibilidade).
    function bondIsLineSkill(skill) {
        var areaType = (skill.meta.srpgAreaType || '').toLowerCase();
        var specialRange = (skill.meta.specialRange || '').toLowerCase();
        return areaType === 'line' || specialRange === 'rook' || specialRange === 'luke';
    }

    // Alcance condicional ao formato do ataque (linha/area), alem do
    // <srpgRangePlus> generico que o SRPG_RangeControl.js ja suporta nativamente.
    // Instalado no boot: o SRPG_RangeControl carrega DEPOIS deste plugin e
    // redefine srpgSkillRange sem alias, entao um wrap feito no load morria.
    function bondInstallSkillRangeHook() {
        var _srpgSkillRange = Game_Actor.prototype.srpgSkillRange;
        Game_Actor.prototype.srpgSkillRange = function (skill) {
            var range = _srpgSkillRange.call(this, skill);
            if (skill && this.tagValue) {
                if (bondIsLineSkill(skill)) {
                    range += this.tagValue('bondRangePlusLine');
                } else if (skill.meta.srpgAreaType) {
                    range += this.tagValue('bondRangePlusArea');
                }
                // Bond: Instituicao Familiar — +alcance nas habilidades "Debug"
                // do Senji (nome comeca com "Debug").
                if (skill.name && /^debug/i.test(skill.name)) {
                    range += this.tagValue('bondDebugSkillRangePlus');
                }
            }
            return range;
        };
    }

    // "Efeitos tem duracao dobrada" (ou outra taxa configurada): quando
    // QUEM aplica um state ou buff tem bondStateDurationRate, multiplica a
    // duracao (em turnos) ja sorteada pelo motor padrao, tanto pra states
    // (resetStateCounts, chamado dentro do addState original) quanto pra
    // buffs/debuffs (_buffTurns).
    var _Game_Action_itemEffectAddState = Game_Action.prototype.itemEffectAddState;
    Game_Action.prototype.itemEffectAddState = function (target, effect) {
        _Game_Action_itemEffectAddState.call(this, target, effect);
        var subject = this.subject();
        if (subject && subject.tagValue && target._stateTurns && target._stateTurns[effect.dataId] !== undefined) {
            var rate = subject.tagValue('bondStateDurationRate');
            if (rate) {
                target._stateTurns[effect.dataId] = Math.round(target._stateTurns[effect.dataId] * (1 + rate / 100));
            }
        }
    };

    var _Game_Action_itemEffectAddBuff = Game_Action.prototype.itemEffectAddBuff;
    Game_Action.prototype.itemEffectAddBuff = function (target, effect) {
        _Game_Action_itemEffectAddBuff.call(this, target, effect);
        var subject = this.subject();
        if (subject && subject.tagValue && target._buffTurns) {
            var rate = subject.tagValue('bondStateDurationRate');
            if (rate && target._buffTurns[effect.dataId] !== undefined) {
                target._buffTurns[effect.dataId] = Math.round(target._buffTurns[effect.dataId] * (1 + rate / 100));
            }
        }
    };

    //-------------------------------------------------------------------------
    // Contador Motivado (state 155 — Buraimon/Butenmon), Bond Nimo & Hyokomon.
    // O contador e o "state counter" do YEP_BuffsStatesCore. Skills ganham
    // contador pelo proprio <Post-Damage Eval>; skills que o CONSOMEM levam
    // <motivadoConsume> na nota (hoje so Niten Ichi Ryu, que zera no acerto
    // pelo proprio Post-Damage Eval — o erro e tratado aqui).
    //-------------------------------------------------------------------------

    var MOTIVADO_STATE = 155;
    var _srpgTurnVarId = Number(PluginManager.parameters('SRPG_core').turnVarID || 3);
    // >0 enquanto um Game_Action.apply roda (inclui Before/After Eval do
    // YEP_SkillCore) = "uma habilidade aumentou o contador" (Acumulo IV).
    var _bondMotivadoApplyDepth = 0;
    var _bondMotivadoHooksInstalled = false;

    function bondMotivadoCount(battler) {
        return battler.getStateCounter ? battler.getStateCounter(MOTIVADO_STATE) || 0 : 0;
    }

    // Soma dos contadores de Motivado dos actors implantados e vivos.
    function bondMotivadoOnField() {
        var total = 0;
        ($gameSystem.srpgAllActors() || []).forEach(function (eventId) {
            var battlerArray = $gameSystem.EventToUnit(eventId);
            if (!battlerArray || battlerArray[0] !== 'actor' || !battlerArray[1] || !battlerArray[1].isAlive()) return;
            if (battlerArray[1].isStateAffected(MOTIVADO_STATE)) total += bondMotivadoCount(battlerArray[1]);
        });
        return total;
    }

    // Skill que consome o Motivado: por padrao zera TAMBEM no erro. Acumulo II
    // protege o contador no erro; Folego de Batalha devolve MP ao zerar.
    function bondMotivadoConsume(subject, before, hit) {
        if (before <= 0) return;
        if (!hit) {
            if (subject.tagValue('bondMotivadoKeepOnMiss')) return;
            subject.setStateCounter(MOTIVADO_STATE, 0);
        }
        if (bondMotivadoCount(subject) !== 0) return;
        var rate = subject.tagValue('bondMotivadoConsumeMpRate');
        if (!rate) return;
        // mesmo padrao do Pacto de Sangue: clearResult antes, senao o popup
        // le lixo do _result de outra acao.
        subject.clearResult();
        subject.gainMp(Math.round(subject.mmp * rate / 100));
        subject.startDamagePopup();
    }

    // Instalado no boot (depois de todos os plugins), pra ficar por FORA do
    // YEP_SkillCore (carregado depois deste plugin): assim o contexto de
    // "dentro de uma habilidade" cobre Before/After Eval (ex.: Mestre da
    // Espada, que da contador pelo After Eval), e o popup de contador do
    // Digimon_Popups ja mostra o valor com o bonus do Acumulo IV somado.
    function bondInstallMotivadoHooks() {
        var _apply = Game_Action.prototype.apply;
        Game_Action.prototype.apply = function (target) {
            var subject = this.subject();
            var item = this.item();
            var consume = !!(item && item.meta && item.meta.motivadoConsume);
            var before = subject && consume ? bondMotivadoCount(subject) : 0;
            _bondMotivadoApplyDepth++;
            try {
                _apply.call(this, target);
            } finally {
                _bondMotivadoApplyDepth--;
            }
            if (!$gameSystem.isSRPGMode() || !subject || !target || !subject.tagValue ||
                    !subject.isStateAffected(MOTIVADO_STATE)) return;
            var hit = target.result().isHit();
            if (consume) {
                bondMotivadoConsume(subject, before, hit);
            } else if (hit && target !== subject && this.isForOpponent()) {
                // Bond: Acumulo I — +1 por alvo atingido, igual as skills que
                // ja dao contador pelo Post-Damage Eval (roda fora do contexto
                // de habilidade, entao o Acumulo IV nao soma em cima disto).
                var gain = subject.tagValue('bondMotivadoOnHit');
                if (gain) subject.addStateCounter(MOTIVADO_STATE, gain);
            }
        };

        // Bond: Acumulo IV — todo ganho de Motivado vindo de uma habilidade
        // recebe o bonus (nao vale pra ganho por evento, ex.: Lei do Retorno).
        var _addStateCounter = Game_BattlerBase.prototype.addStateCounter;
        Game_BattlerBase.prototype.addStateCounter = function (stateId, value) {
            if (stateId === MOTIVADO_STATE && _bondMotivadoApplyDepth > 0 && typeof value === 'number' &&
                    value > 0 && this.tagValue) {
                value += this.tagValue('bondMotivadoGainBonus');
            }
            _addStateCounter.call(this, stateId, value);
        };
    }

    //-------------------------------------------------------------------------
    // Contador Chakra (state 209 — Shurimon), Bond Nimo & Shurimon. O ganho
    // base vem do proprio state (Custom Confirm Effect no acerto com dano,
    // Custom Deselect Effect na esquiva); os bonus de bond somam por cima,
    // depois que a acao inteira ja rodou.
    //-------------------------------------------------------------------------

    var CHAKRA_STATE = 209;

    function bondChakraCount(battler) {
        return battler.getStateCounter ? battler.getStateCounter(CHAKRA_STATE) || 0 : 0;
    }

    function bondChakraAfterApply(action, subject, target) {
        if (!$gameSystem.isSRPGMode() || !subject || !target || subject === target) return;
        if (!action.isForOpponent()) return;
        var result = target.result();
        if (result.evaded && target.tagValue) {
            // Bond: Disciplina I/IV — contador extra na esquiva.
            var evadeGain = target.tagValue('bondChakraOnEvade');
            if (evadeGain && target.isStateAffected(CHAKRA_STATE)) target.addStateCounter(CHAKRA_STATE, evadeGain);
            // Bond: Respiracao Controlada — MP na esquiva. Nao passa pelo
            // _result do alvo (o popup de "Evade" dele ainda vai ler isso),
            // entao o popup de MP entra direto na fila do Digimon_Popups.
            var mpRate = target.tagValue('bondEvadeMpRate');
            var mpGain = mpRate ? Math.min(Math.round(target.mmp * mpRate / 100), target.mmp - target.mp) : 0;
            if (mpGain > 0) {
                target.setMp(target.mp + mpGain);
                if (target._popupQueue) target._popupQueue.push({ type: 'mp_recovery', value: -mpGain, offsetX: 0, offsetY: -36 });
            }
        }
        if (result.isHit() && subject.tagValue && subject.isStateAffected(CHAKRA_STATE)) {
            // Bond: Disciplina IV (todo acerto) e Disciplina III (critico).
            var hitGain = subject.tagValue('bondChakraOnHit');
            if (result.critical) hitGain += subject.tagValue('bondChakraOnCrit');
            if (hitGain) subject.addStateCounter(CHAKRA_STATE, hitGain);
        }
    }

    // Bond: Vazio Perfeito — Digimons parceiros (do Tamer que usou a skill)
    // que tem Chakra. Usado pra travar a skill sem contador e pra aplicar.
    function bondPerfectVoidPartners(tamer) {
        if (!tamer || !tamer.isActor || !tamer.isActor()) return [];
        var partners = [];
        $gameSystem.bondPairKeysForActor(tamer.actorId()).forEach(function (key) {
            if (key.role !== 'tamer') return;
            var digimonId = $gameSystem.bondActiveDigimonActorId(key.pairIndex);
            var digimon = digimonId ? $gameActors.actor(digimonId) : null;
            if (digimon && digimon.isStateAffected(CHAKRA_STATE)) partners.push(digimon);
        });
        return partners;
    }

    // Soma o Chakra dos parceiros, zera os contadores e aplica o state de
    // alcance (id no proprio tag da skill) nos dois lados. O Tamer ja recebeu
    // o state pelo efeito da skill; aqui so grava o bonus.
    function bondApplyPerfectVoid(tamer, stateId) {
        var partners = bondPerfectVoidPartners(tamer);
        var bonus = 0;
        partners.forEach(function (digimon) {
            bonus += bondChakraCount(digimon);
            digimon.setStateCounter(CHAKRA_STATE, 0);
        });
        tamer._bondVoidRange = bonus;
        partners.forEach(function (digimon) {
            digimon._bondVoidRange = bonus;
            // mesmo padrao do Pacto de Sangue: o Digimon nao e o alvo da acao.
            digimon.clearResult();
            digimon.addState(stateId);
            digimon.startDamagePopup();
        });
    }

    function bondInstallChakraHooks() {
        var _apply = Game_Action.prototype.apply;
        Game_Action.prototype.apply = function (target) {
            _apply.call(this, target);
            var subject = this.subject();
            bondChakraAfterApply(this, subject, target);
            var item = this.item();
            var voidStateId = item && item.meta ? Number(item.meta.bondPerfectVoid || 0) : 0;
            if (voidStateId && subject && target === subject && $gameSystem.isSRPGMode()) {
                bondApplyPerfectVoid(subject, voidStateId);
            }
        };

        // SRPG_RangeControl (carregado depois deste plugin) define
        // srpgRangePlus; so vale pra skills com <srpgVariableRange>.
        var _srpgRangePlus = Game_BattlerBase.prototype.srpgRangePlus;
        if (_srpgRangePlus) {
            Game_BattlerBase.prototype.srpgRangePlus = function () {
                var value = _srpgRangePlus.call(this);
                if (this._bondVoidRange && this.tagValue('bondVoidRange')) value += this._bondVoidRange;
                return value;
            };
        }
    }

    // Bond: Vazio Perfeito nao pode ser usado sem Chakra nenhum no parceiro.
    var _Game_BattlerBase_meetsSkillConditions_void = Game_BattlerBase.prototype.meetsSkillConditions;
    Game_BattlerBase.prototype.meetsSkillConditions = function (skill) {
        if (!_Game_BattlerBase_meetsSkillConditions_void.call(this, skill)) return false;
        if (skill.meta.bondPerfectVoid && $gameSystem.isSRPGMode()) {
            return bondPerfectVoidPartners(this).some(function (digimon) {
                return bondChakraCount(digimon) > 0;
            });
        }
        return true;
    };

    // Bond: Nao Vamos Nos Separar! — o Digimon esta adjacente ao Tamer de
    // algum bond ativo em que ele e o lado "digimon".
    function bondIsAdjacentToOwnTamer(actor) {
        var event = bondEventOfBattler(actor);
        if (!event) return false;
        return $gameSystem.bondPairKeysForActor(actor.actorId()).some(function (key) {
            if (key.role !== 'digimon' || !$gameSystem.isBondPairActive(key.pairIndex)) return false;
            var tamerEvent = bondEventOfBattler($gameActors.actor($gameSystem.bondPair(key.pairIndex).tamerId));
            return !!tamerEvent && $gameMap.distTo(event.posX(), event.posY(), tamerEvent.posX(), tamerEvent.posY()) === 1;
        });
    }

    //-------------------------------------------------------------------------
    // Bond Shimazu & Tsukaimon — "Por Amor, Ate o Fim!" (passiva 147): ao matar
    // com uma habilidade, a Post-Damage Eval soma a variavel 140, da +1 acao e
    // aplica o state 146 (Matar ou Matar!). O 146 marca o turno extra: sai no
    // fim do turno (CE 51) ou na Post-Damage Eval de um golpe que nao mata.
    //-------------------------------------------------------------------------

    var EXTRA_TURN_STATE = 146;

    // Quem comecou a acao atual ja no turno extra. Guardado no inicio do map
    // battle porque, numa habilidade em area, o primeiro alvo que nao morre
    // ja tira o 146 antes do dano nos outros. A previsao (apply = false) le o
    // state direto.
    function bondInExtraTurn(subject, apply) {
        if (!apply) return subject.isStateAffected(EXTRA_TURN_STATE);
        return !!$gameTemp && $gameTemp._bondExtraTurnUser === subject;
    }

    // Digimon = tem tipo (Vacina/Data/Virus); agentes nao tem.
    function bondIsDigimon(battler) {
        return !!battler && (battler.isStateAffected(BOND_TYPE_VACCINE) ||
            battler.isStateAffected(BOND_TYPE_DATA) || battler.isStateAffected(BOND_TYPE_VIRUS));
    }

    // Bond: Vinganca — o Tamer recupera MP cada vez que o Digimon parceiro
    // ganha um turno extra (inclusive em sequencia).
    function bondExtraTurnTamerMp(digimon) {
        $gameSystem.bondPairKeysForActor(digimon.actorId()).forEach(function (key) {
            if (key.role !== 'digimon' || !$gameSystem.isBondPairActive(key.pairIndex)) return;
            var tamer = $gameActors.actor($gameSystem.bondPair(key.pairIndex).tamerId);
            if (!tamer || !tamer.isAlive() || !tamer.tagValue) return;
            var rate = tamer.tagValue('bondExtraTurnTamerMpRate');
            var gain = rate ? Math.min(Math.round(tamer.mmp * rate / 100), tamer.mmp - tamer.mp) : 0;
            if (gain <= 0) return;
            // mesmo padrao do Pacto de Sangue: o Tamer nao e alvo da acao.
            tamer.clearResult();
            tamer.gainMp(gain);
            tamer.startDamagePopup();
        });
    }

    var _Game_Battler_addState_extraTurn = Game_Battler.prototype.addState;
    Game_Battler.prototype.addState = function (stateId) {
        _Game_Battler_addState_extraTurn.call(this, stateId);
        if (stateId === EXTRA_TURN_STATE && $gameSystem.isSRPGMode() && this.isActor() &&
                this.isStateAffected(EXTRA_TURN_STATE)) {
            bondExtraTurnTamerMp(this);
        }
    };

    // Habilidade que um ator esta usando agora: { user, item, mp, rolled }.
    // mp = o que saiu de verdade (0 se a acao foi gratis). Medido no useItem e
    // nao no paySkillCost porque o SRPG_ForceAction (carregado depois)
    // substitui o paySkillCost. Numa area, so o primeiro alvo paga: os outros
    // usam uma copia do item sem custo (srpgDataClass) e mantem o registro.
    // Inimigos nao entram: um contra-ataque no meio nao apaga o registro.
    var _Game_Battler_useItem_bond = Game_Battler.prototype.useItem;
    Game_Battler.prototype.useItem = function (item) {
        var track = $gameSystem.isSRPGMode() && this.isActor() && item && !item.srpgDataClass && $gameTemp.shouldPayCost();
        var mpBefore = this.mp;
        var cost = track && DataManager.isSkill(item) ? this.skillMpCost(item) : 0;
        _Game_Battler_useItem_bond.call(this, item);
        if (!track) return;
        $gameTemp._bondActionUse = {
            user: this,
            item: item,
            mp: Math.max(0, Math.min(cost, mpBefore - this.mp)),
            rolled: false
        };
    };

    var _Scene_Map_srpgAfterAction_bond = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        _Scene_Map_srpgAfterAction_bond.call(this);
        // Acao repetida por alvo (areaTargets) ainda nao acabou.
        if ($gameTemp.shouldPayCost()) $gameTemp._bondActionUse = null;
    };

    // Bond: Bencao Divina — chance de recuperar o MP gasto no ataque que matou
    // um inimigo. Um sorteio por ataque, mesmo matando varios em area. O popup
    // sai no srpgShowResults que o SRPG_core chama logo depois do golpe.
    var _Game_Action_apply_killMp = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        var wasAlive = !!target && target.isAlive();
        _Game_Action_apply_killMp.call(this, target);
        var use = $gameTemp._bondActionUse;
        var subject = this.subject();
        if (!use || use.rolled || use.mp <= 0 || use.user !== subject || !subject.tagValue) return;
        if (!wasAlive || !target.isEnemy() || !target.isDead() || !subject.isAlive()) return;
        use.rolled = true;
        if (Math.random() * 100 < subject.tagValue('bondKillMpRefundChance')) subject.gainMp(use.mp);
    };

    //-------------------------------------------------------------------------
    // Bond Shimazu & Plotmon
    //-------------------------------------------------------------------------

    // Bond: Bencao — +X% de EXP na acao em que o ator usou uma habilidade que
    // nao da dano (tipo de dano nenhum, cura de HP ou cura de MP). Entra na
    // taxa final de EXP para a janela de resultado mostrar o mesmo valor que o
    // ator recebe.
    var BOND_DAMAGE_TYPES = [1, 2, 5, 6]; // dano em HP/MP, drenar HP/MP
    var _Game_Actor_finalExpRate_bond = Game_Actor.prototype.finalExpRate;
    Game_Actor.prototype.finalExpRate = function () {
        var rate = _Game_Actor_finalExpRate_bond.call(this);
        var use = $gameTemp && $gameTemp._bondActionUse;
        if (!use || use.user !== this || !this.tagValue || !$gameSystem.isSRPGMode()) return rate;
        if (!DataManager.isSkill(use.item) || BOND_DAMAGE_TYPES.indexOf(use.item.damage.type) >= 0) return rate;
        return rate * (1 + this.tagValue('bondExpRateNonDamage') / 100);
    };

    // Bond: Aureola — slot extra de Chapeu (etype 6) para o Tamer. Ao
    // contrario dos outros bonus, o slot existe sempre depois da escolha (o
    // jogador equipa fora da batalha); so o EFEITO do item nele segue a regra
    // do par: em batalha SRPG com o par inativo, equips() devolve o slot
    // vazio, e todo plugin que le efeitos de equipamento deixa de ve-lo.
    // Menus e troca de equipamento sempre veem o item de verdade.
    var BOND_EXTRA_SLOT_ETYPE = 6;
    var _bondExtraSlotCache = { frame: -1, data: {} };
    var _bondRawEquipsDepth = 0;
    var _bondExtraSlotBusy = false;

    // Pares (como Tamer) cujos nos escolhidos dao <bondExtraHeadSlot>, um
    // slot por no. Nao depende do par estar ativo.
    function bondExtraSlotPairs(actor) {
        if (!$gameSystem || !$gameSystem._bondProgress) return [];
        if (_bondExtraSlotCache.frame !== Graphics.frameCount) _bondExtraSlotCache = { frame: Graphics.frameCount, data: {} };
        var cached = _bondExtraSlotCache.data[actor.actorId()];
        if (cached) return cached;
        var pairs = [];
        $gameSystem.bondPairKeysForActor(actor.actorId()).forEach(function (key) {
            if (key.role !== 'tamer') return;
            var level = $gameSystem.bondLevel(key.pairIndex);
            for (var lv = 1; lv <= level; lv++) {
                var node = $gameSystem.bondChosenNode(key.pairIndex, lv);
                if (!node || !node.stateId || (node.applyTo !== 'tamer' && node.applyTo !== 'both')) continue;
                var state = $dataStates[node.stateId];
                if (state && state.meta.bondExtraHeadSlot) pairs.push(key.pairIndex);
            }
        });
        _bondExtraSlotCache.data[actor.actorId()] = pairs;
        return pairs;
    }

    function bondRawEquips() {
        return _bondRawEquipsDepth > 0 || !$gameSystem.isSRPGMode() || SceneManager._scene instanceof Scene_MenuBase;
    }

    function bondWithRawEquips(name) {
        var original = Game_Actor.prototype[name];
        Game_Actor.prototype[name] = function () {
            _bondRawEquipsDepth++;
            try {
                return original.apply(this, arguments);
            } finally {
                _bondRawEquipsDepth--;
            }
        };
    }
    ['changeEquip', 'discardEquip', 'releaseUnequippableItems'].forEach(bondWithRawEquips);

    var _Game_Actor_equipSlots = Game_Actor.prototype.equipSlots;
    Game_Actor.prototype.equipSlots = function () {
        var slots = _Game_Actor_equipSlots.call(this).slice();
        bondExtraSlotPairs(this).forEach(function () {
            slots.push(BOND_EXTRA_SLOT_ETYPE);
        });
        return slots;
    };

    var _Game_Actor_equips = Game_Actor.prototype.equips;
    Game_Actor.prototype.equips = function () {
        var pairs = bondExtraSlotPairs(this);
        if (pairs.length === 0) return _Game_Actor_equips.call(this);
        // Slots da classe (YEP_EquipCore): equipSlots() passa por traits(),
        // que chama equips() de novo.
        var base = this.currentClass().equipSlots.length;
        for (var i = 0; i < pairs.length; i++) {
            if (!this._equips[base + i]) this._equips[base + i] = new Game_Item();
        }
        var equips = _Game_Actor_equips.call(this);
        // isBondPairActive -> isAlive -> estados passivos (YEP_AutoPassiveStates)
        // -> equips() de novo: dentro da checagem o slot fica como esta.
        if (bondRawEquips() || _bondExtraSlotBusy) return equips;
        _bondExtraSlotBusy = true;
        try {
            pairs.forEach(function (pairIndex, index) {
                if (!bondExtraSlotPairActive(pairIndex)) equips[base + index] = null;
            });
        } finally {
            _bondExtraSlotBusy = false;
        }
        return equips;
    };

    // equips() roda o tempo todo; o estado do par e guardado por quadro.
    function bondExtraSlotPairActive(pairIndex) {
        var key = 'active' + pairIndex;
        if (_bondExtraSlotCache.frame !== Graphics.frameCount) _bondExtraSlotCache = { frame: Graphics.frameCount, data: {} };
        if (_bondExtraSlotCache.data[key] === undefined) _bondExtraSlotCache.data[key] = $gameSystem.isBondPairActive(pairIndex);
        return _bondExtraSlotCache.data[key];
    }

    // Bond: Aura Sagrada — agentes adjacentes ao Tamer com o tag (e o proprio
    // Tamer) pagam menos MP. Entra na Taxa de Custo de MP (sparam 4).
    var _Game_BattlerBase_sparam_aura = Game_BattlerBase.prototype.sparam;
    Game_BattlerBase.prototype.sparam = function (sparamId) {
        var value = _Game_BattlerBase_sparam_aura.call(this, sparamId);
        if (sparamId === 4 && this.isActor && this.isActor() && this.actor().meta.agente && $gameSystem.isSRPGMode()) {
            var aura = bondAdjacentAuraValue(this, 'bondAgentMpCostAura') + this.tagValue('bondAgentMpCostAura');
            if (aura) value *= Math.max(0, 1 - aura / 100);
        }
        return value;
    };

    var _Scene_Boot_start = Scene_Boot.prototype.start;
    Scene_Boot.prototype.start = function () {
        if (!_bondMotivadoHooksInstalled) {
            bondInstallMotivadoHooks();
            bondInstallChakraHooks();
            bondInstallSkillRangeHook();
            _bondMotivadoHooksInstalled = true;
        }
        _Scene_Boot_start.call(this);
    };

    // Bond: Acumulo III — contadores extras no inicio da batalha. Aplicado no
    // primeiro srpgStartActorTurn (turno 1), que vem DEPOIS da fase de
    // preparo do SRPG_BattlePrepare — so ai os implantados estao definidos.
    var _Game_System_startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        this._bondMotivadoStartDone = false;
        $gameTemp._bondExtraTurnUser = null;
        $gameTemp._bondActionUse = null;
        _Game_System_startSRPG.call(this);
    };

    var _Game_System_srpgStartActorTurn = Game_System.prototype.srpgStartActorTurn;
    Game_System.prototype.srpgStartActorTurn = function () {
        _Game_System_srpgStartActorTurn.call(this);
        if (this._bondMotivadoStartDone || $gameVariables.value(_srpgTurnVarId) > 1) return;
        this._bondMotivadoStartDone = true;
        this.srpgAllActors().forEach(function (eventId) {
            var battlerArray = this.EventToUnit(eventId);
            if (!battlerArray || battlerArray[0] !== 'actor' || !battlerArray[1] || !battlerArray[1].isAlive()) return;
            var actor = battlerArray[1];
            var bonus = actor.tagValue ? actor.tagValue('bondMotivadoStart') : 0;
            if (bonus && actor.isStateAffected(MOTIVADO_STATE)) actor.addStateCounter(MOTIVADO_STATE, bonus);
        }, this);
    };

    //-------------------------------------------------------------------------
    // Bond: Minha Mestre — quando um inimigo ataca o Tamer, o Digimon parceiro
    // ativo com o tag bondMasterCounter (passiva, skill 432) entra na fila do
    // map battle como um contra-ataque extra contra o agressor, com as mesmas
    // regras de um contra-ataque normal (addTargetCounterAttack do
    // SRPG_AoEAnimation): skill de contra-ataque dele, alcance e chance CNT.
    // Entra no fim da fila (depois do ataque, do contra-ataque do proprio
    // Tamer e dos ataques de agilidade).
    //-------------------------------------------------------------------------

    function bondActorEvent(actor) {
        var eventId = $gameSystem.ActorToEvent(actor.actorId());
        return eventId ? $gameMap.event(eventId) : null;
    }

    // O Digimon nao esta na lista de envolvidos que o SRPG_AoEAnimation limpa
    // em srpgBattlerDeadAfterBattle, entao a limpeza dele e feita aqui.
    function bondResetReactor(battler) {
        battler.clearAoEDistance();
        battler.setActionTiming(-1);
        battler.removeCurrentAction();
    }

    var _Scene_Map_processMapBattle = Scene_Map.prototype.processMapBattle;
    if (_Scene_Map_processMapBattle) {
        Scene_Map.prototype.processMapBattle = function (userArray, targetArray) {
            // Acoes seguintes da fila de area do SRPG_AoE (sem pagar custo)
            // mantem o valor da primeira.
            if ($gameTemp.shouldPayCost() !== false) {
                var user = userArray[1];
                $gameTemp._bondExtraTurnUser = user && user.isStateAffected(EXTRA_TURN_STATE) ? user : null;
            }
            _Scene_Map_processMapBattle.call(this, userArray, targetArray);
            this.bondQueueMasterCounters(userArray);
        };
    }

    Scene_Map.prototype.bondQueueMasterCounters = function (userArray) {
        this._bondMasterCounterUnits = [];
        var user = userArray[1];
        var action = user && user.action(0);
        var userEvent = $gameTemp.activeEvent();
        if (userArray[0] !== 'enemy' || !action || !action.item() || !action.isForOpponent() ||
                action.item().meta.srpgUncounterable || !userEvent) return;
        var targets = [$gameTemp.targetEvent()].concat($gameTemp.getAreaEvents()).map(function (event) {
            var battlerArray = event && $gameSystem.EventToUnit(event.eventId());
            return battlerArray ? battlerArray[1] : null;
        });
        targets.forEach(function (target) {
            if (!target || !target.isActor || !target.isActor()) return;
            $gameSystem.bondPairKeysForActor(target.actorId()).forEach(function (key) {
                if (key.role !== 'tamer') return;
                var digimonId = $gameSystem.bondActiveDigimonActorId(key.pairIndex);
                if (!digimonId) return;
                var digimon = $gameActors.actor(digimonId);
                if (!digimon.tagValue('bondMasterCounter') || !digimon.canMove()) return;
                // Se o Digimon tambem foi alvo, ele ja contra-ataca normalmente.
                if (targets.indexOf(digimon) >= 0 || this._bondMasterCounterUnits.indexOf(digimon) >= 0) return;
                var digimonEvent = bondActorEvent(digimon);
                if (!digimonEvent) return;
                digimon.setActionTiming(1);
                digimon.srpgMakeNewActions();
                var reaction = digimon.action(0);
                reaction.setSubject(digimon);
                reaction.setAttack();
                digimon.setAoEDistance($gameSystem.unitDistance(userEvent, digimonEvent));
                if (!digimon.canUse(reaction.item())) {
                    bondResetReactor(digimon);
                    return;
                }
                this.pushSrpgBattler('actor', digimon);
                this.srpgAddMapSkill(reaction, digimon, user);
                this._bondMasterCounterUnits.push(digimon);
            }, this);
        }, this);
    };

    var _Scene_Map_srpgBattlerDeadAfterBattle = Scene_Map.prototype.srpgBattlerDeadAfterBattle;
    Scene_Map.prototype.srpgBattlerDeadAfterBattle = function () {
        _Scene_Map_srpgBattlerDeadAfterBattle.call(this);
        (this._bondMasterCounterUnits || []).forEach(bondResetReactor);
        this._bondMasterCounterUnits = [];
    };

    //-------------------------------------------------------------------------
    // Visual "Digivice" (ciano, dourado no nivel maximo) — mesma linguagem do DT_UpdateSystem.js:
    // janelas transparentes com paineis arredondados desenhados no contents.
    // Os helpers do Update ficam presos na IIFE dele, por isso a copia aqui.
    //-------------------------------------------------------------------------

    var BOND_ACCENT = '#4fd8ff';
    var BOND_ACCENT_SOFT = 'rgba(79, 216, 255, 0.35)';
    var BOND_GOLD = '#ffc440';
    var BOND_GOLD_TEXT = '#ffd77a';
    var BOND_PANEL_BG = 'rgba(8, 16, 34, 0.88)';
    var BOND_CARD_BG = 'rgba(12, 22, 44, 0.92)';
    var BOND_MUTED = '#9fb3c8';
    var BOND_DARK_TEXT = '#08111f';
    var HEART_ICON_INDEX = 84;

    function bondRoundRectPath(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function bondFillRoundRect(bitmap, x, y, w, h, r, fill, stroke, lineWidth) {
        var ctx = bitmap._context;
        ctx.save();
        bondRoundRectPath(ctx, x, y, w, h, r);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth || 2;
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
    }

    function bondDrawIconScaled(bitmap, iconIndex, x, y, size) {
        var iconSet = ImageManager.loadSystem('IconSet');
        var pw = Window_Base._iconWidth;
        var ph = Window_Base._iconHeight;
        var sx = iconIndex % 16 * pw;
        var sy = Math.floor(iconIndex / 16) * ph;
        bitmap.blt(iconSet, sx, sy, pw, ph, x, y, size, size);
    }

    // drawActorFace recorta um pedaco de tamanho fixo (144x144) do centro do
    // rosto sem reescalar. Aqui a face inteira e esticada/encolhida pro
    // tamanho de destino, dentro de uma moldura arredondada.
    function bondDrawFaceFramed(bitmap, actor, x, y, size, stroke) {
        bondFillRoundRect(bitmap, x - 3, y - 3, size + 6, size + 6, 12, 'rgba(79, 216, 255, 0.12)', stroke, 2);
        if (!actor) return;
        var face = ImageManager.loadFace(actor.faceName());
        var fw = Window_Base._faceWidth;
        var fh = Window_Base._faceHeight;
        var fi = actor.faceIndex();
        bitmap.blt(face, fi % 4 * fw, Math.floor(fi / 4) * fh, fw, fh, x, y, size, size);
    }

    // Barra arredondada com gradiente azul/ciano (dourado no nivel maximo).
    function bondDrawBar(bitmap, x, y, w, h, rate, gold) {
        bondFillRoundRect(bitmap, x, y, w, h, h / 2, 'rgba(255, 255, 255, 0.12)', null);
        if (rate <= 0) return;
        var fillW = Math.max(h, Math.floor(w * Math.min(1, rate)));
        var ctx = bitmap._context;
        ctx.save();
        bondRoundRectPath(ctx, x, y, fillW, h, h / 2);
        var grad = ctx.createLinearGradient(x, 0, x + fillW, 0);
        grad.addColorStop(0, gold ? '#ff9f1a' : '#2a7fff');
        grad.addColorStop(1, gold ? '#ffd24a' : BOND_ACCENT);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Selo arredondado com texto centralizado. alignRight: x e a borda
    // direita do selo. Retorna a largura usada.
    function bondDrawPill(bitmap, text, x, y, h, fill, stroke, color, fontSize, alignRight) {
        bitmap.fontSize = fontSize;
        var w = bitmap.measureTextWidth(text) + 20;
        var px = alignRight ? x - w : x;
        bondFillRoundRect(bitmap, px, y, w, h, h / 2, fill, stroke, 1.5);
        bitmap.textColor = color;
        bitmap.drawText(text, px, y, w, h, 'center');
        return w;
    }

    // Selo DIGIMON / HUMANO / AMBOS (substitui a antiga legenda de icones).
    var BOND_APPLY_TO_STYLES = {
        digimon: { label: 'DIGIMON', fill: 'rgba(79, 216, 255, 0.16)', stroke: BOND_ACCENT, color: '#b8eeff' },
        tamer: { label: 'HUMANO', fill: 'rgba(255, 196, 64, 0.16)', stroke: BOND_GOLD, color: BOND_GOLD_TEXT },
        both: { label: 'AMBOS', fill: 'rgba(180, 140, 255, 0.16)', stroke: '#b48cff', color: '#d8c8ff' }
    };

    function bondDrawApplyToPill(bitmap, node, rightX, y) {
        if (!node) return 0;
        var style = BOND_APPLY_TO_STYLES[node.applyTo] || BOND_APPLY_TO_STYLES.both;
        return bondDrawPill(bitmap, style.label, rightX, y, 22, style.fill, style.stroke, style.color, 13, true);
    }

    function bondCreateIconSprite(iconIndex) {
        var sprite = new Sprite(ImageManager.loadSystem('IconSet'));
        var pw = Window_Base._iconWidth;
        var ph = Window_Base._iconHeight;
        sprite.setFrame(iconIndex % 16 * pw, Math.floor(iconIndex / 16) * ph, pw, ph);
        sprite.anchor.x = 0.5;
        sprite.anchor.y = 0.5;
        return sprite;
    }

    //-------------------------------------------------------------------------
    // Window_BondPanel — base transparente com fundo desenhado a mao
    //-------------------------------------------------------------------------

    function Window_BondPanel() {
        this.initialize.apply(this, arguments);
    }

    Window_BondPanel.prototype = Object.create(Window_Base.prototype);
    Window_BondPanel.prototype.constructor = Window_BondPanel;

    Window_BondPanel.prototype.initialize = function (x, y, width, height) {
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.opacity = 0;
    };

    Window_BondPanel.prototype.standardPadding = function () {
        return 8;
    };

    Window_BondPanel.prototype.drawPanel = function (fill, stroke) {
        var c = this.contents;
        bondFillRoundRect(c, 1, 1, c.width - 2, c.height - 2, 14, fill, stroke, 2);
    };

    //-------------------------------------------------------------------------
    // Window_VictoryBond — passo extra da Victory Phase (SRPG_VictoryBattle.js)
    // com os retratos do Tamer e do Digimon, coracao entre eles e barra de
    // progresso. Um gain por vez (fila), igual ao passo de Level Up.
    // Painel unico centralizado, com o selo "VINCULO" dentro dele.
    //-------------------------------------------------------------------------

    var BOND_VICTORY_WIDTH = 520;
    var BOND_VICTORY_HEIGHT = 238;
    var BOND_VICTORY_FACE = 72;
    var BOND_VICTORY_FACE_GAP = 40;
    var BOND_VICTORY_FACE_Y = 64;
    var BOND_VICTORY_BAR_Y = 148;
    var BOND_VICTORY_MESSAGE_Y = 190;
    var BOND_VICTORY_BOOST_ROW = 30;

    function bondPlaySe(name) {
        if (!name) return;
        AudioManager.playSe({ name: name, volume: 90, pitch: 100, pan: 0 });
    }

    function bondGainActors(gain) {
        return [
            $gameActors.actor(gain.pair.tamerId),
            $gameActors.actor($gameSystem.bondCurrentDigimonId(gain.pairIndex))
        ];
    }

    function Window_VictoryBond(gain) {
        this.initialize(gain);
    }

    Window_VictoryBond.prototype = Object.create(Window_BondPanel.prototype);
    Window_VictoryBond.prototype.constructor = Window_VictoryBond;

    Window_VictoryBond.prototype.initialize = function (gain) {
        var wx = Math.floor((Graphics.boxWidth - BOND_VICTORY_WIDTH) / 2);
        var wy = Math.floor((Graphics.boxHeight - BOND_VICTORY_HEIGHT) / 2);
        Window_BondPanel.prototype.initialize.call(this, wx, wy, BOND_VICTORY_WIDTH, BOND_VICTORY_HEIGHT);
        // O painel e desenhado no contents: em vez da animacao de openness
        // (que so escala a moldura), a janela entra/sai com fade proprio.
        this._baseY = wy;
        this.openness = 255;
        this.alpha = 0;
        this.visible = false;
        this._fadeDir = 0;
        this.createFlashSprite();
        this.createHeartSprite();
        this.setGain(gain);
    };

    Window_VictoryBond.prototype.open = function () {
        this._fadeDir = 1;
        this.visible = true;
    };

    Window_VictoryBond.prototype.close = function () {
        this._fadeDir = -1;
    };

    // Brilho ciano rapido sobre o painel quando o vinculo sobe de nivel.
    Window_VictoryBond.prototype.createFlashSprite = function () {
        this._flashSprite = new Sprite();
        this._flashSprite.opacity = 0;
        this.drawFlashBitmap();
        this.addChild(this._flashSprite);
    };

    Window_VictoryBond.prototype.drawFlashBitmap = function () {
        var bitmap = new Bitmap(this.width, this.height);
        var p = this.padding;
        bondFillRoundRect(bitmap, p + 1, p + 1, this.width - p * 2 - 2, this.height - p * 2 - 2, 14,
            'rgba(140, 230, 255, 0.55)', null);
        this._flashSprite.bitmap = bitmap;
    };

    // Com bonus de ganho (<bondGainRate>) o painel ganha uma linha para o
    // selo, entre a barra e a mensagem de nivel.
    Window_VictoryBond.prototype.boostRowHeight = function (gain) {
        return gain && gain.boostRate > 1 ? BOND_VICTORY_BOOST_ROW : 0;
    };

    Window_VictoryBond.prototype.fitHeightToGain = function (gain) {
        var height = BOND_VICTORY_HEIGHT + this.boostRowHeight(gain);
        if (height === this.height) return;
        this._baseY = Math.floor((Graphics.boxHeight - height) / 2);
        this.move(this.x, this._baseY + Math.round((1 - this.alpha) * 16), this.width, height);
        this.createContents();
        this.drawFlashBitmap();
    };

    // Coracao como sprite filho (e nao drawIcon) para poder pulsar sem
    // redesenhar o conteudo inteiro a cada frame.
    Window_VictoryBond.prototype.createHeartSprite = function () {
        var sprite = bondCreateIconSprite(HEART_ICON_INDEX);
        sprite.x = this.padding + this.contentsWidth() / 2;
        sprite.y = this.padding + BOND_VICTORY_FACE_Y + BOND_VICTORY_FACE / 2;
        sprite.visible = false;
        this._heartSprite = sprite;
        this._heartBump = 0;
        this.addChild(sprite);
    };

    Window_VictoryBond.prototype.setGain = function (gain) {
        this._gain = gain;
        this.fitHeightToGain(gain);
        // _tick comeca do zero a cada novo gain: a barra sempre anima de
        // "antes" pra "depois", igual ao Window_VictoryExp do SRPG_VictoryBattle.js.
        this._tick = 0;
        this._levelUpSePlayed = false;
        this.refresh();
        this.refreshWhenFacesLoad();
    };

    // As faces podem nao estar no cache na tela de vitoria; no nivel maximo
    // a barra nao anima (nenhum tick redesenha), entao redesenha ao carregar.
    Window_VictoryBond.prototype.refreshWhenFacesLoad = function () {
        if (!this._gain) return;
        var self = this;
        bondGainActors(this._gain).forEach(function (actor) {
            if (!actor) return;
            var bitmap = ImageManager.loadFace(actor.faceName());
            if (!bitmap.isReady()) bitmap.addLoadListener(function () { self.refresh(); });
        });
    };

    Window_VictoryBond.prototype.isReady = function () {
        return this._tick >= _bondGaugeTicks;
    };

    // Mesmo padrao de Window_VictoryExp.prototype.update/updateTicks: avanca
    // 1 tick a cada 4 frames; segurar OK/toque pula direto pro final. So
    // anima depois que o fade de entrada terminou.
    Window_VictoryBond.prototype.update = function () {
        Window_BondPanel.prototype.update.call(this);
        this.updateFade();
        if (this.isOpen() && this.alpha >= 1) this.updateTicks();
        this.updateHeart();
        if (this._flashSprite.opacity > 0) this._flashSprite.opacity -= 8;
    };

    Window_VictoryBond.prototype.updateFade = function () {
        if (this._fadeDir === 0) return;
        this.alpha = (this.alpha + this._fadeDir * 0.12).clamp(0, 1);
        this.y = this._baseY + Math.round((1 - this.alpha) * 16);
        if (this._fadeDir > 0 && this.alpha >= 1) this._fadeDir = 0;
        if (this._fadeDir < 0 && this.alpha <= 0) {
            // Invisivel de verdade: senao a WindowLayer ainda recorta o
            // retangulo da janela por cima das que estao atras.
            this._fadeDir = 0;
            this.visible = false;
        }
    };

    Window_VictoryBond.prototype.updateTicks = function () {
        if (this.isReady()) return;
        if (Graphics.frameCount % 4 !== 0) return;
        var gain = this._gain;
        if (this._tick === 0 && gain && (gain.rateBefore !== gain.rateAfter || gain.leveledUp)) {
            bondPlaySe(_bondFillSe);
        }
        if (Input.isPressed('ok') || TouchInput.isPressed()) {
            this._tick = _bondGaugeTicks;
        } else {
            this._tick += 1;
        }
        if (this.isReady() && gain && gain.leveledUp && !this._levelUpSePlayed) {
            this._levelUpSePlayed = true;
            this._heartBump = 0.8;
            this._flashSprite.opacity = 200;
            bondPlaySe(_bondLevelUpSe);
        }
        this.refresh();
    };

    // Pulso suave continuo + "pulo" maior que decai ao subir de nivel.
    Window_VictoryBond.prototype.updateHeart = function () {
        var sprite = this._heartSprite;
        if (!sprite) return;
        sprite.visible = !!this._gain;
        this._heartBump *= 0.9;
        if (this._heartBump < 0.01) this._heartBump = 0;
        var scale = 1.2 + 0.1 * Math.sin(Graphics.frameCount * 0.12) + this._heartBump;
        sprite.scale.x = scale;
        sprite.scale.y = scale;
    };

    Window_VictoryBond.prototype.isGoldGauge = function () {
        var gain = this._gain;
        return gain.levelBefore >= _maxLevel || (gain.leveledUp && this.isReady());
    };

    // Taxa de enchimento da barra no tick atual, interpolando entre o
    // estado anterior e o posterior ao ganho deste bond especifico.
    Window_VictoryBond.prototype.currentRate = function () {
        var gain = this._gain;
        if (!gain) return 0;
        if (gain.rateBefore === gain.rateAfter) return gain.rateAfter;
        var t = gain.rateBefore + (gain.rateAfter - gain.rateBefore) * (this._tick / _bondGaugeTicks);
        return t.clamp(0, 1);
    };

    Window_VictoryBond.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        var gain = this._gain;
        if (!gain) return;
        var actors = bondGainActors(gain);
        var cw = c.width;
        var cx = cw / 2;
        var gold = this.isGoldGauge();
        var accent = gold ? BOND_GOLD : BOND_ACCENT;
        this.drawPanel(BOND_PANEL_BG, accent);

        c.fontSize = 14;
        c.textColor = accent;
        c.drawText('VÍNCULO', 0, 8, cw, 20, 'center');
        c.fontSize = 26;
        c.textColor = '#ffffff';
        c.drawText(gain.pair.name, 16, 26, cw - 32, 34, 'center');

        // O coracao entre os dois e o _heartSprite (ver createHeartSprite).
        var fs = BOND_VICTORY_FACE;
        bondDrawFaceFramed(c, actors[0], cx - fs - BOND_VICTORY_FACE_GAP, BOND_VICTORY_FACE_Y, fs, BOND_ACCENT_SOFT);
        bondDrawFaceFramed(c, actors[1], cx + BOND_VICTORY_FACE_GAP, BOND_VICTORY_FACE_Y, fs, BOND_ACCENT_SOFT);

        var rate = this.currentRate();
        var isMax = gain.levelBefore >= _maxLevel;
        // So mostra o nivel novo depois que a barra de fato terminou de
        // encher — antes disso ainda esta "no" nivel anterior visualmente.
        var displayLevel = (gain.leveledUp && this.isReady()) ? gain.newLevel : gain.levelBefore;
        var barX = 40;
        var barW = cw - 80;
        bondDrawBar(c, barX, BOND_VICTORY_BAR_Y, barW, 12, rate, gold);
        bondDrawPill(c, 'Nv. ' + displayLevel + ' / ' + _maxLevel, barX, BOND_VICTORY_BAR_Y + 18, 22,
            accent, null, BOND_DARK_TEXT, 14, false);
        if (gain.needed > 0 && !isMax) {
            c.fontSize = 15;
            c.textColor = BOND_MUTED;
            c.drawText(Math.round(rate * gain.needed) + ' / ' + gain.needed + ' batalhas',
                barX, BOND_VICTORY_BAR_Y + 18, barW, 22, 'right');
        }
        if (gain.boostRate > 1) this.drawBoostPill(cx, BOND_VICTORY_MESSAGE_Y + 2);

        var message = '';
        if (gain.leveledUp && this.isReady()) {
            message = 'VÍNCULO SUBIU PARA O NÍVEL ' + gain.newLevel + '!';
        } else if (isMax) {
            message = 'NÍVEL MÁXIMO!';
        } else if (gain.lockText && gain.rateAfter >= 1 && this.isReady()) {
            // Barra cheia, mas o proximo nivel espera o capitulo.
            message = 'NÍVEL ' + (gain.levelBefore + 1) + ' LIBERA NO ' + gain.lockText.toUpperCase();
        }
        if (message) {
            c.fontSize = 20;
            c.textColor = BOND_GOLD_TEXT;
            c.drawText(message, 0, BOND_VICTORY_MESSAGE_Y + this.boostRowHeight(gain), cw, 28, 'center');
        }
        this.resetFontSettings();
    };

    // Selo "icone + NOME ×N" centralizado entre o nivel e o contador de
    // batalhas, quando um Digicore (<bondGainRate>) multiplicou o ganho.
    Window_VictoryBond.prototype.drawBoostPill = function (cx, y) {
        var c = this.contents;
        var gain = this._gain;
        var h = 22;
        var iconSize = 16;
        var text = (gain.boostName || 'BÔNUS').toUpperCase() + ' ×' + gain.boostRate;
        c.fontSize = 13;
        var textW = c.measureTextWidth(text);
        var iconW = gain.boostIcon ? iconSize + 4 : 0;
        // Folga extra: a fonte pixel desenha um pouco alem do measureTextWidth.
        var w = textW + iconW + 28;
        var x = Math.round(cx - w / 2);
        bondFillRoundRect(c, x, y, w, h, h / 2, 'rgba(180, 140, 255, 0.18)', '#b48cff', 1.5);
        if (gain.boostIcon) bondDrawIconScaled(c, gain.boostIcon, x + 10, y + (h - iconSize) / 2, iconSize);
        c.textColor = '#d8c8ff';
        c.drawText(text, x + 10 + iconW, y, textW + 8, h, 'left');
    };

    //-------------------------------------------------------------------------
    // Integracao com a Victory Phase (SRPG_VictoryBattle.js): acrescenta um
    // passo 'BOND' ao final da fila de steps (depois de EXP/DROPS/LEVEL),
    // reaproveitando o mesmo padrao de fila do passo LEVEL (um gain por vez,
    // OK avanca pro proximo). So existe se SRPG_VictoryBattle.js estiver
    // carregado (precisa vir DEPOIS dele na lista de plugins).
    //-------------------------------------------------------------------------

    if (typeof Scene_VictoryBattle !== 'undefined') {
        var _Scene_VictoryBattle_createVictorySteps = Scene_VictoryBattle.prototype.createVictorySteps;
        Scene_VictoryBattle.prototype.createVictorySteps = function () {
            var steps = _Scene_VictoryBattle_createVictorySteps.call(this);
            if ($gameSystem._pendingBondGains && $gameSystem._pendingBondGains.length > 0) steps.push('BOND');
            return steps;
        };

        var _Scene_VictoryBattle_updateVictorySteps = Scene_VictoryBattle.prototype.updateVictorySteps;
        Scene_VictoryBattle.prototype.updateVictorySteps = function () {
            _Scene_VictoryBattle_updateVictorySteps.call(this);
            if (this.isVictoryStep('BOND')) this.updateVictoryBond();
        };

        Scene_VictoryBattle.prototype.updateVictoryBond = function () {
            if (!this._victoryBondWindow) {
                this.createVictoryBond();
            } else if (this._victoryBondWindow.isReady() && this.victoryTriggerContinue()) {
                this.continueVictoryBond();
            }
        };

        // Mesmo padrao de createVictoryLevelUp: a primeira exibicao nao toca
        // som (só ao avançar/finalizar, igual aos outros steps de vitoria).
        Scene_VictoryBattle.prototype.createVictoryBond = function () {
            if ($gameSystem._pendingBondGains && $gameSystem._pendingBondGains.length > 0) {
                this.setupNextBondGain();
            } else {
                this.processNextVictoryStep();
            }
        };

        Scene_VictoryBattle.prototype.continueVictoryBond = function () {
            if ($gameSystem._pendingBondGains && $gameSystem._pendingBondGains.length > 0) {
                SoundManager.playOk();
                this.setupNextBondGain();
            } else {
                this.finishVictoryBond();
            }
        };

        Scene_VictoryBattle.prototype.setupNextBondGain = function () {
            var gain = $gameSystem._pendingBondGains.shift();
            if (!this._victoryBondWindow) {
                // Esconde o "Resultado da Batalha": o painel de Vinculo tem
                // titulo proprio (selo "VINCULO" dentro dele).
                if (this._victorybattle) this._victorybattle.close();
                this._victoryBondWindow = new Window_VictoryBond(gain);
                this.addWindow(this._victoryBondWindow);
                this._victoryBondWindow.open();
            } else {
                this._victoryBondWindow.setGain(gain);
            }
        };

        Scene_VictoryBattle.prototype.finishVictoryBond = function () {
            SoundManager.playOk();
            if (this._victoryBondWindow) this._victoryBondWindow.close();
            $gameSystem._pendingBondGains = null;
            this.processNextVictoryStep();
        };
    }

    //-------------------------------------------------------------------------
    // Window_BondHeader — retratos do Tamer e do Digimon com o coracao
    // pulsando entre eles, nome do par, um coracao por nivel e a barra de
    // progresso do nivel atual.
    //-------------------------------------------------------------------------

    var BOND_HEART_FULL_ICON = 2624;
    var BOND_HEART_EMPTY_ICON = 2626;
    var BOND_HEART_SIZE = 24;
    var BOND_HEART_PITCH = 26;
    var BOND_HEADER_FACE = 106;
    var BOND_HEADER_FACE_GAP = 40;
    var BOND_HEADER_TEXT_X = 292;

    function Window_BondHeader() {
        this.initialize.apply(this, arguments);
    }

    Window_BondHeader.prototype = Object.create(Window_BondPanel.prototype);
    Window_BondHeader.prototype.constructor = Window_BondHeader;

    Window_BondHeader.prototype.initialize = function (x, y, width, height, pairIndex) {
        Window_BondPanel.prototype.initialize.call(this, x, y, width, height);
        this._pairIndex = pairIndex;
        this._heartSprite = bondCreateIconSprite(HEART_ICON_INDEX);
        this._heartSprite.x = this.padding + 14 + BOND_HEADER_FACE + BOND_HEADER_FACE_GAP / 2;
        this._heartSprite.y = this.padding + 14 + BOND_HEADER_FACE / 2;
        this.addChild(this._heartSprite);
        this.refresh();
    };

    Window_BondHeader.prototype.update = function () {
        Window_BondPanel.prototype.update.call(this);
        var scale = 1.1 + 0.1 * Math.sin(Graphics.frameCount * 0.12);
        this._heartSprite.scale.x = scale;
        this._heartSprite.scale.y = scale;
    };

    Window_BondHeader.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        var pair = $gameSystem.bondPair(this._pairIndex);
        if (!pair) return;
        var tamer = $gameActors.actor(pair.tamerId);
        var digimon = $gameActors.actor($gameSystem.bondCurrentDigimonId(this._pairIndex));
        var level = $gameSystem.bondLevel(this._pairIndex);
        var isMax = level >= _maxLevel;
        var accent = isMax ? BOND_GOLD : BOND_ACCENT;
        this.drawPanel(BOND_PANEL_BG, isMax ? BOND_GOLD : BOND_ACCENT_SOFT);

        var fs = BOND_HEADER_FACE;
        bondDrawFaceFramed(c, tamer, 14, 14, fs, accent);
        bondDrawFaceFramed(c, digimon, 14 + fs + BOND_HEADER_FACE_GAP, 14, fs, accent);

        var x = BOND_HEADER_TEXT_X;
        var w = c.width - x - 16;
        c.fontSize = 15;
        c.textColor = accent;
        c.drawText('VÍNCULO', x, 6, w, 22);

        c.fontSize = 32;
        c.textColor = '#ffffff';
        c.drawText(pair.name, x, 26, w - 130, 42);
        var nameW = Math.min(c.measureTextWidth(pair.name), w - 130);
        bondDrawPill(c, 'Nv. ' + level + ' / ' + _maxLevel, x + nameW + 14, 34, 26,
            accent, null, BOND_DARK_TEXT, 17, false);

        for (var i = 0; i < _maxLevel; i++) {
            var heartIcon = i < level ? BOND_HEART_FULL_ICON : BOND_HEART_EMPTY_ICON;
            bondDrawIconScaled(c, heartIcon, x + i * BOND_HEART_PITCH, 72, BOND_HEART_SIZE);
        }

        var progress = $gameSystem.bondLevelProgress(this._pairIndex);
        bondDrawBar(c, x, 104, w, 10, progress.rate, isMax);
        c.fontSize = 14;
        if (isMax) {
            c.textColor = BOND_GOLD_TEXT;
            c.drawText('VÍNCULO MÁXIMO', x, 116, w, 18);
        } else {
            c.textColor = BOND_MUTED;
            c.drawText(progress.lockText ? 'Próximo nível libera no ' + progress.lockText : 'Próximo nível', x, 116, w, 18);
            c.drawText(progress.current + ' / ' + progress.needed + ' batalhas', x, 116, w, 18, 'right');
        }
        this.resetFontSettings();
    };

    //-------------------------------------------------------------------------
    // Window_BondLevelList — trilha de niveis do par. Continua sendo um
    // Window_Selectable (input/rolagem/toque nativos), mas cada linha e um
    // "chip" desenhado a mao e o cursor do windowskin da lugar a um brilho.
    //-------------------------------------------------------------------------

    var BOND_LOCK_ICON = 2530;
    var BOND_SCROLL_HINT_ICON = 2451;
    var BOND_ROW_HEIGHT = 38;

    function Window_BondLevelList(x, y, width, height) {
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        this.opacity = 0;
        this._pairIndex = -1;
        this.createGlowSprite();
        this.createScrollHintSprite();
        this.refresh();
    }

    Window_BondLevelList.prototype = Object.create(Window_Selectable.prototype);
    Window_BondLevelList.prototype.constructor = Window_BondLevelList;

    Window_BondLevelList.prototype.standardPadding = function () {
        return 8;
    };

    Window_BondLevelList.prototype.standardFontSize = function () {
        return 18;
    };

    Window_BondLevelList.prototype.lineHeight = function () {
        return BOND_ROW_HEIGHT;
    };

    // Contorno pulsante que acompanha a linha selecionada (como o _glow dos
    // cartoes do Update) — o cursor padrao fica escondido (updateCursor).
    Window_BondLevelList.prototype.createGlowSprite = function () {
        var w = this.contentsWidth();
        var h = BOND_ROW_HEIGHT;
        var bitmap = new Bitmap(w, h);
        bondFillRoundRect(bitmap, 2, 3, w - 4, h - 6, 10, null, BOND_ACCENT, 3);
        this._glowSprite = new Sprite(bitmap);
        this._glowSprite.opacity = 0;
        this.addChild(this._glowSprite);
    };

    // Indicador extra de que ha mais niveis escondidos abaixo — sprite-filho
    // direto da janela (nao em "contents"), senao rolaria junto com a lista.
    Window_BondLevelList.prototype.createScrollHintSprite = function () {
        this._scrollHintSprite = bondCreateIconSprite(BOND_SCROLL_HINT_ICON);
        this._scrollHintSprite.anchor.x = 0;
        this._scrollHintSprite.anchor.y = 1;
        this._scrollHintSprite.move(this.standardPadding(), this.height - this.standardPadding());
        this._scrollHintSprite.visible = false;
        this.addChild(this._scrollHintSprite);
    };

    // Window_Selectable.prototype.updateArrows ja calcula downArrowVisible
    // a cada frame — so reaproveitamos essa mesma flag pro nosso icone.
    Window_BondLevelList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        if (this._scrollHintSprite) this._scrollHintSprite.visible = this.downArrowVisible;
        this.updateGlow();
    };

    Window_BondLevelList.prototype.updateGlow = function () {
        var glow = this._glowSprite;
        if (!glow) return;
        var index = this.index();
        if (!this.active || index < 0) {
            glow.opacity = 0;
            return;
        }
        var rect = this.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > this.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        glow.x = this.padding + rect.x;
        glow.y = this.padding + rect.y;
        glow.opacity = 120 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 135;
    };

    Window_BondLevelList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // A linha selecionada tem fundo proprio: redesenha a antiga e a nova.
    Window_BondLevelList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        if (last === index || this._pairIndex < 0) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0) this.redrawItem(index);
    };

    Window_BondLevelList.prototype.maxItems = function () {
        return _maxLevel;
    };

    Window_BondLevelList.prototype.setPairIndex = function (pairIndex) {
        if (this._pairIndex === pairIndex) return;
        this._pairIndex = pairIndex;
        this.refresh();
        this.select(this.initialIndex());
    };

    // Abre no primeiro nivel com escolha pendente; senao, no nivel atual.
    Window_BondLevelList.prototype.initialIndex = function () {
        for (var level = 1; level <= _maxLevel; level++) {
            if (this.isLevelAvailable(level)) return level - 1;
        }
        return Math.max(0, $gameSystem.bondLevel(this._pairIndex) - 1);
    };

    Window_BondLevelList.prototype.currentLevel = function () {
        return this.index() + 1;
    };

    Window_BondLevelList.prototype.isLevelUnlocked = function (level) {
        return $gameSystem.bondLevel(this._pairIndex) >= level;
    };

    Window_BondLevelList.prototype.isLevelChosen = function (level) {
        return $gameSystem.bondChosenNodeIndex(this._pairIndex, level) >= 0;
    };

    Window_BondLevelList.prototype.isLevelAvailable = function (level) {
        return this.isLevelUnlocked(level) && !this.isLevelChosen(level) &&
            $gameSystem.bondNodesForLevel(this._pairIndex, level).length > 0;
    };

    // Habilitado tanto para escolher (nivel desbloqueado, ainda sem escolha)
    // quanto para REVER a escolha ja feita (abre o cartao "ESCOLHIDO" —
    // ver Scene_BondDetail.onLevelOk). So fica desabilitado se bloqueado.
    Window_BondLevelList.prototype.isCurrentItemEnabled = function () {
        var level = this.currentLevel();
        return this.isLevelUnlocked(level) &&
            $gameSystem.bondNodesForLevel(this._pairIndex, level).length > 0;
    };

    Window_BondLevelList.prototype.drawItem = function (index) {
        if (this._pairIndex < 0) return;
        var level = index + 1;
        var rect = this.itemRect(index);
        var c = this.contents;
        var unlocked = this.isLevelUnlocked(level);
        var chosen = unlocked && this.isLevelChosen(level);
        var available = this.isLevelAvailable(level);
        var selected = index === this.index();

        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var fill = 'rgba(255, 255, 255, 0.07)';
        var stroke = BOND_ACCENT_SOFT;
        if (!unlocked) {
            fill = 'rgba(255, 255, 255, 0.04)';
            stroke = 'rgba(255, 255, 255, 0.08)';
        } else if (available) {
            fill = 'rgba(79, 216, 255, 0.14)';
            stroke = BOND_ACCENT;
        }
        if (selected) fill = unlocked ? 'rgba(79, 216, 255, 0.26)' : 'rgba(255, 255, 255, 0.12)';
        bondFillRoundRect(c, x, y, w, h, 10, fill, stroke, 1.5);

        // Numero do nivel num circulo.
        var cy = y + h / 2;
        var r = 12;
        var ccx = x + 22;
        var ctx = c._context;
        ctx.save();
        ctx.beginPath();
        ctx.arc(ccx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = unlocked ? BOND_ACCENT : 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
        ctx.restore();
        c._setDirty();
        c.fontSize = 15;
        c.textColor = unlocked ? BOND_DARK_TEXT : BOND_MUTED;
        c.drawText(String(level), ccx - r, cy - 11, r * 2, 22, 'center');

        var tx = x + 46;
        var tw = w - 46 - 12;
        if (!unlocked) {
            bondDrawIconScaled(c, BOND_LOCK_ICON, tx, cy - 12, 24);
            c.fontSize = 18;
            c.textColor = BOND_MUTED;
            c.drawText('Bloqueado', tx + 32, y, tw - 32, h);
            c.fontSize = 14;
            var lockText = $gameSystem.bondLevelLockText(level);
            c.drawText(lockText ? 'Libera no ' + lockText + ' · ' + _levelThresholds[index] + ' batalhas' :
                'Desbloqueia com ' + _levelThresholds[index] + ' batalhas', tx, y, tw, h, 'right');
        } else if (chosen) {
            // Mantem visivel pra sempre o icone configurado no plugin pra
            // esse no, igual ele aparece no cartao ao escolher.
            var node = $gameSystem.bondChosenNode(this._pairIndex, level);
            var pillW = bondDrawApplyToPill(c, node, x + w - 10, cy - 11);
            bondDrawIconScaled(c, node ? node.icon : 0, tx, cy - 13, 26);
            c.fontSize = 19;
            c.textColor = '#ffffff';
            c.drawText(node ? node.name : 'Escolhido', tx + 34, y, tw - 34 - pillW - 8, h);
        } else if (available) {
            var pw = bondDrawPill(c, 'ESCOLHER', x + w - 10, cy - 11, 22, BOND_ACCENT, null, BOND_DARK_TEXT, 13, true);
            c.fontSize = 18;
            c.textColor = '#ffffff';
            c.drawText('Nova escolha disponível!', tx, y, tw - pw - 8, h);
        } else {
            c.fontSize = 18;
            c.textColor = BOND_MUTED;
            c.drawText('Sem escolhas neste nível', tx, y, tw, h);
        }
        this.resetFontSettings();
    };

    //-------------------------------------------------------------------------
    // Window_BondCard — cartao de uma opcao do nivel (mesmo formato dos
    // cartoes do DT_UpdateSystem.js), tambem usado para rever a escolha feita.
    //-------------------------------------------------------------------------

    var BOND_CARD_LABELS = ['OPÇÃO A', 'OPÇÃO B', 'OPÇÃO C'];

    function Window_BondCard() {
        this.initialize.apply(this, arguments);
    }

    Window_BondCard.prototype = Object.create(Window_BondPanel.prototype);
    Window_BondCard.prototype.constructor = Window_BondCard;

    Window_BondCard.prototype.initialize = function (cx, cy, width, height) {
        Window_BondPanel.prototype.initialize.call(this, 0, 0, width, height);
        this._node = null;
        this._label = '';
        this._chosen = false;
        this.pivot.x = width / 2;
        this.pivot.y = height / 2;
        this.x = cx;
        this.y = cy;
        this._baseY = cy;
        this._glow = new Sprite(new Bitmap(width, height));
        bondFillRoundRect(this._glow.bitmap, 6, 6, width - 12, height - 12, 16, null, BOND_ACCENT, 4);
        this._glow.opacity = 0;
        this.addChild(this._glow);
    };

    Window_BondCard.prototype.standardFontSize = function () {
        return 16;
    };

    Window_BondCard.prototype.lineHeight = function () {
        return 21;
    };

    Window_BondCard.prototype.setup = function (node, label, chosen) {
        this._node = node;
        this._label = label;
        this._chosen = chosen;
        this.refresh();
    };

    Window_BondCard.prototype.setChosen = function (chosen) {
        this._chosen = chosen;
        this.refresh();
    };

    Window_BondCard.prototype.isChosen = function () {
        return this._chosen;
    };

    Window_BondCard.prototype.refresh = function () {
        var c = this.contents;
        var node = this._node;
        c.clear();
        if (!node) return;
        this.drawPanel(BOND_CARD_BG, this._chosen ? BOND_ACCENT : 'rgba(255, 255, 255, 0.10)');

        if (this._chosen) {
            bondDrawPill(c, 'ESCOLHIDO', 10, 8, 22, BOND_ACCENT, null, BOND_DARK_TEXT, 13, false);
        } else {
            c.fontSize = 13;
            c.textColor = BOND_MUTED;
            c.drawText(this._label, 14, 8, 120, 22);
        }
        bondDrawApplyToPill(c, node, c.width - 10, 8);

        var size = 56;
        var ix = (c.width - size) / 2;
        bondFillRoundRect(c, ix - 8, 38, size + 16, size + 16, 16, 'rgba(79, 216, 255, 0.10)', BOND_ACCENT_SOFT, 2);
        bondDrawIconScaled(c, node.icon, ix, 46, size);

        c.fontSize = 22;
        c.textColor = '#ffffff';
        c.drawText(node.name, 8, 112, c.width - 16, 32, 'center');
        c.fillRect(24, 148, c.width - 48, 1, 'rgba(255, 255, 255, 0.18)');

        // bondWrapText mede com a fonte atual — reset antes pra usar a 16.
        this.resetFontSettings();
        this.drawTextEx(bondWrapText(this, node.description, c.width - 24), 12, 156);
    };

    Window_BondCard.prototype.hitTest = function (tx, ty) {
        var w = this.width * this.scale.x;
        var h = this.height * this.scale.y;
        return tx >= this.x - w / 2 && tx < this.x + w / 2 &&
               ty >= this.y - h / 2 && ty < this.y + h / 2;
    };

    //-------------------------------------------------------------------------
    // Window_BondConfirm — confirmacao antes de travar a escolha permanente.
    // "Voltar" comeca selecionado por padrao (ver openConfirm).
    //-------------------------------------------------------------------------

    var BOND_CONFIRM_WIDTH = 260;

    function Window_BondConfirm() {
        Window_Command.prototype.initialize.call(this, 0, 0);
        this.x = (Graphics.boxWidth - this.width) / 2;
        this.y = (Graphics.boxHeight - this.height) / 2 + 60;
        this.openness = 0;
        this.deactivate();
    }

    Window_BondConfirm.prototype = Object.create(Window_Command.prototype);
    Window_BondConfirm.prototype.constructor = Window_BondConfirm;

    Window_BondConfirm.prototype.windowWidth = function () {
        return BOND_CONFIRM_WIDTH;
    };

    Window_BondConfirm.prototype.makeCommandList = function () {
        this.addCommand('Firmar vínculo', 'confirm');
        this.addCommand('Voltar', 'cancel');
    };

    Window_BondConfirm.prototype.itemTextAlign = function () {
        return 'center';
    };

    //-------------------------------------------------------------------------
    // Window_BondResult — banner "VINCULO FORTALECIDO!" apos firmar a escolha
    //-------------------------------------------------------------------------

    var BOND_RESULT_WIDTH = 460;
    var BOND_RESULT_HEIGHT = 152;

    function Window_BondResult() {
        this.initialize.apply(this, arguments);
    }

    Window_BondResult.prototype = Object.create(Window_BondPanel.prototype);
    Window_BondResult.prototype.constructor = Window_BondResult;

    Window_BondResult.prototype.initialize = function () {
        Window_BondPanel.prototype.initialize.call(this,
            (Graphics.boxWidth - BOND_RESULT_WIDTH) / 2, (Graphics.boxHeight - BOND_RESULT_HEIGHT) / 2,
            BOND_RESULT_WIDTH, BOND_RESULT_HEIGHT);
        this.visible = false;
    };

    Window_BondResult.prototype.setup = function (node, level, pairName) {
        var c = this.contents;
        var cw = c.width;
        c.clear();
        this.drawPanel(BOND_PANEL_BG, BOND_ACCENT);
        c.fontSize = 28;
        c.textColor = BOND_ACCENT;
        c.drawText('VÍNCULO FORTALECIDO!', 0, 12, cw, 38, 'center');
        c.fontSize = 17;
        c.textColor = BOND_MUTED;
        c.drawText(pairName + '  ·  Nível ' + level, 0, 50, cw, 26, 'center');

        c.fontSize = 22;
        c.textColor = '#ffffff';
        var textW = Math.min(c.measureTextWidth(node.name), cw - 80);
        var nx = (cw - textW - 44) / 2;
        bondDrawIconScaled(c, node.icon, nx, 88, 36);
        c.drawText(node.name, nx + 44, 88, textW, 36);
        this.resetFontSettings();
    };

    //-------------------------------------------------------------------------
    // Scene_BondDetail — tela dedicada a UM bond especifico.
    // Quem abre define o par com Scene_BondDetail.setPairIndex(pairIndex)
    // antes de SceneManager.push(Scene_BondDetail) (ver DT_AgentSelectLayout.js).
    //
    // Fases: 'track' (trilha de niveis) -> 'cards' (escolher opcao) ->
    // 'confirm' -> 'result' -> 'track'; ou 'track' -> 'info' (rever escolha).
    // Paineis vao direto na cena (fora da WindowLayer, que recortaria um o
    // outro); so a confirmacao fica na WindowLayer, trazida para o topo.
    //-------------------------------------------------------------------------

    var HEADER_HEIGHT = 150;
    var BOND_SCREEN_MARGIN = 16;
    var BOND_CARD_MAX_W = 280;
    var BOND_CARD_H = 330;
    var BOND_CARD_TOP = 206;
    var BOND_CARD_INTRO_FRAMES = 30;
    var BOND_HINT_TRACK = 'Cima / Baixo: navegar      Confirmar: abrir nível      Cancelar: voltar';
    var BOND_HINT_CARDS = 'Esquerda / Direita: escolher      Confirmar: selecionar      Cancelar: voltar';
    var BOND_HINT_INFO = 'Confirmar / Cancelar: fechar';
    var _pendingBondPairIndex = 0;

    function Scene_BondDetail() {
        Scene_MenuBase.prototype.initialize.call(this);
    }

    Scene_BondDetail.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_BondDetail.prototype.constructor = Scene_BondDetail;

    Scene_BondDetail.setPairIndex = function (pairIndex) {
        _pendingBondPairIndex = pairIndex;
    };

    Scene_BondDetail.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        this._pairIndex = _pendingBondPairIndex;
        this._phase = 'track';
        this._frame = 0;
        this._inputWait = 0;
        this._cards = [];
        this._selected = 0;
        this._level = 0;
        this.reserveImages();
        this.createDimmer();
        this.createHeader();
        this.createLevelList();
        this.createOverlay();
        this.createHint();
        this.createResult();
        this.createFlash();
        this.createConfirm();
        this._levelListWindow.activate();
    };

    Scene_BondDetail.prototype.reserveImages = function () {
        ImageManager.reserveSystem('IconSet');
        var pair = $gameSystem.bondPair(this._pairIndex);
        if (!pair) return;
        [pair.tamerId, $gameSystem.bondCurrentDigimonId(this._pairIndex)].forEach(function (actorId) {
            var actor = $gameActors.actor(actorId);
            if (actor) ImageManager.reserveFace(actor.faceName());
        });
    };

    // Redesenha com as faces/icones reservados ja carregados (a cena so
    // comeca depois que ImageManager.isReady()).
    Scene_BondDetail.prototype.start = function () {
        Scene_MenuBase.prototype.start.call(this);
        this._headerWindow.refresh();
        this._levelListWindow.refresh();
    };

    Scene_BondDetail.prototype.createDimmer = function () {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bmp = new Bitmap(w, h);
        bmp.fillAll('rgba(2, 6, 16, 0.55)');
        bmp.gradientFillRect(0, 0, w, 220, 'rgba(10, 40, 80, 0.55)', 'rgba(10, 40, 80, 0)', true);
        this._dimmer = new Sprite(bmp);
        this.addChild(this._dimmer);
    };

    Scene_BondDetail.prototype.createHeader = function () {
        var m = BOND_SCREEN_MARGIN;
        this._headerWindow = new Window_BondHeader(m, 12, Graphics.boxWidth - m * 2, HEADER_HEIGHT, this._pairIndex);
        this.addChild(this._headerWindow);
    };

    Scene_BondDetail.prototype.createLevelList = function () {
        var m = BOND_SCREEN_MARGIN;
        var y = 12 + HEADER_HEIGHT + 6;
        var height = Math.min(BOND_ROW_HEIGHT * _maxLevel + 16, Graphics.boxHeight - y - 44);
        this._levelListWindow = new Window_BondLevelList(m, y, Graphics.boxWidth - m * 2, height);
        this._levelListWindow.setPairIndex(this._pairIndex);
        this._levelListWindow.setHandler('ok', this.onLevelOk.bind(this));
        this._levelListWindow.setHandler('cancel', this.popScene.bind(this));
        this.addChild(this._levelListWindow);
    };

    // Escurece a trilha e mostra o titulo + cartoes por cima dela.
    Scene_BondDetail.prototype.createOverlay = function () {
        var top = 12 + HEADER_HEIGHT;
        var bmp = new Bitmap(Graphics.boxWidth, Graphics.boxHeight - top);
        bmp.fillAll('rgba(2, 6, 16, 0.72)');
        this._overlayDim = new Sprite(bmp);
        this._overlayDim.y = top;
        this._overlayDim.opacity = 0;
        this.addChild(this._overlayDim);

        this._overlayTitle = new Sprite(new Bitmap(Graphics.boxWidth, 36));
        this._overlayTitle.y = BOND_CARD_TOP - 40;
        this._overlayTitle.opacity = 0;
        this.addChild(this._overlayTitle);

        this._cardLayer = new Sprite();
        this.addChild(this._cardLayer);
    };

    Scene_BondDetail.prototype.drawOverlayTitle = function (text) {
        var bmp = this._overlayTitle.bitmap;
        bmp.clear();
        bmp.fontSize = 20;
        bmp.textColor = BOND_ACCENT;
        bmp.drawText(text, 0, 0, bmp.width, 36, 'center');
    };

    Scene_BondDetail.prototype.createHint = function () {
        this._hint = new Sprite(new Bitmap(Graphics.boxWidth, 28));
        this._hint.y = Graphics.boxHeight - 34;
        this.addChild(this._hint);
        this.setHint(BOND_HINT_TRACK);
    };

    Scene_BondDetail.prototype.setHint = function (text) {
        var bmp = this._hint.bitmap;
        bmp.clear();
        bmp.fontSize = 15;
        bmp.textColor = BOND_MUTED;
        bmp.drawText(text, 0, 0, bmp.width, 28, 'center');
    };

    Scene_BondDetail.prototype.createResult = function () {
        this._resultWindow = new Window_BondResult();
        this.addChild(this._resultWindow);
        var bmp = new Bitmap(Graphics.boxWidth, 28);
        bmp.fontSize = 16;
        bmp.textColor = BOND_ACCENT;
        bmp.drawText('Confirmar para continuar', 0, 0, bmp.width, 28, 'center');
        this._continueHint = new Sprite(bmp);
        this._continueHint.opacity = 0;
        this.addChild(this._continueHint);
    };

    Scene_BondDetail.prototype.createFlash = function () {
        var bmp = new Bitmap(Graphics.boxWidth, Graphics.boxHeight);
        bmp.fillAll('#ffffff');
        this._flash = new Sprite(bmp);
        this._flash.opacity = 0;
        this.addChild(this._flash);
    };

    Scene_BondDetail.prototype.createConfirm = function () {
        // A window layer do Scene_MenuBase fica abaixo dos paineis; traz para cima.
        this.removeChild(this._windowLayer);
        this.addChild(this._windowLayer);
        this._confirmWindow = new Window_BondConfirm();
        this._confirmWindow.setHandler('confirm', this.onConfirmYes.bind(this));
        this._confirmWindow.setHandler('cancel', this.onConfirmNo.bind(this));
        this.addWindow(this._confirmWindow);
    };

    Scene_BondDetail.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        this._frame++;
        if (this._inputWait > 0) this._inputWait--;
        if (this._flash.opacity > 0) this._flash.opacity -= 10;
        switch (this._phase) {
        case 'cards':
            this.updateCardSelect();
            break;
        case 'result':
            this.updateResult();
            break;
        case 'info':
            this.updateInfo();
            break;
        }
        this.updateOverlay();
        this.updateCards();
        this.updateContinueHint();
    };

    // Nivel ja escolhido -> so mostra o que foi escolhido (leitura). Nivel
    // desbloqueado sem escolha -> abre os cartoes para escolher.
    Scene_BondDetail.prototype.onLevelOk = function () {
        var level = this._levelListWindow.currentLevel();
        if (this._levelListWindow.isLevelChosen(level)) {
            this.openChosenNodeInfo(level);
        } else {
            this.openOptionCards(level);
        }
    };

    // _inputWait: o mesmo OK/toque que abriu a fase nao pode ja agir nela.
    Scene_BondDetail.prototype.enterPhase = function (phase, hint) {
        this._phase = phase;
        this._inputWait = 8;
        if (hint) this.setHint(hint);
    };

    Scene_BondDetail.prototype.openOptionCards = function (level) {
        this._level = level;
        this._selected = 0;
        this.buildCards($gameSystem.bondNodesForLevel(this._pairIndex, level), false);
        this.drawOverlayTitle('NÍVEL ' + level + '  ·  ESCOLHA UM CAMINHO');
        this._frame = 0;
        this.enterPhase('cards', BOND_HINT_CARDS);
    };

    Scene_BondDetail.prototype.openChosenNodeInfo = function (level) {
        var node = $gameSystem.bondChosenNode(this._pairIndex, level);
        if (!node) {
            this._levelListWindow.activate();
            return;
        }
        this._level = level;
        this.buildCards([node], true);
        this.drawOverlayTitle('NÍVEL ' + level + '  ·  ESCOLHA FEITA');
        this._frame = 0;
        this.enterPhase('info', BOND_HINT_INFO);
    };

    Scene_BondDetail.prototype.buildCards = function (nodes, chosen) {
        this.clearCards();
        var count = nodes.length;
        if (count === 0) return;
        var boxW = Graphics.boxWidth;
        var w = Math.min(BOND_CARD_MAX_W, Math.floor((boxW - 16 * (count + 1)) / count));
        var gap = (boxW - w * count) / (count + 1);
        var cy = BOND_CARD_TOP + BOND_CARD_H / 2;
        nodes.forEach(function (node, i) {
            var card = new Window_BondCard(gap + w / 2 + i * (w + gap), cy, w, BOND_CARD_H);
            card.setup(node, BOND_CARD_LABELS[i] || '', chosen);
            this._cardLayer.addChild(card);
            this._cards.push(card);
        }, this);
    };

    Scene_BondDetail.prototype.clearCards = function () {
        this._cards.forEach(function (card) {
            this._cardLayer.removeChild(card);
        }, this);
        this._cards = [];
    };

    Scene_BondDetail.prototype.closeCards = function () {
        this.clearCards();
        this._resultWindow.visible = false;
        this.enterPhase('track', BOND_HINT_TRACK);
        this._levelListWindow.activate();
    };

    Scene_BondDetail.prototype.moveCardSelection = function (dir) {
        var n = this._cards.length;
        if (n < 2) return;
        this._selected = (this._selected + dir + n) % n;
        SoundManager.playCursor();
    };

    Scene_BondDetail.prototype.updateCardSelect = function () {
        if (this._inputWait > 0) return;
        if (Input.isRepeated('left')) {
            this.moveCardSelection(-1);
        } else if (Input.isRepeated('right')) {
            this.moveCardSelection(1);
        } else if (Input.isTriggered('ok')) {
            this.openConfirm();
        } else if (Input.isTriggered('cancel') || TouchInput.isCancelled()) {
            SoundManager.playCancel();
            this.closeCards();
        } else if (TouchInput.isTriggered()) {
            for (var i = 0; i < this._cards.length; i++) {
                if (!this._cards[i].hitTest(TouchInput.x, TouchInput.y)) continue;
                if (this._selected === i) {
                    this.openConfirm();
                } else {
                    this._selected = i;
                    SoundManager.playCursor();
                }
                break;
            }
        }
    };

    // Confirmacao antes de travar a escolha para sempre — "Voltar"
    // selecionado por padrao, para nao travar nada por engano.
    Scene_BondDetail.prototype.openConfirm = function () {
        SoundManager.playOk();
        this._phase = 'confirm';
        this._confirmWindow.select(1);
        this._confirmWindow.open();
        this._confirmWindow.activate();
    };

    Scene_BondDetail.prototype.onConfirmYes = function () {
        var level = this._level;
        var node = $gameSystem.bondNodesForLevel(this._pairIndex, level)[this._selected];
        $gameSystem.bondChooseNode(this._pairIndex, level, this._selected);
        this._confirmWindow.close();
        this._confirmWindow.deactivate();
        this._headerWindow.refresh();
        this._levelListWindow.refresh();
        if (this._cards[this._selected]) this._cards[this._selected].setChosen(true);
        if (node) this._resultWindow.setup(node, level, $gameSystem.bondPair(this._pairIndex).name);
        this._resultWindow.visible = !!node;
        this._flash.opacity = 200;
        bondPlaySe(_bondLevelUpSe);
        this.enterPhase('result');
        this._inputWait = 20;
    };

    Scene_BondDetail.prototype.onConfirmNo = function () {
        this._confirmWindow.close();
        this._confirmWindow.deactivate();
        this.enterPhase('cards');
    };

    // O banner so fecha com Confirmar/clique, para dar tempo de ler.
    Scene_BondDetail.prototype.updateResult = function () {
        if (this._inputWait > 0) return;
        if (Input.isTriggered('ok') || TouchInput.isTriggered()) {
            SoundManager.playOk();
            this.closeCards();
        }
    };

    // Janela somente leitura do que ja foi escolhido — qualquer botao fecha.
    Scene_BondDetail.prototype.updateInfo = function () {
        if (this._inputWait > 0) return;
        if (Input.isTriggered('ok') || Input.isTriggered('cancel') ||
                TouchInput.isTriggered() || TouchInput.isCancelled()) {
            SoundManager.playCancel();
            this.closeCards();
        }
    };

    Scene_BondDetail.prototype.updateOverlay = function () {
        var target = this._phase === 'track' ? 0 : 255;
        var dim = this._overlayDim;
        dim.opacity += (target - dim.opacity) * 0.25;
        if (Math.abs(target - dim.opacity) < 2) dim.opacity = target;
        this._overlayTitle.opacity = this._phase === 'result' ? 0 : dim.opacity;
        var hintTarget = this._phase === 'result' ? 0 : 255;
        this._hint.opacity += (hintTarget - this._hint.opacity) * 0.25;
    };

    // Mesma animacao dos cartoes do Update: sobem com easing na entrada, o
    // selecionado cresce e brilha, os outros ficam apagados.
    Scene_BondDetail.prototype.updateCards = function () {
        var t = Math.min(1, this._frame / BOND_CARD_INTRO_FRAMES);
        var ease = 1 - Math.pow(1 - t, 3);
        var interactive = this._phase === 'cards' || this._phase === 'confirm';
        var pulse = (Math.sin(this._frame / 9) + 1) / 2;
        for (var i = 0; i < this._cards.length; i++) {
            var card = this._cards[i];
            var selected = interactive && this._selected === i;
            var targetScale = selected ? 1.04 : (interactive ? 0.96 : 1);
            card.scale.x += (targetScale - card.scale.x) * 0.25;
            card.scale.y = card.scale.x;
            card.y = card._baseY + (1 - ease) * (60 + i * 30);
            var alpha = interactive ? (selected ? 1 : 0.55) : 1;
            alpha *= ease;
            if (this._phase === 'result') alpha = card.isChosen() ? 0.45 : 0.15;
            card.alpha = alpha;
            card._glow.opacity = selected ? 120 + pulse * 135 : 0;
        }
    };

    // "Confirmar para continuar" piscando logo abaixo do banner.
    Scene_BondDetail.prototype.updateContinueHint = function () {
        var hint = this._continueHint;
        if (this._phase !== 'result' || !this._resultWindow.visible || this._inputWait > 0) {
            hint.opacity = 0;
            return;
        }
        hint.y = this._resultWindow.y + this._resultWindow.height + 8;
        hint.opacity = 140 + (Math.sin(this._frame / 12) + 1) / 2 * 115;
    };

    window.Scene_BondDetail = Scene_BondDetail;

    //-------------------------------------------------------------------------
    // DEBUG / TESTES — liberar TODOS os vinculos de uma vez
    //-------------------------------------------------------------------------
    // So funciona em playtest ("Testar" / menu de teste). Em build de release
    // o comando e simplesmente ignorado, entao e seguro deixa-lo num evento
    // permanente (ex.: no menu de Debug). Nao escolhe os nos por voce: apenas
    // destrava os niveis e enche os pontos; as escolhas continuam suas na tela
    // de Vinculo.

    Game_System.prototype.unlockAllBondsForTest = function () {
        if (!$gameTemp.isPlaytest()) return false;
        // 1) Liga todas as switches de trava por capitulo (2002/2003/2004...).
        Object.keys(_levelLocks).forEach(function (level) {
            var sw = _levelLocks[level].switchId;
            if (sw) $gameSwitches.setValue(sw, true);
        });
        // 2) Enche os pontos de todo par ate o ultimo limiar (nivel maximo).
        var maxBattles = _levelThresholds[_levelThresholds.length - 1];
        for (var i = 0; i < _bondPairs.length; i++) {
            this.bondData(i).battles = maxBattles;
        }
        return true;
    };

    var _BondSystem_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _BondSystem_pluginCommand.call(this, command, args);
        if (command === 'BondUnlockAll' || command === 'LiberarVinculos') {
            if ($gameSystem.unlockAllBondsForTest() && window.console) {
                console.log('[Bond] Todos os vinculos liberados (apenas teste).');
            }
        }
    };

})();
