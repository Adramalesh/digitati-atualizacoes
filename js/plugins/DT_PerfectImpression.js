//=============================================================================
// DT_PerfectImpression.js
//=============================================================================
/*:
 * @plugindesc v1.0 Perfect Impression (Laco Luxuoso): aliado perto errou uma
 * habilidade? Pergunta se quer refaze-la com acerto garantido e sem custo.
 * @author Walter
 *
 * @param Question
 * @text Pergunta
 * @desc Texto da caixa (1 linha).
 * @default Ativar Perfect Impression?
 *
 * @param Yes Text
 * @text Texto do Sim
 * @default Sim
 *
 * @param No Text
 * @text Texto do Nao
 * @default Não
 *
 * @param Animation
 * @text Animacao
 * @type animation
 * @desc Toca em quem usa o equipamento ao ativar (0 = nenhuma).
 * @default 52
 *
 * @param Basic Attack
 * @text Ataque basico conta
 * @type boolean
 * @desc Com true, errar o comando Atacar tambem abre a pergunta.
 * @default false
 *
 * @param Include Wearer
 * @text Vale para quem usa
 * @type boolean
 * @desc Com true, o erro de quem esta com o equipamento tambem conta.
 * @default false
 *
 * @param Faint States
 * @text Estados de desmaio
 * @desc Quem esta com o equipamento e tem um deles nao ativa. Separar por
 * virgula.
 * @default 20,26
 *
 * @help
 * ============================================================================
 * Nota do equipamento (armadura ou arma)
 * ============================================================================
 *
 *   <Perfect Impression: 3>     alcance em espacos (passos, sem diagonal)
 *
 * ============================================================================
 * Como funciona
 * ============================================================================
 *
 * Quando um aliado usa uma habilidade no turno dele e ela erra (errou ou o
 * alvo esquivou), e alguem com o equipamento esta a ate N espacos dele,
 * aparece a pergunta. Com "Sim", a habilidade e refeita na hora:
 *
 *  - acerto garantido: nao erra, o alvo nao esquiva, nao reflete e nao troca
 *    o golpe por contra-ataque;
 *  - nao gasta MP, HP, TP nem outro custo, e nao conta de novo na maestria;
 *  - contadores que quem atacou perdeu no erro voltam antes de refazer;
 *  - critico, variacao e chance de estado sao sorteados normalmente.
 *
 * "Nao" nao gasta o uso: a pergunta volta no proximo erro.
 *
 * Um uso por batalha para cada unidade equipada. O uso fica no save e volta
 * ao comecar outra batalha. Quem ativa nao gasta o turno.
 *
 * Em area, so refaz em quem nao levou nenhum golpe (quem ja foi atingido nao
 * leva dano de novo). Em habilidade de varios golpes, so conta como erro se
 * todos erraram naquele alvo.
 *
 * Nao conta: item, contra-ataque, golpe contra aliado e, por padrao, o comando
 * Atacar (parametro Ataque basico conta).
 *
 * O evento comum da habilidade (ex.: golpes em sequencia de Momiji Oroshi e
 * Esgrima) ja rodou na primeira vez e nao roda de novo.
 *
 * Deixe por ultimo na lista, abaixo do DT_DualSeed: o acerto garantido passa
 * por cima de todos os outros calculos de acerto e esquiva.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_PerfectImpression');

    function textParam(name, def) {
        return params[name] === undefined ? def : String(params[name]);
    }

    var QUESTION = textParam('Question', 'Ativar Perfect Impression?');
    var YES_TEXT = textParam('Yes Text', 'Sim');
    var NO_TEXT = textParam('No Text', 'Não');
    var ANIMATION = Number(textParam('Animation', '52')) || 0;
    var BASIC_ATTACK = textParam('Basic Attack', 'false') === 'true';
    var INCLUDE_WEARER = textParam('Include Wearer', 'false') === 'true';
    var FAINT_STATES = textParam('Faint States', '20,26').split(',')
        .map(function (s) { return Number(s.trim()); })
        .filter(function (n) { return n > 0; });

    var TAG = 'Perfect Impression';
    var BOX_WIDTH = 420;

    var DTPerfect = window.DTPerfect = window.DTPerfect || {};
    DTPerfect.version = 1.0;

    //=========================================================================
    // Uma vez por batalha (por unidade equipada)
    //=========================================================================
    function usedList() {
        if (!$gameSystem._dtPerfectUsed) $gameSystem._dtPerfectUsed = [];
        return $gameSystem._dtPerfectUsed;
    }

    var _Game_System_startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        this._dtPerfectUsed = [];
        _Game_System_startSRPG.apply(this, arguments);
    };

    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        this._dtPerfectUsed = [];
        _Game_System_endSRPG.apply(this, arguments);
    };

    //=========================================================================
    // Quem pode ativar
    //=========================================================================
    // Equipamento independente (YEP_ItemCore) e uma copia: a nota vale a do
    // item original, entao mudar o banco de dados vale para os saves antigos.
    function baseItem(item) {
        return DataManager.getBaseItem ? DataManager.getBaseItem(item) || item : item;
    }

    // { range, icon } do equipamento com maior alcance, ou null.
    function gearOf(actor) {
        var best = null;
        actor.equips().forEach(function (equip) {
            if (!equip) return;
            var item = baseItem(equip);
            var range = Number(item.meta && item.meta[TAG]);
            if (range > 0 && (!best || range > best.range)) {
                best = { range: range, icon: item.iconIndex };
            }
        });
        return best;
    }

    function isStanding(battler) {
        return battler.isAlive() && battler.hp > 0 && !FAINT_STATES.some(function (id) {
            return battler.isStateAffected(id);
        });
    }

    // O mais perto de quem errou, entre os que ainda nao usaram.
    function findWearer(user) {
        var userEvent = user.event();
        var best = null;
        $gameMap.events().forEach(function (event) {
            if (event.isErased()) return;
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (!unit || unit[0] !== 'actor' || !unit[1]) return;
            var actor = unit[1];
            if (actor === user && !INCLUDE_WEARER) return;
            if (!isStanding(actor) || usedList().indexOf(actor.actorId()) >= 0) return;
            var gear = gearOf(actor);
            if (!gear) return;
            var distance = $gameSystem.unitDistance(userEvent, event);
            if (distance > gear.range || (best && best.distance <= distance)) return;
            best = { actor: actor, event: event, distance: distance, icon: gear.icon };
        });
        return best;
    }

    //=========================================================================
    // Acompanha a habilidade na fila do mapa
    //  Uma habilidade em area vira um golpe por alvo: o primeiro com a acao
    //  normal e os outros com a copia escondida (SRPG_AoEAnimation).
    //=========================================================================
    var _group = null;      // { user, item, entries, counters }
    var _current = null;    // golpe da fila que esta sendo aplicado
    var _pending = null;    // pergunta em andamento
    var _redoUser = null;   // refazendo: useItem dele nao cobra nada

    function reset() {
        _group = null;
        _current = null;
        _pending = null;
        _redoUser = null;
    }

    function isTracked(data) {
        var action = data.action;
        var user = data.user;
        if (!$gameSystem.isSRPGMode() || !action || !user || !data.target) return false;
        if (data.dtPerfect || data.counter || data.dtCounter) return false;
        if (!user.isActor() || !action.isSkill() || !action.item()) return false;
        if (user.event() !== $gameTemp.activeEvent()) return false;
        return BASIC_ATTACK || action.item().id !== user.attackSkillId();
    }

    function inGroup(data) {
        return !!(data && _group && isTracked(data) && data.user === _group.user &&
            data.action.item().id === _group.itemId);
    }

    function openGroup(data) {
        if (_group || !isTracked(data)) return;
        _group = {
            user: data.user,
            itemId: data.action.item().id,
            entries: [],
            counters: Object.assign({}, data.user._stateCounter)
        };
    }

    function record(target) {
        var entry = _group.entries.filter(function (e) { return e.target === target; })[0];
        if (!entry) {
            entry = { target: target, hit: false, miss: false };
            _group.entries.push(entry);
        }
        var result = target.result();
        if (result.isHit()) entry.hit = true;
        else if (result.missed || result.evaded) entry.miss = true;
    }

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _Game_Action_apply.apply(this, arguments);
        if (_current && _current.action === this && _current.target === target) record(target);
    };

    // A habilidade terminou em todos os alvos: errou algum e da para refazer?
    function closeGroup() {
        var group = _group;
        _group = null;
        var user = group.user;
        if (!user.canMove() || !isStanding(user)) return;
        var targets = group.entries.filter(function (entry) {
            var event = entry.target.event();
            return entry.miss && !entry.hit && entry.target.isAlive() &&
                event && !event.isErased() && entry.target.isActor() !== user.isActor();
        }).map(function (entry) { return entry.target; });
        if (!targets.length) return;
        var wearer = findWearer(user);
        if (!wearer) return;
        _pending = {
            stage: 'wait',
            user: user,
            itemId: group.itemId,
            counters: group.counters,
            targets: targets,
            wearer: wearer,
            answer: false
        };
    }

    //=========================================================================
    // Pergunta: mesma caixa pequena da Neko Neko Punch (evento comum 86)
    //=========================================================================
    function questionList(pending) {
        // Do lado da tela oposto ao de quem errou e do alvo, para nao cobri-los.
        var y = (pending.user.event().screenY() + pending.targets[0].event().screenY()) / 2;
        var position = y > Graphics.boxHeight / 2 ? 0 : 2;
        function line(code, indent, parameters) {
            return { code: code, indent: indent, parameters: parameters };
        }
        return [
            line(101, 0, ['', 0, 0, position]),
            line(401, 0, ['\\BICON[' + pending.wearer.icon + ']\\TA[1]' + QUESTION]),
            line(102, 0, [[YES_TEXT, NO_TEXT], 1, 0, 1, 0]),
            line(402, 0, [0, YES_TEXT]),
            line(355, 1, ['DTPerfect.answer(true);']),
            line(0, 1, []),
            line(402, 0, [1, NO_TEXT]),
            line(355, 1, ['DTPerfect.answer(false);']),
            line(0, 1, []),
            line(404, 0, []),
            line(0, 0, [])
        ];
    }

    DTPerfect.answer = function (yes) {
        if (_pending) _pending.answer = !!yes;
    };

    function ask(pending) {
        pending.box = [$gameSystem._messageRows, $gameSystem._messageWidth];
        $gameSystem._messageRows = 1;
        $gameSystem._messageWidth = BOX_WIDTH;
        $gameMap._interpreter.setup(questionList(pending), 0);
    }

    function restoreBox(pending) {
        if (!pending.box) return;
        $gameSystem._messageRows = pending.box[0];
        $gameSystem._messageWidth = pending.box[1];
        pending.box = null;
    }

    //=========================================================================
    // Refazer
    //=========================================================================
    function restoreCounters(user, before) {
        Object.keys(before).forEach(function (stateId) {
            var id = Number(stateId);
            if (user.isStateAffected(id) && (user.getStateCounter(id) || 0) < before[stateId]) {
                user.setStateCounter(id, before[stateId]);
            }
        });
    }

    function activate(pending) {
        usedList().push(pending.wearer.actor.actorId());
        if (ANIMATION > 0) pending.wearer.event.requestAnimation(ANIMATION);
        if (window.DTBattleLog && DTBattleLog.add) {
            DTBattleLog.add('Perfect Impression: ' + pending.user.name() + ' refaz ' +
                $dataSkills[pending.itemId].name + '.');
        }
    }

    function queueRedo(scene, pending) {
        var user = pending.user;
        restoreCounters(user, pending.counters);
        var action = new Game_Action(user);
        action.setSkill(pending.itemId);
        var hidden = action.createAoERepeatedAction();
        action._dtPerfect = hidden._dtPerfect = true;
        // Alvos da animacao: so quem foi errado (lista vazia = alvo unico).
        var area = pending.targets.length < 2 ? [] : pending.targets.map(function (target) {
            return { item: action.item(), event: target.event() };
        });
        for (var i = pending.targets.length - 1; i >= 0; i--) {
            var act = i === 0 ? action : hidden;
            scene.srpgAddMapSkill(act, user, pending.targets[i], true);
            scene._srpgSkillList[0].dtPerfect = { area: area };
        }
        user._actions.unshift(action); // sai no fim do golpe (removeCurrentAction)
        var event = pending.targets[0].event();
        $gameTemp.setAutoMoveDestinationValid(true);
        $gameTemp.setAutoMoveDestination(event.posX(), event.posY());
    }

    // Um passo por quadro, com a fila parada. true = continua esperando.
    function updatePending(scene) {
        var pending = _pending;
        if (pending.stage === 'wait') {
            if ($gameMessage.isBusy() || $gameMap.isEventRunning()) return true;
            ask(pending);
            pending.stage = 'choice';
            return true;
        }
        if (pending.stage === 'choice') {
            if ($gameMap._interpreter.isRunning() || $gameMessage.isBusy()) return true;
            restoreBox(pending);
            if (!pending.answer) {
                _pending = null;
                return false;
            }
            activate(pending);
            pending.stage = 'animation';
            return true;
        }
        if (pending.wearer.event.isAnimationPlaying()) return true;
        _pending = null;
        queueRedo(scene, pending);
        return true;
    }

    var _Scene_Map_waitingForSkill = Scene_Map.prototype.waitingForSkill;
    Scene_Map.prototype.waitingForSkill = function () {
        var waiting = _Scene_Map_waitingForSkill.apply(this, arguments);
        if (waiting || !_pending) return waiting;
        try {
            return updatePending(this);
        } catch (e) {
            console.error('DT_PerfectImpression:', e);
            if (_pending) restoreBox(_pending);
            reset();
            return false;
        }
    };

    //=========================================================================
    // Fila do mapa
    //=========================================================================
    // 'start' do golpe refeito: sempre pode usar e nao paga nada (useItem).
    function startRedo(scene, data, fn) {
        var user = data.user;
        var item = data.action.item();
        var hadOwn = Object.prototype.hasOwnProperty.call(user, 'canUse');
        var canUse = user.canUse;
        var area = $gameTemp._originalAreaTargets;
        user.canUse = function (it) {
            return it === item || canUse.call(this, it);
        };
        $gameTemp._originalAreaTargets = data.dtPerfect.area;
        _redoUser = user;
        try {
            return fn();
        } finally {
            _redoUser = null;
            $gameTemp._originalAreaTargets = area;
            if (hadOwn) user.canUse = canUse;
            else delete user.canUse;
        }
    }

    var _Game_Battler_useItem = Game_Battler.prototype.useItem;
    Game_Battler.prototype.useItem = function () {
        if (_redoUser === this) return;
        _Game_Battler_useItem.apply(this, arguments);
    };

    var _Scene_Map_srpgInvokeMapSkill = Scene_Map.prototype.srpgInvokeMapSkill;
    Scene_Map.prototype.srpgInvokeMapSkill = function (data) {
        var scene = this;
        var args = arguments;
        var phase = data.phase;
        function invoke() {
            return _Scene_Map_srpgInvokeMapSkill.apply(scene, args);
        }
        if (data.dtPerfect) {
            if (phase === 'start') return startRedo(this, data, invoke);
            // O evento comum da habilidade ja rodou na primeira vez.
            if (phase === 'global') data.phase = 'end';
            return invoke();
        }
        if (phase === 'start') openGroup(data);
        _current = phase === 'effect' && inGroup(data) ? data : null;
        var result;
        try {
            result = invoke();
        } finally {
            _current = null;
        }
        if ((phase === 'end' || phase === 'cancel') && inGroup(data) &&
                !inGroup(this._srpgSkillList[0])) {
            closeGroup();
        }
        return result;
    };

    var _Scene_Map_srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
    Scene_Map.prototype.srpgBattleStart = function () {
        reset();
        return _Scene_Map_srpgBattleStart.apply(this, arguments);
    };

    //=========================================================================
    // Acerto garantido
    //=========================================================================
    function guarantee(name, value) {
        var original = Game_Action.prototype[name];
        Game_Action.prototype[name] = function () {
            if (this._dtPerfect) return value;
            return original.apply(this, arguments);
        };
    }

    guarantee('itemHit', 1);
    guarantee('itemEva', 0);
    guarantee('itemMrf', 0);
    guarantee('itemCnt', 0);
})();
