/*:
 * @plugindesc Open the pause menu to a specific command.
 * @author Caethyril
 * @help You can use this in a Script command:
 *     selectPauseMenuCommand(5);
 * The pause menu will select command #6 next time it opens.
 * This will reset after one use.
 * You can manually reset it by using a value of -1.
 *
 * This plugin does not add data to save files.
 *
 * Free to use and/or modify for any project.
 */

(function() {
'use strict';
    let menuIndex = -1;

    (function(alias) {
        Scene_Menu.prototype.start = function() {
            if (menuIndex >= 0) {
                this._commandWindow.select(menuIndex);
                menuIndex = -1;   // <- reset
            }
            alias.apply(this, arguments);
        };
    })(Scene_Menu.prototype.start);

    window.selectPauseMenuCommand = function(index) { menuIndex = index; };

})();