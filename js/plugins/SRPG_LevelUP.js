//=============================================================================
/*:
 * @param Título de Level UP
 * @parent ---Geral---
 * @desc Texto que aparece no Level UP
 * %1 - Actor's Name   %2 - Level
 * @default %1 has reached Level %2!
 * 
 * @param Ordem de Vitória
 * @parent ---Geral---
 * @desc Ordem das Janelas
 * Separe por espaço
 * @default exp custom drops
 * 
*/
//=============================================================================


var vaOrdemLevelUP = String(parameters['Ordem de Vitória']);
var coreParameters = PluginManager.parameters('SRPG_core');
var _rewardSe = coreParameters['rewardSound'] || 'Item3';

var vaALUTitleFmt = String(parameters['Título de Level UP']);

var processSrpgVictory = Scene_Map.prototype.processSrpgVictory;
Scene_Map.prototype.processSrpgVictory = function() {
  var members = $gameParty.aliveMembers();
  if (members.length > 0) {
      this.makeRewards();
      if (this.hasRewards()) {
          this._srpgBattleResultWindow.setBattler(members[0]);
          this._srpgBattleResultWindow.setRewards(this._rewards);
          var se = {};
          se.name = _rewardSe;
          se.pan = 0;
          se.pitch = 100;
          se.volume = 90;
          AudioManager.playSe(se);
          this._srpgBattleResultWindow.open();
          this.levelUPPreLevel();
          this.gainRewards();
          this.levelUPPostLevel();
          return true;
      }
      processSrpgVictory.call(this);
  }
  return false;
};

Scene_Map.prototype.levelUPPreLevel = function() {
  var length = $gameParty.battleMembers().length;
  this._leveledActors = [];
  for (var i = 0; i < length; ++i) {
  var actor = $gameParty.battleMembers()[i];
  if (!actor) continue;
  actor._preVictoryLv = actor._level;
  actor._preVictoryParams = [];
  actor._preVictoryParams.push(actor.mhp);
  actor._preVictoryParams.push(actor.mmp);
  actor._preVictoryParams.push(actor.atk);
  actor._preVictoryParams.push(actor.def);
  actor._preVictoryParams.push(actor.agi);
  actor._preVictoryParams.push(actor.luk);
  actor._preVictoryExp = actor.currentExp();
  actor._victorySkills = [];
}
};

//Level UP pos Parameters
Scene_Map.prototype.levelUPPostLevel = function() {
  var length = $gameParty.battleMembers().length;
  for (var i = 0; i < length; ++i) {
    var actor = $gameParty.battleMembers()[i];
    if (!actor) continue;
    if (actor._preVictoryLv === actor._level) continue;
    this._leveledActors.push(actor);
    $gameVariables.setValue(45,  this._leveledActors);
    actor._postVictoryParams = [];
    actor._postVictoryParams.push(actor.mhp);
    actor._postVictoryParams.push(actor.mmp);
    actor._postVictoryParams.push(actor.atk);
    actor._postVictoryParams.push(actor.def);
    actor._postVictoryParams.push(actor.agi);
    actor._postVictoryParams.push(actor.luk);
    $gameSwitches.setValue(62, true);
    actor._expGained = actor.currentExp() - actor._preVictoryExp;
  }
};

//=============================================================================
// Game_System
//=============================================================================


Game_System.prototype.levelUPinitAftermathLevelUp = function() {
  this._aftermathLevelUp = true;
};

Game_System.prototype.levelUPisShowAftermathLevelUp = function() {
  if (this._aftermathLevelUp === undefined) this.levelUPinitAftermathLevelUp();
  return this._aftermathLevelUp;
};

Game_System.prototype.levelUPsetShowAftermathLevelUp = function(value) {
  if (this._aftermathLevelUp === undefined) this.levelUPinitAftermathLevelUp();
  this._aftermathLevelUp = value;
};

Game_System.prototype.levelUPaftermathLeveledActors = function() {
return $gameVariables.value(45);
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

function Window_LevelUPBattle() {
    this.initialize.apply(this, arguments);
}

Window_LevelUPBattle.prototype = Object.create(Window_Base.prototype);
Window_LevelUPBattle.prototype.constructor = Window_LevelUPBattle;

Window_LevelUPBattle.prototype.initialize = function () {
    var width = this.windowWidth();
    var height = this.windowHeight();
    Window_Base.prototype.initialize.call(this, 0, 0, width, height);
    this.refresh(text_victorybattle_menu);
};

Window_LevelUPBattle.prototype.windowWidth = function() {
    return Graphics.boxWidth;
};

Window_LevelUPBattle.prototype.windowHeight = function() {
    return this.fittingHeight(1);
};

Window_LevelUPBattle.prototype.refresh = function(text) {
    this.contents.clear();
    this.drawText(text, 0, 0, this.contents.width, 'center');
};

//=============================================================================
// Window_LevelUp
//=============================================================================

function Window_LevelUp() {
  this.initialize.apply(this, arguments);
}

Window_LevelUp.prototype = Object.create(Window_Base.prototype);
Window_LevelUp.prototype.constructor = Window_LevelUp;

Window_LevelUp.prototype.initialize = function(actor) {
  var wy = this.fittingHeight(1);
  var ww = this.windowWidth();
  var wh = this.windowHeight();
  Window_Base.prototype.initialize.call(this, 0, wy, ww, wh);
  this.openness = 0;
  this.setActor(actor);
  this.open();  // Adicione esta linha para abrir a janela ao criar
};

Window_LevelUp.prototype.windowWidth = function() {
  return Graphics.boxWidth;
};

Window_LevelUp.prototype.windowHeight = function() {
  return Graphics.boxHeight - this.fittingHeight(1);
};

Window_LevelUp.prototype.createPresets = function() {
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

Window_LevelUp.prototype.setActor = function(actor) {
  this._actor = actor;
  this.createPresets();
  this.refresh();
};

Window_LevelUp.prototype.refresh = function() {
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

Window_LevelUp.prototype.widthArea = function() {
  if (this._widthArea) return this._widthArea;
  var widthArea = 200 + this.standardPadding() * 2;
  var ww = Window_Base._faceWidth;
  this._widthArea = Math.max(ww, widthArea);
  return this._widthArea;
};

Window_LevelUp.prototype.drawActorAppearance = function() {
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

Window_LevelUp.prototype.drawDarkRects = function() {
  for (var i = 0; i < 5; ++i) {
    var rect = this.itemRect(i);
    this.drawDarkRect(rect.x, rect.y, rect.width, rect.height);
  }
};

Window_LevelUp.prototype.itemRect = function(index) {
var rect = new Rectangle();
rect.x = 200 + this.standardPadding() * 2;
rect.y = index * this.lineHeight();
rect.width = this.contents.width;
rect.width -= this.widthArea() * 2;
rect.height = this.lineHeight();
return rect;
};

Window_LevelUp.prototype.drawDarkRect = function(dx, dy, dw, dh) {
  var color = this.gaugeBackColor();
  this.changePaintOpacity(false);
  this.contents.fillRect(dx + 1, dy + 1, dw - 2, dh - 2, color);
  this.changePaintOpacity(true);
};

Window_LevelUp.prototype.drawStatChanges = function() {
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

Window_LevelUp.prototype.drawParamName = function(index, rect) {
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

Window_LevelUp.prototype.drawRightArrow = function(rect) {
  var x = rect.width + this.textPadding() + rect.x;
  var y = rect.y;
  x -= this._paramValueWidth + this._arrowWidth + this._bonusValueWidth;
  var dw = this.textWidth('\u2192' + ' ');
  this.changeTextColor(this.systemColor());
  this.drawText('\u2192', x, y, dw, 'center');
};

Window_LevelUp.prototype.drawCurrentParam = function(index, rect) {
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

Window_LevelUp.prototype.drawNewParam = function(index, rect) {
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

Window_LevelUp.prototype.drawParamDifference = function(index, rect) {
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

Window_LevelUp.prototype.drawLearnedSkillsTitle = function() {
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
// Window_LevelUPSkills
//=============================================================================

function Window_LevelUPSkills() {
  this.initialize.apply(this, arguments);
}

Window_LevelUPSkills.prototype = Object.create(Window_Selectable.prototype);
Window_LevelUPSkills.prototype.constructor = Window_LevelUPSkills;

Window_LevelUPSkills.prototype.initialize = function(actor) {
  var ww = this.windowWidth();
  var wx = Graphics.boxWidth - ww;
  var wh = this.windowHeight();
  var wy = Graphics.boxHeight - wh;
  Window_Selectable.prototype.initialize.call(this, wx, wy, ww, wh);
  this.opacity = 0;
  this.openness = 0;
  this.setActor(actor);
};

Window_LevelUPSkills.prototype.windowWidth = function() {
  if (this._widthArea) return this._widthArea;
  var widthArea = 200 + this.standardPadding() * 3;
  var ww = Window_Base._faceWidth;
  this._widthArea = Math.max(ww, widthArea);
  return this._widthArea;
};

Window_LevelUPSkills.prototype.windowHeight = function() {
  var value = Graphics.boxHeight;
  value -= this.fittingHeight(1);
  value -= this.lineHeight();
  return value;
};

Window_LevelUPSkills.prototype.setActor = function(actor) {
  this._actor = actor;
  this.select(0);
  if (this._actor._victorySkills.length <= 0) this.select(-1);
  this.activate();
  this.refresh();
};

Window_LevelUPSkills.prototype.maxItems = function() {
  return this._data ? this._data.length : 1;
};

Window_LevelUPSkills.prototype.refresh = function() {
  this.makeItemList();
  this.createContents();
  this.drawAllItems();
};

Window_LevelUPSkills.prototype.makeItemList = function() {
  this._data = this._actor._victorySkills.slice();
};

Window_LevelUPSkills.prototype.drawItem = function(index) {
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

function Scene_LevelUP() {
  this.initialize.apply(this, arguments);
}

Scene_LevelUP.prototype = Object.create(Scene_MenuBase.prototype);
Scene_LevelUP.prototype.constructor = Scene_LevelUP;

Scene_LevelUP.prototype.initialize = function() {
  Scene_MenuBase.prototype.initialize.call(this);
};

Scene_LevelUP.prototype.update = function () {
  Scene_MenuBase.prototype.update.call(this);
  this.updateVictoryAftermath();
};

Scene_LevelUP.prototype.processNextVictoryStep = function() {
  var step = this._victorySteps.shift();
  if (step) {
    this.processVictoryStep(step.toUpperCase());
  } else {
    this.srpgVictoryFinish();
  }
};

Scene_LevelUP.prototype.processVictoryStep = function(step) {
  this._victoryStep = step;
};

Scene_LevelUP.prototype.srpgVictoryFinish = function() {
  this._victorybattle.close();
  this.eventVictoryPhase();
  $gameSwitches.setValue(62, false);
  $gameSystem.srpgVictoryFinish();
};

Scene_LevelUP.prototype.isVictoryStep = function(value) {
  return this._victoryStep && this._victoryStep === value;
};

Scene_LevelUP.prototype.updateVictoryAftermath = function() {
  this.activateVictoryStep();
  this.updateVictorySteps();
};

Scene_LevelUP.prototype.activateVictoryStep = function() {
  if (this._activateVictoryStep) return;
  this._activateVictoryStep = true;
  this.createVictoryBattle();
  this._victorySteps = this.createVictorySteps();
  this.createVictorySteps();
  this.processNextVictoryStep();
};

Scene_LevelUP.prototype.createVictorySteps = function() {
  vaOrdemLevelUP = 'LEVEL';
  var steps = vaOrdemLevelUP.split(' ');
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

Scene_LevelUP.prototype.addCustomVictorySteps = function(array) {
  if (!array.contains('LEVEL')) array.push('LEVEL');
    return array;
};

Scene_LevelUP.prototype.updateVictorySteps = function() {
  if (this.isVictoryStep('LEVEL')) this.updateVictoryLevelUp();
};

Scene_LevelUP.prototype.updateVictoryExp = function() {
  if (!this._victoryexp) {
    //this.createVictoryExp();
  } else if (this._victoryexp.isReady()) {
    if (this.victoryTriggerContinue()) this.finishVictoryExp();
  }
};

Scene_LevelUP.prototype.createVictoryBattle = function() {
  this._victorybattle = new Window_LevelUPBattle();
  this.addWindow(this._victorybattle);
  this._victorybattle.open();
};

Scene_LevelUP.prototype.createVictoryExp = function() {
  this._victorybattle.refresh(text_victorybattle_menu);
  this._victoryexp = new Window_VictoryExp();
  this.addWindow(this._victoryexp);
  this._victoryexp.open();
};

Scene_LevelUP.prototype.finishVictoryExp = function() {
  SoundManager.playOk();
  this._victoryexp.close();
  this.processNextVictoryStep();
};

Scene_LevelUP.prototype.updateVictoryDrops = function() {
  if (!this._victoryDropWindow) {
    //this.createVictoryDrop();
  } else if (this._victoryDropWindow.isOpen()) {
    if (this.victoryTriggerContinue()) this.finishVictoryDrop();
  }
};

Scene_LevelUP.prototype.createVictoryDrop = function() {
  this._victorybattle.refresh(text_victorybattle_menu);
  this._victoryDropWindow = new Window_VictoryDrop(this._victorybattle);
  this.addWindow(this._victoryDropWindow);
  this._victoryDropWindow.open();
  this._victoryDropWindow.activate();
  this._victoryDropWindow.select(0);
};

Scene_LevelUP.prototype.finishVictoryDrop = function() {
  SoundManager.playOk();
  this._victoryDropWindow.close();
  this.processNextVictoryStep();
};

Scene_LevelUP.prototype.updateVictoryLevelUp = function() {
  if (!this._victoryLevelWindow) {
    this.createVictoryLevelUp();
  } else if (this.victoryTriggerContinue()) {
    this.continueVictoryLevelUp();
  }
};

Scene_LevelUP.prototype.createVictoryLevelUp = function() {
  if (this.meetVictoryLevelUpConditions()) {
    this.setupNextAftermathLevelUpActor();
  } else {
    this.processNextVictoryStep();
  }
};

Scene_LevelUP.prototype.meetVictoryLevelUpConditions = function() {
  if (!$gameSystem.levelUPisShowAftermathLevelUp()) return false;
  return $gameSystem.levelUPaftermathLeveledActors().length > 0;
};

Scene_LevelUP.prototype.continueVictoryLevelUp = function() {
  if (this.meetVictoryLevelUpConditions()) {
    SoundManager.playOk();
    this.setupNextAftermathLevelUpActor();
  } else {
    this.finishVictoryLevelUp();
  }
};

Scene_LevelUP.prototype.finishVictoryLevelUp = function() {
  SoundManager.playOk();
  this._victoryLevelWindow.close();
  this._victorySkillWindow.close();
  this._victorySkillWindow.deactivate();
  this.processNextVictoryStep();
};

Scene_LevelUP.prototype.setupNextAftermathLevelUpActor = function() {
  this._levelUpActor = $gameSystem.levelUPaftermathLeveledActors().shift();
  var fmt = vaALUTitleFmt;
  var text = fmt.format(this._levelUpActor.name(), this._levelUpActor.level);
  this._victorybattle.refresh(text);
  if (!this._victoryLevelWindow) {
    this._victoryLevelWindow = new Window_LevelUp(this._levelUpActor);
    this.addWindow(this._victoryLevelWindow);
    this._victoryLevelWindow.open();
    this._victorySkillWindow = new Window_LevelUPSkills(this._levelUpActor);
    this.addChild(this._victorySkillWindow);
    this._victorySkillWindow.open();
  } else {
    this._victoryLevelWindow.setActor(this._levelUpActor);
    this._victorySkillWindow.setActor(this._levelUpActor);
  }
};

Scene_LevelUP.prototype.victoryTriggerContinue = function() {
  if (Input.isRepeated('ok') || TouchInput.isRepeated()) return true;
  if (Input.isRepeated('cancel')) return true;
  return false;
};

    Scene_LevelUP.prototype.srpgVictoryPhase = function() {
      this.eventVictoryPhase();
      gameTemp.clearActiveEvent();
    };

    Scene_LevelUP.prototype.eventVictoryPhase = function() {
      $gameMap.events().forEach(function(event) {
      if (event.isType() === 'victoryPhase') {
          if (event.pageIndex() >= 0) event.start();
          $gameTemp.pushSrpgEventList(event);
        }
      });
    };