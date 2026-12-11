//----------------------------------------------------------------------------- 
// SRPG_BattlePrepare_UI.js
//----------------------------------------------------------------------------- 
/*:
 * @plugindesc Exibe uma barra de guia de preparação de batalha SRPG.
 * @author GitHub Copilot
 *
 * @param Enable Enhanced UI
 * @text Habilitar UI Aprimorada
 * @type boolean
 * @default true
 *
 * @help
 * Este plugin exibe uma barra de status na fase de preparação de batalha SRPG,
 * mostrando quantos atores estão em batalha e quantos estão restantes.
 * Requer SRPG_BattlePrepare e deve ser carregado após ele.
 */

(function() {
    'use strict';

    var parameters = PluginManager.parameters('SRPG_BattlePrepare_UI');
    var _enableEnhancedUI = parameters['Enable Enhanced UI'] === 'true';

    function isPrepareMode() {
        return _enableEnhancedUI && $gameSystem.isSRPGMode() && $gameSystem.isBattlePhase() === 'battle_prepare';
    }

    //-------------------------------------------------------------------------
    // Window_SrpgPrepareGuide
    //-------------------------------------------------------------------------

    function Window_SrpgPrepareGuide() {
        this.initialize.apply(this, arguments);
    }

    Window_SrpgPrepareGuide.prototype = Object.create(Window_Base.prototype);
    Window_SrpgPrepareGuide.prototype.constructor = Window_SrpgPrepareGuide;

    Window_SrpgPrepareGuide.prototype.initialize = function(x, y) {
        var width = Graphics.boxWidth;
        var height = this.fittingHeight(2);
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.refresh();
    };

    Window_SrpgPrepareGuide.prototype.refresh = function() {
        this.contents.clear();
        this.drawText('Preparação de Batalha', this.textPadding(), 0, this.contents.width, 'left');
        var current = $gameParty.getCurrentActorNumber();
        var minMax = $gameParty.getMinActor() === 1 ? $gameParty.getMaxActor() : $gameParty.getMinActor() + '-' + $gameParty.getMaxActor();
        var remaining = $gameParty.getRemainingActorList().length;
        this.drawText('Em batalha: ' + current + ' / ' + minMax, this.textPadding(), this.lineHeight(), this.contents.width, 'left');
        this.drawText('Restantes: ' + remaining, this.textPadding() + 260, this.lineHeight(), this.contents.width - 260, 'left');
    };

    Window_SrpgPrepareGuide.prototype.open = function() {
        this.refresh();
        Window_Base.prototype.open.call(this);
    };

    //-------------------------------------------------------------------------
    // Scene_Map
    //-------------------------------------------------------------------------

    var _SRPG_BP_UI_Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function() {
        _SRPG_BP_UI_Scene_Map_createAllWindows.call(this);
        if (isPrepareMode()) {
            this.createSrpgPrepareGuideWindow();
        }
    };

    Scene_Map.prototype.createSrpgPrepareGuideWindow = function() {
        if (!this._srpgPrepareGuideWindow) {
            this._srpgPrepareGuideWindow = new Window_SrpgPrepareGuide(0, 0);
            this.addWindow(this._srpgPrepareGuideWindow);
        }
    };

})();