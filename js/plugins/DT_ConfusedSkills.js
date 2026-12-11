//=============================================================================
// DT_ConfusedSkills.js
//=============================================================================
/*:
 * @plugindesc v1.0 Unidade sob estado de confusao (Hackeado, Paixao
 * Perigosa...) usa as habilidades, nao so o ataque basico. Abaixo dos SRPG_*.
 * @author Walter
 *
 * @help
 * ============================================================================
 * Estados que tomam o controle da unidade
 * ============================================================================
 *
 * Estados com a restricao "Atacar inimigo", "Atacar qualquer um" ou "Atacar
 * aliado" (no projeto: 123 Hackeado e 141 Paixao Perigosa). No SRPG_core a
 * unidade sob eles so usava o ataque basico. Com este plugin:
 *
 * - Inimigo: escolhe a acao pela lista de acoes dele (prioridade e
 *   condicoes), como num turno normal.
 * - Aliado: escolhe como na batalha automatica (SRPG_ActorAISkillControl:
 *   <AIpriority> e <AISkillCondition> das habilidades).
 * - O alvo continua com o SRPG_AIControl, que ja inverte os lados: em
 *   "Atacar aliado", dano vai para os aliados da unidade e cura/buff para os
 *   oponentes dela (ou para ela mesma, se a habilidade for so em si).
 * - A unidade nao mira em si mesma com habilidade contra oponente (dano,
 *   estado ruim), como o SRPG_core ja fazia com o ataque basico.
 * - Area (SRPG_AoE): em "Atacar aliado" a area pega os aliados da unidade no
 *   lugar dos oponentes (e "todos os aliados/oponentes" troca de lado). Sem
 *   isso a IA mirava nos aliados e a area nao achava ninguem. Habilidade
 *   contra oponente em area nao atinge a propria unidade.
 *
 * Fora do modo SRPG nada muda.
 *
 * ----------------------------------------------------------------------------
 * Tag de estado
 * ----------------------------------------------------------------------------
 *   <DT Confused Attack Only>
 *   Sob este estado a unidade volta a usar so o ataque basico (como antes).
 *
 * Fica abaixo do SRPG_core, SRPG_AoE, SRPG_AIControl e
 * SRPG_ActorAISkillControl no Gerenciador de Plugins.
 */

(function () {
    'use strict';

    function isSrpg() {
        return !!$gameSystem && $gameSystem.isSRPGMode() === true;
    }

    function attackOnly(battler) {
        return battler.states().some(function (state) {
            return state.restriction >= 1 && state.restriction <= 3 && !!state.meta['DT Confused Attack Only'];
        });
    }

    function usesSkills(battler) {
        return isSrpg() && battler.isConfused() && !attackOnly(battler);
    }

    //=========================================================================
    // Escolha da acao
    //=========================================================================

    // Mesma escolha do Game_Enemy.makeSrpgActions do SRPG_core fora da
    // confusao.
    var _Game_Enemy_makeConfusionActions = Game_Enemy.prototype.makeConfusionActions;
    Game_Enemy.prototype.makeConfusionActions = function () {
        if (!usesSkills(this)) {
            _Game_Enemy_makeConfusionActions.call(this);
            return;
        }
        var actionList = this.enemy().actions.filter(function (a) {
            if (a.skillId === 1) {
                a.skillId = this.attackSkillId();
            }
            return this.isActionValid(a);
        }, this);
        if (actionList.length > 0) {
            this.selectAllActions(actionList);
        } else {
            _Game_Enemy_makeConfusionActions.call(this);
        }
    };

    var _Game_Actor_makeConfusionActions = Game_Actor.prototype.makeConfusionActions;
    Game_Actor.prototype.makeConfusionActions = function () {
        if (!usesSkills(this)) {
            _Game_Actor_makeConfusionActions.call(this);
            return;
        }
        this.makeAutoBattleActions();
        // (sem nada que possa usar, o SRPG_ActorAISkillControl deixa null:
        // ataque basico)
        for (var i = 0; i < this.numActions(); i++) {
            if (!this.action(i)) this._actions[i] = new Game_Action(this);
            if (!this.action(i).item()) this.action(i).setAttack();
        }
    };

    //=========================================================================
    // Alvo: nao mira em si com acao de oponente (o SRPG_core tambem tira a
    // propria unidade dos alvos na confusao; o SRPG_AIControl nao)
    //=========================================================================
    if (Game_CharacterBase.prototype.targetScore) {
        var _Game_CharacterBase_targetScore = Game_CharacterBase.prototype.targetScore;
        Game_CharacterBase.prototype.targetScore = function (user, action, pos) {
            if (user && usesSkills(user) && action && action.isForOpponent() && !action.isForFriend() &&
                user.event && user.event() === this) {
                return 0;
            }
            return _Game_CharacterBase_targetScore.call(this, user, action, pos);
        };
    }

    //=========================================================================
    // Area: "Atacar aliado" troca os lados
    //=========================================================================

    // fn roda com user.isActor() invertido (o SRPG_AoE decide amigo e
    // oponente so por ele).
    function asOtherSide(user, fn) {
        if (!user || !user.confusionLevel || user.confusionLevel() !== 3 || !usesSkills(user)) return fn();
        var own = Object.prototype.hasOwnProperty.call(user, 'isActor');
        var base = user.isActor;
        user.isActor = function () { return !base.call(this); };
        try {
            return fn();
        } finally {
            if (own) user.isActor = base;
            else delete user.isActor;
        }
    }

    // fn roda com o evento da unidade "apagado" (o SRPG_AoE pula evento
    // apagado): habilidade contra oponente nao atinge quem usa.
    function withoutSelf(user, skill, fn) {
        var ev = user && usesSkills(user) && skill && skill.isForOpponent() && !skill.isForFriend() && user.event ? user.event() : null;
        if (!ev) return fn();
        var own = Object.prototype.hasOwnProperty.call(ev, 'isErased');
        var base = ev.isErased;
        ev.isErased = function () { return true; };
        try {
            return fn();
        } finally {
            if (own) ev.isErased = base;
            else delete ev.isErased;
        }
    }

    if (Game_Temp.prototype.selectArea) {
        var _Game_Temp_selectArea = Game_Temp.prototype.selectArea;
        Game_Temp.prototype.selectArea = function (user, skill) {
            var self = this;
            return withoutSelf(user, skill, function () {
                return asOtherSide(user, function () { return _Game_Temp_selectArea.call(self, user, skill); });
            });
        };
    }

    if (Game_Temp.prototype.correctShape) {
        var _Game_Temp_correctShape = Game_Temp.prototype.correctShape;
        Game_Temp.prototype.correctShape = function (actor, shape) {
            var self = this;
            return asOtherSide(actor, function () { return _Game_Temp_correctShape.call(self, actor, shape); });
        };
    }
})();
