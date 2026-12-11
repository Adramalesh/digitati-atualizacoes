//=============================================================================
// DT_JumpHighGround.js
//=============================================================================
/*:
 * @plugindesc v1.0 Pulo do Macaco: no alto o terreno não bloqueia a visão das habilidades.
 * @author DigiTati
 *
 * @param States
 * @text Estados do alto
 * @desc IDs dos estados de quem está no alto, separados por vírgula.
 * @default 11,125
 *
 * @param Through Terrain
 * @text Terreno que não bloqueia
 * @type number
 * @min 0
 * @max 7
 * @desc Do alto, terrain tags até este número não bloqueiam a linha de visão
 * (<srpgLoS>). 4 é o valor da antiga Baby Sling do alto (skill 18).
 * @default 4
 *
 * @help
 * Antes, o CE 45 trocava as habilidades de Koemon e Hanumon quando subiam
 * (3 -> 18, 6 -> 19, 39 -> 43). Agora o pulo só dá o estado 11 ou 125 (o
 * buff) e as habilidades continuam as mesmas.
 *
 * As versões do alto atiravam por cima do terreno; as normais usam <srpgLoS>
 * e, do alto, quase 4 em cada 10 casas próximas ficavam sem visão. Este
 * plugin leva essa vantagem para o estado: com um dos estados acima, terrain
 * tags até "Terreno que não bloqueia" deixam de bloquear a visão de qualquer
 * habilidade da unidade. Unidades e objetos continuam bloqueando como a
 * própria habilidade manda.
 *
 * Coloque abaixo de SRPG_RangeControl.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_JumpHighGround');
    var HIGH_STATES = String(params['States'] || '11,125').split(',')
        .map(function (s) { return Number(s.trim()); })
        .filter(function (id) { return id > 0; });
    var HIGH_TAG = Number(params['Through Terrain'] || 4);

    function unitOf(character) {
        if (!character || !character.eventId || !$gameSystem.EventToUnit) return null;
        var unit = $gameSystem.EventToUnit(character.eventId());
        return unit && unit[1] ? unit[1] : null;
    }

    function isOnHighGround(battler) {
        if (!battler || !battler.isStateAffected) return false;
        for (var i = 0; i < HIGH_STATES.length; i++) {
            if (battler.isStateAffected(HIGH_STATES[i])) return true;
        }
        return false;
    }

    var _LoSTerrain = Game_CharacterBase.prototype.LoSTerrain;
    if (!_LoSTerrain) return;
    Game_CharacterBase.prototype.LoSTerrain = function (skill) {
        var tag = _LoSTerrain.call(this, skill);
        if (isOnHighGround(unitOf(this))) return Math.max(tag, HIGH_TAG);
        return tag;
    };

    window.DTJumpHighGround = { isOnHighGround: isOnHighGround };
})();
