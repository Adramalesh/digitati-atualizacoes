//=============================================================================
// SRPG_SkillNamePopup.js
// Exibe o nome da skill via GALV_TimedMessagePopups uma única vez por ação,
// sem variáveis intermediárias nem Common Event.
//=============================================================================

(function() {

  var _srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
  Scene_Map.prototype.srpgBattleStart = function(userArray, targetArray) {
    var action = userArray[1].action(0);
    var item = action ? action.item() : null;
    if (item && SceneManager._scene.createCaptionWindow) {
      var text = '\\i[' + item.iconIndex + '] ' + item.name;
      // data: [faceName, faceIndex, background(1=transparent), position(0=top)]
      SceneManager._scene.createCaptionWindow([408, 0], 55, [text], ['', 0, 1, 0], 0);
    }
    _srpgBattleStart.call(this, userArray, targetArray);
  };

})();
