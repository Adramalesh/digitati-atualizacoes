//=============================================================================
/*:
 *
 * @param Ordem de Vitória
 * @parent ---Geral---
 * @desc Ordem das Janelas
 * Separe por espaço
 * @default exp custom drops
 * 
 * @param Título de Level UP
 * @parent ---Geral---
 * @desc Texto que aparece no Level UP
 * %1 - Actor's Name   %2 - Level
 * @default %1 has reached Level %2!
 * 
 * @param ---BGM---
 * @default
 *
 * @param Victory BGM
 * @parent ---BGM---
 * @type file
 * @dir audio/bgm/
 * @require 1
 * @desc This will be the BGM used when the battle is over.
 * @default Ship3
 *
 * @param BGM Volume
 * @parent ---BGM---
 * @desc Volume do BGM.
 * @default 90
 *
 * @param BGM Pitch
 * @parent ---BGM---
 * @desc This will be the pitch of the BGM played.
 * @default 100
 *
 * @param BGM Pan
 * @parent ---BGM---
 * @desc This will be the pan of the BGM played.
 * @default 0
 * 
 * @param ---Resultado da Batalha---
 * @default
 * 
 * @param Texto do Menu de Vitória
 * @parent ---Resultado da Batalha---
 * @desc Texto que mostra no Victory Battle.
 * @default Resultado da Batalha
 * 
 * @param ---Janela de Experiência---
 * @default
 * 
 * @param Configura Variável - Experiência
 * @parent ---Janela de Experiência---
 * @type variable
 * @default 0
 * 
 * @param Configura Variável - Ouro
 * @parent ---Janela de Experiência---
 * @type variable
 * @default 0
 * 
 * @param Configura Variável - Item
 * @parent ---Janela de Experiência---
 * @type variable
 * @default 0
 * 
 * @param Configura Variável - Armadura
 * @parent ---Janela de Experiência---
 * @type variable
 * @default 0
 * 
 * @param Configura Variável - Arma
 * @parent ---Janela de Experiência---
 * @type variable
 * @default 0
 * 
 * @param Mostrar Skill Aprendida
 * @parent ---Janela de Experiência---
 * @type boolean
 * @on Mostra Skills
 * @off Não Mostrar Skills
 * @desc Mostrar Skills Aprendidas no Level UP?
 * NO - false     YES - true
 * @default false
 * 
 * @param Tamanho da Fonte
 * @parent ---Janela de Experiência---
 * @type number
 * @min 1
 * @desc Tamanho da fonte na Janela de Experiência.
 * Padrão: 28
 * @default 28
 * 
 * @param Cor do Lvl - 1
 * @parent ---Janela de Experiência---
 * @type number
 * @min 0
 * @max 31
 * @desc The skin color used for the EXP Gauge Color 1 if the actor
 * has leveled up.
 * @default 14
 *
 * @param Cor do lvl - 2
 * @parent ---Janela de Experiência---
 * @type number
 * @min 0
 * @max 31
 * @desc The skin color used for the EXP Gauge Color 2 if the actor
 * has leveled up.
 * @default 6
 * 
 * @param Gained EXP Format
 * @parent ---Janela de Experiência---
 * @desc The text to display how much EXP was gained in battle.
 * @default +%1
 * 
 * @param Gauge Ticks
 * @parent ---Janela de Experiência---
 * @type number
 * @min 0
 * @desc This is how many ticks will occur before the gained EXP
 * gauge is full. Each tick is 4 frames.
 * @default 15
 * 
 * @param SE Sound
 * @parent ---Janela de Experiência---
 * @type file
 * @dir audio/se/
 * @require 1
 * @desc Som quando a experiência fica cheia.
 * @default Absorb2
 *
 * @param SE Volume
 * @parent ---Janela de Experiência---
 * @desc Volume do Som.
 * @default 90
 *
 * @param SE Pitch
 * @parent ---Janela de Experiência---
 * @desc Pitch.
 * @default 150
 *
 * @param SE Pan
 * @parent ---Janela de Experiência---
 * @desc Pan.
 * @default 0
 * 
 * @help
 * Instruções:
 * 
 * Somente os actors com a tag <agente> recebem o exp dessa janela de vitória.
 * 
 * Para iniciar a janela, use $gameSystem.srpgStartVictoryPhase();
 * 
 * Antes do script, defina nas variáveis os drops de ouro, item, armadura e arma;
 * 
 * Antes do script, ligue o Switch 61 para indicar que iniciou o fim da batalha;
 * 
 * Importante! O status 94 precisa ser reservado para esse plugin, pois ele impede que
 * o exp recebido seja maior do que o definido. Não se esqueça de reservar esse status!
 * 
 */
//=============================================================================

var parameters = PluginManager.parameters("SRPG_VictoryBattle") ||
$plugins.filter(function (plugin) { return plugin.description.contains('<SRPG_VictoryBattle>')});

vaOrdem = String(parameters['Ordem de Vitória']);
text_victorybattle_menu = String(parameters['Texto do Menu de Vitória']);
skill_aprendida = String(parameters['Mostrar Skill Aprendida']);
tamanho_fonte = Number(parameters['Tamanho da Fonte']);
vaExpGanha = Number(parameters['Configura Variável - Experiência']);
vaOuroGanha = Number(parameters['Configura Variável - Ouro']); 
vaItemGanha = Number(parameters['Configura Variável - Item']);
vaArmorGanha = Number(parameters['Configura Variável - Armadura']);
vaWeaponGanha = Number(parameters['Configura Variável - Arma']);
vaExpGanhafmt = String(parameters['Gained EXP Format']);
vaGaugeTicks = Number(parameters['Gauge Ticks']);
vaTickName = String(parameters['SE Sound']);
vaTickVol = Number(parameters['SE Volume']);
vaTickPitch = Number(parameters['SE Pitch']);
vaTickPan = Number(parameters['SE Pan']);
vaColorLv1 = Number(parameters['Cor do Lvl - 1']);
vaColorLv2 = Number(parameters['Cor do Lvl - 2']);
vaALUTitleFmt = String(parameters['Título de Level UP']);


//=============================================================================
//Game_System
//=============================================================================
    
    Game_System.prototype.srpgStartVictoryPhase = function() {
        if ($gameSwitches.value(61) == true) {
          console.log("=== Party members:", $gameParty.members().length);
          for (var i = 1; i <= $gameMap.events().length; i++) {
            var battleunit = $gameSystem.EventToUnit(i);
            var eventunit = $gameMap.event([i]);
            if (battleunit && eventunit && battleunit[0] === 'actor') {
                ImageManager.loadFace(battleunit[1].faceName());
            }
        };
        SceneManager.push(Scene_VictoryBattle);
        };
};

    Game_System.prototype.srpgmakeRewards = function() {
      this._rewards = {};
      this._rewards.gold = $gameVariables.value(vaOuroGanha);
      $gameParty.gainGold($gameVariables.value(vaOuroGanha));
    };

    Game_System.prototype.srpgVictoryFinish = function() {
      $gameParty.clearVictoryData();
      $gameSwitches.setValue(61, false);
      $gameVariables.setValue(vaItemGanha, 0);
      $gameVariables.setValue(vaArmorGanha, 0);
      $gameVariables.setValue(vaWeaponGanha, 0);
      $gameSwitches.setValue(275, true);
      SceneManager.pop(Scene_VictoryBattle);
      this._victoryPhase = false;
};

Game_System.prototype.prepareVictoryPreLevel = function(actor) {
  var length = $gameParty.allMembers().length;
    this._leveledActors = [];
    for (var i = 0; i < length; ++i) {
      var actor = $gameParty.allMembers()[i];
      if (!actor) continue;
      actor._preVictoryLv = actor._level;
      actor._preVictoryParams = [];
      actor._preVictoryParams.push(actor.mhp);
      actor._preVictoryParams.push(actor.mmp);
      actor._preVictoryParams.push(actor.atk);
      actor._preVictoryParams.push(actor.def);
      actor._preVictoryParams.push(actor.agi);
      actor._preVictoryParams.push(actor.luk);
    }
};

Game_System.prototype.prepareVictoryPostLevel = function() {
  var length = $gameParty.allMembers().length;
  for (var i = 0; i < length; ++i) {
    var actor = $gameParty.allMembers()[i];
    if (!actor) continue;
    // Só processa atores que são agentes E passaram pelo Window_VictoryExp
    if (!$dataActors[actor.actorId()].meta.agente) continue;
    if (actor._expGained === undefined) continue; // <-- segurança extra
    if (actor._preVictoryLv === actor._level) continue;
    this._leveledActors.push(actor);
    actor._postVictoryParams = [];
    actor._postVictoryParams.push(actor.mhp);
    actor._postVictoryParams.push(actor.mmp);
    actor._postVictoryParams.push(actor.atk);
    actor._postVictoryParams.push(actor.def);
    actor._postVictoryParams.push(actor.agi);
    actor._postVictoryParams.push(actor.luk);
  }
};

const _Game_System_initialize = Game_System.prototype.initialize;
Game_System.prototype.initialize = function() {
    _Game_System_initialize.call(this);
    this.initAftermathLevelUp();
};

Game_System.prototype.initAftermathLevelUp = function() {
    this._aftermathLevelUp = true;
     this._leveledActors = [];
};

Game_System.prototype.isShowAftermathLevelUp = function() {
    if (this._aftermathLevelUp === undefined) this.initAftermathLevelUp();
    return this._aftermathLevelUp;
};

Game_System.prototype.setShowAftermathLevelUp = function(value) {
    if (this._aftermathLevelUp === undefined) this.initAftermathLevelUp();
    this._aftermathLevelUp = value;
};

Game_System.prototype.aftermathLeveledActors = function() {
  return this._leveledActors;
};

//=============================================================================
//Game_Actor
//=============================================================================
var Game_Actor_setup = Game_Actor.prototype.setup;
Game_Actor.prototype.setup = function (actorId) {
  Game_Actor_setup.call(this, actorId);
  this.agente = $dataActors[actorId].meta.agente || null;
};

Game_Actor_shouldDisplayLevelUp = Game_Actor.prototype.shouldDisplayLevelUp;
Game_Actor.prototype.shouldDisplayLevelUp = function() {
    if ($gameParty.members().contains(this)) return false;
    return Game_Actor_shouldDisplayLevelUp.call(this);
};
    
Game_Actor.prototype.clearVictoryData = function() {
      this._preVictoryExp = undefined;
      this._preVictoryLv = undefined;
      this._expGained = undefined;
      this._postVictoryLv = undefined;
      this._victorySkills = undefined;
      this._preVictoryParams = undefined;
      this._postVictoryParams = undefined;
};

Game_Actor.prototype.isLearnedSkillRaw = function(skillId) {
  return this._skills.contains(skillId);
};

Game_Actor_learnSkill = Game_Actor.prototype.learnSkill;
Game_Actor.prototype.learnSkill = function(skillId) {
    if (!this.isLearnedSkillRaw(skillId) && this._victoryPhase && $gameSystem.isSRPGMode() == true) {
      // _victoryPhase fica ligado depois da 1a vitoria, mas o clearVictoryData
      // apaga a lista: sem isto o push dava erro e a habilidade nao era
      // aprendida ao subir de nivel fora da janela de vitoria (EXP do fim de
      // turno, Drive Compartilhado...). Ex.: Adware/Keyloggers do Licht.
      if (!this._victorySkills) this._victorySkills = [];
      this._victorySkills.push(skillId);
    }
    Game_Actor_learnSkill.call(this, skillId);
};

//=============================================================================
// Game_Party
//=============================================================================

Game_Party.prototype.clearVictoryData = function() {
  for (var i = 0; i < this.members().length; ++i) {
    var actor = this.members()[i];
    if (!actor) continue;
    actor.clearVictoryData();
  }
};

//=============================================================================
//Window_VictoryBattle
//=============================================================================

function Window_VictoryBattle() {
    this.initialize.apply(this, arguments);
}

Window_VictoryBattle.prototype = Object.create(Window_Base.prototype);
Window_VictoryBattle.prototype.constructor = Window_VictoryBattle;

Window_VictoryBattle.prototype.initialize = function () {
    var width = this.windowWidth();
    var height = this.windowHeight();
    Window_Base.prototype.initialize.call(this, 0, 0, width, height);
    this.refresh(text_victorybattle_menu);
};

Window_VictoryBattle.prototype.windowWidth = function() {
    return Graphics.boxWidth;
};

Window_VictoryBattle.prototype.windowHeight = function() {
    return this.fittingHeight(1);
};

Window_VictoryBattle.prototype.refresh = function(text) {
    this.contents.clear();
    this.drawText(text, 0, 0, this.contents.width, 'center');
};

//=============================================================================
// Window_VictoryExp
//=============================================================================

function Window_VictoryExp() {
    this.initialize.apply(this, arguments);
}

Window_VictoryExp.prototype = Object.create(Window_Selectable.prototype);
Window_VictoryExp.prototype.constructor = Window_VictoryExp;

Window_VictoryExp.prototype.initialize = function() {
    var wy = this.fittingHeight(1);
    var width = this.windowWidth();
    var height = this.windowHeight();
    this._showGainedSkills = eval(skill_aprendida);
    Window_Selectable.prototype.initialize.call(this, 0, wy, width, height);
    this.defineTickSound();
    this.refresh();
    AudioManager.playSe(this._tickSound);
    this._tick = 0;
    this.openness = 0;
};

Window_VictoryExp.prototype.windowWidth = function() {
    return Graphics.boxWidth;
};

Window_VictoryExp.prototype.windowHeight = function() {
    return Graphics.boxHeight - this.fittingHeight(1);
};

Window_VictoryExp.prototype.maxItems = function() {
    return 6;
};

Window_VictoryExp.prototype.standardFontSize = function() {
    return tamanho_fonte;
};

Window_VictoryExp.prototype.lineHeight = function() {
    return this.standardFontSize() + 8;
};

Window_VictoryExp.prototype.itemHeight = function() {
    var clientHeight = this.height - this.padding * 2;
    var clientHeight = Math.floor(clientHeight / this.maxItems());
    var clientHeight = Math.max(clientHeight, this.lineHeight() * 2);
    return clientHeight;
};

Window_VictoryExp.prototype.textWidthEx = function(text) {
    return this.drawTextEx(text, 0, this.contents.height);
};

Window_VictoryExp.prototype.defineTickSound = function() {
    this._tickSound = {
      name:   vaTickName,
      volume: vaTickVol,
      pitch:  vaTickPitch,
      pan:    vaTickPan
    };
};

Window_VictoryExp.prototype.update = function() {
    Window_Selectable.prototype.update.call(this);
    if (this.openness >= 255) this.updateTicks();
};

Window_VictoryExp.prototype.updateTicks = function() {
    if (this._tick >= vaGaugeTicks) return;
    if (Graphics.frameCount % 4 !== 0) return;
    if (Input.isPressed('ok') || TouchInput.isPressed()) {
      this._tick = vaGaugeTicks;
    } else {
      this._tick += 1;
    }
    this.drawAllGauges();
};

//edited by Adra 21.01.25
Window_VictoryExp.prototype.drawAllGauges = function() {
  const sortedMembers = this.getSortedMembers(); // Filtra e ordena os atores
  const topIndex = this.topIndex();

  for (let i = 0; i < this.maxPageItems(); i++) {
      const index = topIndex + i;
      const actor = sortedMembers[index]; // Garante a ordem correta
      if (actor) {
          this.drawItemGauge(actor, index);
      }
  }
};

//edited by Adra 21.01.25
Window_VictoryExp.prototype.getSortedMembers = function() {
  // Filtra os membros que possuem a tag <agente> e estão vivos
  const filteredMembers = $gameParty.members().filter(actor => {
      return !!$dataActors[actor.actorId()].meta.agente && !actor.isDead();
  });

  // Ordena os membros filtrados por ID do ator
  return filteredMembers.sort((a, b) => a.actorId() - b.actorId());
};

//edited by Adra 21.01.25
Window_VictoryExp.prototype.drawItem = function(index) {
  // Usa apenas os membros filtrados e ordenados
  const sortedMembers = this.getSortedMembers();
  const actor = sortedMembers[index];
  if (!actor) return;
  this.drawActorProfile(actor, index);
};

Window_VictoryExp.prototype.drawActorProfile = function(actor, index) {
    var rect = this.itemRect(index);
    var fw = Window_Base._faceWidth;
    this.drawActorFace(actor, rect.x + 1, rect.y + 1, fw, rect.height - 2);
};

//edited by Adra 21.01.25
Window_VictoryExp.prototype.drawItemGauge = function(actor, index) {
  if (!actor) return;

  const rect = this.gaugeRect(index); // Retorna a posição correta no layout
  this.clearGaugeRect(index);

  // Desenha a barra de experiência
  this.changeTextColor(this.normalColor());
  this.drawActorName(actor, rect.x + 2, rect.y);
  this.drawLevel(actor, rect);
  this.drawExpGauge(actor, rect);
  this.drawExpValues(actor, rect);
  this.drawExpGained(actor, rect);
};

//edited by Adra 21.01.25
Window_VictoryExp.prototype.gaugeRect = function(index) {
  const rect = this.itemRect(index);
  const fw = Window_Base._faceWidth;

  rect.x += fw + this.standardPadding() * 2;
  rect.width -= fw * 2 + this.standardPadding() * 4;

  return rect;
};

Window_VictoryExp.prototype.clearGaugeRect = function(index) {
    var rect = this.gaugeRect(index);
    this.contents.clearRect(rect.x, rect.y, rect.width, rect.height);
};

Window_VictoryExp.prototype.drawLevel = function(actor, rect) {
    this.changeTextColor(this.normalColor());
    if (!actor.isStateAffected(94)) {
    actor._preVictoryExp = actor.currentExp();    
    actor._preVictoryLv = actor._level;
    actor._victoryPhase = true;
    actor._victorySkills = [];
    $gameSystem.prepareVictoryPreLevel();
    actor.changeExp((actor.currentExp() + $gameVariables.value(vaExpGanha) + ($gameVariables.value(vaExpGanha) * $gameVariables.value(212))), false);
    actor._expGained = actor.currentExp() - actor._preVictoryExp;
     // Verifique o valor da experiência obtida
    //console.log("actor.currentExp()", actor.currentExp());
    //console.log("actor._preVictoryExp", actor._preVictoryExp);
    //console.log("actor._expGained:", actor._expGained);
    actor._postVictoryLv = actor._level;
    actor.addState(94);
    $gameSystem.prepareVictoryPostLevel();
    }
    this.changeTextColor(this.normalColor());
    if (this.actorExpRate(actor) >= 1.0) {
      var text = actor._postVictoryLv;
    } else {
      var text = actor._preVictoryLv;
    }
    this.drawText(text, rect.x + 2, rect.y, rect.width - 4, 'right');
    var ww = rect.width - 4 - this.textWidth('0' +actor.maxLevel());
    this.changeTextColor(this.systemColor());
    this.drawText(TextManager.levelA, rect.x + 2, rect.y, ww, 'right');
};

Window_VictoryExp.prototype.actorExpRate = function(actor) {
    var actorLv = actor._preVictoryLv;
    if (actorLv === actor.maxLevel()) return 1.0;
    var bonusExp = 1.0 * actor._expGained * this._tick /
        vaGaugeTicks;
    var nowExp = actor._preVictoryExp - actor.expForLevel(actorLv) + bonusExp;
    var nextExp = actor.expForLevel(actorLv + 1) - actor.expForLevel(actorLv);
    return (1.0 * nowExp / nextExp).clamp(0.0, 1.0);
};

Window_VictoryExp.prototype.drawExpGauge = function(actor, rect) {
    var rate = this.actorExpRate(actor);
    if (rate >= 1.0) {
      var color1 = this.textColor(30);
      var color2 = this.textColor(31);
    } else {
      var color1 = this.textColor(14);
      var color2 = this.textColor(6);
    }
    var wy = rect.y + this.lineHeight();
    this.drawGauge(rect.x, wy, rect.width, rate, color1, color2);
};

Window_VictoryExp.prototype.drawExpValues = function(actor, rect) {
    var wy = rect.y + this.lineHeight();
    var actorLv = actor._preVictoryLv;
    var bonusExp = 1.0 * actor._expGained * this._tick /
        vaGaugeTicks;
    var nowExp = actor._preVictoryExp - actor.expForLevel(actorLv) + bonusExp;
    var nextExp = actor.expForLevel(actorLv + 1) - actor.expForLevel(actorLv);
    if (actorLv === actor.maxLevel()) {
      var text = 'Nível Máximo!';
    } else if (nowExp >= nextExp) {
      var text = 'Subiu de Nível!';
    } else {
      var text = Yanfly.Util.toGroup(parseInt(nextExp - nowExp));
    }
    this.changeTextColor(this.normalColor());
    this.drawText(text, rect.x + 2, wy, rect.width - 4, 'right');
};

Window_VictoryExp.prototype.drawExpGained = function(actor, rect) {
    var wy = rect.y + this.lineHeight() * 2;
    if (wy >= rect.y + rect.height) return;
    this.changeTextColor(this.systemColor());
    this.drawText('Experiência ganha:', rect.x + 2, wy, rect.width - 4,
      'left');
    var expText = String(actor._expGained);
    var bonusRate = Math.round((actor.sparam(9) + actor.exc - 1) * 100);
    if (bonusRate > 0) {
        expText += '  (+' + bonusRate + '% de bônus)';
    }
    this.changeTextColor(this.normalColor());
    this.drawText(expText, rect.x + 2, wy, rect.width - 4, 'right');
};

Window_VictoryExp.prototype.isReady = function() {
    return this._tick >= vaGaugeTicks;
};

//=============================================================================
// Window_VictoryDrop
//=============================================================================

function Window_VictoryDrop() {
    this.initialize.apply(this, arguments);
}

Window_VictoryDrop.prototype = Object.create(Window_ItemList.prototype);
Window_VictoryDrop.prototype.constructor = Window_VictoryDrop;

Window_VictoryDrop.prototype.initialize = function(titleWindow) {
    var wy = titleWindow.height;
    var ww = Graphics.boxWidth;
    var wh = Graphics.boxHeight - wy;
    Window_ItemList.prototype.initialize.call(this, 0, wy, ww, wh);
    this.openness = 0;
    this.refresh();
};

Window_VictoryDrop.prototype.makeItemList = function() {
    if ($gameVariables.value(vaOuroGanha) > 0) {
      this._data = ['gold', null];
    } else {
      this._data = [];
    }
    this._dropItems = [];
    this._dropWeapons = [];
    this._dropArmors = [];
    this.extractDrops();
};

Window_VictoryDrop.prototype.extractDrops = function() {
    var rewards_items = [];
    $gameParty.gainItem($dataItems[$gameVariables.value(vaItemGanha)], 1);
    reward_item = $dataItems[$gameVariables.value(vaItemGanha)];
    if (reward_item !== undefined) rewards_items.push(reward_item);
    $gameParty.gainItem($dataArmors[$gameVariables.value(vaArmorGanha)], 1);
    reward_armor = $dataArmors[$gameVariables.value(vaArmorGanha)];
    if (reward_armor !== undefined) rewards_items.push(reward_armor);
    $gameParty.gainItem($dataWeapons[$gameVariables.value(vaWeaponGanha)], 1);
    reward_weapon = $dataWeapons[$gameVariables.value(vaWeaponGanha)];
    if (reward_weapon !== undefined) rewards_items.push(reward_weapon);
        if (rewards_items !== undefined) {
            rewards_items.forEach(function(item) {
              if (!item) return;
              if (DataManager.isItem(item)) this._dropItems.push(item.id);
              if (DataManager.isWeapon(item)) this._dropWeapons.push(item.id);
              if (DataManager.isArmor(item)) this._dropArmors.push(item.id);
            }, this);
            this._dropItems.sort(function(a, b){return a-b});
            this._dropWeapons.sort(function(a, b){return a-b});
            this._dropArmors.sort(function(a, b){return a-b});
            this._dropItems.forEach(function(id) {
              var item = $dataItems[id];
              if (item && !this._data.contains(item)) this._data.push(item);
            }, this);
            this._dropWeapons.forEach(function(id) {
              var item = $dataWeapons[id];
              if (item && !this._data.contains(item)) this._data.push(item);
            }, this);
            this._dropArmors.forEach(function(id) {
              var item = $dataArmors[id];
              if (item && !this._data.contains(item)) this._data.push(item);
            }, this);
        }
};

Window_VictoryDrop.prototype.drawItem = function(index) {
    var item = this._data[index];
    if (!item) return;
    this.drawGold(item, index);
    this.drawDrop(item, index);
};

Window_VictoryDrop.prototype.drawGold = function(item, index) {
    if (item !== 'gold') return;
    var rect = this.itemRect(index);
    rect.width -= this.textPadding();
    $gameSystem.srpgmakeRewards();
    var value = $gameSystem._rewards.gold;
    var currency = TextManager.currencyUnit;
    this.drawCurrencyValue(value, currency, rect.x, rect.y, rect.width);
};

Window_VictoryDrop.prototype.drawDrop = function(item, index) {
    if (!DataManager.isItem(item) && !DataManager.isWeapon(item) &&
    !DataManager.isArmor(item)) return;
    var rect = this.itemRect(index);
    rect.width -= this.textPadding();
    this.drawItemName(item, rect.x, rect.y, rect.width);
    this.drawItemNumber(item, rect.x, rect.y, rect.width);
};

Window_VictoryDrop.prototype.drawItemNumber = function(item, x, y, width) {
    if (!this.needsNumber()) return;
    var numItems = Yanfly.Util.toGroup(this.numItems(item));
    var size = 5;
    this.contents.fontSize = size;
    this.drawText('\u00d7' + numItems, x, y, width, 'right');
    this.resetFontSettings();
};

Window_VictoryDrop.prototype.numItems = function(item) {
    if (DataManager.isItem(item)) {
      return Yanfly.Util.getCount(item.id, this._dropItems);
    }
    if (DataManager.isWeapon(item)) {
      return Yanfly.Util.getCount(item.id, this._dropWeapons);
    }
    if (DataManager.isArmor(item)) {
      return Yanfly.Util.getCount(item.id, this._dropArmors);
    }
  return 0;
};

//=============================================================================
// Window_VictoryLevelUp
//=============================================================================

function Window_VictoryLevelUp() {
  this.initialize.apply(this, arguments);
}

Window_VictoryLevelUp.prototype = Object.create(Window_Base.prototype);
Window_VictoryLevelUp.prototype.constructor = Window_VictoryLevelUp;

Window_VictoryLevelUp.prototype.initialize = function(actor) {
  var wy = this.fittingHeight(1);
  var ww = this.windowWidth();
  var wh = this.windowHeight();
  Window_Base.prototype.initialize.call(this, 0, wy, ww, wh);
  this.openness = 0;
  this.setActor(actor);
};

Window_VictoryLevelUp.prototype.windowWidth = function() {
  return Graphics.boxWidth;
};

Window_VictoryLevelUp.prototype.windowHeight = function() {
  return Graphics.boxHeight - this.fittingHeight(1);
};

Window_VictoryLevelUp.prototype.createPresets = function() {
var actor = this._actor;
this.contents.fontSize = 18;
this._paramNameWidth = this.textWidth(TextManager.level);
this._paramValueWidth = this.textWidth(Yanfly.Util.toGroup(actor.maxLevel()));
this._arrowWidth = this.textWidth('\u2192' + ' ');
var buffer = this.textWidth(' ');
for (var i = 0; i < 8; ++i) {
  var value1 = this.textWidth(TextManager.param(i));
  var value2 = this.textWidth(Yanfly.Util.toGroup(this._actor.paramMax(i)));
  this._paramNameWidth = Math.max(value1, this._paramNameWidth);
  this._paramValueWidth = Math.max(value2, this._paramValueWidth);
}
this._bonusValueWidth = this._paramValueWidth;
this._bonusValueWidth += this.textWidth('(+)') + buffer;
this._paramNameWidth += buffer;
this._paramValueWidth;
var validArea = this.itemRect(0).width;
if (this._paramNameWidth + this._paramValueWidth * 2 + this._arrowWidth +
  this._bonusValueWidth > validArea) this._bonusValueWidth = 0;
};

Window_VictoryLevelUp.prototype.setActor = function(actor) {
  this._actor = actor;
  this.createPresets();
  this.refresh();
};

Window_VictoryLevelUp.prototype.refresh = function() {
  this.contents.clear();
  var bitmap = ImageManager.loadFace(this._actor.faceName());
  if (bitmap.width <= 0) return setTimeout(this.refresh.bind(this), 5);
  this.resetFontSettings();
  this.resetTextColor();
  this.drawActorAppearance();
  this.drawDarkRects();
  this.drawStatChanges();
  this.drawLearnedSkillsTitle();
};

Window_VictoryLevelUp.prototype.widthArea = function() {
  if (this._widthArea) return this._widthArea;
  var widthArea = 200 + this.standardPadding() * 2;
  var ww = Window_Base._faceWidth;
  this._widthArea = Math.max(ww, widthArea);
  return this._widthArea;
};

Window_VictoryLevelUp.prototype.drawActorAppearance = function() {
  var widthArea = this.widthArea();
  var ww = Window_Base._faceWidth;
  var wh = Window_Base._faceHeight;
  var wx = (widthArea - ww) / 2;
  var wy = 0;
  this.drawActorFace(this._actor, wx, wy, ww, wh);
  var text = this._actor.name();
  this.drawText(text, 0, wh, widthArea, 'center');
  this.changeTextColor(this.powerUpColor());
  var text = '+' + Yanfly.Util.toGroup(this._actor._expGained) + ' ';
  text += TextManager.exp;
  this.drawText(text, 0, wh + this.lineHeight(), widthArea, 'center');
};

Window_VictoryLevelUp.prototype.drawDarkRects = function() {
  for (var i = 0; i < 5; ++i) {
    var rect = this.itemRect(i);
    this.drawDarkRect(rect.x, rect.y, rect.width, rect.height);
  }
};

Window_VictoryLevelUp.prototype.itemRect = function(index) {
var rect = new Rectangle();
rect.x = 200 + this.standardPadding() * 2;
rect.y = index * this.lineHeight();
rect.width = this.contents.width;
rect.width -= this.widthArea() * 2;
rect.height = this.lineHeight();
return rect;
};

Window_VictoryLevelUp.prototype.drawDarkRect = function(dx, dy, dw, dh) {
  var color = this.gaugeBackColor();
  this.changePaintOpacity(false);
  this.contents.fillRect(dx + 1, dy + 1, dw - 2, dh - 2, color);
  this.changePaintOpacity(true);
};

Window_VictoryLevelUp.prototype.drawStatChanges = function() {
  this.contents.fontSize = 18;
  for (var i = 0; i < 5; ++i) {
    var rect = this.itemRect(i);
    this.drawRightArrow(rect);
    this.drawParamName(i, rect);
    this.drawCurrentParam(i, rect);
    this.drawNewParam(i, rect);
    this.drawParamDifference(i, rect);
  }
};

Window_VictoryLevelUp.prototype.drawParamName = function(index, rect) {
  var x = rect.x + this.textPadding();
  var y = rect.y;
  if (index === 0) {
    var text = TextManager.level;
  } else {
    var text = TextManager.param(index - 1);
  }
  this.changeTextColor(this.systemColor());
  this.drawText(text, x, y, this._paramNameWidth);
};

Window_VictoryLevelUp.prototype.drawRightArrow = function(rect) {
  var x = rect.width + this.textPadding() + rect.x;
  var y = rect.y;
  x -= this._paramValueWidth + this._arrowWidth + this._bonusValueWidth;
  var dw = this.textWidth('\u2192' + ' ');
  this.changeTextColor(this.systemColor());
  this.drawText('\u2192', x, y, dw, 'center');
};

Window_VictoryLevelUp.prototype.drawCurrentParam = function(index, rect) {
  var x = rect.width - this.textPadding() + rect.x;
  var y = rect.y;
  x -= this._paramValueWidth * 2 + this._arrowWidth + this._bonusValueWidth;
  this.resetTextColor();
  if (index === 0) {
    var text = Yanfly.Util.toGroup(this._actor._preVictoryLv);
  } else {
    var text = Yanfly.Util.toGroup(this._actor._preVictoryParams[index - 1]);
  }
  this.drawText(text, x, y, this._paramValueWidth, 'right');
};

Window_VictoryLevelUp.prototype.drawNewParam = function(index, rect) {
  var x = rect.width - this.textPadding() + rect.x;
  x -= this._paramValueWidth + this._bonusValueWidth;
  var y = rect.y;
  if (index === 0) {
    var newValue = this._actor.level;
    var diffvalue = newValue - this._actor._preVictoryLv;
  } else {
    var newValue = this._actor._postVictoryParams[index - 1];
    var diffvalue = newValue - this._actor._preVictoryParams[index - 1];
  }
  var text = Yanfly.Util.toGroup(newValue);
  this.changeTextColor(this.paramchangeTextColor(diffvalue));
  this.drawText(text, x, y, this._paramValueWidth, 'right');
};

Window_VictoryLevelUp.prototype.drawParamDifference = function(index, rect) {
  if (this._bonusValueWidth <= 0) return;
  var x = rect.width - this.textPadding() + rect.x;
  x -= this._bonusValueWidth;
  var y = rect.y;
  if (index === 0) {
    var newValue = this._actor.level;
    var diffvalue = newValue - this._actor._preVictoryLv;
  } else {
    var newValue = this._actor._postVictoryParams[index - 1];
    var diffvalue = newValue - this._actor._preVictoryParams[index - 1];
  }
  if (diffvalue === 0) return;
  var actorparam = Yanfly.Util.toGroup(newValue);
  this.changeTextColor(this.paramchangeTextColor(diffvalue));
  var text = Yanfly.Util.toGroup(diffvalue);
  if (diffvalue > 0) {
    text = ' (+' + text + ')';
  } else {
    text = ' (' + text + ')';
  }
  this.drawText(text, x, y, this._bonusValueWidth, 'left');
};

Window_VictoryLevelUp.prototype.drawLearnedSkillsTitle = function() {
  var total = this._actor._victorySkills.length;
  if (total <= 0) return;
  this.resetFontSettings();
  this.resetTextColor();
  this.changeTextColor(this.systemColor());
  if (total > 1) {
    var text = "Habilidades Novas";
  } else {
    var text = "Habilidades Novas";
  }
  var rect = this.itemRect(0);
  var wx = rect.x + rect.width;
  var wy = 0;
  this.drawText(text, wx, wy, this.widthArea(), 'center');
};

//=============================================================================
// Window_VictorySkills
//=============================================================================

function Window_VictorySkills() {
  this.initialize.apply(this, arguments);
}

Window_VictorySkills.prototype = Object.create(Window_Selectable.prototype);
Window_VictorySkills.prototype.constructor = Window_VictorySkills;

Window_VictorySkills.prototype.initialize = function(actor) {
  var ww = this.windowWidth();
  var wx = Graphics.boxWidth - ww;
  var wh = this.windowHeight();
  var wy = Graphics.boxHeight - wh;
  Window_Selectable.prototype.initialize.call(this, wx, wy, ww, wh);
  this.opacity = 0;
  this.openness = 0;
  this.setActor(actor);
};

Window_VictorySkills.prototype.windowWidth = function() {
  if (this._widthArea) return this._widthArea;
  var widthArea = 200 + this.standardPadding() * 3;
  var ww = Window_Base._faceWidth;
  this._widthArea = Math.max(ww, widthArea);
  return this._widthArea;
};

Window_VictorySkills.prototype.windowHeight = function() {
  var value = Graphics.boxHeight;
  value -= this.fittingHeight(1);
  value -= this.lineHeight();
  return value;
};

Window_VictorySkills.prototype.setActor = function(actor) {
  this._actor = actor;
  this.select(0);
  if (this._actor._victorySkills.length <= 0) this.select(-1);
  this.activate();
  this.refresh();
};

Window_VictorySkills.prototype.maxItems = function() {
  return this._data ? this._data.length : 1;
};

Window_VictorySkills.prototype.refresh = function() {
  this.makeItemList();
  this.createContents();
  this.drawAllItems();
};

Window_VictorySkills.prototype.makeItemList = function() {
  this._data = this._actor._victorySkills.slice();
};

Window_VictorySkills.prototype.drawItem = function(index) {
  var item = $dataSkills[this._data[index]];
  if (!item) return;
  var rect = this.itemRect(index);
  this.drawItemName(item, rect.x, rect.y, rect.width);
};

//=============================================================================
// Utilities
//=============================================================================

Yanfly.Util = Yanfly.Util || {};

if (!Yanfly.Util.toGroup) {
    Yanfly.Util.toGroup = function(inVal) {
        return inVal;
    }
};

Yanfly.Util.getCount = function(value, arr){
    var occur = 0;
    for(var i = 0; i < arr.length; i++){
        if (arr[i] === value) occur++;
    }
    return occur;
};

//=============================================================================
//Scene_VictoryBattle
//=============================================================================

function Scene_VictoryBattle() {
  this.initialize.apply(this, arguments);
}

Scene_VictoryBattle.prototype = Object.create(Scene_MenuBase.prototype);
Scene_VictoryBattle.prototype.constructor = Scene_VictoryBattle;

Scene_VictoryBattle.prototype.initialize = function() {
  Scene_MenuBase.prototype.initialize.call(this);
};

Scene_VictoryBattle.prototype.update = function () {
  Scene_MenuBase.prototype.update.call(this);
  this.updateVictoryAftermath();
};

Scene_VictoryBattle.prototype.processNextVictoryStep = function() {
  var step = this._victorySteps.shift();
  if (step) {
    this.processVictoryStep(step.toUpperCase());
  } else {
    this.srpgVictoryFinish();
  }
};

Scene_VictoryBattle.prototype.processVictoryStep = function(step) {
  this._victoryStep = step;
};

Scene_VictoryBattle.prototype.srpgVictoryFinish = function() {
  this._victorybattle.close();
  this.eventVictoryPhase();
  $gameSystem.srpgVictoryFinish();
};

Scene_VictoryBattle.prototype.isVictoryStep = function(value) {
  return this._victoryStep && this._victoryStep === value;
};

Scene_VictoryBattle.prototype.updateVictoryAftermath = function() {
  this.activateVictoryStep();
  this.updateVictorySteps();
};

Scene_VictoryBattle.prototype.activateVictoryStep = function() {
  if (this._activateVictoryStep) return;
  this._activateVictoryStep = true;
  this.createVictoryBattle();
  this._victorySteps = this.createVictorySteps();
  // this.createVictorySteps();
  this.processNextVictoryStep();
};

Scene_VictoryBattle.prototype.createVictorySteps = function() {
  var steps = vaOrdem.split(' ');
  var array = [];
  for (var i = 0; i < steps.length; ++i) {
    var step = steps[i];
    if (step.toUpperCase() === 'CUSTOM') {
      array = this.addCustomVictorySteps(array);
    } else {
      array.push(step.toUpperCase());
    }
  }
  return array;
};

Scene_VictoryBattle.prototype.addCustomVictorySteps = function(array) {
  if (!array.contains('LEVEL')) array.push('LEVEL');
    return array;
};

Scene_VictoryBattle.prototype.hasAliveVictoryAgents = function() {
  return $gameParty.members().some(function(actor) {
    return !!$dataActors[actor.actorId()].meta.agente && !actor.isDead();
  });
};

Scene_VictoryBattle.prototype.updateVictorySteps = function() {
  if (this.isVictoryStep('EXP')) this.updateVictoryExp();
  if (this.isVictoryStep('DROPS')) this.updateVictoryDrops();
  if (this.isVictoryStep('LEVEL')) this.updateVictoryLevelUp();
};

Scene_VictoryBattle.prototype.updateVictoryExp = function() {
  if (!this.hasAliveVictoryAgents()) {
    this.processNextVictoryStep();
    return;
  }
  if (!this._victoryexp) {
    this.createVictoryExp();
  } else if (this._victoryexp.isReady()) {
    if (this.victoryTriggerContinue()) this.finishVictoryExp();
  }
};

Scene_VictoryBattle.prototype.createVictoryBattle = function() {
  this._victorybattle = new Window_VictoryBattle();
  this.addWindow(this._victorybattle);
  this._victorybattle.open();
};

Scene_VictoryBattle.prototype.createVictoryExp = function() {
  this._victorybattle.refresh(text_victorybattle_menu);
  this._victoryexp = new Window_VictoryExp();
  this.addWindow(this._victoryexp);
  this._victoryexp.open();
};

Scene_VictoryBattle.prototype.finishVictoryExp = function() {
  SoundManager.playOk();
  this._victoryexp.close();
  this.processNextVictoryStep();
};

Scene_VictoryBattle.prototype.updateVictoryDrops = function() {
  if (!this._victoryDropWindow) {
    this.createVictoryDrop();
  } else if (this._victoryDropWindow.isOpen()) {
    if (this.victoryTriggerContinue()) this.finishVictoryDrop();
  }
};

Scene_VictoryBattle.prototype.createVictoryDrop = function() {
  this._victorybattle.refresh(text_victorybattle_menu);
  this._victoryDropWindow = new Window_VictoryDrop(this._victorybattle);
  this.addWindow(this._victoryDropWindow);
  this._victoryDropWindow.open();
  this._victoryDropWindow.activate();
  this._victoryDropWindow.select(0);
};

Scene_VictoryBattle.prototype.finishVictoryDrop = function() {
  SoundManager.playOk();
  this._victoryDropWindow.close();
  this.processNextVictoryStep();
};

Scene_VictoryBattle.prototype.updateVictoryLevelUp = function() {
  if (!this._victoryLevelWindow) {
    this.createVictoryLevelUp();
  } else if (this.victoryTriggerContinue()) {
    this.continueVictoryLevelUp();
  }
};

Scene_VictoryBattle.prototype.createVictoryLevelUp = function() {
  if (this.meetVictoryLevelUpConditions()) {
    this.setupNextAftermathLevelUpActor();
  } else {
    this.processNextVictoryStep();
  }
};

Scene_VictoryBattle.prototype.meetVictoryLevelUpConditions = function() {
  if (!$gameSystem.isShowAftermathLevelUp()) return false;
  if (!this.hasAliveVictoryAgents()) return false;
  if (!$gameSystem.aftermathLeveledActors()) return false;
  return $gameSystem.aftermathLeveledActors().length > 0; // Use o método corretamente
};

Scene_VictoryBattle.prototype.continueVictoryLevelUp = function() {
  if (this.meetVictoryLevelUpConditions()) {
    SoundManager.playOk();
    this.setupNextAftermathLevelUpActor();
  } else {
    this.finishVictoryLevelUp();
  }
};

Scene_VictoryBattle.prototype.finishVictoryLevelUp = function() {
  SoundManager.playOk();
  if (this._victoryLevelWindow) {
    this._victoryLevelWindow.close();
  }
  if (this._victorySkillWindow) {
    this._victorySkillWindow.close();
    this._victorySkillWindow.deactivate();
  }
  this.processNextVictoryStep();
};

Scene_VictoryBattle.prototype.setupNextAftermathLevelUpActor = function() {
  this._levelUpActor = $gameSystem.aftermathLeveledActors().shift();
  if (!this._levelUpActor) {
    return this.finishVictoryLevelUp();
  }
  var fmt = vaALUTitleFmt;
  var text = fmt.format(this._levelUpActor.name(), this._levelUpActor.level);
  this._victorybattle.refresh(text);
  if (!this._victoryLevelWindow) {
    this._victoryLevelWindow = new Window_VictoryLevelUp(this._levelUpActor);
    this.addWindow(this._victoryLevelWindow);
    this._victoryLevelWindow.open();
    this._victorySkillWindow = new Window_VictorySkills(this._levelUpActor);
    this.addChild(this._victorySkillWindow);
    this._victorySkillWindow.open();
  } else {
    this._victoryLevelWindow.setActor(this._levelUpActor);
    this._victorySkillWindow.setActor(this._levelUpActor);
  }
};

Scene_VictoryBattle.prototype.victoryTriggerContinue = function() {
  if (Input.isRepeated('ok') || TouchInput.isRepeated()) return true;
  if (Input.isRepeated('cancel')) return true;
  return false;
};

    Scene_VictoryBattle.prototype.srpgVictoryPhase = function() {
      this.eventVictoryPhase();
      gameTemp.clearActiveEvent();
    };

    Scene_VictoryBattle.prototype.eventVictoryPhase = function() {
      $gameMap.events().forEach(function(event) {
      if (event.isType() === 'victoryPhase') {
          if (event.pageIndex() >= 0) event.start();
          $gameTemp.pushSrpgEventList(event);
        }
      });
    };