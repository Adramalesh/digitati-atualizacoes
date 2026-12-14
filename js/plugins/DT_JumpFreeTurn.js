//=============================================================================
// DT_JumpFreeTurn.js
//=============================================================================
/*:
 * @plugindesc v1.0 Pulo do Macaco Lv2: subir ou descer nao gasta o turno.
 * Abaixo do SRPG_AdvancedInteraction e do DT_JumpLanding.
 * @author Walter
 *
 * @param State
 * @text Estado do Lv2
 * @type state
 * @desc Estado que o pulo Lv2 da (Subir) ou tira (Descer).
 * @default 125
 *
 * @help
 * ============================================================================
 * Pulo sem gastar o turno
 * ============================================================================
 *
 * Quando a unidade usa Subir ou Descer e o pulo da ou tira dela o estado do
 * Lv2 (125, "Pulo do Macaco - No Mapa LVL 2"), o turno dela nao termina.
 * Ela fica como se ainda nao tivesse agido: e so seleciona-la de novo para
 * andar o movimento inteiro a partir do quadrado de chegada, atacar, usar
 * habilidade, esperar ou pular outra vez.
 *
 * O pulo do Lv1 (estado 11) continua gastando o turno.
 *
 * Como o turno nao foi gasto, o pulo do Lv2 nao conta como acao:
 * - nao roda os eventos <type:afterAction> nem o efeito de chao;
 * - nao gasta acao extra (<addActionTimes>).
 * Tudo isso acontece quando a unidade termina o turno de verdade.
 *
 * Nenhum mapa ou evento comum muda: o plugin olha se o estado do Lv2 entrou
 * ou saiu da unidade durante o evento do pulo.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_JumpFreeTurn');
    var LV2_STATE = Number(params['State'] || 125);

    var JUMP_NAMES = { Subir: true, Descer: true };

    function unitOf(event) {
        if (!event) return null;
        var unit = $gameSystem.EventToUnit(event.eventId());
        return unit && unit[1] ? unit : null;
    }

    function isJumpPoint(event) {
        return !!event && event.isType && event.isType() === 'unitEvent' &&
            event.getInteractionName && JUMP_NAMES[event.getInteractionName()] === true;
    }

    //=========================================================================
    // Antes do evento do pulo: guarda se a unidade estava com o estado do Lv2
    //=========================================================================
    var _Scene_Map_startRegularInteraction = Scene_Map.prototype.startRegularInteraction;
    Scene_Map.prototype.startRegularInteraction = function () {
        $gameTemp._dtJumpFree = null;
        var target = $gameTemp.targetEvent();
        var active = $gameTemp.activeEvent();
        var unit = unitOf(active);
        if ($gameSystem.isSRPGMode() && isJumpPoint(target) && unit && unit[0] === 'actor' &&
            $gameSystem.isBattlePhase() === 'actor_phase') {
            $gameTemp._dtJumpFree = {
                eventId: active.eventId(),
                had: unit[1].isStateAffected(LV2_STATE)
            };
        }
        return _Scene_Map_startRegularInteraction.apply(this, arguments);
    };

    //=========================================================================
    // Fim do evento do pulo: com o Lv2, a unidade volta a "nao agiu"
    //=========================================================================
    function freeJumpBattler() {
        var info = $gameTemp._dtJumpFree;
        if (!info) return null;
        if ($gameSystem.isBattlePhase() !== 'actor_phase') return null;
        if ($gameSystem.isSubBattlePhase() !== 'start_Interaction') return null;
        var event = $gameTemp.activeEvent();
        if (!event || event.eventId() !== info.eventId || event.isErased()) return null;
        var unit = unitOf(event);
        if (!unit || unit[0] !== 'actor') return null;
        var battler = unit[1];
        if (!battler.isAlive() || battler.srpgTurnEnd()) return null;
        if (battler.isStateAffected(LV2_STATE) === info.had) return null;
        return battler;
    }

    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        var battler = $gameSystem.isSRPGMode() ? freeJumpBattler() : null;
        $gameTemp._dtJumpFree = null;
        if (!battler) return _Scene_Map_srpgAfterAction.apply(this, arguments);

        // Mesmo fim do srpgAfterAction do core, sem terminar o turno, sem
        // efeito de chao e sem os eventos de depois da acao.
        battler._dtMaaRemain = 0; // DT_MoveAfterAction: o movimento recomeca
        $gameSystem.clearSrpgActorCommandWindowNeedRefresh();
        $gameSystem.clearSrpgActorCommandStatusWindowNeedRefresh();
        $gameTemp.clearMoveTable();
        $gameTemp.clearTargetEvent();
        $gameParty.clearSrpgBattleActors();
        $gameTroop.clearSrpgBattleEnemys();
        $gameTemp.clearActiveEvent();
        $gameSystem.setSubBattlePhase('normal');
    };

    var _Game_System_srpgStartActorTurn = Game_System.prototype.srpgStartActorTurn;
    Game_System.prototype.srpgStartActorTurn = function () {
        $gameTemp._dtJumpFree = null;
        return _Game_System_srpgStartActorTurn.apply(this, arguments);
    };
})();
