//=============================================================================
// DT_ForceActionFix.js
//=============================================================================
/*:
 * @plugindesc v1.0 Acao forcada (useMapForceAction) funciona com unidades
 * que ja agiram. Abaixo do SRPG_ForceAction e do SRPG_DynamicAction.
 * @author Walter
 *
 * @param Keep Turn
 * @text Acao forcada nao gasta o turno
 * @desc Com true, a unidade forcada volta ao estado de antes (se ainda nao
 * tinha agido, continua podendo agir).
 * @type boolean
 * @default true
 *
 * @help
 * ============================================================================
 * O problema
 * ============================================================================
 *
 * O SRPG_core deixa a acao forcada passar mesmo quando a unidade nao poderia
 * usar a skill (sem MP, <Custom Requirement> falso, fora do alcance...). O
 * SRPG_DynamicAction, que roda toda skill com D-Motion / D-Animation, nao
 * tem essa excecao: cancelava a acao forcada se canUse() desse falso.
 *
 * Isso acontecia quase sempre com quem ja agiu no turno, porque ja gastou o
 * MP. Ex.: no mapa 467 o XV-Mon ataca com X-Laser e fica sem os 150 de MP
 * do Strong Crunch; quando o Paildramon usa Esgrima, o CE 80 forca o
 * Strong Crunch e o golpe era cancelado sem aviso.
 *
 * ============================================================================
 * O que muda
 * ============================================================================
 *
 * - Na acao forcada, a skill sempre pode ser usada (como no RPG Maker,
 *   onde acao forcada ignora o canUse). Unidade morta ou paralisada continua
 *   sem agir. O custo continua gratis (SRPG_ForceAction).
 *
 * - "Acao forcada nao gasta o turno": a unidade forcada termina com o mesmo
 *   estado de antes (agiu / nao agiu e numero de acoes). Assim nao e
 *   preciso <addActionTimes: 1> na skill forcada so para nao perder a vez.
 *   As skills que ja tem essa tag continuam funcionando igual.
 *
 * - useMapForceAction chamado sem nenhuma acao em andamento (por exemplo,
 *   num evento de inicio de turno) dava erro. Agora a acao forcada roda
 *   assim que o mapa estiver livre.
 *
 * Fica abaixo do SRPG_ForceAction e do SRPG_DynamicAction no Gerenciador
 * de Plugins.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_ForceActionFix');
    var keepTurn = String(params['Keep Turn'] || 'true') === 'true';

    if (!Game_Battler.prototype.useMapForceAction) return;

    //=========================================================================
    // canUse liberado na fase 'start' de uma acao forcada
    //=========================================================================
    var _Scene_Map_srpgInvokeMapSkill = Scene_Map.prototype.srpgInvokeMapSkill;
    Scene_Map.prototype.srpgInvokeMapSkill = function (data) {
        var action = data && data.action;
        if (!data || data.phase !== 'start' || !action || !action._forcing || !data.user) {
            return _Scene_Map_srpgInvokeMapSkill.apply(this, arguments);
        }
        var user = data.user;
        var item = action.item();
        var hadOwn = Object.prototype.hasOwnProperty.call(user, 'canUse');
        var ownCanUse = user.canUse;
        user.canUse = function (it) {
            if (it === item) return true;
            return ownCanUse.call(this, it);
        };
        try {
            return _Scene_Map_srpgInvokeMapSkill.apply(this, arguments);
        } finally {
            if (hadOwn) user.canUse = ownCanUse;
            else delete user.canUse;
        }
    };

    //=========================================================================
    // A acao forcada nao gasta o turno da unidade forcada
    //=========================================================================
    var _Game_BattlerBase_setSrpgTurnEnd = Game_BattlerBase.prototype.setSrpgTurnEnd;
    Game_BattlerBase.prototype.setSrpgTurnEnd = function (flag) {
        if (flag && this._dtForceHold) return;
        _Game_BattlerBase_setSrpgTurnEnd.call(this, flag);
    };

    var _Scene_Map_mapForceAction = Scene_Map.prototype.mapForceAction;
    Scene_Map.prototype.mapForceAction = function (skill, user, target) {
        var unit = $gameSystem.EventToUnit(user);
        var battler = unit && unit[1];
        var snapshot = battler ? {
            eventId: user,
            battler: battler,
            turnEnd: !!battler.srpgTurnEnd(),
            times: battler.SRPGActionTimes()
        } : null;
        _Scene_Map_mapForceAction.apply(this, arguments);
        var started = $gameSystem.isSubBattlePhase() === 'invoke_action' &&
            $gameTemp.activeEvent() && $gameTemp.activeEvent().eventId() === user;
        if (keepTurn && snapshot && started) $gameTemp._dtForceSnapshot = snapshot;
    };

    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        var snap = $gameTemp._dtForceSnapshot;
        var active = $gameTemp.activeEvent();
        if (!snap || !active || active.eventId() !== snap.eventId) {
            return _Scene_Map_srpgAfterAction.apply(this, arguments);
        }
        $gameTemp._dtForceSnapshot = null;
        var battler = snap.battler;
        if (!snap.turnEnd) battler._dtForceHold = true;
        try {
            _Scene_Map_srpgAfterAction.apply(this, arguments);
        } finally {
            battler._dtForceHold = false;
            battler._SRPGActionTimes = snap.times;
        }
    };

    function clearSnapshot() {
        $gameTemp._dtForceSnapshot = null;
        $gameTemp._dtForceQueue = [];
    }

    var _Game_System_srpgStartActorTurn = Game_System.prototype.srpgStartActorTurn;
    Game_System.prototype.srpgStartActorTurn = function () {
        clearSnapshot();
        _Game_System_srpgStartActorTurn.apply(this, arguments);
    };

    var _Game_System_srpgStartEnemyTurn = Game_System.prototype.srpgStartEnemyTurn;
    Game_System.prototype.srpgStartEnemyTurn = function () {
        $gameTemp._dtForceSnapshot = null;
        _Game_System_srpgStartEnemyTurn.apply(this, arguments);
    };

    //=========================================================================
    // useMapForceAction sem acao em andamento
    //=========================================================================
    var _Game_Battler_useMapForceAction = Game_Battler.prototype.useMapForceAction;
    Game_Battler.prototype.useMapForceAction = function (skillID, targetID) {
        if (!$gameSystem.isSRPGMode()) return;
        if ($gameTemp.activeEvent()) {
            return _Game_Battler_useMapForceAction.apply(this, arguments);
        }
        var event = this.event();
        if (!event) return;
        $gameTemp._dtForceQueue = $gameTemp._dtForceQueue || [];
        $gameTemp._dtForceQueue.push([Number(skillID), event.eventId(), Number(targetID)]);
    };

    function canRunQueued() {
        if ($gameMap.isEventRunning() || $gameTemp.activeEvent()) return false;
        var phase = $gameSystem.isBattlePhase();
        var sub = $gameSystem.isSubBattlePhase();
        if (phase === 'actor_phase') return sub === 'normal';
        if (phase === 'enemy_phase') return sub === 'enemy_command';
        if (phase === 'auto_actor_phase') return sub === 'auto_actor_command';
        return false;
    }

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        var queue = $gameTemp._dtForceQueue;
        if (queue && queue.length > 0 && $gameSystem.isSRPGMode() && canRunQueued()) {
            var next = queue.shift();
            this.mapForceAction(next[0], next[1], next[2]);
        }
        _Scene_Map_update.apply(this, arguments);
    };
})();
