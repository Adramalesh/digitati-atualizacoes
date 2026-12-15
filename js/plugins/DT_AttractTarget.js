//=============================================================================
// DT_AttractTarget.js
//=============================================================================
/*:
 * @plugindesc v1.1 Unidades que atraem a IA inimiga (ex.: Motivado do
 * Buraimon/Butenmon). Abaixo do DT_SmartAI.
 * @author Walter
 *
 * @param Chance base
 * @desc Chance (%) de atrair em cada decisao da IA, sem contadores.
 * @type number
 * @min 0
 * @max 100
 * @default 20
 *
 * @param Chance por contador
 * @desc Chance (%) a mais por contador do estado abaixo. 0 = o
 * contador nao muda a chance.
 * @type number
 * @decimals 1
 * @min 0
 * @default 0
 *
 * @param Estado do contador
 * @desc Estado cujo contador (YEP_BuffsStatesCore) aumenta a chance.
 * 0 = nenhum. Motivado = 155.
 * @type state
 * @default 155
 *
 * @param Multiplicador
 * @desc Quando atrai, a nota de alvo da IA e multiplicada por isto.
 * @type number
 * @decimals 2
 * @min 1
 * @default 2
 *
 * @param Atrair no andar
 * @desc Quando o inimigo nao alcanca ninguem, tambem usa o sorteio
 * para andar na direcao da unidade que atrai.
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 *
 * @param Casas a mais no andar
 * @desc No andar, so atrai se a unidade estiver ate esta quantidade de
 * casas mais longe que o oponente mais proximo.
 * @type number
 * @min 0
 * @default 3
 *
 * @param Mostrar no console
 * @desc Escreve cada sorteio no console (F8).
 * @type boolean
 * @on Sim
 * @off Nao
 * @default false
 *
 * @help
 * ============================================================================
 * O que faz
 * ============================================================================
 *
 * Uma unidade marcada "atrai" os oponentes controlados pela IA. Em cada
 * decisao de uma unidade da IA (um turno dela) ha UM sorteio por unidade
 * que atrai. Se acertar:
 *
 *  - Atacando: a nota de alvo dela (TGR x <aiTarget>) e multiplicada pelo
 *    Multiplicador (padrao 2) em todas as casas de onde da para atingi-la.
 *    Com notas parecidas, ela vira o alvo. Se outro alvo vale mais que o
 *    dobro (ex.: dano previsto muito maior), ele continua sendo escolhido.
 *  - Andando (ninguem ao alcance, modo nearestOpponent): o inimigo anda na
 *    direcao dela, se ela estiver no maximo "Casas a mais no andar" mais
 *    longe que o oponente mais proximo.
 *
 * Chance = Chance base + Chance por contador x contador do estado
 * (padrao: 20% fixos; Chance por contador 0, o Motivado nao aumenta).
 *
 * O sorteio e feito uma vez por decisao e reaproveitado em todas as casas,
 * habilidades e no DT_SmartAI. Por isso 20% e 20% de verdade.
 *
 * Nao atrai:
 *  - habilidades de aliado (cura, buff) nem aliados da unidade;
 *  - usuarios confusos/hackeados (confusionLevel > 0);
 *  - habilidades com <aiIgnoreAiming>;
 *  - unidades com <aiIgnore> ou nota 0 no <aiTarget>.
 *
 * Nao usa o "alvo prioritario" do SRPG_core (modo aimingActor/aimingEvent):
 * quando ele existe, manda ele.
 *
 * ============================================================================
 * Tags (ator, classe, equipamento ou estado, inclusive passivo)
 * ============================================================================
 *
 * <aiPriorityTarget>
 *   Atrai com os valores dos parametros (ja usada no Buraimon e Butenmon).
 *
 * <DT Atrair IA>
 * <DT Atrair IA: chance, porContador, estado>
 *   Igual, com valores proprios. Ex.: <DT Atrair IA: 30, 5, 155>.
 *   Valor que faltar vem dos parametros. Com varias fontes vale a maior
 *   chance.
 *
 * ============================================================================
 * DT_SmartAI
 * ============================================================================
 *
 * Niveis 1-2: o alvo e o do SRPG_AIControl (ja com a atracao); o SmartAI so
 * escolhe a casa. Nivel 3: o SmartAI compara os alvos com a mesma nota
 * (mesmo sorteio). No andar, quando atrai, a casa e a mais perto da
 * unidade que atrai (o calculo de perigo do SmartAI nao entra nesse caso).
 *
 * Teste no console: DTAttract.chance($gameActors.actor(38))
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_AttractTarget');
    var BASE = numberParam(params['Chance base'], 20) / 100;
    var PER_COUNTER = numberParam(params['Chance por contador'], 0) / 100;
    var COUNTER_STATE = numberParam(params['Estado do contador'], 155);
    var MULTIPLIER = Math.max(1, numberParam(params['Multiplicador'], 2));
    var WALK = String(params['Atrair no andar'] || 'true') === 'true';
    var WALK_EXTRA = Math.max(0, numberParam(params['Casas a mais no andar'], 3));
    var DEBUG = String(params['Mostrar no console']) === 'true';

    var MOVE_PARAMS = PluginManager.parameters('SRPG_MoveMethod');
    var MAX_MOVE = Number(MOVE_PARAMS['search range']) || 40;

    function numberParam(value, fallback) {
        var n = Number(value);
        return value === undefined || value === '' || isNaN(n) ? fallback : n;
    }

    //=========================================================================
    // Quem atrai e com que chance
    //=========================================================================

    function parseTag(raw) {
        var info = { base: BASE, per: PER_COUNTER, state: COUNTER_STATE };
        if (raw === true) return info;
        var parts = String(raw).split(',').map(function (part) { return part.trim(); });
        if (parts[0] !== undefined && parts[0] !== '' && !isNaN(Number(parts[0]))) info.base = Number(parts[0]) / 100;
        if (parts[1] !== undefined && parts[1] !== '' && !isNaN(Number(parts[1]))) info.per = Number(parts[1]) / 100;
        if (parts[2] !== undefined && parts[2] !== '' && !isNaN(Number(parts[2]))) info.state = Number(parts[2]);
        return info;
    }

    function counterOf(battler, stateId) {
        if (!stateId || !battler.getStateCounter) return 0;
        var value = parseFloat(battler.getStateCounter(stateId));
        return isNaN(value) ? 0 : Math.max(0, value);
    }

    function attractChance(battler) {
        if (!battler || !battler.traitObjects || !battler.isAlive()) return 0;
        var best = 0;
        battler.traitObjects().forEach(function (obj) {
            if (!obj || !obj.meta) return;
            var raw = obj.meta['DT Atrair IA'];
            if (raw === undefined && obj.meta.aiPriorityTarget) raw = true;
            if (raw === undefined) return;
            var info = parseTag(raw);
            var chance = info.base + info.per * counterOf(battler, info.state);
            best = Math.max(best, Math.min(1, Math.max(0, chance)));
        });
        return best;
    }

    //=========================================================================
    // Um sorteio por unidade que atrai, em cada decisao da IA
    //=========================================================================

    var _rolls = null;

    function resetRolls() {
        _rolls = null;
    }

    function rollFor(user, targetEvent, target) {
        if (!_rolls || _rolls.user !== user) _rolls = { user: user, map: {} };
        var key = targetEvent.eventId();
        if (!Object.prototype.hasOwnProperty.call(_rolls.map, key)) {
            var chance = attractChance(target);
            var hit = chance > 0 && Math.random() < chance;
            _rolls.map[key] = hit;
            if (DEBUG) {
                console.log('[DT_AttractTarget] ' + user.name() + ' -> ' + target.name() + ': ' +
                    Math.round(chance * 100) + '% ' + (hit ? 'ATRAIU' : 'nao atraiu'));
            }
        }
        return _rolls.map[key];
    }

    function canBeAttracted(user) {
        return !!user && !(user.confusionLevel && user.confusionLevel() > 0);
    }

    function attracts(user, targetEvent, target) {
        if (!canBeAttracted(user) || !target || target === user) return false;
        if (target.isActor() === user.isActor()) return false;
        if (attractChance(target) <= 0) return false;
        return rollFor(user, targetEvent, target);
    }

    //=========================================================================
    // Atacando: nota de alvo
    //=========================================================================

    var _Game_CharacterBase_targetScore = Game_CharacterBase.prototype.targetScore;
    Game_CharacterBase.prototype.targetScore = function (user, action, pos) {
        var score = _Game_CharacterBase_targetScore.call(this, user, action, pos);
        if (!(score > 0) || !action || !action.item()) return score;
        if (action.item().meta.aiIgnoreAiming || !action.isForOpponent()) return score;
        try {
            var unit = $gameSystem.EventToUnit(this.eventId());
            if (unit && attracts(user, this, unit[1])) return score * MULTIPLIER;
        } catch (e) {
            console.error('[DT_AttractTarget] targetScore', e);
        }
        return score;
    };

    //=========================================================================
    // Andando: direcao da unidade que atrai
    //=========================================================================

    function opponentEvents(event) {
        var type = event.isType() === 'actor' ? 'enemy' : 'actor';
        return $gameMap.events().filter(function (other) {
            if (!other || other === event || other.isErased() || other.isType() !== type) return false;
            if (other.isTargetValid && !other.isTargetValid()) return false;
            var unit = $gameSystem.EventToUnit(other.eventId());
            return !!(unit && unit[1] && unit[1].isAlive());
        });
    }

    function attractWalk(user, event) {
        if (!canBeAttracted(user)) return;
        if (String(user.battleMode()) !== 'nearestOpponent') return;
        if ($gameTemp.isSrpgPriorityTarget()) return;
        var opponents = opponentEvents(event);
        var attractors = opponents.filter(function (other) {
            return attractChance($gameSystem.EventToUnit(other.eventId())[1]) > 0;
        });
        if (attractors.length === 0) return;

        $gameTemp.resetMoveTable();
        $gameTemp.setSearchRouteMode(true);
        try {
            event.makeMoveTable(event.posX(), event.posY(), MAX_MOVE, [0], user.srpgThroughTag());
            var routes = opponents.map(function (other) {
                return { event: other, info: $gameTemp.distRouteXY(other.posX(), other.posY(), event.posX(), event.posY(), true) };
            });
            var nearest = routes.reduce(function (min, entry) { return Math.min(min, entry.info[0]); }, Infinity);
            var chosen = null;
            routes.filter(function (entry) {
                return attractors.indexOf(entry.event) >= 0 && entry.info[0] <= nearest + WALK_EXTRA;
            }).sort(function (a, b) {
                return a.info[0] - b.info[0];
            }).some(function (entry) {
                if (!rollFor(user, entry.event, $gameSystem.EventToUnit(entry.event.eventId())[1])) return false;
                chosen = entry;
                return true;
            });
            if (!chosen) return;
            var list = $gameTemp.validMoveList(event.isAvoidDamageFloor());
            var xy = chosen.info[2];
            var best = $gameTemp.bestXYinMoveList(list, xy[0], xy[1], chosen.info[1]);
            if (!best) return;
            $gameTemp.setAIPos({ x: best[0], y: best[1] });
            if (DEBUG) console.log('[DT_AttractTarget] ' + user.name() + ' anda para (' + best[0] + ',' + best[1] + ')');
        } finally {
            $gameTemp.setSearchRouteMode(false);
        }
    }

    var _Scene_Map_srpgAIPosition = Scene_Map.prototype.srpgAIPosition;
    Scene_Map.prototype.srpgAIPosition = function (user, event, action) {
        _Scene_Map_srpgAIPosition.call(this, user, event, action);
        if (!WALK || !user || !event || !$gameTemp.distRouteXY || !$gameTemp.bestXYinMoveList) return;
        try {
            attractWalk(user, event);
        } catch (e) {
            console.error('[DT_AttractTarget] srpgAIPosition', e);
        }
    };

    // Um sorteio novo a cada unidade que decide.
    var _Scene_Map_srpgAICommand = Scene_Map.prototype.srpgAICommand;
    Scene_Map.prototype.srpgAICommand = function () {
        resetRolls();
        try {
            return _Scene_Map_srpgAICommand.apply(this, arguments);
        } finally {
            resetRolls();
        }
    };

    window.DTAttract = {
        chance: attractChance,
        reset: resetRolls
    };
})();
