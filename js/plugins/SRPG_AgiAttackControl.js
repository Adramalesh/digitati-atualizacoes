//=============================================================================
// SRPG_AgiAttackControl.js (Editado)
// v 1.04 - suporte a fórmulas condicionais por skill
//=============================================================================
/*:
 * @plugindesc More control over the Agiattack rule, support AoE agi Attack + skill-specific formulas (v1.04 edit)
 * @author Shoukang + Edit
 * 
 * @param agi attack formula
 * @desc The equation to determine agi attack times
 * @default dif >= 4 ? 1 : 0;
 *
 * @param agi attack max time
 * @desc the maximum agi attack time
 * @type number
 * @default 2
 *
 * @param agi attack no cost
 * @desc agi attack won't cost any tp or mp
 * @type boolean
 * @default false
 *
 * @param default agi attack
 * @desc If not specified, battler can do agi attack.
 * @type boolean
 * @default true
 *
 * @param default agi reception
 * @desc If not specified, battler can receive agi attack
 * @type boolean
 * @default true
 *
 * @help 
 * ============================================================================
 * Novos notetags em Skills:
 *
 * <agiFormulaIf: condição | fórmula | max>
 *    - Usa "fórmula" e "max" se condição for verdadeira
 *    - Caso contrário, usa fórmula e max globais
 *
 * <agiFormula: fórmula>
 * <agiMax: número>
 *    - Define fórmula e limite fixos para essa skill
 *
 * Variáveis disponíveis:
 *   a   : usuário (atacante mais rápido)
 *   b   : alvo (mais lento)
 *   dif : diferença (a.agi - b.agi)
 *
 * Exemplo:
 *   <agiFormulaIf: a.isStateAffected(75) | dif >= 8 ? 2 : 1 | 3>
 *   <agiFormula: (dif / b.agi) * 2>
 *   <agiMax: 5>
 *
 * * ===================================================================================================
 * New state / equip / actor / enemy / class note tags:
 * <agiAttack: true>     this battler can do Agi Attack
 * <agiReception: true>    this battler can receive Agi Attack(if its enemy can do agi attack)
 * priority is state > equip > actor/enemy > class
 * ===================================================================================================
 * The following values can be used for agi attack formula:
 * a    :fast unit in the battle
 * b    :slow unit in the battle
 * dif  :a.agi - b.agi
 * a simple guidance to understand the default formular meaning:
 * dif >= 4        ?        1 : 0
 * is dif >= 4 ? if yes do 1 agiAttack, if no do 0 agiAttack.
 * you can even make something like dif >= 4 ? (dif >= 8 ? 2:1) : 0;
 * therefore it will further check (dif >= 8 ? 2:1) if dif >= 4.
 * You can also use (dif/b.agi) * 2, dif > Math.randomInt(100) ? 1:0, etc.
 * if result is a float number like 3.1415... only the integer part will be taken into account.
 * ============================================================================
 */
(function () {
    'use strict'

    //=============================================================================
    // Plugin Parameters
    //=============================================================================
    var parameters = PluginManager.parameters('SRPG_AgiAttackControl');
    var _formula = parameters['agi attack formula'] || 'dif >= 4 ? 1 : 0';
    var _max = Number(parameters['agi attack max time'] || 2);
    var _noCost = !!eval(parameters['agi attack no cost']);
    var _defaultAgiAttack = !!eval(parameters['default agi attack']);
    var _defaultAgiReception = !!eval(parameters['default agi reception']);

    //=============================================================================
    // Main: cálculo com fórmulas customizadas
    //=============================================================================
    Game_Battler.prototype.getAgiAttackTime = function(target){
        if (this.agi <= target.agi) return 0;
        if (!this.hasAgiAttackAction()) return 0;
        if (!this.checkAgiAttackTargetCondition(target)) return 0;

        var dif = this.agi - target.agi;
        var a = this;
        var b = target;
        var action = this.currentAction();
        var item = action ? action.item() : null;

        // Defaults
        var formula = _formula;
        var max = _max;

        if (item) {
            // --- Condicional ---
            if (item.meta.agiFormulaIf) {
                // Formato: condição | fórmula | max
                var parts = item.meta.agiFormulaIf.split('|');
                var condition = parts[0].trim();
                var specialFormula = parts[1] ? parts[1].trim() : null;
                var specialMax = parts[2] ? Number(parts[2].trim()) : null;

                try {
                    if (eval(condition)) {
                        if (specialFormula) formula = specialFormula;
                        if (specialMax !== null) max = specialMax;
                    }
                } catch (e) {
                    console.error("Erro na condição agiFormulaIf:", e);
                }
            }
            // --- Fixa ---
            else if (item.meta.agiFormula) {
                formula = item.meta.agiFormula;
                if (item.meta.agiMax) {
                    max = Number(item.meta.agiMax);
                }
            }
        }

        if (a.canAgiAttack() && b.canAgiReception()) {
            var count = Math.floor(eval(formula));
            return Math.max(Math.min(count, max), 0);
        } else {
            return 0;
        }
    };

    // (Restante do código original do plugin continua igual ↓↓↓)

    Scene_Map.prototype.srpgAgiAttackPlus = function(agiUser, target, targetEvents){
        var agiTime = agiUser.getAgiAttackTime(target);
        if (agiTime <= 0) return;
        var agiAction = _noCost ? agiUser.action(0).createNoCostAction() : agiUser.action(0);
        for (var i = 0; i < agiTime; i++){
            if (agiUser == $gameSystem.EventToUnit($gameTemp.activeEvent().eventId())[1]){
                this.addAoESkillToAgiList(agiAction, agiUser, targetEvents);
            } else {
                this.addSkillToAgiList(agiAction, agiUser, target);
            }
        }
    }

    Game_Actor.prototype.canAgiAttack = function() {
        var items = this.states().concat(this.equips())
        items = items.concat([this.actor(), this.currentClass()])
        return this.checkAgi(items, 'agiAttack');
    };

    Game_Actor.prototype.canAgiReception = function() {
        var items = this.states().concat(this.equips())
        items = items.concat([this.actor(), this.currentClass()])
        return this.checkAgi(items, 'agiReception');
    };

    Game_Enemy.prototype.canAgiAttack = function() {
        var items = this.states().concat([this.enemy()])
        return this.checkAgi(items, 'agiAttack')
    };

    Game_Enemy.prototype.canAgiReception = function() {
        var items = this.states().concat([this.enemy()])
        return this.checkAgi(items, 'agiReception');
    };

    Game_Battler.prototype.checkAgi = function (items, symbol){
        for (var i = 0; i < items.length; i++){
            if (items[i] && items[i].meta[symbol] !== undefined) {
                return eval(items[i].meta[symbol]);
            }
        }
        if (symbol === 'agiAttack') return _defaultAgiAttack;
        if (symbol === 'agiReception') return _defaultAgiReception;
    }

    var _BattleManager_makeActionOrders = BattleManager.makeActionOrders;
    BattleManager.makeActionOrders = function() {
        if ($gameSystem.isSRPGMode()){
            var battlers = $gameParty.members().concat($gameTroop.members());
            var agiBattlers = [];
            battlers.forEach(function(battler) {battler.makeSpeed();});
            battlers.sort(function(a, b) {return a.srpgActionTiming() - b.srpgActionTiming();});
            var user = battlers[0];
            for (var i = 1; i < battlers.length; i++){
                var target = battlers[i];
                var firstBattler = user.agi >= target.agi ? user : target;
                var secondBattler = user.agi >= target.agi ? target : user;
                var agiTime = firstBattler.getAgiAttackTime(secondBattler);
                if (agiTime > 0){
                    var agiAction = firstBattler.action(0);
                    if (firstBattler == user && i == 1){
                        firstBattler.reserveSameAction(agiTime, agiBattlers);
                    } else if (firstBattler == target) {
                        firstBattler.reserveSameAction(agiTime, agiBattlers);
                    }
                }
            }
            this._actionBattlers = battlers.concat(agiBattlers)
        } else _BattleManager_makeActionOrders.call(this);
    }

    Game_Battler.prototype.reserveSameAction = function(num, agiBattlers) {
        this._reserveAction = [];
        var action = _noCost ? this._actions[0].createNoCostAction() : this._actions[0];
        for (var i = 0; i < num; i++){
            this._reserveAction.push(action);
            agiBattlers.push(this);
        }
    };

    Game_Battler.prototype.addSameAction = function() {
        if (!this.currentAction() && this._reserveAction && this._reserveAction.length > 0) {
            this._actions.push(this._reserveAction.pop());
            var targets = this._actions[0].makeTargets();
            if (targets.length == 0) this._actions = [];
        }
    };

    var _SRPG_BattleManager_endTurn = BattleManager.endTurn;
    BattleManager.endTurn = function() {
        if ($gameSystem.isSRPGMode() == true) this.clearRemainingActions();
        _SRPG_BattleManager_endTurn.call(this);
    };

    BattleManager.clearRemainingActions = function() {
        for (var i = 0; i < this._actionBattlers.length; i++){
            this._actionBattlers[i].clearReserveAction();
        }
        this._actionBattlers = [];
    };

    Game_Battler.prototype.clearReserveAction = function(){
        this._reserveAction = [];
    }

    Game_Battler.prototype.checkAgiAttackTargetCondition = function(target) {
        var b = target;
        var items = this.states();
        var hasCondition = false;
        for (var i = 0; i < items.length; i++) {
            if (items[i] && items[i].meta.agiAttackTargetCondition !== undefined) {
                hasCondition = true;
                try {
                    if (eval(String(items[i].meta.agiAttackTargetCondition))) return true;
                } catch(e) {
                    console.error('Erro em agiAttackTargetCondition:', e);
                }
            }
        }
        return !hasCondition;
    };

    Game_Battler.prototype.hasAgiAttackAction = function(){
        return this.currentAction() && this.currentAction().canAgiAttack();
    }

    Game_Action.prototype.canAgiAttack = function(){
        return this.item() && this.isForOpponent() && !this.item().meta.doubleAction;
    }

    Game_Action.prototype.createNoCostAction = function(){
        var action = this.createAoERepeatedAction();
        action.setHideAnimation(undefined);
        return action;
    }

})();
