//=============================================================================
// SRPG_SkillStatusPanel.js
//=============================================================================
/*:
 * @plugindesc Mostra um pequeno painel com Acerto, Crítico, Alcance e Custo
 * da skill selecionada, sem alterar a janela de skills do SRPG.
 * @author Digimon Tactics
 *
 * @help
 * Requer SRPG_core.js carregado antes deste plugin.
 * Não possui parâmetros configuráveis.
 */

(function() {
    'use strict';

    var GRID_COLS = 2;
    var STAT_COUNT = 4;

    function computeSrpgSkillStats(actor, item) {
        if (!actor || !item) return null;

        var action = new Game_Action(actor);
        action.setItemObject(item);

        var hasDamage = !!(item.damage && item.damage.type > 0);
        var hit = (hasDamage || item.successRate > 0) ? action.itemHit() : null;
        var canCrit = !!(item.damage && item.damage.critical);

        var minRange = actor.srpgSkillMinRange ? actor.srpgSkillMinRange(item) : 0;
        var maxRange = actor.srpgSkillRange ? actor.srpgSkillRange(item) : 1;

        var mpCost = DataManager.isSkill(item) ? actor.skillMpCost(item) : 0;
        var tpCost = DataManager.isSkill(item) ? actor.skillTpCost(item) : 0;

        return {
            hit: hit,
            canCrit: canCrit,
            minRange: minRange,
            maxRange: maxRange,
            mpCost: mpCost,
            tpCost: tpCost
        };
    }

    //-------------------------------------------------------------------------
    // Window_SrpgSkillStatus
    //
    // Pequeno painel flutuante com as informações da skill selecionada.
    // Não altera a janela de skills/itens: apenas sobrepõe um canto dela.

    function Window_SrpgSkillStatus() {
        this.initialize.apply(this, arguments);
    }

    Window_SrpgSkillStatus.prototype = Object.create(Window_Base.prototype);
    Window_SrpgSkillStatus.prototype.constructor = Window_SrpgSkillStatus;

    Window_SrpgSkillStatus.prototype.initialize = function(x, y, width, height) {
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this._actor = null;
        this._item = null;
        this.refresh();
    };

    Window_SrpgSkillStatus.prototype.setItem = function(actor, item) {
        if (this._actor === actor && this._item === item) return;
        this._actor = actor;
        this._item = item;
        this.refresh();
    };

    Window_SrpgSkillStatus.prototype.refresh = function() {
        this.contents.clear();
        var stats = computeSrpgSkillStats(this._actor, this._item);
        if (!stats) return;
        this.drawStats(stats);
    };

    Window_SrpgSkillStatus.prototype.statEntries = function(stats) {
        var rangeText = stats.minRange > 0 ? (stats.minRange + '-' + stats.maxRange) : String(stats.maxRange);

        var costText = '';
        if (stats.mpCost > 0) costText += stats.mpCost + ' MP';
        if (stats.tpCost > 0) costText += (costText ? ' / ' : '') + stats.tpCost + ' TP';

        return [
            ['Acerto', stats.hit !== null ? Math.floor(stats.hit * 100) + '%' : null],
            ['Crítico', stats.canCrit ? 'Sim' : 'Não'],
            ['Alcance', rangeText],
            ['Custo', costText || '-----']
        ];
    };

    Window_SrpgSkillStatus.prototype.drawStats = function(stats) {
        var lh = this.lineHeight();
        var cellWidth = Math.floor(this.contentsWidth() / GRID_COLS);
        var entries = this.statEntries(stats);

        for (var i = 0; i < entries.length; i++) {
            var col = i % GRID_COLS;
            var row = Math.floor(i / GRID_COLS);
            this.drawStatCell(entries[i][0], entries[i][1], col * cellWidth, row * lh, cellWidth, lh);
        }
    };

    Window_SrpgSkillStatus.prototype.drawStatCell = function(label, value, x, y, cellWidth, lh) {
        var labelWidth = Math.floor(cellWidth * 0.55);
        this.changeTextColor(this.systemColor());
        this.drawText(label, x, y, labelWidth);
        this.resetTextColor();
        var text = (value === null || value === undefined) ? '-----' : String(value);
        this.drawText(text, x, y, cellWidth - 4, 'right');
        return y + lh;
    };

    Window_SrpgSkillStatus.requiredHeight = function() {
        var rows = Math.ceil(STAT_COUNT / GRID_COLS);
        var lh = Window_Base.prototype.lineHeight();
        var padding = Window_Base.prototype.standardPadding();
        return rows * lh + padding * 2;
    };

    //-------------------------------------------------------------------------
    // Scene_Map - cria o painel flutuante no canto inferior direito da área
    // de seleção de skill, sem mudar a janela de skills.

    var _Scene_Map_createSkillWindow = Scene_Map.prototype.createSkillWindow;
    Scene_Map.prototype.createSkillWindow = function() {
        _Scene_Map_createSkillWindow.call(this);
        var ph = Window_SrpgSkillStatus.requiredHeight();
        var px = this._skillWindow.x;
        var pw = this._skillWindow.width;
        var py = this._mapSrpgActorCommandStatusWindow.y - ph;
        this._srpgSkillStatusWindow = new Window_SrpgSkillStatus(px, py, pw, ph);
        this._srpgSkillStatusWindow.hide();
        this.addWindow(this._srpgSkillStatusWindow);
    };

    //-------------------------------------------------------------------------
    // Window_BattleSkill - atualiza o painel a cada mudança de seleção e
    // mostra/esconde junto com a janela de skills.

    var _Window_BattleSkill_updateHelp = Window_BattleSkill.prototype.updateHelp;
    Window_BattleSkill.prototype.updateHelp = function() {
        _Window_BattleSkill_updateHelp.call(this);
        var panel = SceneManager._scene._srpgSkillStatusWindow;
        if (panel) panel.setItem(this._actor, this.item());
    };

    var _Window_BattleSkill_show = Window_BattleSkill.prototype.show;
    Window_BattleSkill.prototype.show = function() {
        _Window_BattleSkill_show.call(this);
        var panel = SceneManager._scene._srpgSkillStatusWindow;
        if (panel) panel.show();
    };

    var _Window_BattleSkill_hide = Window_BattleSkill.prototype.hide;
    Window_BattleSkill.prototype.hide = function() {
        _Window_BattleSkill_hide.call(this);
        var panel = SceneManager._scene._srpgSkillStatusWindow;
        if (panel) panel.hide();
    };

})();
