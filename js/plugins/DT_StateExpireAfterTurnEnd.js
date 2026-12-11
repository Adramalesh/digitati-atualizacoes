//=============================================================================
// DT_StateExpireAfterTurnEnd.js
//=============================================================================
/*:
 * @plugindesc v1.1 Estados com remocao em "Fim do turno" so perdem turno e saem
 * depois que os eventos de fim de turno terminam.
 * @author Walter
 *
 * @help
 * ============================================================================
 * O que faz
 * ============================================================================
 * No SRPG_core o contador dos estados cai e os estados vencidos saem ANTES dos
 * eventos <type:turnEnd> iniciarem. Como o Fim do Turno (CE 9) roda nesses
 * eventos, um estado de N turnos so disparava os efeitos N-1 vezes, e um
 * estado de 1 turno nao disparava nenhuma.
 *
 * Com este plugin a ordem fica:
 *   1. Fim da rodada: cada unidade anota seus estados com remocao em "Fim do
 *      turno". Regeneracao, buffs e <Custom Turn End Effect> seguem iguais.
 *   2. Os eventos <type:turnEnd> rodam, com os estados ainda ativos.
 *   3. Antes do proximo evento (<type:actorTurn>) ou da fase do jogador, os
 *      contadores anotados caem e os estados vencidos saem.
 *
 * Observacoes
 * - Estado novo durante o Fim do Turno nao perde turno nessa rodada.
 * - Estado reaplicado durante o Fim do Turno segue a regra de reaplicacao
 *   dele: <Reapply Reset Turns> recomeca inteiro; somar e ignorar ainda
 *   descontam o turno da rodada.
 * - Mapa sem evento de fim de turno: os estados saem no quadro seguinte.
 * - Fim da batalha (endSRPG): nada fica pendente, a remocao e imediata.
 * - Estados com remocao em "Fim da acao" nao mudam.
 * - Os buffs seguem caindo antes do Fim do Turno.
 * - SRPGActionTimesSet roda antes da remocao: um estado de duracao limitada
 *   com o traco "+Acoes" valeria mais uma rodada. Hoje nenhum estado tem isso.
 *
 * <Custom Turn End Effect>
 * O SRPG_BuffStatesCore e o SRPG_core chamam esses efeitos, cada um por conta
 * propria, e eles rodavam 2 vezes por unidade. Agora rodam 1 vez: a primeira,
 * antes da regeneracao.
 *
 * Sem comandos de plugin. Colocar depois do SRPG_core e do SRPG_TurnEndEffects.
 */

(function () {
    'use strict';

    var TIMING_TURN_END = 2;
    var EVENT_TYPE_TURN_END = 'turnEnd';
    var REAPPLY_RESET = 1; // YEP_BuffsStatesCore: 0 ignora, 1 reseta, 2 soma

    var _insideTurnEnd = false;
    var _endingBattle = false;
    var _turnEndEffectsDone = false;

    function shouldDefer() {
        return _insideTurnEnd && !_endingBattle && SceneManager._scene instanceof Scene_Map;
    }

    function isNextEventTurnEnd() {
        if (!$gameTemp.isSrpgEventList()) return false;
        return $gameTemp._SrpgEventList[0].isType() === EVENT_TYPE_TURN_END;
    }

    //=========================================================================
    // Adiar a queda do contador e a remocao
    //=========================================================================
    var _Game_Battler_onTurnEnd = Game_Battler.prototype.onTurnEnd;
    Game_Battler.prototype.onTurnEnd = function () {
        if (!$gameSystem.isSRPGMode()) return _Game_Battler_onTurnEnd.apply(this, arguments);
        this.dtExpireStates();
        _insideTurnEnd = true;
        _turnEndEffectsDone = false;
        try {
            return _Game_Battler_onTurnEnd.apply(this, arguments);
        } finally {
            _insideTurnEnd = false;
        }
    };

    var _Game_Battler_onTurnEndStateEffects = Game_Battler.prototype.onTurnEndStateEffects;
    Game_Battler.prototype.onTurnEndStateEffects = function () {
        if (_insideTurnEnd && _turnEndEffectsDone) return;
        _turnEndEffectsDone = true;
        _Game_Battler_onTurnEndStateEffects.apply(this, arguments);
    };

    var _Game_BattlerBase_updateSrpgStateTurns = Game_BattlerBase.prototype.updateSrpgStateTurns;
    Game_BattlerBase.prototype.updateSrpgStateTurns = function (timing) {
        if (timing !== TIMING_TURN_END || !shouldDefer()) {
            return _Game_BattlerBase_updateSrpgStateTurns.apply(this, arguments);
        }
        this._dtExpirePending = this._states.filter(function (stateId) {
            return $dataStates[stateId].autoRemovalTiming === TIMING_TURN_END;
        });
        $gameSystem._dtExpirePending = true;
    };

    var _Game_Battler_removeStatesAuto = Game_Battler.prototype.removeStatesAuto;
    Game_Battler.prototype.removeStatesAuto = function (timing) {
        if (timing === TIMING_TURN_END && shouldDefer()) return;
        _Game_Battler_removeStatesAuto.apply(this, arguments);
    };

    function forgetPending(battler, stateId) {
        var pending = battler._dtExpirePending;
        var index = pending ? pending.indexOf(stateId) : -1;
        if (index >= 0) pending.splice(index, 1);
    }

    // Saiu durante o Fim do Turno: se voltar, e um estado novo.
    var _Game_BattlerBase_eraseState = Game_BattlerBase.prototype.eraseState;
    Game_BattlerBase.prototype.eraseState = function (stateId) {
        _Game_BattlerBase_eraseState.apply(this, arguments);
        forgetPending(this, stateId);
    };

    // <Reapply Reset Turns> recomeca a contagem. Nas regras de somar e ignorar
    // o turno da rodada continua sendo descontado, como antes do plugin.
    var _Game_BattlerBase_resetStateCounts = Game_BattlerBase.prototype.resetStateCounts;
    Game_BattlerBase.prototype.resetStateCounts = function (stateId) {
        _Game_BattlerBase_resetStateCounts.apply(this, arguments);
        if ($dataStates[stateId].reapplyRules === REAPPLY_RESET) forgetPending(this, stateId);
    };

    //=========================================================================
    // Aplicar o que ficou pendente
    //=========================================================================
    Game_Battler.prototype.dtExpireStates = function () {
        var pending = this._dtExpirePending;
        if (!pending) return;
        this._dtExpirePending = null;
        pending.forEach(function (stateId) {
            if (this.isStateAffected(stateId) && this._stateTurns[stateId] > 0) {
                this._stateTurns[stateId]--;
            }
        }, this);
        this.removeStatesAuto(TIMING_TURN_END);
        this.clearResult();
    };

    Game_System.prototype.dtExpirePendingStates = function () {
        if (!this._dtExpirePending) return;
        this._dtExpirePending = false;
        $gameMap.events().forEach(function (event) {
            var unit = this.EventToUnit(event.eventId());
            if (unit && (unit[0] === 'actor' || unit[0] === 'enemy')) unit[1].dtExpireStates();
        }, this);
        // O SRPG_AuraSkill pede o recalculo no inicio da fase, antes da remocao.
        if ($gameTemp.setSrpgRequestRefreshAura) $gameTemp.setSrpgRequestRefreshAura('all');
    };

    // Roda antes da logica de fases do Scene_Map no mesmo quadro, entao os
    // estados ja sairam quando o jogador pode agir.
    var _Game_Map_setupStartingMapEvent = Game_Map.prototype.setupStartingMapEvent;
    Game_Map.prototype.setupStartingMapEvent = function () {
        if ($gameSystem._dtExpirePending && !isNextEventTurnEnd()) {
            $gameSystem.dtExpirePendingStates();
        }
        return _Game_Map_setupStartingMapEvent.apply(this, arguments);
    };

    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        this.dtExpirePendingStates();
        _endingBattle = true;
        try {
            _Game_System_endSRPG.apply(this, arguments);
        } finally {
            _endingBattle = false;
        }
    };
})();
