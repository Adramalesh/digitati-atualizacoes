/*:
 * @plugindesc Passiva Executado! — Linha Butenmon
 * Mata inimigos comuns com HP <= 10% após um ataque.
 * Requer Switch 1154 ativo (escolhido no sistema de updates).
 * @author Digimon Tactics
 */

(function() {
    'use strict';

    var _applyPostDamageEval = Game_Action.prototype.applyPostDamageEval;
    Game_Action.prototype.applyPostDamageEval = function(target, value) {
        _applyPostDamageEval.call(this, target, value);
        var a = this.subject();
        var b = target;
        if (!$gameSwitches.value(1154)) return;
        if (!a.isActor()) return;
        // Actor IDs da linha: 38 = Buraimon, 39 = Butenmon, 40 = Ultimate
        if (![38, 39, 40].includes(a.actorId())) return;
        if (!b.isEnemy()) return;
        if (b.enemy().meta.boss) return;
        if (b.hpRate() >= 0.10) return;
        if (b.isStateAffected(1)) return;
        if (SceneManager._scene && SceneManager._scene.createCaptionWindow) {
            SceneManager._scene.createCaptionWindow([408, 0], 90, ['\\I[2204] Executado!'], ['', 0, 1, 0], 0);
        }
        b.addState(1);
    };

})();
