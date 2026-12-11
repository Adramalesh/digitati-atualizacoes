//=============================================================================
// DT_EnemyTurnPopupWait.js
//=============================================================================
/*:
 * @plugindesc v1.0 Turno do oponente espera os popups de dano e de estado
 * sumirem antes de a camera ir para a proxima unidade ou para o fim de turno.
 * @author Walter
 *
 * @param Extra Wait
 * @text Espera extra (quadros)
 * @type number
 * @min 0
 * @desc Quadros a mais depois que o ultimo popup some, antes da camera
 * andar. So conta quando havia popup na tela.
 * @default 10
 *
 * @param Max Wait
 * @text Espera maxima (quadros)
 * @type number
 * @min 0
 * @desc Limite de seguranca: passado esse tempo o turno segue mesmo com
 * popup na tela. 0 = sem limite.
 * @default 300
 *
 * @param Auto Actors
 * @text Aliados automaticos tambem
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc Aplica a mesma espera aos aliados que agem sozinhos (fase de
 * aliados automaticos), inclusive antes de comecar o turno do oponente.
 * @default true
 *
 * @help
 * ============================================================================
 * O que faz
 * ============================================================================
 *
 * No turno do oponente, assim que a acao acabava, o SRPG ja escolhia o
 * proximo oponente e a camera ia ate ele, com os popups da acao anterior
 * (dano, cura, estados, buffs, contadores) ainda na tela. No ultimo oponente
 * o turno terminava do mesmo jeito.
 *
 * Agora a escolha do proximo oponente (srpgInvokeEnemyCommand) e o fim de
 * turno que ela chama esperam:
 *  - todos os popups do Digimon_Popups / DT_UnitOverlay terminarem;
 *  - nenhum popup ainda na fila de alguma unidade.
 *
 * Sem popup na tela nada muda (nao ha espera nenhuma).
 *
 * Colocar depois do SRPG_core, SRPG_FieldZones e SRPG_AIControl.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_EnemyTurnPopupWait');
    var EXTRA_WAIT = Number(params['Extra Wait'] || 0);
    var MAX_WAIT = Number(params['Max Wait'] || 0);
    var AUTO_ACTORS = String(params['Auto Actors'] || 'true') === 'true';

    // Algum popup de unidade ainda na tela ou na fila?
    function popupsBusy(scene) {
        var spriteset = scene._spriteset;
        if (!spriteset || !spriteset._characterSprites) return false;
        var sprites = spriteset._characterSprites;
        for (var i = 0; i < sprites.length; i++) {
            var sp = sprites[i];
            var list = sp._damages;
            if (list) {
                for (var j = 0; j < list.length; j++) {
                    if (list[j] && list[j].isPlaying && list[j].isPlaying()) return true;
                }
            }
            var ch = sp._character;
            if (ch && ch.isEvent && ch.isEvent()) {
                var unit = $gameSystem.EventToUnit(ch.eventId());
                var battler = unit && unit[1];
                if (battler && battler.isDamagePopupRequested && battler.isDamagePopupRequested()) {
                    return true;
                }
            }
        }
        return false;
    }

    // true = ainda esperando (nao escolher a proxima unidade neste quadro).
    Scene_Map.prototype.dtWaitTurnPopups = function () {
        this._dtPopupWaitFrames = (this._dtPopupWaitFrames || 0) + 1;
        if (MAX_WAIT > 0 && this._dtPopupWaitFrames > MAX_WAIT) {
            this._dtPopupWaitFrames = 0;
            this._dtPopupWaitExtra = 0;
            return false;
        }
        if (popupsBusy(this)) {
            this._dtPopupWaitExtra = EXTRA_WAIT;
            return true;
        }
        if (this._dtPopupWaitExtra > 0) {
            this._dtPopupWaitExtra--;
            return true;
        }
        this._dtPopupWaitFrames = 0;
        return false;
    };

    var _srpgInvokeEnemyCommand = Scene_Map.prototype.srpgInvokeEnemyCommand;
    Scene_Map.prototype.srpgInvokeEnemyCommand = function () {
        if (this.dtWaitTurnPopups()) return;
        _srpgInvokeEnemyCommand.call(this);
    };

    if (AUTO_ACTORS) {
        var _srpgInvokeAutoActorCommand = Scene_Map.prototype.srpgInvokeAutoActorCommand;
        Scene_Map.prototype.srpgInvokeAutoActorCommand = function () {
            if (this.dtWaitTurnPopups()) return;
            _srpgInvokeAutoActorCommand.call(this);
        };
    }
})();
