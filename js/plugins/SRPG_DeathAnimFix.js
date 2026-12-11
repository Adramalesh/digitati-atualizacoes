/*:
 * @plugindesc Corrige bugs de animação de morte do SRPG (CE 56).
 * Requer SRPG_core e MOG_CharShatterEffect. Deve ser carregado APÓS SRPG_AoEAnimation.
 * @author DigimonTactics
 *
 * @help
 * Dispara o shatter NO MESMO frame que srpgBattlerDeadAfterBattle, antes
 * de erase() ser chamado (bitmap ainda válido). Bloqueia isImageChanged()
 * enquanto o shatter está ativo. O CE 56 apenas faz a limpeza.
 * Esconde _upperBody/_lowerBody durante o shatter (unidade em tile de arbusto).
 */

(function() {
  'use strict';

  var _srpgParams      = PluginManager.parameters('SRPG_core');
  var _existActorVarID = Number(_srpgParams['existActorVarID'] || 1);
  var _existEnemyVarID = Number(_srpgParams['existEnemyVarID'] || 2);

  // Bloqueia a troca de bitmap enquanto o shatter está ativo.
  // Necessário porque erase() → clearPageSettings() seta _characterName=''
  // e isImageChanged() detectaria a mudança, zerando o bitmap dos fragmentos.
  var _orig_isImageChanged = Sprite_Character.prototype.isImageChanged;
  Sprite_Character.prototype.isImageChanged = function() {
    if (this._character && this._character._shatter && this._character._shatter[0] && this.bitmap) {
      return false;
    }
    return _orig_isImageChanged.call(this);
  };

  var _orig_patternWidth = Sprite_Character.prototype.patternWidth;
  Sprite_Character.prototype.patternWidth = function() {
    if (this._tileId <= 0 && !this.bitmap) return 0;
    return _orig_patternWidth.call(this);
  };

  var _orig_patternHeight = Sprite_Character.prototype.patternHeight;
  Sprite_Character.prototype.patternHeight = function() {
    if (this._tileId <= 0 && !this.bitmap) return 0;
    return _orig_patternHeight.call(this);
  };

  var _orig_initialize = Game_Temp.prototype.initialize;
  Game_Temp.prototype.initialize = function() {
    _orig_initialize.call(this);
    this._deathAnimQueue = []; // mantido por compat; não usado internamente
    this._deathAnimBatch = [];
  };

  // Auto-termina o shatter quando todos os fragmentos fadearam para opacity 0.
  // Necessário porque srpgDeathErase não pode prever quando o fade termina
  // (op entre 1.0 e 3.0 → 85 a 255 frames), mas CE 56 espera apenas 60 frames.
  var _orig_updateShatter = Sprite_Character.prototype.updateShatterEffect;
  Sprite_Character.prototype.updateShatterEffect = function() {
    _orig_updateShatter.call(this);
    // Em tile de arbusto (_bushDepth > 0) o corpo é desenhado pelos filhos
    // _upperBody/_lowerBody, que o setFrame(0,0,0,0) do MOG não esconde —
    // o sprite inteiro ficaria visível até os fragmentos sumirem.
    if (this._upperBody) this._upperBody.visible = false;
    if (this._lowerBody) this._lowerBody.visible = false;
    if (!this._shatterSprites || !this._character || !this._character._shatter) return;
    for (var i = 0; i < this._shatterSprites.length; i++) {
      var s = this._shatterSprites[i];
      if (s && s.opacity > 0) return; // ainda há fragmentos visíveis
    }
    this._character._shatter[0] = false; // todos fadearam → encerra shatter
  };

  // Chamado pelo CE 56 após 60 frames: apaga o evento se ainda não foi apagado
  // (fallback para caminhos de morte que não passam por srpgBattlerDeadAfterBattle).
  // NÃO reseta _shatter[0] aqui — auto-terminação cuida disso quando o fade completa.
  Game_Temp.prototype.srpgDeathErase = function(id) {
    var ev = $gameMap.event(id);
    if (!ev) return;
    if (ev.isErased()) return;
    ev.erase();
    var unit = $gameSystem.EventToUnit(id);
    if (!unit || !unit[1]) return;
    if (unit[1].isActor()) {
      $gameVariables.setValue(_existActorVarID, $gameVariables.value(_existActorVarID) - 1);
    } else {
      $gameVariables.setValue(_existEnemyVarID, $gameVariables.value(_existEnemyVarID) - 1);
    }
  };

  // --- helpers ---

  function _isFainted(battler) {
    return (battler.isActor() && battler.isStateAffected(19)) ||
           (!battler.isActor() && battler.isStateAffected(26));
  }

  function _eraseDeadUnit(ev, battler) {
    ev.erase();
    if (battler.isActor()) {
      $gameVariables.setValue(_existActorVarID, $gameVariables.value(_existActorVarID) - 1);
    } else {
      $gameVariables.setValue(_existEnemyVarID, $gameVariables.value(_existEnemyVarID) - 1);
    }
  }

  // Dispara o shatter via atribuição direta (mais confiável que pluginCommand).
  // Usa isDead() — consistente com o SRPG — em vez de isStateAffected(1).
  // NÃO checa switch 3006: esse switch reflete o subphase 'after_battle' (CE 54),
  // que é exatamente quando este hook roda — o check suprimiria toda animação single target.
  function triggerShatterFor(ev, unit) {
    if (!unit[1].isDead())           return;
    if (unit[1].isStateAffected(26)) return;
    if (unit[1].isStateAffected(92)) return;
    if (unit[1].isActor() && unit[1].isStateAffected(19)) return;
    AudioManager.playSe({name: 'Morte', volume: 90, pitch: 100, pan: 0});
    ev._shatter = [true, [], true, 1, 1, 1];
  }

  // Intercepta srpgBattlerDeadAfterBattle — captura área inteira ANTES
  // de AoEAnimation chamar clearAreaTargets(), então dispara shatter.
  var _orig_srpgDead = Scene_Map.prototype.srpgBattlerDeadAfterBattle;
  Scene_Map.prototype.srpgBattlerDeadAfterBattle = function() {
    var areaEvs = ($gameTemp.getAreaEvents ? $gameTemp.getAreaEvents() : []);
    var evs = [$gameTemp.activeEvent(), $gameTemp.targetEvent()].concat(areaEvs);
    var seen = {};
    evs.forEach(function(ev) {
      if (!ev || ev.isErased()) return;
      var id = ev.eventId();
      if (seen[id]) return;
      seen[id] = true;
      var unit = $gameSystem.EventToUnit(id);
      if (!unit || !unit[1] || !unit[1].isDead()) return;
      if (_isFainted(unit[1])) return;
      // Usa _shatter[0] em vez de queue persistente: evita bloquear a mesma
      // unidade em batalhas futuras quando o mesmo event ID é reutilizado.
      if (ev._shatter && ev._shatter[0]) return;
      triggerShatterFor(ev, unit);
    });

    // Para unidades desmaiadas: remove state 1 do _states temporariamente para que
    // _orig_srpgDead (AoEAnimation) não as apague. Após a chamada, restaura state 1
    // e aplica state 20 nos atores. die() apaga states do _states, mas passivos (19/26)
    // sobrevivem em passiveStates() e são usados para detectar o desmaio.
    var faintedData = [];
    evs.forEach(function(ev) {
      if (!ev || ev.isErased()) return;
      var unit = $gameSystem.EventToUnit(ev.eventId());
      if (!unit || !unit[1] || !unit[1].isDead()) return;
      var battler = unit[1];
      if (!_isFainted(battler)) return;
      var idx = battler._states.indexOf(1);
      if (idx >= 0) battler._states.splice(idx, 1);
      faintedData.push(battler);
    });

    // AoEAnimation.srpgBattlerDeadAfterBattle pode lançar TypeError ao chamar
    // EventToUnit(...)[1] sem null-check em alvos de área. O try-catch impede
    // que o crash aborte o fluxo e deixe eventos sem erase().
    try {
      _orig_srpgDead.call(this);
    } catch (e) {
      // ignora: o loop de segurança abaixo faz o erase das unidades não apagadas
    }

    faintedData.forEach(function(battler) {
      if (battler._states.indexOf(1) < 0) battler._states.push(1);
      if (battler.isActor()) battler.addState(20);
    });

    // Segurança: apaga unidades mortas não-desmaiadas que _orig_srpgDead não apagou
    // (ex.: crash no loop do AoEAnimation antes de atingir o evento).
    evs.forEach(function(ev) {
      if (!ev || ev.isErased()) return;
      var unit = $gameSystem.EventToUnit(ev.eventId());
      if (!unit || !unit[1] || !unit[1].isDead()) return;
      if (_isFainted(unit[1])) return;
      _eraseDeadUnit(ev, unit[1]);
    });
  };

  // Intercepta unitAddState (SRPG_core.js:3512) — kills via aplicação direta de estado
  // que chamam erase() internamente sem passar por srpgBattlerDeadAfterBattle.
  var _orig_unitAddState = Game_Interpreter.prototype.unitAddState;
  Game_Interpreter.prototype.unitAddState = function(eventId, stateId) {
    var battleArray = $gameSystem.EventToUnit(eventId);
    var event       = $gameMap.event(eventId);
    if (battleArray && event && !event.isErased() &&
        (battleArray[0] === 'actor' || battleArray[0] === 'enemy')) {
      var wasAlive = !battleArray[1].isDead();
      battleArray[1].addState(stateId);
      if (battleArray[1].isDead() && wasAlive) {
        var fainted = _isFainted(battleArray[1]);
        if (!fainted && !(event._shatter && event._shatter[0])) {
          triggerShatterFor(event, battleArray);
        }
        if (!event.isErased() && !fainted) {
          _eraseDeadUnit(event, battleArray[1]);
        }
        if (fainted && battleArray[0] === 'actor') battleArray[1].addState(20);
      }
      battleArray[1].clearResult();
      return true;
    }
    return _orig_unitAddState.call(this, eventId, stateId);
  };

  // Intercepta noActionDeath (mortes por veneno/status entre turnos).
  Game_Temp.prototype.noActionDeath = function() {
    for (var i = 1; i < $gameMap._events.length; i++) {
      var ev   = $gameMap.event(i);
      var unit = $gameSystem.EventToUnit(i);
      if (!ev || ev.isErased()) continue;
      if (!unit || !unit[1] || !unit[1].isDead()) continue;
      if (_isFainted(unit[1])) continue;
      if (ev._shatter && ev._shatter[0]) continue; // shatter já ativo, não re-disparar
      triggerShatterFor(ev, unit);
    }
    // Replica lógica do SRPG_core noActionDeath com checagem de desmaio.
    for (var j = 1; j < $gameMap._events.length; j++) {
      var nadEv      = $gameMap.event(j);
      var nadUnit    = $gameSystem.EventToUnit(j);
      if (!nadEv || nadEv.isErased()) continue;
      if (!nadUnit || !nadUnit[1]) continue;
      var nadBattler = nadUnit[1];
      if (!nadBattler.isDeathStateAffected()) continue;
      if (_isFainted(nadBattler)) {
        if (nadBattler.isActor()) nadBattler.addState(20);
        continue;
      }
      nadBattler.setActionTiming(-1);
      nadBattler.performCollapse();
      _eraseDeadUnit(nadEv, nadBattler);
    }
  };

})();
