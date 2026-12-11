//=============================================================================
// Looping Animations
// by Shaz
// Last Updated: 2015.10.30
//
// Revisions:
// 2015.10.30 Allow animations to play below/behind character
//=============================================================================

/*:
 * @plugindesc Allows animations on the map to loop
 * Also allows animations (normal or looping) to play below/behind characters
 * @author Shaz
 *
 * @help
 *
 * Plugin Command:
 *   LoopAnim start event animid   # Start a looping animation on an event
 *   LoopAnim stop event           # Stop animation loop
 *   LoopAnim pauseall             # Pause all looping animations
 *   LoopAnim resumeall            # Resume all paused looping animations
 *
 *   SetAnimLoc event location     # Set location of animation
 *
 *   event = number for specific event
 *   event = 0 for "this" event
 *   event = -1 for player
 *   event = $gameVariables.value(x) to get the event id from variable x
 *
 *   location = below or behind - play animation behind character sprite
 *   location = above or front - play animation in front of character sprite
 *              default is to play animation in front of character sprite
 */

(function() {
  var _Game_CharacterBase_initMembers = Game_CharacterBase.prototype.initMembers;
  Game_CharacterBase.prototype.initMembers = function() {
    _Game_CharacterBase_initMembers.call(this);
    this._loopAnimId = 0;
    this._pausedLoopAnimId = 0;
    this._animZ = 8;
  };

  Game_CharacterBase.prototype.loopAnimStart = function(animId) {
    this._loopAnimId = animId;
    this.requestAnimation(animId);
  };

  Game_CharacterBase.prototype.loopAnimStop = function() {
    this._loopAnimId = 0;
  };

  Game_CharacterBase.prototype.loopAnimClear = function() {
    this._loopAnimId = 0;
    this._pausedLoopAnimId = 0;
  };

  Game_CharacterBase.prototype.setAnimLoc = function(location) {
    switch (location.toUpperCase()) {
      case 'BELOW':
      case 'BEHIND':
        this._animZ = 0;
        break;
      default:
        this._animZ = 8;
    }
  }

  Game_CharacterBase.prototype.animZ = function() {
    return this._animZ;
  };

  Game_CharacterBase.prototype.loopAnimPause = function() {
    if (this._loopAnimId > 0) {
      this._pausedLoopAnimId = this._loopAnimId;
      this.loopAnimStop();
    }
  };

  Game_CharacterBase.prototype.loopAnimResume = function() {
    if (this._pausedLoopAnimId > 0) {
      this.loopAnimStart(this._pausedLoopAnimId);
      this._pausedLoopAnimId = 0;
    }
  };

  Game_CharacterBase.pauseAllLoopAnims = function() {
    if ($gamePlayer) {
      $gamePlayer.loopAnimPause();
      if ($gamePlayer.followers()) {
        $gamePlayer.followers().visibleFollowers().forEach(function(follower) {
          follower.loopAnimPause();
        });
      }
    }
    if ($gameMap) {
      $gameMap.events().forEach(function(event) {
        event.loopAnimPause();
      });
    }
  };

  Game_CharacterBase.resumeAllLoopAnims = function() {
    if ($gamePlayer) {
      $gamePlayer.loopAnimResume();
      if ($gamePlayer.followers()) {
        $gamePlayer.followers().visibleFollowers().forEach(function(follower) {
          follower.loopAnimResume();
        });
      }
    }
    if ($gameMap) {
      $gameMap.events().forEach(function(event) {
        event.loopAnimResume();
      });
    }
  };

  var _Game_Event_erase_LoopAnim = Game_Event.prototype.erase;
  Game_Event.prototype.erase = function() {
    this.loopAnimClear();
    if (_Game_Event_erase_LoopAnim) {
      _Game_Event_erase_LoopAnim.call(this);
    }
  };

  Sprite_Character.prototype.isAnimationPlaying = function() {
    return this._animationSprites.length > 0;
  };

  var _Sprite_Character_updateAnimation = Sprite_Character.prototype.updateAnimation;
  Sprite_Character.prototype.updateAnimation = function() {
    if (this._character._loopAnimId > 0 && !this.isAnimationPlaying() && !this._character.isAnimationPlaying()) {
      this._character.requestAnimation(this._character._loopAnimId);
      this.setupAnimation();
      if (this._animationSprites.length > 0) {
        this._animationSprites[this._animationSprites.length - 1].z = this._character.animZ();
      }
    }
    _Sprite_Character_updateAnimation.apply(this, arguments);
  };

  var _Scene_Map_eventBeforeBattle_LoopAnim = Scene_Map.prototype.eventBeforeBattle;
  Scene_Map.prototype.eventBeforeBattle = function() {
    Game_CharacterBase.pauseAllLoopAnims();
    if (_Scene_Map_eventBeforeBattle_LoopAnim) {
      _Scene_Map_eventBeforeBattle_LoopAnim.call(this);
    }
  };

  var _Scene_Map_srpgAfterAction_LoopAnim = Scene_Map.prototype.srpgAfterAction;
  Scene_Map.prototype.srpgAfterAction = function() {
    if (_Scene_Map_srpgAfterAction_LoopAnim) {
      _Scene_Map_srpgAfterAction_LoopAnim.call(this);
    }
    Game_CharacterBase.resumeAllLoopAnims();
  };

  var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
  Game_Interpreter.prototype.pluginCommand = function(command, args) {
    _Game_Interpreter_pluginCommand.call(this, command, args);

    if (command.toUpperCase() === 'LOOPANIM') {
      var action = args[0] ? args[0].toUpperCase() : '';
      switch (action) {
        case 'PAUSEALL':
          Game_CharacterBase.pauseAllLoopAnims();
          break;
        case 'RESUMEALL':
          Game_CharacterBase.resumeAllLoopAnims();
          break;
        default:
          var character = this.character(eval(args[1]));
          if (character) {
            switch (action) {
              case 'START':
                character.loopAnimStart(args[2]);
                break;
              case 'STOP':
                character.loopAnimStop();
                break;
            }
          }
      }
    }

    if (command.toUpperCase() === 'SETANIMLOC') {
      var character = this.character(eval(args[0]));
      if (character) {
        character.setAnimLoc(args[1] || 'above');
      }
    }
  };
})();