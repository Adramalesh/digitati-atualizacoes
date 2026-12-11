//=============================================================================
// DT_AISelfTarget.js
//=============================================================================
/*:
 * @plugindesc v1.1 A IA respeita o <aiTarget> das habilidades que so
 * pegam o proprio usuario (alcance 0, sem area) e nao mira em si com
 * alcance minimo. Abaixo do SRPG_AIControl.
 * @author Walter
 *
 * @help
 * ============================================================================
 * Habilidades em si mesmo e a IA
 * ============================================================================
 *
 * No SRPG_AIControl, habilidade de aliado com alcance 0 e sem area nem passa
 * pela formula da IA: o inimigo usa sempre em si. Assim um <aiTarget> como
 * "a.isStateAffected(215) ? -100 : 40" nao impedia de usar de novo.
 *
 * Com este plugin, nessas habilidades a IA calcula a nota do proprio usuario
 * do mesmo jeito que faz com qualquer alvo (TGR x <aiTarget>, range 0,
 * front 1). Nota 0 ou menos: a habilidade sai do sorteio neste turno e o
 * inimigo sorteia outra acao, como acontece com as outras habilidades.
 *
 * So vale para habilidades com <aiTarget> proprio. Sem ele, continua como
 * antes (sempre usa em si).
 *
 * ============================================================================
 * Alcance minimo (v1.1)
 * ============================================================================
 *
 * Em habilidade de alvo unico com <srpgMinRange> 1 ou mais, o SRPG_AIControl
 * contava o proprio usuario como alvo pela casa onde ele ESTA antes de
 * andar. Depois de andar a distancia ate ele mesmo e 0, o canUse recusa e a
 * unidade perde o turno sem fazer nada (ex.: Upload 1MB, Heaven's Heal).
 *
 * Agora o proprio usuario tem nota 0 nessas habilidades: a IA mira um
 * aliado ao alcance ou, sem nenhum, sorteia outra acao. Habilidades com
 * area continuam como antes. A escolha do jogador nao muda.
 *
 * Fica abaixo do SRPG_AIControl e do SRPG_MoveMethod no Gerenciador de
 * Plugins.
 */

(function () {
    'use strict';

    // Mesmo teste do SRPG_AIControl.srpgAITarget ("skills that can only
    // affect yourself").
    function onlySelf(user, action) {
        var item = action.item();
        var isAoE = !!(action.area && action.area() > 0);
        return !isAoE && action.isForFriend() && user.srpgSkillRange(item) <= 0;
    }

    var _Scene_Map_srpgAITarget = Scene_Map.prototype.srpgAITarget;
    Scene_Map.prototype.srpgAITarget = function (user, event, action) {
        var target = _Scene_Map_srpgAITarget.call(this, user, event, action);
        if (!target || target !== event || !action || !action.item()) return target;
        if (!action.item().meta.aiTarget || !onlySelf(user, action)) return target;
        var score = event.targetScore(user, action, { x: event.posX(), y: event.posY() });
        if (score > 0) return target;
        $gameTemp.setTargetEvent(null);
        $gameTemp.clearAIPos();
        return null;
    };

    // Com alcance minimo o usuario nunca alcanca a si mesmo (distancia 0).
    function selfOutOfRange(user, action) {
        var item = action.item();
        var isAoE = !!(action.area && action.area() > 0);
        return !isAoE && user.srpgSkillMinRange(item) > 0;
    }

    var _Game_CharacterBase_targetScore = Game_CharacterBase.prototype.targetScore;
    Game_CharacterBase.prototype.targetScore = function (user, action, pos) {
        if (user && action && action.item() && user.event && user.event() === this &&
            selfOutOfRange(user, action)) {
            return 0;
        }
        return _Game_CharacterBase_targetScore.call(this, user, action, pos);
    };
})();
