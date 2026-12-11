/*:
 * @plugindesc Adds a player-configurable "zoomed out" camera option for the entire SRPG battle session.
 * @author Digimon Tactics
 *
 * @param ZoomedOutScale
 * @text Zoom Out Scale
 * @desc Camera scale during battles (< 1.0 shows more of the map). Range: 0.50–0.99.
 * @type number
 * @decimals 2
 * @min 0.50
 * @max 0.99
 * @default 0.75
 *
 * @param ZoomDuration
 * @text Zoom Duration (frames)
 * @desc Number of frames for the zoom transition animation.
 * @type number
 * @min 1
 * @default 20
 *
 * @help
 * SRPG_BattleCamera.js
 *
 * Adds a toggle to the Options menu so the player can choose between
 * the default camera and a zoomed-out view for the entire SRPG battle
 * session. The zoom persists between all individual actions and is only
 * removed when the battle session ends.
 *
 * Takes effect at the start of the next battle session — no game restart
 * required.
 *
 * Place this plugin below SRPG_core.js and SRPG_BattleUI.js.
 */

(function () {
    'use strict';

    var parameters = PluginManager.parameters('SRPG_BattleCamera');
    var _scale = Math.min(0.99, Math.max(0.50, parseFloat(parameters['ZoomedOutScale'] || 0.75)));
    var _duration = Math.max(1, parseInt(parameters['ZoomDuration'] || 20));

    //=========================================================================
    // ConfigManager — persists the player's camera preference
    //=========================================================================

    ConfigManager.battleCameraZoom = false;

    var _CM_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _CM_makeData.call(this);
        config.battleCameraZoom = this.battleCameraZoom;
        return config;
    };

    var _CM_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _CM_applyData.call(this, config);
        this.battleCameraZoom = this.readFlag(config, 'battleCameraZoom');
    };

    //=========================================================================
    // Window_Options — adds the toggle to the Options menu
    //=========================================================================

    var _WO_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function () {
        _WO_addGeneralOptions.call(this);
        this.addCommand('Câmera Afastada (Batalha)', 'battleCameraZoom');
    };

    //=========================================================================
    // Game_System — apply/restore zoom for the whole SRPG session
    //=========================================================================

    var _startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        _startSRPG.call(this);
        if (ConfigManager.battleCameraZoom) {
            $gameScreen.startZoom(Graphics.width / 2, Graphics.height / 2, _scale, _duration);
        }
    };

    var _endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        if (ConfigManager.battleCameraZoom) {
            $gameScreen.startZoom(Graphics.width / 2, Graphics.height / 2, 1.0, _duration);
        }
        _endSRPG.call(this);
    };

})();
