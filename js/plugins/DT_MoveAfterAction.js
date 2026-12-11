//=============================================================================
// DT_MoveAfterAction.js
//=============================================================================
/*:
 * @plugindesc v1.0 Depois de agir, a unidade com <DT Move After Action>
 * anda com o movimento que sobrou. Abaixo dos plugins SRPG.
 * @author Walter
 *
 * @help
 * ============================================================================
 * Andar depois de agir
 * ============================================================================
 *
 * Notetag (armadura/Digicore, arma, estado, classe ou ator):
 *
 *   <DT Move After Action>
 *
 * O aliado que tiver a tag, depois de atacar (ou usar skill / item), pode
 * andar de novo com os pontos de movimento que nao usou antes da acao.
 * Exemplo: movimento 4, andou 1 quadrado e atacou -> ainda anda 3.
 * Se atacou sem sair do lugar, anda o movimento inteiro.
 *
 * Nesse segundo movimento o menu so tem "Esperar". Cancelar (no lugar de
 * escolher o quadrado) termina o turno ali mesmo. O efeito de chao conta
 * so no quadrado onde a unidade termina.
 *
 * Nao vale:
 * - para "Esperar" (sem acao nao ha segundo movimento);
 * - para inimigos nem para aliados em batalha automatica;
 * - para acao forcada (useMapForceAction);
 * - quando a unidade ainda tem outra acao no turno (<addActionTimes>),
 *   so depois da ultima.
 *
 * Fica abaixo dos plugins SRPG (e do DT_ForceActionFix) no Gerenciador de
 * Plugins.
 */

(function () {
    'use strict';

    var TAG = 'DT Move After Action';

    var coreParams = PluginManager.parameters('SRPG_core');
    var autoBattleStateId = Number(coreParams['srpgAutoBattleStateId'] || 0);

    //=========================================================================
    // Quem pode
    //=========================================================================
    function hasTag(battler) {
        if (!battler || !battler.isActor()) return false;
        if (battler.actor().meta[TAG]) return true;
        if (battler.currentClass() && battler.currentClass().meta[TAG]) return true;
        var equips = battler.equips();
        for (var i = 0; i < equips.length; i++) {
            if (equips[i] && equips[i].meta[TAG]) return true;
        }
        var states = battler.states();
        for (var j = 0; j < states.length; j++) {
            if (states[j] && states[j].meta[TAG]) return true;
        }
        return false;
    }

    // Outros plugins podem liberar o segundo movimento (DT_GuardianAngel).
    Game_Battler.prototype.dtCanMoveAfterAction = function () {
        return hasTag(this);
    };

    function isAutoBattle(battler) {
        if (battler.isAutoBattle()) return true;
        return autoBattleStateId > 0 && battler.isStateAffected(autoBattleStateId);
    }

    function unitOf(event) {
        if (!event) return null;
        var unit = $gameSystem.EventToUnit(event.eventId());
        return unit && unit[1] ? unit : null;
    }

    function maaBattler() {
        var unit = unitOf($gameTemp.activeEvent());
        return unit && unit[1]._dtMaaActive ? unit[1] : null;
    }

    //=========================================================================
    // Movimento que sobrou (gravado quando o jogador escolhe o quadrado)
    //=========================================================================
    var _Game_Event_srpgMoveRouteForce = Game_Event.prototype.srpgMoveRouteForce;
    Game_Event.prototype.srpgMoveRouteForce = function (array) {
        if ($gameSystem.isSRPGMode() && this === $gameTemp.activeEvent() &&
            $gameSystem.isBattlePhase() === 'actor_phase' &&
            $gameSystem.isSubBattlePhase() === 'actor_move') {
            var unit = unitOf(this);
            if (unit && unit[0] === 'actor' && !unit[1]._dtMaaActive) {
                var x = this.posX();
                var y = this.posY();
                for (var i = 1; i < array.length; i++) {
                    x = $gameMap.roundXWithDirection(x, array[i]);
                    y = $gameMap.roundYWithDirection(y, array[i]);
                }
                var table = $gameTemp._MoveTable;
                var cell = table && table[x] ? table[x][y] : null;
                unit[1]._dtMaaRemain = cell ? Math.max(Number(cell[0]) || 0, 0) : 0;
            }
        }
        _Game_Event_srpgMoveRouteForce.call(this, array);
    };

    var _Game_Actor_srpgMove = Game_Actor.prototype.srpgMove;
    Game_Actor.prototype.srpgMove = function () {
        var n = _Game_Actor_srpgMove.call(this);
        if (this._dtMaaActive) return Math.min(n, this._dtMaaMove || 0);
        return n;
    };

    // Sem quadrados de alcance de ataque no segundo movimento
    var _Game_CharacterBase_makeRangeTable = Game_CharacterBase.prototype.makeRangeTable;
    Game_CharacterBase.prototype.makeRangeTable = function () {
        if ($gameSystem.isSRPGMode() && maaBattler()) return;
        return _Game_CharacterBase_makeRangeTable.apply(this, arguments);
    };

    //=========================================================================
    // Depois da acao
    //=========================================================================
    var _Game_BattlerBase_setSrpgTurnEnd = Game_BattlerBase.prototype.setSrpgTurnEnd;
    Game_BattlerBase.prototype.setSrpgTurnEnd = function (flag) {
        if (flag && this._dtMaaHold) return;
        _Game_BattlerBase_setSrpgTurnEnd.call(this, flag);
    };

    var _Game_Battler_srpgCheckFloorEffect = Game_Battler.prototype.srpgCheckFloorEffect;
    Game_Battler.prototype.srpgCheckFloorEffect = function (x, y) {
        if (this._dtMaaHold) return;
        return _Game_Battler_srpgCheckFloorEffect.call(this, x, y);
    };

    var waiting = false;

    var _Scene_Map_commandWait = Scene_Map.prototype.commandWait;
    Scene_Map.prototype.commandWait = function () {
        if (maaBattler()) {
            // O fim da acao (estados de "fim da acao") ja contou no ataque.
            this.srpgAfterAction();
            return;
        }
        waiting = true;
        try {
            _Scene_Map_commandWait.apply(this, arguments);
        } finally {
            waiting = false;
        }
    };

    // _dtMaaRemain so existe entre o movimento escolhido pelo jogador e o fim
    // da acao. Acao forcada de outra unidade nunca encontra o valor gravado.
    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        var event = $gameTemp.activeEvent();
        var unit = unitOf(event);
        var battler = unit && unit[1];

        // Fim do segundo movimento
        if (battler && battler._dtMaaActive) {
            battler._dtMaaActive = false;
            battler._dtMaaMove = 0;
            battler._dtMaaRemain = 0;
            $gameTemp._dtMaaEventId = 0;
            return _Scene_Map_srpgAfterAction.apply(this, arguments);
        }

        var eligible = !!battler && !waiting && unit[0] === 'actor' &&
            $gameSystem.isBattlePhase() === 'actor_phase' &&
            battler._dtMaaRemain > 0 && battler.SRPGActionTimes() <= 1 &&
            !isAutoBattle(battler) && battler.dtCanMoveAfterAction();

        if (!eligible) {
            if (battler) battler._dtMaaRemain = 0;
            return _Scene_Map_srpgAfterAction.apply(this, arguments);
        }

        battler._dtMaaHold = true;
        try {
            _Scene_Map_srpgAfterAction.apply(this, arguments);
        } finally {
            battler._dtMaaHold = false;
        }

        // Area em sequencia (SRPG_AoE) ou acao forcada do mesmo: decide no fim.
        if ($gameSystem.isSubBattlePhase() === 'invoke_action' && $gameTemp.activeEvent() === event) return;

        if (battler.isAlive() && battler.canMove() && !event.isErased() && !battler.srpgTurnEnd()) {
            battler._dtMaaMove = battler._dtMaaRemain;
            $gameTemp._dtMaaPending = event.eventId();
        } else if (!battler.srpgTurnEnd()) {
            battler.setSrpgTurnEnd(true);
        }
        battler._dtMaaRemain = 0;
    };

    //=========================================================================
    // Comeca / termina o segundo movimento
    //=========================================================================
    function isIdleActorPhase() {
        return $gameSystem.isBattlePhase() === 'actor_phase' &&
            $gameSystem.isSubBattlePhase() === 'normal' &&
            !$gameTemp.activeEvent() && !$gameMap.isEventRunning();
    }

    Scene_Map.prototype.dtStartMoveAfterAction = function (eventId) {
        var event = $gameMap.event(eventId);
        var unit = unitOf(event);
        if (!unit || event.isErased() || !unit[1].isAlive() || !unit[1].canMove() ||
            unit[1].srpgTurnEnd() || !(unit[1]._dtMaaMove > 0)) {
            if (unit && !unit[1].srpgTurnEnd()) unit[1].setSrpgTurnEnd(true);
            return;
        }
        var battler = unit[1];
        battler._dtMaaActive = true;
        $gameTemp._dtMaaEventId = eventId;
        $gameTemp.setActiveEvent(event);
        $gameSystem.srpgMakeMoveTable(event);
        $gameParty.pushSrpgBattleActors(battler);
        $gameTemp.reserveOriginalPos(event.posX(), event.posY());
        $gameSystem.setSrpgActorCommandStatusWindowNeedRefresh(unit);
        if ($gameTemp.setResetMoveList) $gameTemp.setResetMoveList(true);
        $gameTemp.setAutoMoveDestinationValid(true);
        $gameTemp.setAutoMoveDestination(event.posX(), event.posY());
        $gameSystem.setSubBattlePhase('actor_move');
    };

    // Cancelou no segundo movimento: fica onde esta e termina o turno.
    Scene_Map.prototype.dtFinishMoveAfterAction = function (eventId) {
        var event = $gameMap.event(eventId);
        var unit = unitOf(event);
        $gameTemp._dtMaaEventId = 0;
        if (!unit || !unit[1]._dtMaaActive) return;
        $gameTemp.setActiveEvent(event);
        this.srpgAfterAction();
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        if ($gameSystem.isSRPGMode()) {
            if ($gameTemp._dtMaaPending && isIdleActorPhase()) {
                var pending = $gameTemp._dtMaaPending;
                $gameTemp._dtMaaPending = 0;
                this.dtStartMoveAfterAction(pending);
            }
        }
        _Scene_Map_update.apply(this, arguments);
        if ($gameSystem.isSRPGMode() && $gameTemp._dtMaaEventId && isIdleActorPhase()) {
            this.dtFinishMoveAfterAction($gameTemp._dtMaaEventId);
        }
    };

    // So "Esperar" no menu do segundo movimento. A lista e montada normalmente
    // (o BOB_BattleCommandList precisa do proprio contexto) e depois filtrada.
    var _Window_ActorCommand_makeCommandList = Window_ActorCommand.prototype.makeCommandList;
    Window_ActorCommand.prototype.makeCommandList = function () {
        _Window_ActorCommand_makeCommandList.call(this);
        if ($gameSystem.isSRPGMode() && this._actor && this._actor._dtMaaActive) {
            this._list = this._list.filter(function (command) {
                return command.symbol === 'wait';
            });
            if (this._list.length === 0) this.addCommand('Esperar', 'wait');
        }
    };

    //=========================================================================
    // Limpeza
    //=========================================================================
    function clearBattler(battler) {
        battler._dtMaaActive = false;
        battler._dtMaaHold = false;
        battler._dtMaaMove = 0;
        battler._dtMaaRemain = 0;
    }

    var _Game_Battler_onTurnEnd = Game_Battler.prototype.onTurnEnd;
    Game_Battler.prototype.onTurnEnd = function () {
        if ($gameSystem.isSRPGMode()) clearBattler(this);
        _Game_Battler_onTurnEnd.apply(this, arguments);
    };

    var _Game_System_srpgStartActorTurn = Game_System.prototype.srpgStartActorTurn;
    Game_System.prototype.srpgStartActorTurn = function () {
        $gameTemp._dtMaaPending = 0;
        $gameTemp._dtMaaEventId = 0;
        _Game_System_srpgStartActorTurn.apply(this, arguments);
    };
})();
