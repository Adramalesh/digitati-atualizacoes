//=============================================================================
// DT_AgentFaint.js
//=============================================================================
/*:
 * @plugindesc v1.1 Desmaio dos agentes: quando o HP chega a 0 por qualquer
 * fonte, o agente recebe o estado de desmaio na hora. Quem desmaia vira para baixo.
 * @author Walter
 *
 * @help
 * ============================================================================
 * Notetag de estado
 * ============================================================================
 *
 *   <DT Agent Faint: 20>
 *
 * Quem tem um estado com esta notetag (o passivo 19 "Desmaiou - Passiva" dos
 * agentes) recebe o estado indicado (20 "Desmaiou") assim que o HP chega a
 * 0 numa batalha SRPG, venha o dano de onde vier.
 *
 * Antes so funcionava com golpes (Custom Respond Effect do estado 19) e no
 * Custom Turn End Effect, que roda antes do veneno e da regeneracao. Dano
 * que usa gainHp direto ficava sem desmaio e o agente ficava de pe com 0 de
 * HP:
 *  - DanoHP do SRPG_TurnEndEffects (veneno, estados 2, 53 e 260);
 *  - regeneracao negativa e scripts de fim de turno;
 *  - comando "Mudar HP" de evento;
 *  - custo de HP e outros efeitos de plugin.
 *
 * O estado 19 continua resistindo a Morte; este plugin so poe o desmaio.
 * Levantar continua igual: o estado 20 sai quando o agente recebe uma acao e
 * fica com HP acima de 0 (Custom Respond Effect do estado 20).
 *
 * ============================================================================
 * Direcao ao desmaiar (v1.1)
 * ============================================================================
 *
 * No momento em que uma unidade (agente ou inimigo) recebe um estado com
 * <idleMotion:caido> (20 "Desmaiou" e 26 "Desmaiou - Inimigo"), ela vira para
 * baixo no mapa. So acontece na hora do desmaio: depois disso a direcao fica
 * livre para mudar normalmente (ex.: ao levantar e andar).
 *
 * Fora do modo SRPG nada muda. Colocar depois dos plugins SRPG.
 */

(function () {
    'use strict';

    var FAINT_TAG = /<DT Agent Faint:\s*(\d+)\s*>/i;
    var _faintCache = {};

    function stateFaintId(state) {
        if (!state) return 0;
        var cached = _faintCache[state.id];
        if (cached && cached.note === state.note) return cached.id;
        var match = (state.note || '').match(FAINT_TAG);
        var id = match ? Number(match[1]) : 0;
        _faintCache[state.id] = { note: state.note, id: id };
        return id;
    }

    Game_Battler.prototype.dtAgentFaintStateId = function () {
        var states = this.states();
        for (var i = 0; i < states.length; i++) {
            var id = stateFaintId(states[i]);
            if (id > 0 && $dataStates[id]) return id;
        }
        return 0;
    };

    Game_Battler.prototype.dtCheckAgentFaint = function () {
        if (this._dtAgentFaintBusy) return;
        if (!$gameSystem || !$gameSystem.isSRPGMode()) return;
        if (this.hp > 0 || !this.isAppeared() || this.isDeathStateAffected()) return;
        var faintId = this.dtAgentFaintStateId();
        if (!faintId || this.isStateAffected(faintId)) return;
        this._dtAgentFaintBusy = true;
        try {
            // O MV nao deixa por de novo um estado tirado no mesmo resultado
            // (ex.: levantou com cura e caiu de novo na mesma rodada).
            var removed = this._result && this._result.removedStates;
            if (removed) {
                var index = removed.indexOf(faintId);
                if (index >= 0) removed.splice(index, 1);
            }
            this.addState(faintId);
        } finally {
            this._dtAgentFaintBusy = false;
        }
    };

    // setHp chama refresh; refresh pega qualquer mudanca de HP (gainHp,
    // setHp, evento) e tambem a passiva aparecendo com HP ja em 0.
    var _Game_Battler_refresh = Game_Battler.prototype.refresh;
    Game_Battler.prototype.refresh = function () {
        _Game_Battler_refresh.apply(this, arguments);
        this.dtCheckAgentFaint();
    };

    //-------------------------------------------------------------------------
    // Vira para baixo ao desmaiar
    //-------------------------------------------------------------------------
    var DIRECTION_DOWN = 2;

    function isFaintPoseState(stateId) {
        var state = $dataStates[stateId];
        var motion = state && state.meta.idleMotion;
        return typeof motion === 'string' && motion.trim().toLowerCase() === 'caido';
    }

    // addNewState so roda quando o estado entra de verdade, entao reaplicar o
    // desmaio em quem ja esta caido nao mexe na direcao.
    var _Game_BattlerBase_addNewState = Game_BattlerBase.prototype.addNewState;
    Game_BattlerBase.prototype.addNewState = function (stateId) {
        _Game_BattlerBase_addNewState.apply(this, arguments);
        if (!$gameSystem || !$gameSystem.isSRPGMode() || !isFaintPoseState(stateId)) return;
        var event = this.event();
        // Direto no campo: setDirection e ignorado com "Direcao Fixa" ligada.
        if (event) event._direction = DIRECTION_DOWN;
    };
})();
