//=============================================================================
// DT_GuardianAngel.js
//=============================================================================
/*:
 * @plugindesc v1.3 Anjo da Guarda: cura de quem esta protegido, sem perda de
 * HP por estados, turno extra no Lv2 e miniatura no hover.
 * @author Walter
 *
 * @param Level 2 State
 * @text Estado do Lv2
 * @type state
 * @desc Estado passivo que indica o Anjo da Guarda Lv2.
 * @default 178
 *
 * @param Heal Animation
 * @text Animacao da cura
 * @type animation
 * @desc Animacao na unidade que protege, ao curar. 0 = so o som de cura.
 * @default 45
 *
 * @param Rescue Animation
 * @text Animacao ao resgatar
 * @type animation
 * @desc Animacao em quem e resgatado. 0 = some na hora, como antes.
 * @default 46
 *
 * @param Drop Animation
 * @text Animacao ao liberar
 * @type animation
 * @desc Animacao em quem e liberado. 0 = aparece na hora, como antes.
 * @default 49
 *
 * @param No Heal States
 * @text Estados sem cura
 * @desc IDs dos estados cujo portador nao recupera HP com esta cura.
 * Separados por virgula.
 * @default 55
 *
 * @param Faint States
 * @text Estados de desmaio
 * @desc IDs dos estados de desmaio. Quem tem um deles (ou HP 0) nao
 * resgata, nao e resgatado e nao cura. Separados por virgula.
 * @default 20,26
 *
 * @help
 * ============================================================================
 * Anjo da Guarda
 * ============================================================================
 *
 * Complementa o SRPG_Rescue (comandos Resgatar / Liberar).
 *
 * Quem esta protegido:
 * - recupera HP no fim do turno, com a janela mostrando o HP atual e quanto
 *   recuperou. A porcentagem fica no bloco <SRPG Turn End Effect> da nota dos
 *   estados 80 (Lv1) e 178 (Lv2);
 * - nao perde HP por nada enquanto estiver protegido (veneno, queimadura...).
 *
 * Lv2: resgatar nao gasta o turno de quem resgata (turno extra). Ela fica
 * como se ainda nao tivesse agido: e so seleciona-la de novo para andar o
 * movimento inteiro a partir de onde esta, atacar, usar habilidade, liberar
 * ou esperar. O resgate do Lv2 nao roda os eventos <type:afterAction> nem o
 * efeito de chao e nao gasta acao extra; isso acontece quando ela termina o
 * turno de verdade. Liberar continua gastando o turno.
 *
 * Com o cursor sobre quem protege aparece, em cima dele, a miniatura de quem
 * esta protegido.
 *
 * Ao resgatar, a unidade some aos poucos durante a animacao; ao liberar,
 * aparece aos poucos. Enquanto houver alguem protegido, penas caem em volta
 * de quem protege, no lugar do icone piscando do SRPG_Rescue.
 *
 * Desmaiados (HP 0 ou um dos "Estados de desmaio") nao podem ser resgatados
 * nem resgatar, e a cura nao acontece se quem protege ou quem esta protegido
 * estiver desmaiado.
 *
 * "Liberar" aparece sempre que houver alguem protegido, mesmo sem nenhum
 * evento adjacente (o SRPG_Rescue exigia um).
 *
 * Fica abaixo de SRPG_AdvancedInteraction, SRPG_Rescue, SRPG_BondSystem,
 * DT_MainMenu, DT_MoveAfterAction e SRPG_TurnEndEffects no Gerenciador de
 * Plugins.
 */

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_GuardianAngel');
    var LV2_STATE = Number(params['Level 2 State'] || 178);
    var HEAL_ANIM = Number(params['Heal Animation'] || 0);
    var RESCUE_ANIM = Number(params['Rescue Animation'] || 0);
    var DROP_ANIM = Number(params['Drop Animation'] || 0);
    var NO_HEAL_STATES = String(params['No Heal States'] || '').split(',').map(Number).filter(Boolean);
    var FAINT_STATES = String(params['Faint States'] || '20,26').split(',').map(Number).filter(Boolean);

    var DROP_TEXT = PluginManager.parameters('SRPG_Rescue')['text drop'] || 'Drop';

    var ICON = 2192;
    var HEAL_COLOR = '#7dffa8';

    var UI = null;
    function ui() {
        if (!UI) UI = window.DTUI;
        return UI;
    }

    //=========================================================================
    // Quem protege quem
    //=========================================================================
    function unitOf(event) {
        if (!event) return null;
        var unit = $gameSystem.EventToUnit(event.eventId());
        return unit && unit[1] ? unit : null;
    }

    function sameBattler(a, b) {
        return a === b || (a.isActor() && b.isActor() && a.actorId() === b.actorId());
    }

    function isProtected(battler) {
        if (!$gameSystem.isSRPGMode()) return false;
        var events = $gameMap.events();
        for (var i = 0; i < events.length; i++) {
            var unit = unitOf(events[i]);
            if (!unit || unit[0] !== 'actor' || unit[1] === battler) continue;
            var rescued = unit[1].rescuedBattler();
            if (rescued && sameBattler(rescued, battler)) return true;
        }
        return false;
    }

    function isLevel2(battler) {
        return battler.isStateAffected(LV2_STATE);
    }

    function canBeHealed(battler) {
        return !NO_HEAL_STATES.some(function (stateId) {
            return battler.isStateAffected(stateId);
        });
    }

    // Desmaiado: HP 0 (o agente resiste a Morte e continua "vivo") ou com
    // um dos estados de desmaio.
    function isFainted(battler) {
        return !battler || battler.hp <= 0 || FAINT_STATES.some(function (stateId) {
            return battler.isStateAffected(stateId);
        });
    }

    //=========================================================================
    // Ninguem desmaiado resgata nem e resgatado
    //=========================================================================
    var _Game_BattlerBase_canRescue = Game_BattlerBase.prototype.canRescue;
    Game_BattlerBase.prototype.canRescue = function (b) {
        if (isFainted(this) || isFainted(b)) return false;
        return _Game_BattlerBase_canRescue.apply(this, arguments);
    };

    //=========================================================================
    // Sem perda de HP enquanto protegido
    //=========================================================================
    var _Game_Actor_gainHp = Game_Actor.prototype.gainHp;
    Game_Actor.prototype.gainHp = function (value) {
        if (value < 0 && isProtected(this)) return;
        _Game_Actor_gainHp.apply(this, arguments);
    };

    //=========================================================================
    // Lv2: resgatar nao gasta o turno (turno extra de quem resgata)
    //=========================================================================
    var _Scene_Map_startRescue = Scene_Map.prototype.startRescue;
    Scene_Map.prototype.startRescue = function () {
        var event = $gameTemp.activeEvent();
        var unit = unitOf(event);
        _Scene_Map_startRescue.apply(this, arguments);
        var carrier = unit && unit[1];
        if (!carrier || unit[0] !== 'actor' || !carrier.rescuedBattler() || !isLevel2(carrier)) return;
        if ($gameSystem.isBattlePhase() !== 'actor_phase') return;
        $gameTemp._dtGuardianFree = event.eventId();
    };

    function freeRescueCarrier() {
        var eventId = $gameTemp._dtGuardianFree;
        if (!eventId) return null;
        if ($gameSystem.isBattlePhase() !== 'actor_phase') return null;
        if ($gameSystem.isSubBattlePhase() !== 'start_Interaction') return null;
        var event = $gameTemp.activeEvent();
        if (!event || event.eventId() !== eventId || event.isErased()) return null;
        var unit = unitOf(event);
        if (!unit || unit[0] !== 'actor') return null;
        var carrier = unit[1];
        if (!carrier.isAlive() || carrier.srpgTurnEnd() || !carrier.rescuedBattler()) return null;
        return carrier;
    }

    // Mesmo fim do srpgAfterAction do core, sem terminar o turno, sem efeito
    // de chao e sem os eventos de depois da acao (como no DT_JumpFreeTurn).
    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        var carrier = $gameSystem.isSRPGMode() ? freeRescueCarrier() : null;
        $gameTemp._dtGuardianFree = 0;
        if (!carrier) return _Scene_Map_srpgAfterAction.apply(this, arguments);
        carrier._dtMaaRemain = 0; // DT_MoveAfterAction: o movimento recomeca
        $gameSystem.clearSrpgActorCommandWindowNeedRefresh();
        $gameSystem.clearSrpgActorCommandStatusWindowNeedRefresh();
        $gameTemp.clearMoveTable();
        $gameTemp.clearTargetEvent();
        $gameParty.clearSrpgBattleActors();
        $gameTroop.clearSrpgBattleEnemys();
        $gameTemp.clearActiveEvent();
        $gameSystem.setSubBattlePhase('normal');
    };

    var _Game_System_srpgStartActorTurn = Game_System.prototype.srpgStartActorTurn;
    Game_System.prototype.srpgStartActorTurn = function () {
        $gameTemp._dtGuardianFree = 0;
        return _Game_System_srpgStartActorTurn.apply(this, arguments);
    };

    // O SRPG_Rescue so oferece "Liberar" com algum evento adjacente; andando
    // depois de resgatar, a unidade ficaria sem poder soltar ninguem.
    var _Window_ActorCommand_addActorInteractionCommand = Window_ActorCommand.prototype.addActorInteractionCommand;
    Window_ActorCommand.prototype.addActorInteractionCommand = function () {
        var result = _Window_ActorCommand_addActorInteractionCommand.apply(this, arguments);
        var unit = unitOf($gameTemp.activeEvent());
        if (unit && unit[1].rescuedBattler() && this.findSymbol('drop') < 0) {
            this.addCommand(DROP_TEXT, 'drop', true, DROP_TEXT);
        }
        return result;
    };

    //=========================================================================
    // Animacoes de resgatar e liberar
    //=========================================================================
    var RESCUE_FRAMES = 30;
    var DROP_FRAMES = 30;

    // O tipo da interacao so e limpo no startRescue: ate la nada mais avanca.
    var _Scene_Map_triggerInteraction = Scene_Map.prototype.triggerInteraction;
    Scene_Map.prototype.triggerInteraction = function () {
        var event = $gameTemp.targetEvent();
        if ($gameSystem.srpgInteractionType() !== 'rescue' || !event || RESCUE_ANIM <= 0) {
            _Scene_Map_triggerInteraction.apply(this, arguments);
            return;
        }
        if (!this._dtRescueFrames) {
            this._dtRescueFrames = RESCUE_FRAMES;
            event.requestAnimation(RESCUE_ANIM);
        }
        this._dtRescueFrames--;
        event.setOpacity(Math.round(255 * this._dtRescueFrames / RESCUE_FRAMES));
        if (this._dtRescueFrames > 0) return;
        _Scene_Map_triggerInteraction.apply(this, arguments);
        event.setOpacity(255);
    };

    var _Game_Player_canMove = Game_Player.prototype.canMove;
    Game_Player.prototype.canMove = function () {
        if (SceneManager._scene._dtRescueFrames > 0) return false;
        return _Game_Player_canMove.apply(this, arguments);
    };

    var _Scene_Map_startDrop = Scene_Map.prototype.startDrop;
    Scene_Map.prototype.startDrop = function (userEvent, targetEvent) {
        _Scene_Map_startDrop.apply(this, arguments);
        if (DROP_ANIM <= 0) return;
        targetEvent.requestAnimation(DROP_ANIM);
        targetEvent.setOpacity(0);
        this._dtDropFade = { event: targetEvent, frames: 0 };
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.apply(this, arguments);
        var fade = this._dtDropFade;
        if (!fade) return;
        fade.frames++;
        fade.event.setOpacity(Math.round(255 * fade.frames / DROP_FRAMES));
        if (fade.frames >= DROP_FRAMES) this._dtDropFade = null;
    };

    //=========================================================================
    // Janela da cura
    //=========================================================================
    var CARD_W = 372;
    var CARD_H = 122;
    var FACE_SIZE = 64;
    var TEXT_X = 92;
    var COUNT_FRAMES = 30;
    var FADE_FRAMES = 10;

    function Sprite_DTGuardianHeal() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTGuardianHeal.prototype = Object.create(Sprite.prototype);
    Sprite_DTGuardianHeal.prototype.constructor = Sprite_DTGuardianHeal;

    // entry: { carrier, battler, event, before, after, onClose }
    Sprite_DTGuardianHeal.prototype.initialize = function (entry) {
        Sprite.prototype.initialize.call(this);
        this._entry = entry;
        this._age = 0;
        this._closing = 0;
        this.bitmap = new Bitmap(CARD_W, CARD_H);
        this.opacity = 0;
        ImageManager.loadFace(entry.battler.faceName());
        this.placeCard();
        this.redraw();
    };

    // Em cima da unidade; sem espaco, embaixo dela.
    Sprite_DTGuardianHeal.prototype.placeCard = function () {
        var event = this._entry.event;
        var px = event.screenX();
        var py = event.screenY();
        var above = py - 72 - CARD_H;
        this.x = Math.max(8, Math.min(px - CARD_W / 2, Graphics.boxWidth - CARD_W - 8));
        this.y = above >= 8 ? above : py + 16;
    };

    Sprite_DTGuardianHeal.prototype.shownHp = function () {
        var entry = this._entry;
        var rate = Math.min(this._age / COUNT_FRAMES, 1);
        return Math.round(entry.before + (entry.after - entry.before) * rate);
    };

    Sprite_DTGuardianHeal.prototype.redraw = function () {
        var b = this.bitmap;
        var entry = this._entry;
        var UIx = ui();
        var theme = UIx.baseTheme;
        var battler = entry.battler;
        var hp = this.shownHp();
        b.clear();
        UIx.fillRoundRect(b, 2, 2, CARD_W - 4, CARD_H - 4, 14, 'rgba(8, 16, 34, 0.96)', theme.soft, 2);
        UIx.drawCorners(b, 7, 7, CARD_W - 14, CARD_H - 14, 12, theme.color);

        UIx.drawIconScaled(b, ICON, 14, 11, 20);
        b.fontSize = 13;
        b.textColor = theme.color;
        b.drawText('ANJO DA GUARDA', 40, 10, 170, 22);
        b.textColor = UIx.MUTED;
        b.drawText('Protegido por ' + String(entry.carrier.name()).trim(), 150, 10, CARD_W - 168, 22, 'right');

        UIx.fillRoundRect(b, 13, 39, FACE_SIZE + 6, FACE_SIZE + 6, 10, theme.tint, theme.soft, 1.5);
        UIx.drawActorPortrait({ contents: b, drawActorCharacter: function () {} }, battler, 16, 42, FACE_SIZE);

        var textW = CARD_W - TEXT_X - 16;
        b.fontSize = 19;
        b.textColor = '#ffffff';
        b.drawText(String(battler.name()).trim(), TEXT_X, 38, textW - 96, 28);
        b.fontSize = 19;
        b.textColor = HEAL_COLOR;
        b.drawText('+' + (entry.after - entry.before) + ' HP', TEXT_X, 38, textW, 28, 'right');

        var gauge = UIx.hpGauge(battler);
        gauge.rate = battler.mhp > 0 ? hp / battler.mhp : 0;
        gauge.value = hp + '/' + battler.mhp;
        UIx.drawValueGauge(b, TEXT_X, 70, textW, 22, gauge);

        b.fontSize = 11;
        b.textColor = UIx.MUTED;
        b.drawText('OK', TEXT_X, 94, textW, 16, 'right');
    };

    Sprite_DTGuardianHeal.prototype.isCounting = function () {
        return this._age < COUNT_FRAMES;
    };

    Sprite_DTGuardianHeal.prototype.isInputTriggered = function () {
        return Input.isTriggered('ok') || Input.isTriggered('cancel') ||
            TouchInput.isTriggered() || TouchInput.isCancelled();
    };

    Sprite_DTGuardianHeal.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._closing > 0) {
            this.updateClosing();
            return;
        }
        this.opacity = Math.min(255, this.opacity + 32);
        if (this.isCounting()) {
            this._age += this.isInputTriggered() ? COUNT_FRAMES : 1;
            this.redraw();
        } else if (this.needsFaceRedraw()) {
            this.redraw();
        } else if (this.isInputTriggered()) {
            this._closing = FADE_FRAMES;
        }
    };

    // Rosto que ainda nao tinha carregado quando a contagem terminou.
    Sprite_DTGuardianHeal.prototype.needsFaceRedraw = function () {
        if (this._faceDrawn) return false;
        var name = this._entry.battler.faceName();
        if (name && !ImageManager.loadFace(name).isReady()) return false;
        this._faceDrawn = true;
        return true;
    };

    Sprite_DTGuardianHeal.prototype.updateClosing = function () {
        this._closing--;
        this.opacity = 255 * this._closing / FADE_FRAMES;
        if (this._closing > 0) return;
        if (this.parent) this.parent.removeChild(this);
        this._entry.onClose();
    };

    //=========================================================================
    // Miniatura de quem esta protegido (cursor sobre quem protege)
    //=========================================================================
    var HOVER_W = 54;
    var HOVER_H = 62;
    var HOVER_FACE = 44;
    var HOVER_PHASES = ['normal', 'actor_move', 'actor_command_window', 'actor_target', 'status_window'];

    function hoveredCarrier() {
        if (!$gameSystem.isSRPGMode() || $gameMap.isEventRunning()) return null;
        if ($gameSystem.isBattlePhase() !== 'actor_phase') return null;
        if (HOVER_PHASES.indexOf($gameSystem.isSubBattlePhase()) < 0) return null;
        var events = $gameMap.eventsXy($gamePlayer.x, $gamePlayer.y);
        for (var i = 0; i < events.length; i++) {
            var unit = unitOf(events[i]);
            if (unit && unit[0] === 'actor' && !events[i].isErased() && unit[1].rescuedBattler()) {
                return { event: events[i], battler: unit[1].rescuedBattler() };
            }
        }
        return null;
    }

    function Sprite_DTGuardianHover() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTGuardianHover.prototype = Object.create(Sprite.prototype);
    Sprite_DTGuardianHover.prototype.constructor = Sprite_DTGuardianHover;

    Sprite_DTGuardianHover.prototype.initialize = function (spriteset) {
        Sprite.prototype.initialize.call(this);
        this._spriteset = spriteset;
        this._drawnKey = '';
        this._bob = 0;
        this.bitmap = new Bitmap(HOVER_W, HOVER_H);
        this.anchor.x = 0.5;
        this.anchor.y = 1;
        this.opacity = 0;
    };

    Sprite_DTGuardianHover.prototype.refresh = function (battler) {
        var name = battler.faceName();
        var face = name ? ImageManager.loadFace(name) : null;
        var ready = !face || face.isReady();
        var key = battler.actorId() + ':' + name + ':' + battler.faceIndex();
        if (!ready || key === this._drawnKey) return;
        this._drawnKey = key;
        var UIx = ui();
        var theme = UIx.baseTheme;
        var b = this.bitmap;
        var size = HOVER_W - 2;
        b.clear();
        UIx.fillRoundRect(b, 1, 1, size, size, 10, 'rgba(8, 16, 34, 0.96)', theme.color, 2);
        var ctx = b._context;
        ctx.fillStyle = theme.color;
        ctx.beginPath();
        ctx.moveTo(HOVER_W / 2 - 7, size);
        ctx.lineTo(HOVER_W / 2 + 7, size);
        ctx.lineTo(HOVER_W / 2, HOVER_H - 1);
        ctx.closePath();
        ctx.fill();
        b._setDirty();
        var inset = (HOVER_W - HOVER_FACE) / 2;
        UIx.drawActorPortrait({ contents: b, drawActorCharacter: function () {} }, battler, inset, inset, HOVER_FACE);
        UIx.fillRoundRect(b, 31, 31, 22, 22, 11, 'rgba(8, 16, 34, 0.96)', theme.color, 1.5);
        UIx.drawIconScaled(b, ICON, 33, 33, 18);
    };

    Sprite_DTGuardianHover.prototype.characterHeight = function (event) {
        var sprites = this._spriteset._characterSprites || [];
        for (var i = 0; i < sprites.length; i++) {
            if (sprites[i]._character === event) return sprites[i].patternHeight();
        }
        return 48;
    };

    Sprite_DTGuardianHover.prototype.update = function () {
        Sprite.prototype.update.call(this);
        var hovered = hoveredCarrier();
        if (!hovered) {
            this.opacity -= 48;
            return;
        }
        this.refresh(hovered.battler);
        this.opacity += 48;
        this._bob = (this._bob + 1) % 120;
        this.x = hovered.event.screenX();
        this.y = hovered.event.screenY() - this.characterHeight(hovered.event) + 8 +
            Math.round(Math.sin(this._bob / 120 * Math.PI * 2) * 2);
    };

    // Imagens ja carregadas: a animacao nao atrasa em relacao ao sumico.
    function preloadAnimation(animationId) {
        var animation = $dataAnimations[animationId];
        if (!animation) return;
        ImageManager.loadAnimation(animation.animation1Name, animation.animation1Hue);
        ImageManager.loadAnimation(animation.animation2Name, animation.animation2Hue);
    }

    var _Spriteset_Map_initialize = Spriteset_Map.prototype.initialize;
    Spriteset_Map.prototype.initialize = function () {
        _Spriteset_Map_initialize.apply(this, arguments);
        this.addChild(new Sprite_DTGuardianHover(this));
        if ($gameSystem.isSRPGMode()) {
            preloadAnimation(RESCUE_ANIM);
            preloadAnimation(DROP_ANIM);
        }
    };

    //=========================================================================
    // Penas caindo em volta de quem protege
    //=========================================================================
    var FEATHER_W = 30;
    var FEATHER_H = 15;
    var FEATHER_MAX = 7;
    var FEATHER_CHANCE = 0.05;
    var _featherBitmap = null;

    function featherBitmap() {
        if (_featherBitmap) return _featherBitmap;
        var bitmap = new Bitmap(FEATHER_W, FEATHER_H);
        var ctx = bitmap._context;
        var length = FEATHER_W - 4;
        var fill = ctx.createLinearGradient(0, 0, length, 0);
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(1, '#bfe9ff');
        ctx.translate(2, FEATHER_H * 0.6);
        ctx.shadowColor = 'rgba(170, 230, 255, 0.9)';
        ctx.shadowBlur = 3;
        ctx.fillStyle = fill;
        ctx.strokeStyle = 'rgba(110, 170, 225, 0.8)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(length * 0.5, -7, length, -1);
        ctx.quadraticCurveTo(length * 0.6, 6, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(length - 2, -1);
        ctx.stroke();
        bitmap._setDirty();
        _featherBitmap = bitmap;
        return bitmap;
    }

    function isHoldingSomeone(character) {
        if (!$gameSystem.isSRPGMode() || !(character instanceof Game_Event) || character.isErased()) return false;
        var unit = unitOf(character);
        return !!unit && unit[0] === 'actor' && unit[1].isAlive() && !!unit[1].rescuedBattler();
    }

    function Sprite_DTGuardianFeathers() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTGuardianFeathers.prototype = Object.create(Sprite.prototype);
    Sprite_DTGuardianFeathers.prototype.constructor = Sprite_DTGuardianFeathers;

    Sprite_DTGuardianFeathers.prototype.initialize = function (host) {
        Sprite.prototype.initialize.call(this);
        this._host = host;
        this._lastFrame = -1;
        this._feathers = [];
        this.z = 8; // na frente das unidades, como no DT_StateVisual
    };

    Sprite_DTGuardianFeathers.prototype.spawnFeather = function (height) {
        var feather = new Sprite(featherBitmap());
        var side = Math.random() < 0.5 ? -1 : 1;
        var scale = 0.65 + Math.random() * 0.35;
        feather.anchor.x = 0.5;
        feather.anchor.y = 0.5;
        feather.scale.x = scale * side;
        feather.scale.y = scale;
        feather.x = side * (14 + Math.random() * 28);
        feather.y = -height - Math.random() * 12;
        feather.opacity = 0;
        feather.dtAge = 0;
        feather.dtLife = Math.round((height + 8) / 0.55);
        feather.dtSwing = Math.random() * 60;
        this.addChild(feather);
        this._feathers.push(feather);
    };

    Sprite_DTGuardianFeathers.prototype.updateFeathers = function () {
        this._feathers = this._feathers.filter(function (feather) {
            feather.dtAge++;
            var wave = feather.dtAge + feather.dtSwing;
            feather.y += 0.55;
            feather.x += Math.sin(wave / 16) * 0.5;
            feather.rotation = Math.sin(wave / 20) * 0.8;
            feather.opacity = 255 * Math.min(1, feather.dtAge / 12, (feather.dtLife - feather.dtAge) / 20);
            if (feather.dtAge < feather.dtLife) return true;
            this.removeChild(feather);
            return false;
        }, this);
    };

    Sprite_DTGuardianFeathers.prototype.update = function () {
        Sprite.prototype.update.call(this);
        // O Tilemap pode chamar o update mais de uma vez por quadro.
        if (this._lastFrame === Graphics.frameCount) return;
        this._lastFrame = Graphics.frameCount;
        var host = this._host;
        var active = isHoldingSomeone(host._character);
        this.x = host.x;
        this.y = host.y;
        this.visible = host.visible;
        if (active && this._feathers.length < FEATHER_MAX && Math.random() < FEATHER_CHANCE) {
            this.spawnFeather(host.patternHeight());
        }
        this.updateFeathers();
        if (!active && this._feathers.length === 0 && this.parent) {
            this.parent.removeChild(this);
            host._dtGuardianFeathers = null;
        }
    };

    // As penas substituem o icone piscando do SRPG_Rescue: o sprite dele
    // continua existindo para o codigo original, mas nunca entra na tela.
    Sprite_Character.prototype.createRescueSprite = function () {
        if (!this._rescueSprite) this._rescueSprite = new Sprite();
    };

    var _Sprite_Character_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function () {
        _Sprite_Character_update.apply(this, arguments);
        if (!this._dtGuardianFeathers && this.parent && isHoldingSomeone(this._character)) {
            this._dtGuardianFeathers = new Sprite_DTGuardianFeathers(this);
            this.parent.addChild(this._dtGuardianFeathers);
        }
    };

    //=========================================================================
    // API usada pelos blocos <SRPG Turn End Effect> dos estados 80 e 178
    //=========================================================================
    window.DTGuardian = {
        isProtected: isProtected,

        // Condicao do bloco: so para a camera quando ha o que curar.
        needsHeal: function (carrier) {
            var battler = carrier.rescuedBattler();
            return !!battler && battler.isAlive() && !isFainted(carrier) && !isFainted(battler) &&
                battler.hp < battler.mhp && canBeHealed(battler);
        },

        turnEnd: function (carrier, event, percent) {
            var battler = carrier.rescuedBattler();
            if (!battler || isFainted(carrier) || isFainted(battler)) return;
            var before = battler.hp;
            battler.gainHp(Math.max(1, Math.floor(battler.mhp * percent / 100)));
            battler.clearResult();
            var after = battler.hp;
            if (HEAL_ANIM > 0) {
                event.requestAnimation(HEAL_ANIM);
            } else {
                SoundManager.playRecovery();
            }
            window.SRPGTurnEndEffects.waitFor(new Promise(function (resolve) {
                SceneManager._scene.addChild(new Sprite_DTGuardianHeal({
                    carrier: carrier,
                    battler: battler,
                    event: event,
                    before: before,
                    after: after,
                    onClose: resolve
                }));
            }));
        }
    };
})();
