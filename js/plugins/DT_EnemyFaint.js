//=============================================================================
// DT_EnemyFaint.js
//=============================================================================
/*:
 * @plugindesc v1.1 Desmaio dos inimigos: o golpe que zeraria o HP derruba em
 * vez de matar, e quem esta caido nao leva mais dano.
 * @author Walter
 *
 * @help
 * ============================================================================
 * Notetag de estado
 * ============================================================================
 *
 *   <DT Enemy Faint: 26>
 *
 * Quem tem um estado com esta notetag (normalmente passivo, como o 27
 * "Desmaio - Inimigo - Passiva") desmaia em vez de morrer: quando o HP
 * chegaria a 0, recebe o estado indicado (26 "Desmaiou - Inimigo"), que
 * resiste a Morte e deixa a unidade caida com HP 0.
 *
 * A regra vale para qualquer perda de HP, porque fica no gainHp:
 *  - golpes de habilidades e itens, ja com os bonus do SRPG_BondSystem
 *    (antes o React Effect comparava o dano sem esses bonus e o inimigo
 *    morria direto);
 *  - efeito "Recuperar HP" negativo;
 *  - DanoHP do SRPG_TurnEndEffects (veneno, estados 2 e 53; estado 260) e
 *    scripts de fim de turno que usam gainHp;
 *  - comando "Mudar HP" de evento com morte permitida.
 *
 * Quem ja esta caido:
 *  - nao leva dano de nenhuma fonte (golpe extra, ataque repetido, veneno,
 *    fim de turno, evento): o dano e ignorado e a unidade continua caida,
 *    sem popup;
 *  - recupera HP de qualquer fonte: levanta e perde o estado de desmaio.
 *
 * Nao e afetado: estados que adicionam Morte direto (morte instantanea)
 * continuam matando.
 */

(function () {
    'use strict';

    var FAINT_TAG = /<DT Enemy Faint:\s*(\d+)\s*>/i;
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

    Game_Battler.prototype.dtFaintStateId = function () {
        var states = this.states();
        for (var i = 0; i < states.length; i++) {
            var id = stateFaintId(states[i]);
            if (id > 0 && $dataStates[id]) return id;
        }
        return 0;
    };

    var _Game_Battler_gainHp = Game_Battler.prototype.gainHp;
    Game_Battler.prototype.gainHp = function (value) {
        var faintId = this.dtFaintStateId();
        if (!faintId) {
            _Game_Battler_gainHp.call(this, value);
            return;
        }
        var fainted = this.isStateAffected(faintId);
        if (value < 0 && this.hp > 0 && this.hp + value <= 0 && this.isAlive()) {
            // O MV nao deixa por de novo um estado tirado no mesmo resultado
            // (ex.: levantou com cura e caiu de novo no mesmo fim de turno).
            var removed = this._result.removedStates;
            var index = removed.indexOf(faintId);
            if (index >= 0) removed.splice(index, 1);
            this.addState(faintId);
        } else if (value < 0 && this.hp <= 0 && fainted) {
            // Caido nao leva dano: nenhum golpe finaliza quem desmaiou.
            this._result.hpDamage = 0;
            this._result.hpAffected = false;
            return;
        }
        _Game_Battler_gainHp.call(this, value);
        if (this.hp > 0 && this.isStateAffected(faintId)) this.removeState(faintId);
    };
})();
