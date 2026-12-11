//=============================================================================
// DT_SummonFix.js
//=============================================================================
/*:
 * @plugindesc v1.0 Correcoes do SRPG_Summon: invocar aliado, quadrado
 * ocupado e invocacao repetida em skill de area. Abaixo do SRPG_Summon.
 * @author Walter
 *
 * @param Search Radius
 * @text Distancia de busca
 * @desc Se o quadrado pedido estiver ocupado, procura um livre ate esta
 * distancia (em quadrados). 0 = nao procura (comportamento antigo).
 * @type number
 * @min 0
 * @default 3
 *
 * @param One Summon Per Action
 * @text Uma invocacao por acao
 * @desc O CE da skill roda uma vez para cada alvo da area. Com true, cada
 * chamada de summon() so vale uma vez por acao.
 * @type boolean
 * @default true
 *
 * @param Summon Waits
 * @text Invocado espera o proximo turno
 * @desc Com true, a unidade invocada no turno do proprio lado so age no
 * proximo turno desse lado.
 * @type boolean
 * @default true
 *
 * @help
 * ============================================================================
 * O que este plugin corrige no SRPG_Summon
 * ============================================================================
 *
 * 1) Invocar aliado (this.summon('actor', ...)) dava erro:
 *    "Cannot read property '_defaultPriority' of null". O SRPG_core guarda o
 *    numero do ator em EventToUnit, mas o ator invocado e guardado como
 *    objeto, e $gameActors.actor(objeto) devolvia null. O erro era engolido
 *    pelo YEP e so a animacao aparecia. Agora $gameActors.actor() aceita o
 *    proprio ator.
 *
 * 2) A invocacao vai para a posicao do cursor. Quando o cursor esta numa
 *    unidade (o normal quando um inimigo usa a skill, ja que a IA sempre
 *    mira numa unidade), o quadrado estava ocupado e nada era invocado.
 *    Agora, se o quadrado nao serve, a unidade aparece no quadrado livre
 *    mais perto dele (ate a "Distancia de busca"), dando preferencia ao lado
 *    de quem invocou. O AoESummon nao procura outro quadrado.
 *
 * 3) Em skill com area, o CE da skill roda uma vez para cada alvo atingido.
 *    Antes, isso tentava invocar varias vezes no mesmo lugar. Agora cada
 *    chamada de summon() do CE so vale uma vez por acao. Duas chamadas
 *    iguais no mesmo CE continuam invocando duas unidades.
 *
 * 4) A unidade invocada no turno do proprio lado (inimigo invocando no turno
 *    inimigo, aliado no turno do jogador) espera o proximo turno para agir.
 *
 * A IA so usa uma skill de invocacao se ela tiver um <aiTarget> com nota
 * maior que 0 e um alvo no alcance. Com <aiTarget: 0> o inimigo nunca usa.
 *
 * Fica abaixo do SRPG_Summon no Gerenciador de Plugins.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_SummonFix');
    var searchRadius = params['Search Radius'] !== undefined ? Number(params['Search Radius']) || 0 : 3;
    var onePerAction = String(params['One Summon Per Action'] || 'true') === 'true';
    var summonWaits = String(params['Summon Waits'] || 'true') === 'true';

    if (!Game_Interpreter.prototype.summon) return;

    //=========================================================================
    // 1) Ator invocado guardado como objeto em EventToUnit
    //=========================================================================
    var _Game_Actors_actor = Game_Actors.prototype.actor;
    Game_Actors.prototype.actor = function (actorId) {
        if (actorId instanceof Game_Actor) return actorId;
        return _Game_Actors_actor.call(this, actorId);
    };

    //=========================================================================
    // 3) Identificador da acao atual (para nao repetir a invocacao)
    //=========================================================================
    var actionSerial = 0;

    function isAoEContinuation() {
        return !!($gameTemp.shouldPayCost && $gameTemp.shouldPayCost() === false);
    }

    var _Scene_Map_srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
    Scene_Map.prototype.srpgBattleStart = function (userArray, targetArray) {
        if (!isAoEContinuation()) {
            actionSerial++;
            $gameTemp._dtSummonDone = {};
        }
        return _Scene_Map_srpgBattleStart.apply(this, arguments);
    };

    var _Game_Interpreter_setup = Game_Interpreter.prototype.setup;
    Game_Interpreter.prototype.setup = function (list, eventId) {
        _Game_Interpreter_setup.call(this, list, eventId);
        this._dtSummonCalls = 0;
    };

    function inSrpgAction() {
        return $gameSystem.isSRPGMode() && !!$gameTemp.activeEvent() &&
            $gameSystem.isSubBattlePhase() === 'invoke_action';
    }

    //=========================================================================
    // 2) Quadrado livre mais perto
    //=========================================================================
    function distance(x1, y1, x2, y2) {
        return Math.abs($gameMap.deltaX(x1, x2)) + Math.abs($gameMap.deltaY(y1, y2));
    }

    function findFreeCell(type, summonId, battlerId, x, y) {
        var summoner = $gameTemp.activeEvent();
        var best = null;
        var bestScore = Infinity;
        for (var dy = -searchRadius; dy <= searchRadius; dy++) {
            for (var dx = -searchRadius; dx <= searchRadius; dx++) {
                var d = Math.abs(dx) + Math.abs(dy);
                if (d === 0 || d > searchRadius) continue;
                var cx = $gameMap.roundX(x + dx);
                var cy = $gameMap.roundY(y + dy);
                if (!$gameMap.canSummon(type, summonId, battlerId, cx, cy)) continue;
                var score = d * 1000;
                if (summoner) score += distance(cx, cy, summoner.posX(), summoner.posY());
                if (score < bestScore) {
                    bestScore = score;
                    best = [cx, cy];
                }
            }
        }
        return best;
    }

    var noSearch = false;

    var _Game_Interpreter_AoESummon = Game_Interpreter.prototype.AoESummon;
    Game_Interpreter.prototype.AoESummon = function () {
        noSearch = true;
        try {
            return _Game_Interpreter_AoESummon.apply(this, arguments);
        } finally {
            noSearch = false;
        }
    };

    //=========================================================================
    // summon()
    //=========================================================================
    var _Game_Interpreter_summon = Game_Interpreter.prototype.summon;
    Game_Interpreter.prototype.summon = function (type, summonId, battlerId, level, turn, x, y) {
        var args = Array.prototype.slice.call(arguments);

        if (onePerAction && inSrpgAction()) {
            this._dtSummonCalls = (this._dtSummonCalls || 0) + 1;
            var key = actionSerial + '#' + this._dtSummonCalls + '#' + JSON.stringify(args);
            $gameTemp._dtSummonDone = $gameTemp._dtSummonDone || {};
            if ($gameTemp._dtSummonDone[key]) return;
            $gameTemp._dtSummonDone[key] = true;
        }

        if (x === undefined) x = $gamePlayer.posX();
        if (y === undefined) y = $gamePlayer.posY();
        if (!noSearch && searchRadius > 0 && !$gameMap.canSummon(type, summonId, battlerId, x, y)) {
            var cell = findFreeCell(type, summonId, battlerId, x, y);
            if (!cell) return;
            x = cell[0];
            y = cell[1];
        }

        var eventId = $gameMap.nextEventId();
        args[5] = x;
        args[6] = y;
        _Game_Interpreter_summon.apply(this, args);

        var event = $gameMap.event(eventId);
        if (!(event instanceof Game_SummonEvent)) return;
        if (summonWaits && $gameSystem.isSRPGMode()) {
            var unit = $gameSystem.EventToUnit(eventId);
            if (unit && unit[1] && isOwnPhase(unit[0])) unit[1].setSrpgTurnEnd(true);
        }
    };

    function isOwnPhase(type) {
        var phase = $gameSystem.isBattlePhase();
        if (type === 'actor') return phase === 'actor_phase' || phase === 'auto_actor_phase';
        if (type === 'enemy') return phase === 'enemy_phase';
        return false;
    }
})();
