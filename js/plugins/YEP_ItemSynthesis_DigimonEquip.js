/*:
 * @plugindesc Faz o YEP_ItemSynthesis reconhecer Digicores equipados em
 * Digimons (que não estão em $gameParty fora de batalha).
 * @author DigimonTactics
 *
 * @help
 * YEP_ItemSynthesis só lista/consome ingredientes que estejam soltos no
 * inventário do grupo ($gameParty), e (com "Equipped Recipes" ligado)
 * também os equipados pelos personagens humanos retornados por
 * $gameParty.allMembers(). Fora de batalha SRPG, allMembers() nunca inclui
 * Digimons (ver DigicoreSystem.js) — então um Digicore equipado num Digimon
 * fica invisível tanto para desbloquear a próxima receita quanto para ser
 * gasto na síntese.
 *
 * Este plugin:
 *   1) Inclui os equips dos Digimons na lista de receitas disponíveis
 *      (Scene_Synthesis.availableLibrary).
 *   2) Conta esses equips como "disponíveis" ao checar se uma síntese pode
 *      ser feita (Game_System.canSynthesize / maxSynthesize), sem alterar
 *      nada ainda (apenas leitura).
 *   3) No momento de craftar (Scene_Synthesis.doBuy), desequipa
 *      automaticamente de humanos e Digimons a quantidade que faltar no
 *      inventário antes de consumir o ingrediente. O item sintetizado nunca
 *      é auto-equipado em ninguém; ele vai para o inventário como sempre.
 *   4) Adiciona uma linha "Equipado em: <nome>" dentro da própria janela
 *      "Digicores Craftados", mostrando onde está equipado o ingrediente
 *      (não o resultado) do recipe selecionado na lista, ou "----" se não
 *      estiver equipado em ninguém.
 *   5) Se o craft precisou desequipar automaticamente alguém (item 3), abre
 *      uma janela modal centralizada avisando quem perdeu o quê — trava a
 *      navegação até o jogador apertar OK.
 *
 * A lista de Digimons é a mesma usada por DigicoreSystem.js (parâmetro
 * "Digimon Actors"), lida diretamente de lá para nunca ficar desincronizada.
 *
 * Requer: YEP_ItemSynthesis, DigicoreSystem. Deve ser carregado depois dos
 * dois.
 */

(function() {
  'use strict';

  var _digimonActorIds = null;

  function digimonActorIds() {
    if (_digimonActorIds) return _digimonActorIds;
    var params = PluginManager.parameters('DigicoreSystem');
    try {
      _digimonActorIds = JSON.parse(params['Digimon Actors'] || '[]').map(Number);
    } catch (e) {
      _digimonActorIds = [];
    }
    return _digimonActorIds;
  }

  function digimonActors() {
    return digimonActorIds().map(function(id) {
      return $gameActors.actor(id);
    }).filter(function(actor) {
      return !!actor;
    });
  }

  function isEquippable(ingredient) {
    return DataManager.isWeapon(ingredient) || DataManager.isArmor(ingredient);
  }

  // Mesma lógica de DataManager.getBaseItem usada por DigicoreSystem.js para
  // resolver itens independentes do YEP_ItemCore (instância equipada x id
  // original do banco de dados).
  function matchesIngredient(equip, ingredient) {
    if (!equip) return false;
    if (DataManager.isArmor(ingredient) !== DataManager.isArmor(equip)) return false;
    if (DataManager.isWeapon(ingredient) !== DataManager.isWeapon(equip)) return false;
    var base = Imported.YEP_ItemCore ? DataManager.getBaseItem(equip) : equip;
    return base && base.id === ingredient.id;
  }

  // Humanos (allMembers) + Digimons, sem duplicar caso algum id apareça nos
  // dois (não deveria acontecer, mas é barato garantir).
  function allRelevantActors() {
    var seen = {};
    return $gameParty.allMembers().concat(digimonActors()).filter(function(actor) {
      var id = actor.actorId();
      if (seen[id]) return false;
      seen[id] = true;
      return true;
    });
  }

  function countEquippedOnActors(ingredient) {
    if (!isEquippable(ingredient)) return 0;
    var total = 0;
    allRelevantActors().forEach(function(actor) {
      actor.equips().forEach(function(equip) {
        if (matchesIngredient(equip, ingredient)) total++;
      });
    });
    return total;
  }

  // $gameParty.numItems() só conta cópias com o id EXATO do item-base. Saves
  // antigos (de antes de um item ganhar <Not Independent Item>, ou itens que
  // continuam independentes de propósito) podem ter instâncias do
  // YEP_ItemCore no inventário com outro id apontando pra esse item-base via
  // baseItemId — essas instâncias não são contadas por numItems(). Aqui
  // resolvemos cada item do inventário para seu item-base antes de comparar.
  // armors()/weapons() trazem cada item uma vez só: a pilha de um item não
  // independente (ex.: 3x EXP Boost 1.0) vem de numItems().
  function countOwned(ingredient) {
    if (!isEquippable(ingredient)) return $gameParty.numItems(ingredient);
    var pool = DataManager.isArmor(ingredient) ? $gameParty.armors() : $gameParty.weapons();
    var total = 0;
    pool.forEach(function(it) {
      var base = baseEquip(it);
      if (base && base.id === ingredient.id) total += $gameParty.numItems(it);
    });
    return total;
  }

  function effectiveCount(ingredient) {
    return countOwned(ingredient) + countEquippedOnActors(ingredient);
  }

  // Converte instâncias "soltas" (ids != ingredient.id, mas cujo item-base é
  // ingredient) em estoque real do item-base, para que o consumo padrão do
  // YEP_ItemSynthesis ($gameParty.loseItem(ingredient, ...)) encontre e
  // remova a quantidade certa.
  function normalizeIngredientStock(ingredient) {
    if (!isEquippable(ingredient)) return;
    var pool = DataManager.isArmor(ingredient) ? $gameParty.armors() : $gameParty.weapons();
    pool.slice().forEach(function(it) {
      if (!it || it.id === ingredient.id) return;
      var base = baseEquip(it);
      if (base && base.id === ingredient.id) {
        $gameParty.loseItem(it, 1, false);
        $gameParty.gainItem(ingredient, 1, false);
      }
    });
  }

  // Desequipa de humanos e Digimons (nessa ordem) até cobrir "count" cópias
  // faltantes. Acumula em unequippedFrom cada ator afetado, pra depois avisar
  // o jogador.
  function unequipFromActors(ingredient, count, unequippedFrom) {
    if (!isEquippable(ingredient)) return;
    var actors = allRelevantActors();
    for (var a = 0; a < actors.length && count > 0; ++a) {
      var equips = actors[a].equips();
      for (var slotId = 0; slotId < equips.length && count > 0; ++slotId) {
        if (matchesIngredient(equips[slotId], ingredient)) {
          unequippedFrom.push(actors[a]);
          actors[a].changeEquip(slotId, null);
          count--;
        }
      }
    }
  }

  // Mesma escolha do unequipFromActors, sem mexer em nada: quem perderia o
  // ingrediente se a síntese fosse feita "times" vezes agora.
  function plannedUnequips(recipeItem, times) {
    var result = [];
    if (!recipeItem || !recipeItem.synthIngredients) return result;
    times = times || 1;
    for (var i = 0; i < recipeItem.synthIngredients.length; ++i) {
      var ingredient = DataManager.getSynthesisIngredient(recipeItem, i);
      if (!ingredient || !isEquippable(ingredient)) continue;
      var count = DataManager.getSynthesisQuantity(recipeItem, i) * times - countOwned(ingredient);
      var actors = allRelevantActors();
      for (var a = 0; a < actors.length && count > 0; ++a) {
        var equips = actors[a].equips();
        for (var slotId = 0; slotId < equips.length && count > 0; ++slotId) {
          if (matchesIngredient(equips[slotId], ingredient)) {
            result.push({ actor: actors[a], item: ingredient });
            count--;
          }
        }
      }
    }
    return result;
  }

  // Atores (humanos primeiro) que estão com o ingrediente equipado.
  function equippedHolders(ingredient) {
    if (!isEquippable(ingredient)) return [];
    return allRelevantActors().filter(function(actor) {
      return actor.equips().some(function(equip) {
        return matchesIngredient(equip, ingredient);
      });
    });
  }

  //--------------------------------------------------------------------------
  // Patch 1: desbloqueio de receita também considera equips de Digimons

  // Itens independentes do YEP_ItemCore (instâncias equipadas, ids >= "Starting
  // ID") são clones que NÃO carregam recipeItem/recipeWeapon/recipeArmor — só o
  // item-base no banco de dados tem esses campos processados pelas notetags.
  // É preciso resolver para o item-base antes de checar a receita.
  function baseEquip(equip) {
    if (!equip) return equip;
    return Imported.YEP_ItemCore ? DataManager.getBaseItem(equip) : equip;
  }

  var _Scene_Synthesis_availableLibrary = Scene_Synthesis.availableLibrary;
  Scene_Synthesis.availableLibrary = function() {
    var library = _Scene_Synthesis_availableLibrary.call(this);
    if ($gameTemp._synthRecipe) return library;
    // Resolve TODOS os conjuntos (inventário e equips de humanos, vindos do
    // YEP_ItemSynthesis original) para o item-base — não só os de Digimon —
    // porque instâncias soltas no inventário (ver normalizeIngredientStock)
    // também perdem recipeItem/recipeWeapon/recipeArmor.
    library = library.map(function(set) {
      return set.map(baseEquip);
    });
    digimonActors().forEach(function(actor) {
      library.push(actor.equips().map(baseEquip));
    });
    return library;
  };

  //--------------------------------------------------------------------------
  // Patch 2: canSynthesize / maxSynthesize contam equips de Digimons como
  // estoque disponível (somente leitura, sem desequipar nada aqui)

  // Window_SynthesisIngredients desenha "owned/quantity" usando
  // $gameParty.numItems(ingredient) direto (sem resolver item-base) — por
  // isso mostrava "0/1" mesmo quando o ingrediente já contava como
  // disponível (equipado em Digimon, ou instância solta no inventário) para
  // canSynthesize/maxSynthesize. Troca pela mesma effectiveCount usada acima.

  Window_SynthesisIngredients.prototype.drawItemQuantity = function(index, wy) {
    var ingredient = DataManager.getSynthesisIngredient(this._item, index);
    var quantity = DataManager.getSynthesisQuantity(this._item, index);
    var ww = this.contents.width;
    this.contents.fontSize = Yanfly.Param.ISQuantitySize;
    this.changeTextColor(this.normalColor());
    var owned = effectiveCount(ingredient);
    var num = '/' + Yanfly.Util.toGroup(owned);
    this.drawText(num, 0, wy, ww, 'right');
    ww -= this.textWidth(num);
    this.changeTextColor(owned >= quantity ? this.powerUpColor() : this.powerDownColor());
    var text = String(Yanfly.Util.toGroup(quantity));
    this.drawText(text, 0, wy, ww, 'right');
  };

  Window_SynthesisIngredients.prototype.drawItemQuantity2 = function(index, wy) {
    var ingredient = DataManager.getSynthesisIngredient(this._item, index);
    var quantity = DataManager.getSynthesisQuantity(this._item, index);
    var owned = effectiveCount(ingredient);
    var ww = this.contents.width;
    this.contents.fontSize = Yanfly.Param.ISQuantitySize;
    this.changeTextColor(this.normalColor());
    var num = '/' + Yanfly.Util.toGroup(quantity);
    this.drawText(num, 0, wy, ww, 'right');
    ww -= this.textWidth(num);
    this.changeTextColor(owned >= quantity ? this.powerUpColor() : this.powerDownColor());
    var text = String(Yanfly.Util.toGroup(owned));
    this.drawText(text, 0, wy, ww, 'right');
  };

  // Mesmo problema na tela de quantidade (Window_SynthesisNumber).
  Window_SynthesisNumber.prototype.drawItemQuantity = function(index, wy) {
    var ingredient = DataManager.getSynthesisIngredient(this._item, index);
    var quantity = DataManager.getSynthesisQuantity(this._item, index) * this.number();
    var ww = this.contents.width;
    this.contents.fontSize = Yanfly.Param.ISQuantitySize;
    this.changeTextColor(this.normalColor());
    var owned = effectiveCount(ingredient);
    var num = '/' + Yanfly.Util.toGroup(owned);
    this.drawText(num, 0, wy, ww, 'right');
    ww -= this.textWidth(num);
    this.changeTextColor(owned >= quantity ? this.powerUpColor() : this.powerDownColor());
    var text = String(Yanfly.Util.toGroup(quantity));
    this.drawText(text, 0, wy, ww, 'right');
  };

  Game_System.prototype.canSynthesize = function(item, times) {
    if (!item) return false;
    if (countOwned(item) >= $gameParty.maxItems(item)) return false;
    times = times || 1;
    if (item.synthCost * times > $gameParty.gold()) return false;
    for (var i = 0; i < item.synthIngredients.length; ++i) {
      var ingredient = DataManager.getSynthesisIngredient(item, i);
      var quantity = DataManager.getSynthesisQuantity(item, i);
      if (quantity * times > effectiveCount(ingredient)) return false;
    }
    return true;
  };

  Game_System.prototype.maxSynthesize = function(item) {
    var maximum = $gameParty.maxItems(item) - countOwned(item);
    if (item.synthCost > 0) {
      maximum = Math.min(maximum, $gameParty.gold() / item.synthCost);
    }
    for (var i = 0; i < item.synthIngredients.length; ++i) {
      var ingredient = DataManager.getSynthesisIngredient(item, i);
      var quantity = DataManager.getSynthesisQuantity(item, i);
      maximum = Math.min(maximum, effectiveCount(ingredient) / quantity);
    }
    return parseInt(Math.max(maximum, 0));
  };

  //--------------------------------------------------------------------------
  // Patch 3: ao craftar, normaliza instâncias soltas no inventário e desequipa
  // de humanos/Digimons o que faltar, antes do consumo padrão do
  // YEP_ItemSynthesis (que usa $gameParty.loseItem(ingredient, ...) com o
  // item-base exato). Guarda quem foi desequipado em this._lastUnequipNotices
  // (texto, para o aviso do Patch 5) e this._lastUnequipDetails ({actor,
  // item}, para outras telas, ex.: DT_SynthesisMenu).

  var _Scene_Synthesis_doBuy = Scene_Synthesis.prototype.doBuy;
  Scene_Synthesis.prototype.doBuy = function(number) {
    this._lastUnequipNotices = [];
    this._lastUnequipDetails = [];
    for (var i = 0; i < this._item.synthIngredients.length; ++i) {
      var ingredient = DataManager.getSynthesisIngredient(this._item, i);
      if (!ingredient) continue;
      normalizeIngredientStock(ingredient);
      var quantity = DataManager.getSynthesisQuantity(this._item, i) * number;
      var shortfall = quantity - $gameParty.numItems(ingredient);
      if (shortfall > 0) {
        var unequippedFrom = [];
        unequipFromActors(ingredient, shortfall, unequippedFrom);
        unequippedFrom.forEach(function(actor) {
          this._lastUnequipNotices.push(actor.name() + ' (' + ingredient.name + ')');
          this._lastUnequipDetails.push({ actor: actor, item: ingredient });
        }, this);
        normalizeIngredientStock(ingredient);
      }
    }
    _Scene_Synthesis_doBuy.call(this, number);
  };

  //--------------------------------------------------------------------------
  // Patch 5: avisa o jogador, numa janela modal centralizada, quando um craft
  // desequipou automaticamente o ingrediente de alguém (humano ou Digimon).
  // Trava a navegação até o jogador apertar OK para fechar.

  function Window_SynthesisUnequipNotice() {
    this.initialize.apply(this, arguments);
  }

  Window_SynthesisUnequipNotice.prototype = Object.create(Window_Base.prototype);
  Window_SynthesisUnequipNotice.prototype.constructor = Window_SynthesisUnequipNotice;

  Window_SynthesisUnequipNotice.prototype.initialize = function() {
    var width = Math.min(640, Graphics.boxWidth - 40);
    var height = Window_Base.prototype.fittingHeight.call(Window_Base.prototype, 2);
    var x = (Graphics.boxWidth - width) / 2;
    var y = (Graphics.boxHeight - height) / 2;
    Window_Base.prototype.initialize.call(this, x, y, width, height);
    this._isOpenNotice = false;
    this._closeHandler = null;
    this.hide();
    this.deactivate();
  };

  Window_SynthesisUnequipNotice.prototype.setText = function(text) {
    this._text = text;
    this.refresh();
  };

  Window_SynthesisUnequipNotice.prototype.refresh = function() {
    this.contents.clear();
    this.resetFontSettings();
    this.drawTextEx(this._text || '', 0, 0);
  };

  Window_SynthesisUnequipNotice.prototype.setCloseHandler = function(handler) {
    this._closeHandler = handler;
  };

  Window_SynthesisUnequipNotice.prototype.open = function(text) {
    this.setText(text);
    this.show();
    this.activate();
    this._isOpenNotice = true;
    // O OK que disparou o craft neste mesmo frame ainda está "triggered" —
    // sem essa guarda, a janela fecharia sozinha no instante em que abre.
    this._justOpened = true;
  };

  Window_SynthesisUnequipNotice.prototype.close = function() {
    this.hide();
    this.deactivate();
    this._isOpenNotice = false;
  };

  Window_SynthesisUnequipNotice.prototype.isOpenNotice = function() {
    return this._isOpenNotice;
  };

  Window_SynthesisUnequipNotice.prototype.update = function() {
    Window_Base.prototype.update.call(this);
    if (!this._isOpenNotice) return;
    if (this._justOpened) {
      this._justOpened = false;
      return;
    }
    if (Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered()) {
      SoundManager.playOk();
      var handler = this._closeHandler;
      this.close();
      if (handler) handler();
    }
  };

  Scene_Synthesis.prototype.unequipNoticeWindow = function() {
    if (!this._unequipNoticeWindow) {
      this._unequipNoticeWindow = new Window_SynthesisUnequipNotice();
      this.addWindow(this._unequipNoticeWindow);
    }
    return this._unequipNoticeWindow;
  };

  Scene_Synthesis.prototype.showUnequipNotice = function(text) {
    var reactivate = this._listWindow.active;
    this._listWindow.deactivate();
    var window_ = this.unequipNoticeWindow();
    window_.setCloseHandler(function() {
      if (reactivate) this._listWindow.activate();
    }.bind(this));
    window_.open(text);
  };

  var _Scene_Synthesis_onNumberOk = Scene_Synthesis.prototype.onNumberOk;
  Scene_Synthesis.prototype.onNumberOk = function() {
    _Scene_Synthesis_onNumberOk.call(this);
    if (this._lastUnequipNotices && this._lastUnequipNotices.length > 0) {
      var text = 'Desequipado automaticamente para a síntese:\n' +
        this._lastUnequipNotices.join(', ');
      this.showUnequipNotice(text);
    }
  };

  //--------------------------------------------------------------------------
  // Patch 4: linha extra "Equipado em: <nome>" dentro da própria janela
  // "Digicores Craftados" (Window_SynthesisStatus), logo abaixo da última
  // linha de estatística realmente desenhada. Mostra onde está equipado o
  // INGREDIENTE equipável do recipe selecionado (ex. "Estabilizador 2.0" ao
  // selecionar "Estabilizador 3.0"), não o item que será craftado — o
  // resultado nunca está equipado ainda, então checar ele sempre daria "----".

  function findEquippedHolder(item) {
    if (!item) return null;
    var humans = $gameParty.allMembers();
    for (var i = 0; i < humans.length; ++i) {
      if (humans[i].equips().some(function(equip) {
        return matchesIngredient(equip, item);
      })) return humans[i];
    }
    var digimons = digimonActors();
    for (var j = 0; j < digimons.length; ++j) {
      if (digimons[j].equips().some(function(equip) {
        return matchesIngredient(equip, item);
      })) return digimons[j];
    }
    return null;
  }

  // Primeiro ingrediente do recipe que é arma/armadura (ou seja, pode estar
  // equipado em alguém). Gold e itens consumíveis (ex. Digikey) são ignorados.
  function getEquippableIngredient(recipeItem) {
    if (!recipeItem || !recipeItem.synthIngredients) return null;
    for (var i = 0; i < recipeItem.synthIngredients.length; ++i) {
      var ingredient = DataManager.getSynthesisIngredient(recipeItem, i);
      if (ingredient && isEquippable(ingredient)) return ingredient;
    }
    return null;
  }

  // Conta quantos dos 4 parâmetros de status estão preenchidos — é exatamente
  // quantas linhas Window_SynthesisStatus.prototype.refresh desenha hoje.
  function statusLinesDrawn() {
    var n = 0;
    if (Yanfly.Param.ISColRecipes.length > 0) n++;
    if (Yanfly.Param.ISCraftedItems.length > 0) n++;
    if (Yanfly.Param.ISCraftedWeapons.length > 0) n++;
    if (Yanfly.Param.ISCraftedArmors.length > 0) n++;
    return n;
  }

  Window_SynthesisStatus.prototype.setEquipIngredient = function(ingredient) {
    this._equipIngredient = ingredient;
    this.refresh();
  };

  var _Window_SynthesisStatus_refresh = Window_SynthesisStatus.prototype.refresh;
  Window_SynthesisStatus.prototype.refresh = function() {
    _Window_SynthesisStatus_refresh.call(this);
    var dy = statusLinesDrawn() * this.lineHeight();
    var holder = findEquippedHolder(this._equipIngredient);
    var text = 'Equipado em: ' + (holder ? holder.name() : '----');
    this.resetFontSettings();
    this.changeTextColor(this.normalColor());
    this.drawText(text, 0, dy, this.contents.width);
  };

  var _Window_SynthesisList_updateHelp = Window_SynthesisList.prototype.updateHelp;
  Window_SynthesisList.prototype.updateHelp = function() {
    _Window_SynthesisList_updateHelp.call(this);
    if (this._statusWindow) {
      this._statusWindow.setEquipIngredient(getEquippableIngredient(this.item()));
    }
  };

  Scene_Synthesis.prototype.createListWindow = function() {
    this._listWindow = new Window_SynthesisList(this._commandWindow);
    this._listWindow.setHandler('ok', this.onListOk.bind(this));
    this._listWindow.setHandler('cancel', this.onListCancel.bind(this));
    this._listWindow.setHelpWindow(this._helpWindow);
    this._listWindow._statusWindow = this._statusWindow;
    this.addWindow(this._listWindow);
  };

  var _Scene_Synthesis_refreshWindows = Scene_Synthesis.prototype.refreshWindows;
  Scene_Synthesis.prototype.refreshWindows = function() {
    _Scene_Synthesis_refreshWindows.call(this);
    this._statusWindow.setEquipIngredient(getEquippableIngredient(this._listWindow.item()));
  };

  //--------------------------------------------------------------------------
  // Contagens para outras telas (ex.: DT_SynthesisMenu), com as mesmas regras
  // usadas na síntese. Só leitura.

  window.DTSynthesisStock = {
    owned: countOwned,
    equipped: countEquippedOnActors,
    effective: effectiveCount,
    holders: equippedHolders,
    plannedUnequips: plannedUnequips,
    equippableIngredient: getEquippableIngredient
  };

})();
