//=============================================================================
// DT_DigimonItemTarget.js
//=============================================================================
/*:
 * @plugindesc v1.0 Itens do menu que so podem ser usados nos Digimons do
 * grupo, com registro de cada uso na tela de Estado (Windows Update).
 * @author Walter
 *
 * @param DigiArchive Common Event
 * @text Evento comum do DigiArchive
 * @type common_event
 * @desc Evento comum que monta o grupo de Digimons (o mesmo do
 * DT_AgentSelectLayout). Os Digimons alvo sao os que ele coloca no grupo.
 * @default 15
 *
 * @help
 * ============================================================================
 * Notetags (Itens)
 * ============================================================================
 *
 * <DT Digimon Target>
 *   No menu de itens, a escolha do alvo mostra so os Digimons do grupo
 *   (os mesmos do DigiArchive) no lugar dos humanos.
 *
 * <DT Status Record>
 *   Cada uso fica gravado no personagem e aparece na tela de Estado, aba
 *   Geral, secao "MELHORIAS": icone e nome do item, quantas vezes foi usado
 *   e o total dos efeitos "Crescer" (ex.: "Defesa +4 · Agilidade +4 ·
 *   Sorte +4"). O ganho tambem entra no "(+N)" ao lado de cada parametro.
 *
 * ============================================================================
 * Como os Digimons do grupo sao achados
 * ============================================================================
 *
 * Fora do DigiArchive, $gameParty so tem os humanos. O plugin simula os
 * "Mudar Membros do Grupo" do evento comum do DigiArchive que vem antes do
 * OpenActorSelect, com as condicoes de switch e variavel, a partir do grupo
 * do momento (a mesma regra do DT_SaveMenu). Ficam so os atores da lista
 * "Digimon Actors" do DigicoreSystem.
 *
 * Enquanto a escolha do alvo esta aberta, $gameParty.members() devolve
 * essa lista, para os cartoes, o alvo e o uso do item seguirem as regras
 * de sempre. Ao fechar a escolha (ou sair da tela) o grupo volta ao normal.
 *
 * Usado no item 46 "Windows Update".
 *
 * Ordem: depois do DT_ItemMenu e do DT_ActorMenus.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_DigimonItemTarget');
    var _archiveEventId = Number(params['DigiArchive Common Event'] || 15);

    //=========================================================================
    // Notetags
    //=========================================================================

    function baseItem(item) {
        if (item && DataManager.getBaseItem) return DataManager.getBaseItem(item) || item;
        return item;
    }

    function hasTag(item, tag) {
        item = baseItem(item);
        return !!(item && DataManager.isItem(item) && item.meta && item.meta[tag]);
    }

    function isDigimonTargetItem(item) {
        return hasTag(item, 'DT Digimon Target');
    }

    function isRecordItem(item) {
        return hasTag(item, 'DT Status Record');
    }

    //=========================================================================
    // Digimons do grupo — simulacao do CE do DigiArchive
    //=========================================================================

    var _digimonIds = null;

    function digimonActorIds() {
        if (!_digimonIds) {
            try {
                _digimonIds = JSON.parse(PluginManager.parameters('DigicoreSystem')['Digimon Actors'] || '[]').map(Number);
            } catch (e) {
                _digimonIds = [];
            }
        }
        return _digimonIds;
    }

    function isOpenSelect(cmd) {
        return cmd.code === 356 && /^OpenActorSelect\b/i.test(String(cmd.parameters[0]));
    }

    // Pula o corpo de um "Se" / "Senao" (comandos com indentacao maior).
    function skipBranch(list, i) {
        var indent = list[i].indent;
        while (i + 1 < list.length && list[i + 1].indent > indent) i++;
        return i;
    }

    // Condicoes de switch e de variavel; as outras contam como verdadeiras.
    function conditionMet(p) {
        if (p[0] === 0) return $gameSwitches.value(p[1]) === (p[2] === 0);
        if (p[0] === 1) {
            var a = $gameVariables.value(p[1]);
            var b = p[2] === 0 ? p[3] : $gameVariables.value(p[3]);
            switch (p[4]) {
                case 0: return a === b;
                case 1: return a >= b;
                case 2: return a <= b;
                case 3: return a > b;
                case 4: return a < b;
                case 5: return a !== b;
            }
        }
        return true;
    }

    function archiveDigimons() {
        var event = $dataCommonEvents ? $dataCommonEvents[_archiveEventId] : null;
        var list = event && event.list ? event.list : [];
        var members = $gameParty._actors.slice();
        var branch = {};
        for (var i = 0; i < list.length; i++) {
            var cmd = list[i];
            var p = cmd.parameters;
            if (isOpenSelect(cmd)) break;
            if (cmd.code === 111) {
                var ok = conditionMet(p);
                branch[cmd.indent] = ok;
                if (!ok) i = skipBranch(list, i);
            } else if (cmd.code === 411) {
                if (branch[cmd.indent] !== false) i = skipBranch(list, i);
            } else if (cmd.code === 129 && $dataActors[p[0]]) {
                var at = members.indexOf(p[0]);
                if (p[1] === 0 && at < 0) members.push(p[0]);
                if (p[1] !== 0 && at >= 0) members.splice(at, 1);
            }
        }
        var ids = digimonActorIds();
        return members.filter(function (id) {
            return ids.indexOf(id) >= 0;
        }).map(function (id) {
            return $gameActors.actor(id);
        });
    }

    //=========================================================================
    // Grupo trocado enquanto a escolha do alvo esta aberta
    //=========================================================================

    function setDigimonRoster(scene, on) {
        if (on) {
            var roster = archiveDigimons();
            $gameParty.members = function () {
                return roster.slice();
            };
            scene._dtDigimonRoster = roster;
        } else if (scene._dtDigimonRoster) {
            delete $gameParty.members;
            scene._dtDigimonRoster = null;
        }
    }

    // Rostos dos Digimons nao vem pre-carregados no menu de itens.
    function reserveRosterFaces(win, roster) {
        roster.forEach(function (actor) {
            if (!actor.faceName()) return;
            var face = ImageManager.loadFace(actor.faceName());
            if (face.isReady()) return;
            face.addLoadListener(function () {
                if (win.visible) win.refresh();
            });
        });
    }

    var _Scene_Item_determineItem = Scene_Item.prototype.determineItem;
    Scene_Item.prototype.determineItem = function () {
        var item = this.item();
        if (isDigimonTargetItem(item) && item.scope >= 7 && archiveDigimons().length === 0) {
            SoundManager.playBuzzer();
            this.activateItemWindow();
            return;
        }
        _Scene_Item_determineItem.call(this);
    };

    var _Scene_Item_showSubWindow = Scene_Item.prototype.showSubWindow;
    Scene_Item.prototype.showSubWindow = function (window) {
        if (window === this._actorWindow) {
            setDigimonRoster(this, false);
            if (isDigimonTargetItem(this.item())) {
                setDigimonRoster(this, true);
                reserveRosterFaces(window, this._dtDigimonRoster);
            }
            window.refresh();
        }
        _Scene_Item_showSubWindow.call(this, window);
    };

    var _Scene_Item_hideSubWindow = Scene_Item.prototype.hideSubWindow;
    Scene_Item.prototype.hideSubWindow = function (window) {
        if (window === this._actorWindow) setDigimonRoster(this, false);
        _Scene_Item_hideSubWindow.call(this, window);
    };

    var _Scene_Item_terminate = Scene_Item.prototype.terminate;
    Scene_Item.prototype.terminate = function () {
        setDigimonRoster(this, false);
        _Scene_Item_terminate.call(this);
    };

    // O ultimo alvo pode ser um humano, fora da lista: comeca no primeiro.
    var _Window_MenuActor_selectForItem = Window_MenuActor.prototype.selectForItem;
    Window_MenuActor.prototype.selectForItem = function (item) {
        _Window_MenuActor_selectForItem.call(this, item);
        if (this.index() < 0 && !this.cursorAll() && this.maxItems() > 0) this.select(0);
    };

    //=========================================================================
    // Registro dos usos (<DT Status Record>)
    //=========================================================================

    var _Game_Action_applyItemUserEffect = Game_Action.prototype.applyItemUserEffect;
    Game_Action.prototype.applyItemUserEffect = function (target) {
        _Game_Action_applyItemUserEffect.call(this, target);
        var item = baseItem(this.item());
        if (target && target.isActor() && isRecordItem(item)) {
            target._dtItemRecords = target._dtItemRecords || {};
            target._dtItemRecords[item.id] = (target._dtItemRecords[item.id] || 0) + 1;
        }
    };

    // "Defesa +4 · Agilidade +4 · Sorte +4" (efeitos "Crescer" x usos).
    function growthText(item, count) {
        var totals = [];
        item.effects.forEach(function (effect) {
            if (effect.code !== Game_Action.EFFECT_GROW) return;
            totals[effect.dataId] = (totals[effect.dataId] || 0) + effect.value1 * count;
        });
        var parts = [];
        totals.forEach(function (value, paramId) {
            if (value) parts.push(TextManager.param(paramId) + ' ' + (value > 0 ? '+' : '') + value);
        });
        return parts.join(' · ');
    }

    // Lida pela aba Geral da tela de Estado (DT_ActorMenus, "MELHORIAS").
    Game_Actor.prototype.dtItemRecords = function () {
        var records = this._dtItemRecords || {};
        return Object.keys(records).map(Number).sort(function (a, b) {
            return a - b;
        }).filter(function (id) {
            return $dataItems[id] && records[id] > 0;
        }).map(function (id) {
            var item = $dataItems[id];
            return { item: item, count: records[id], text: growthText(item, records[id]) };
        });
    };
})();
