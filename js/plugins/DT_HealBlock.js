//=============================================================================
// DT_HealBlock.js
//=============================================================================
/*:
 * @plugindesc v1.0 Estados que impedem a cura de HP por habilidades e
 * itens (Only One Thing do Psychemon e evolucoes).
 * @author Walter
 *
 * @param Heal Block States
 * @text Estados sem cura
 * @desc IDs dos estados cujo portador nao recupera HP com habilidades
 * nem itens. Separados por virgula.
 * @default 55
 *
 * @help
 * ============================================================================
 * Estados sem cura
 * ============================================================================
 *
 * Quem tem um dos estados do parametro nao recupera HP com habilidades nem
 * itens: a cura da formula (tipo "Recuperar HP") e o efeito "Recuperar HP"
 * ficam em 0. Dano continua normal, e MP nao e afetado.
 *
 * Outras fontes de cura continuam valendo, porque nao passam por uma acao:
 * Obstinacao Canina, Cheiro de Desespero, Pacto de Sangue (SRPG_BondSystem),
 * regeneracao e eventos.
 *
 * Estado 55 "Only One Thing": passivo do Psychemon, Gururumon e Astamon.
 * Antes so os itens com b.isStateAffected(55) na formula e as habilidades
 * .WAV / .WMV / .MP3 / .AVI (pela classe, que nao incluia o Astamon)
 * respeitavam a regra.
 *
 * A previsao de combate (DT_BattlePrediction) usa a mesma regra.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_HealBlock');
    var _blockStates = String(params['Heal Block States'] === undefined ? '55' : params['Heal Block States'])
        .split(/[\s,;]+/)
        .map(Number)
        .filter(function (id) {
            return id > 0;
        });

    // Estado do alvo que impede esta acao de curar HP (ou null).
    Game_Action.prototype.healBlockState = function (target) {
        if (!target || !(this.isSkill() || this.isItem())) return null;
        for (var i = 0; i < _blockStates.length; i++) {
            var stateId = _blockStates[i];
            if ($dataStates[stateId] && target.isStateAffected(stateId)) return $dataStates[stateId];
        }
        return null;
    };

    // Cura da formula (dano negativo).
    var _Game_Action_executeHpDamage = Game_Action.prototype.executeHpDamage;
    Game_Action.prototype.executeHpDamage = function (target, value) {
        if (value < 0 && this.healBlockState(target)) value = 0;
        _Game_Action_executeHpDamage.call(this, target, value);
    };

    // Efeito "Recuperar HP" (so quando cura; efeito negativo e dano).
    var _Game_Action_itemEffectRecoverHp = Game_Action.prototype.itemEffectRecoverHp;
    Game_Action.prototype.itemEffectRecoverHp = function (target, effect) {
        if (target.mhp * effect.value1 + effect.value2 > 0 && this.healBlockState(target)) return;
        _Game_Action_itemEffectRecoverHp.call(this, target, effect);
    };
})();
