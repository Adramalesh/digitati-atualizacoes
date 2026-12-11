//=============================================================================
// DT_ScreenAnimFix.js
//=============================================================================
/*:
 * @plugindesc v1.0 Animação de tela no mapa SRPG não vai mais para fora da tela quando a habilidade não tem área.
 * @author Digimon Tactics
 *
 * @help
 * No mapa SRPG, o SRPG_DynamicAction põe as animações de posição "Tela"
 * (e os movimentos do NRP que miram a tela) na casa escolhida da área
 * ($gameTemp.areaX/areaY, do SRPG_AoE).
 *
 * Quando a habilidade não tem área, essa casa vale -1 e a animação era
 * desenhada fora da tela (ex.: Mega Blaster, habilidade 29, aparecia em
 * -792, -1104). Isso acontece com toda habilidade de alvo único que tem
 * animação de tela e passa pelo NRP (qualquer <D-Motion> ou <D-Animation>,
 * inclusive o escurecimento do DT_BattleFX).
 *
 * Com este plugin, sem área a animação usa o próprio alvo, como o NRP faz
 * no mapa: X do alvo e meio da casa dele. Habilidades em área continuam
 * na casa escolhida (a IA também reativa a área antes de agir).
 *
 * Habilidades sem passo do NRP não passam por aqui: o RPG Maker já as
 * desenha no meio da tela.
 *
 * Carregar depois do SRPG_DynamicAction.
 */

(function () {
    'use strict';

    if (typeof BaseAnimation === 'undefined' || !Game_Temp.prototype.areaX) return;

    // Sem área ativa (habilidade de alvo único).
    function noArea() {
        return $gameSystem.isSRPGMode() && $gameTemp.areaX() < 0;
    }

    //-------------------------------------------------------------------------
    // Ponto da animação de tela (NRP_DynamicAnimation)
    //-------------------------------------------------------------------------

    var _getScreenX = BaseAnimation.prototype.getScreenX;
    BaseAnimation.prototype.getScreenX = function (b) {
        if (b && noArea()) return b.x;
        return _getScreenX.apply(this, arguments);
    };

    var _getScreenY = BaseAnimation.prototype.getScreenY;
    BaseAnimation.prototype.getScreenY = function (b) {
        if (b && noArea()) return b.y - $gameMap.tileHeight() / 2;
        return _getScreenY.apply(this, arguments);
    };

    //-------------------------------------------------------------------------
    // Destino dos movimentos que miram a tela (NRP_DynamicMotionMap)
    //-------------------------------------------------------------------------

    // Sem área, posição "Tela" vira "Centro" do alvo.
    ['nearX', 'nearY', 'crashX', 'crashY', 'backX', 'backY'].forEach(function (name) {
        var original = Sprite_Character.prototype[name];
        if (!original) return;
        Sprite_Character.prototype[name] = function (b, position) {
            if (Number(position) === 3 && noArea()) {
                return original.call(this, b, 1);
            }
            return original.apply(this, arguments);
        };
    });
})();
