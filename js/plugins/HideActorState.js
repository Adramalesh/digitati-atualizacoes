/*:
 * @target MV
 * @plugindesc Oculta o Window_MenuStatus quando um switch específico está ligado.
 * @help Este plugin oculta a Window_MenuStatus se o switch especificado estiver ligado.
 * 
 * @param switchId
 * @text ID do Switch
 * @type switch
 * @desc O ID do switch que, quando ativado, ocultará o Window_MenuStatus.
 * @default 1


(function() {
    var parameters = PluginManager.parameters('HideActorState');
    var switchId = Number(parameters['switchId'] || 1);

    var _Window_MenuStatus_update = Window_MenuStatus.prototype.update;
    Window_MenuStatus.prototype.update = function() {        
        // Verifica se o switch está ligado
        if ($gameSwitches.value(switchId) && $gameSwitches.value(29)) {
            this.visible = false;  // Oculta o Window_MenuStatus
        } else {
            this.visible = true;   // Exibe o Window_MenuStatus
            _Window_MenuStatus_update.call(this);
        }
    };
})();
 */