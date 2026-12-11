/*:
 * @plugindesc Fix: Desequipar slot duplicado — remove TODOS os slots do mesmo
 * tipo quando o comando de evento "Equipar Nenhum" é usado.
 * Deve ficar APÓS YEP_EquipCore e YEP_ItemCore na lista de plugins.
 * @author Digimon Tactics
 */

(function() {
    'use strict';

    // Command 319 = "Change Equipment" event command.
    // YEP_EquipCore overrides this but uses indexOf(), which only finds the
    // first slot when there are duplicates of the same etypeId (e.g. Digicore).
    // When itemId === 0 (Equip None), we clear ALL slots of that type.
    Game_Interpreter.prototype.command319 = function() {
        var actor = $gameActors.actor(this._params[0]);
        if (!actor) return true;
        var etypeId = this._params[1];
        var itemId  = this._params[2];
        if (itemId === 0) {
            actor.unequipAllByType(etypeId);
        } else {
            // Keep YEP_EquipCore behavior for equipping a specific item.
            var index = actor.equipSlots().indexOf(etypeId) + 1;
            actor.changeEquipById(index, itemId);
        }
        return true;
    };

    // Helper usável também em Script Calls:
    // $gameActors.actor(N).unequipAllByType(etypeId)
    Game_Actor.prototype.unequipAllByType = function(etypeId) {
        var slots = this.equipSlots();
        for (var i = 0; i < slots.length; i++) {
            if (slots[i] === etypeId) {
                this.changeEquip(i, null);
            }
        }
    };

})();
