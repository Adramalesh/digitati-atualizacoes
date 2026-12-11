//-----------------------------------------------------------------------------
// SRPG_UX_Windows.js
// Copyright (c) 2020 SRPG Team. All rights reserved.
// Released under the MIT license.
// http://opensource.org/licenses/mit-license.php
//=============================================================================

/*:
 * @plugindesc SRPG window improvements
 * @author Dr. Q
 *
 * @param Hide No Rewards
 * @desc Don't show the window if you don't get anything
 * @type boolean
 * @default true
 * 
 * @param srpgBattleResultWindowCount
 * @parent BattleExtensionParam
 * @desc The time to wait for the reward window (-1 waits until a key is entered, it will not close automatically).
 * @type number
 * @min -1
 * @default 90
 *
 * @param Hide Self Target
 * @desc Hide the target window when self-targeting
 * @type boolean
 * @default false
 * 
 * @param srpgChangeStatusWindowColor
 * @desc Change the color of the status window based on Actor or Enemy(true / false)
 * @type boolean
 * @default true
 * 
 * @param srpgActorStatusWindowColor
 * @parent srpgChangeStatusWindowColor
 * @desc Specify the color of the actor's status window([R, G, B]). split ','
 * @type string
 * @default -32, -32, 96
 * 
 * @param srpgEnemyStatusWindowColor
 * @parent srpgChangeStatusWindowColor
 * @desc Specify the color of the enemy's status window([R, G, B]). split ','
 * @type string
 * @default 96, -32, -32
 * 
 * @param srpgAutoOpenActorCommandStatusWindow
 * @desc Whether to automatically display the status bar when the cursor is on a unit.(true / false)
 * @type boolean
 * @default true
 *
 * @help
 * Copyright (c) 2020 SRPG Team. All rights reserved.
 * Released under the MIT license.
 * ===================================================================
 * Minor improvements to the behavior of windows.
 * Please place it below the SRPG_DispHPOnMap plugin.
 * 
 * Options:
 * - Hide No Rewards: Don't show the rewards window for
 *   battles that didn't grant exp, gold, or items.
 *
 * - Hide Self Target: Only shows one status window for
 *   skills that target the user.
 * 
 * - add a feature to color-code the status windows of actors and enemies.
 *
 * Automatic changes:
 * - Status windows can also be closed with cancel/menu
 * - Skills are correctly disabled in the menu when not usable
 * 
 * ============================================================================
 * Settings via Tags (Notes)
 * ============================================================================
 * === Actor Notes ===
 * <hideHpMp:true> # HP, MP, and TP will be displayed as '???'.
 * 
 * === Enemy Notes ===
 * <hideHpMp:true> # HP, MP, and TP will be displayed as '???'.
 * 
 * === State Notes ===
 * <showHpMp:true> # While in this state, the <hideHpMp> tag is disabled.
 *
 */

/*:ja
 * @plugindesc SRPGでのウィンドウを改善します（おひさまクラフトによる改変）。
 * @author Dr. Q
 *
 * @param Hide No Rewards
 * @desc 何も報酬を入手しなかった場合、ウィンドウを表示しません。
 * @type boolean
 * @default true
 * 
 * @param srpgBattleResultWindowCount
 * @parent BattleExtensionParam
 * @desc リザルトウィンドウを閉じるまでの待ち時間 (-1 にするとキー入力があるまで閉じません).
 * @type number
 * @min -1
 * @default 90
 *
 * @param Hide Self Target
 * @desc 自分を対象にするとき、対象選択ウィンドウを表示しません。
 * @type boolean
 * @default false
 * 
 * @param srpgChangeStatusWindowColor
 * @desc ステータスウィンドウの色を敵味方で変化させるか。(true / false)
 * @type boolean
 * @default true
 * 
 * @param srpgActorStatusWindowColor
 * @parent srpgChangeStatusWindowColor
 * @desc アクターのステータスウィンドウの色を指定します(R, G, B)。 ',(カンマ)'で区切ります。
 * @type string
 * @default -32, -32, 96
 * 
 * @param srpgEnemyStatusWindowColor
 * @parent srpgChangeStatusWindowColor
 * @desc エネミーのステータスウィンドウの色を指定します(R, G, B)。 ',(カンマ)'で区切ります。
 * @type string
 * @default 96, -32, -32
 * 
 * @param srpgAutoOpenActorCommandStatusWindow
 * @desc カーソルが合った時に自動でステータスバーを表示するか。(true / false)
 * @type boolean
 * @default true
 *
 * @help
 * copyright 2020 SRPG Team. all rights reserved.
 * Released under the MIT license.
 * ============================================================================
 * ウィンドウに関する細かな挙動を改善します。
 * SRPG_DispHPOnMapより下に配置してください。
 * 
 * オプション:
 * - Hide No Rewards: 経験値、お金、アイテムを入手しなかった戦闘では、
 *   報酬獲得ウィンドウを表示しません。
 *
 * - Hide Self Target: 使用者自身を対象にするスキル使用時、ステータス
 *   ウィンドウが一つのみ表示されるようになります。
 * 
 * - 敵味方のステータスウィンドウを色分けする機能を追加します。
 *
 * 自動適用:
 * - キャンセル/メニューボタンでもステータスウィンドウを閉じることが可能になります。
 * - メニューにて使用できないスキルが、適切に無効化されます。
 *
 * ============================================================================
 * タグ（メモ）による設定
 * ============================================================================
 * === アクターのメモ ===
 *   <hideHpMp:true> # HP, MP, TPの表示が'???'になります。
 * 
 * === エネミーのメモ ===
 *   <hideHpMp:true> # HP, MP, TPの表示が'???'になります。
 * 
 * === ステートのメモ ===
 *   <showHpMp:true> # このステートになっている間、<hideHpMp>タグが無効化されます。
 * 
 */

(function(){
	// parameters
	var parameters = PluginManager.parameters('SRPG_UX_Windows');
	var _hideNoReward = !!eval(parameters['Hide No Rewards'] || true);
	var _srpgBattleResultWindowCount = Number(parameters['srpgBattleResultWindowCount'] || 90);
	var _hideSelfTarget = !!eval(parameters['Hide Self Target'] || true);
	var _srpgChangeStatusWindowColor = !!eval(parameters['srpgChangeStatusWindowColor'] || true);
	var _srpgActorStatusWindowColor = parameters['srpgActorStatusWindowColor'] || "-32, -32, 96";
	var _srpgEnemyStatusWindowColor = parameters['srpgEnemyStatusWindowColor'] || "96, -32, -32";
	var _srpgAutoOpenActorCommandStatusWindow = !!eval(parameters['srpgAutoOpenActorCommandStatusWindow'] || true);

	var coreParameters = PluginManager.parameters('SRPG_core');
	var _rewardSe = coreParameters['rewardSound'] || 'Item3';

	if (!Scene_Map.prototype.hasRewards) {
		Scene_Map.prototype.hasRewards = function() {
			return this._rewards && (this._rewards.exp > 0 || this._rewards.gold > 0 || this._rewards.items.length > 0);
		};
	}


//====================================================================
// don't show exp rewards if you didn't get any
//====================================================================

	// rewritten victory processing, optionally skips reward window if there's no rewards
	BattleManager.processSrpgVictory = function() {
		if ($gameTroop.members()[0] && $gameTroop.isAllDead()) {
			$gameParty.performVictory();
		}
		this.makeRewards();
		// only show the rewards if there's something to show
		if (!_hideNoReward || this._rewards.exp > 0 || this._rewards.gold > 0 || this._rewards.items.length > 0) {
			this._srpgBattleResultWindow.setRewards(this._rewards);
			var se = {};
			se.name = _rewardSe;
			se.pan = 0;
			se.pitch = 100;
			se.volume = 90;
			AudioManager.playSe(se);
			this._srpgBattleResultWindow.open();
			this._srpgBattleResultWindowCount = _srpgBattleResultWindowCount;
			this.gainRewards();
		}
		// otherwise, skip right to the end
		else {
			this.endBattle(3);
		}
	};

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
				this._logWindow.clear();
        		this._logWindow.hide();
                this._srpgBattleResultWindow.open();
                this._srpgBattleResultWindowCount = _srpgBattleResultWindowCount;
                this.gainRewards();
                //this.initRewards();
                return true;
            }
        }
        return false;
	};

//====================================================================
// only show one window when self-targeting
//====================================================================

	// hide the second status window for self-target actions
	var _SRPG_SceneMap_update = Scene_Map.prototype.update;
	Scene_Map.prototype.update = function() {
		_SRPG_SceneMap_update.call(this);
		// Força posição e largura da barra de status a cada frame
		var sw = this._mapSrpgActorCommandStatusWindow;
		if (sw) {
			sw.x = 0;
			sw.y = Graphics.boxHeight - sw.windowHeight();
			if (sw.width !== Graphics.boxWidth) {
				sw.move(0, sw.y, Graphics.boxWidth, sw.windowHeight());
				sw.createContents();
				sw.refresh();
			}
		}
		if (!_hideSelfTarget) return;
		var flag = $gameSystem.srpgBattleWindowNeedRefresh();
		if (flag[0] && flag[1] && flag[2] && flag[1][1] == flag[2][1]) {
			if (this._mapSrpgTargetWindow.isOpen() || this._mapSrpgTargetWindow.isOpening()) {
				this._mapSrpgTargetWindow.close();
			}
		}
	}

//====================================================================
// correctly handle enabled / disabled options in the menu
//====================================================================

	// don't allow non-usable skills to be used during battle
	Window_BattleSkill.prototype.isEnabled = function(item) {
		return this._actor && this._actor.canUse(item);
	};

//====================================================================
// change status window color
//====================================================================
	// ●Window_Base
	const srpgUXWindows_Window_Base_initialize = Window_Base.prototype.initialize;
	Window_Base.prototype.initialize = function(x, y, width, height) {
		srpgUXWindows_Window_Base_initialize.call(this, x, y, width, height);
		this._srpgWindowTone = null;
	};

	const srpgUXWindows_Window_Base_updateTone = Window_Base.prototype.updateTone;
	Window_Base.prototype.updateTone = function() {
		if ($gameSystem.isSRPGMode() && _srpgChangeStatusWindowColor) {
			const tone = this._srpgWindowTone || $gameSystem.windowTone();
    		this.setTone(tone[0], tone[1], tone[2]);
		} else {
			srpgUXWindows_Window_Base_updateTone.call(this);
		}
	};

	const srpgUXWindows_Window_Base_hpColor = Window_Base.prototype.hpColor;
	Window_Base.prototype.hpColor = function(actor) {
		if (actor && $gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			return this.normalColor();
		} else {
			return srpgUXWindows_Window_Base_hpColor.call(this, actor);
		}
	};

	Window_Base.prototype.setSrpgWindowTone = function(type) {
		let rgb = [];
        if (type === 'actor') {
			rgb = _srpgActorStatusWindowColor.split(',')
        } else if (type === 'enemy') {
            rgb = _srpgEnemyStatusWindowColor.split(',')
        }
		const r = Number(rgb[0]);
		const g = Number(rgb[1]);
		const b = Number(rgb[2]);
        return [r, g, b, 0];
	};

	// ●Window_SrpgStatus
    // ユニットのセット
	const srpgUXWindows_Window_StatusBase_setBattler = Window_SrpgStatus.prototype.setBattler;
    Window_SrpgStatus.prototype.setBattler = function(data, flip) {
		srpgUXWindows_Window_StatusBase_setBattler.call(this, data, flip);
		if (this._battler) this._srpgWindowTone = this.setSrpgWindowTone(this._type);
    };

	// ●Window_SrpgBattleStatus
	// ユニットのセット
	const srpgUXWindows_Window_SrpgBattleStatus_setBattler = Window_SrpgBattleStatus.prototype.setBattler;
    Window_SrpgBattleStatus.prototype.setBattler = function(battler) {
		srpgUXWindows_Window_SrpgBattleStatus_setBattler.call(this, battler);
        if (this._battler) this._srpgWindowTone = this.setSrpgWindowTone(this._type);
    };

//====================================================================
// Immediately open the status window when the cursor is on a unit.
// Compact full-width bottom bar design.
//====================================================================

	// ●Window_SrpgActorCommandStatus — compact full-width bottom bar
	Window_SrpgActorCommandStatus.prototype.standardPadding  = function() { return 8; };
	Window_SrpgActorCommandStatus.prototype.standardFontSize = function() { return 18; };
	Window_SrpgActorCommandStatus.prototype.lineHeight       = function() { return 28; };
	Window_SrpgActorCommandStatus.prototype.windowWidth      = function() { return Graphics.boxWidth; };
	Window_SrpgActorCommandStatus.prototype.windowHeight     = function() { return this.fittingHeight(2); };
	Window_SrpgActorCommandStatus.prototype.contentsWidth    = function() { return Graphics.boxWidth - this.standardPadding() * 2; };

	// 初期化 — força dimensões full-width imediatamente após o core criar a janela
	const _srpgUxWindows_Window_SrpgActorCommandStatus_initialize = Window_SrpgActorCommandStatus.prototype.initialize;
	Window_SrpgActorCommandStatus.prototype.initialize = function(rect) {
		this._type           = null;
		this._stateIconIndex = 0;
		this._stateIconTimer = 0;
		_srpgUxWindows_Window_SrpgActorCommandStatus_initialize.call(this, rect);
		const h = this.fittingHeight(2);
		this.move(0, Graphics.boxHeight - h, Graphics.boxWidth, h);
		this.createContents();
		this.opacity = 0; // fundo e moldura transparentes — só o conteúdo é desenhado
	};

	// ユニットのセット
	const srpgUXWindows_Window_SrpgActorCommandStatus_setBattler = Window_SrpgActorCommandStatus.prototype.setBattler;
	Window_SrpgActorCommandStatus.prototype.setBattler = function(battler) {
		if (battler) {
			if (battler.isActor() === true) {
				this._type = 'actor';
			} else if (battler.isEnemy() === true) {
				this._type = 'enemy';
			}
			this._srpgWindowTone = this.setSrpgWindowTone(this._type);
			this._stateIconIndex = 0;
			this._stateIconTimer = 0;
		}
		srpgUXWindows_Window_SrpgActorCommandStatus_setBattler.call(this, battler);
	};

	// ステータスの描画 — compact 2-line full-width layout
	Window_SrpgActorCommandStatus.prototype.drawContents = function() {
		const lh = this.lineHeight();
		if (this._type === 'actor') {
			this._drawCompactBattlerInfo(this._battler, false, lh);
		} else if (this._type === 'enemy') {
			this._drawCompactBattlerInfo(this._battler, true, lh);
		}
	};

	// Cycles the state icon every 60 frames
	Window_SrpgActorCommandStatus.prototype.update = function() {
		Window_Base.prototype.update.call(this);
		if (!this._battler) return;
		this._stateIconTimer++;
		if (this._stateIconTimer >= 60) {
			this._stateIconTimer = 0;
			const icons = this._battler.allIcons();
			if (icons.length > 1) {
				this._stateIconIndex = (this._stateIconIndex + 1) % icons.length;
				this.refresh();
			}
		}
	};

	// drawFace com escala real em vez do crop padrão do RPG Maker
	Window_SrpgActorCommandStatus.prototype.drawFace = function(faceName, faceIndex, x, y, width, height) {
		width  = width  || Window_Base._faceWidth;
		height = height || Window_Base._faceHeight;
		var pw     = Window_Base._faceWidth;
		var ph     = Window_Base._faceHeight;
		var bitmap = ImageManager.loadFace(faceName);
		var sx     = (faceIndex % 4) * pw;
		var sy     = Math.floor(faceIndex / 4) * ph;
		this.contents.blt(bitmap, sx, sy, pw, ph, x, y, width, height);
	};

	// Draws one state icon scaled to size (default 20px), cycling between all states
	Window_SrpgActorCommandStatus.prototype._drawSingleStateIcon = function(battler, x, y, size) {
		size = size || 20;
		const icons = battler.allIcons();
		if (!icons || icons.length === 0) return;
		const iconId = icons[this._stateIconIndex % icons.length];
		if (!iconId) return;
		const pw = Window_Base._iconWidth;
		const ph = Window_Base._iconHeight;
		const sx = iconId % 16 * pw;
		const sy = Math.floor(iconId / 16) * ph;
		this.contents.blt(ImageManager.loadSystem('IconSet'), sx, sy, pw, ph, x, y, size, size);
	};

	// Gauge bar with current/max numbers drawn inside
	Window_SrpgActorCommandStatus.prototype._drawGaugeBar = function(battler, x, y, width, type) {
		const hidden = battler.srpgHideHpMp && battler.srpgHideHpMp();
		let rate, cur, max, c1, c2, label;
		if (type === 'hp') {
			rate  = hidden ? 1.0 : battler.hpRate();
			cur   = hidden ? '???' : String(battler.hp);
			max   = hidden ? '???' : String(battler.mhp);
			c1 = this.hpGaugeColor1(); c2 = this.hpGaugeColor2();
			label = TextManager.hpA;
		} else {
			rate  = hidden ? 1.0 : battler.mpRate();
			cur   = hidden ? '???' : String(battler.mp);
			max   = hidden ? '???' : String(battler.mmp);
			c1 = this.mpGaugeColor1(); c2 = this.mpGaugeColor2();
			label = TextManager.mpA;
		}
		this.drawGauge(x, y, width, rate, c1, c2);
		this.changeTextColor(this.systemColor());
		this.drawText(label, x, y, 26);
		this.changeTextColor(this.normalColor());
		this.drawText(cur + '/' + max, x + 28, y, width - 28, 'right');
		this.resetTextColor();
	};

	// Compact 2-line layout — columns proportional to content width
	// L0: Face | Name(120px) | Class(dynamic) | HP bar+nums | ATK | AGI | CRT%
	// L1:       | Lv + icon  |               | MP bar+nums | DEF | MOV | EVA%
	Window_SrpgActorCommandStatus.prototype._drawCompactBattlerInfo = function(battler, isEnemy, lh) {
		const faceW   = 56;
		const cx      = faceW + 6;
		const cw      = this.contents.width;
		const bx      = Math.round(cw * 255 / 800);
		const s1x     = Math.round(cw * 440 / 800);
		const s2x     = Math.round(cw * 518 / 800);
		const s3x     = Math.round(cw * 596 / 800);
		const barW    = s1x - bx - 8;
		const lw      = 34;
		const vw      = s2x - s1x - lw - 2;

		// Face
		if (isEnemy) {
			this.drawEnemyFace(battler, 0, 0, faceW, faceW);
		} else {
			this.drawActorFace(battler, 0, 0, faceW, faceW);
		}

		// Line 0: Name | Class (logo após o nome) | HP bar+numbers | ATK | AGI | CRT%
		const nameWidth = this.textWidth(battler.name());
		this.drawActorName(battler, cx, 0, nameWidth + 4);
		const classX = cx + nameWidth + 10;
		const classW = Math.max(0, bx - classX - 6);
		if (classW > 0) {
			if (isEnemy) {
				this.drawEnemyClass(battler, classX, 0, classW);
			} else {
				this.drawActorClass(battler, classX, 0, classW);
			}
		}
		this._drawGaugeBar(battler, bx, 0, barW, 'hp');

		const atk  = String(battler.atk);
		const agi  = String(battler.agi);
		const crit = Math.round(battler.cri * 100) + '%';
		this.changeTextColor(this.systemColor());
		this.drawText('ATK', s1x, 0, lw);
		this.resetTextColor();
		this.drawText(atk,  s1x + lw, 0, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('AGI', s2x, 0, lw);
		this.resetTextColor();
		this.drawText(agi,  s2x + lw, 0, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('CRT', s3x, 0, lw);
		this.resetTextColor();
		this.drawText(crit, s3x + lw, 0, vw);

		// Line 1: Level + state icon (next to level) | MP bar+numbers | DEF | MOV | EVA%
		if (isEnemy) {
			this.drawEnemyLevel(battler, cx, lh);
		} else {
			this.drawActorLevel(battler, cx, lh);
		}
		this._drawSingleStateIcon(battler, cx + 58, lh + 4, 20);
		this._drawGaugeBar(battler, bx, lh, barW, 'mp');

		const def  = String(battler.def);
		const move = battler.srpgMove ? String(battler.srpgMove()) : '-';
		const eva  = Math.round(battler.eva * 100) + '%';
		this.changeTextColor(this.systemColor());
		this.drawText('DEF', s1x, lh, lw);
		this.resetTextColor();
		this.drawText(def,  s1x + lw, lh, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('MOV', s2x, lh, lw);
		this.resetTextColor();
		this.drawText(move, s2x + lw, lh, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('EVA', s3x, lh, lw);
		this.resetTextColor();
		this.drawText(eva,  s3x + lw, lh, vw);
	};

	// After core creates the window, force full-width bottom position and resize contents bitmap
	const _srpgUX_createSrpgActorCommandStatusWindow = Scene_Map.prototype.createSrpgActorCommandStatusWindow;
	Scene_Map.prototype.createSrpgActorCommandStatusWindow = function() {
		_srpgUX_createSrpgActorCommandStatusWindow.call(this);
		const win = this._mapSrpgActorCommandStatusWindow;
		win.move(0, Graphics.boxHeight - win.windowHeight(), Graphics.boxWidth, win.windowHeight());
		win.createContents();
	};

	// カーソル移動時の処理
	const srpgUXWindows_Scene_Map_srpgMovementExtension = Scene_Map.prototype.srpgMovementExtension;
    Scene_Map.prototype.srpgMovementExtension = function() {
        srpgUXWindows_Scene_Map_srpgMovementExtension.call(this);
		if (_srpgAutoOpenActorCommandStatusWindow) {
			if ($gameSystem.isBattlePhase() === 'actor_phase' &&
				$gameSystem.isSubBattlePhase() === 'normal') {
				let clearFlag = true;
				$gameMap.eventsXy($gamePlayer.x, $gamePlayer.y).forEach(function(event) {
					if (!event.isErased()) {
						if (event.isType() === 'actor' || event.isType() === 'enemy') {
							var battlerArray = $gameSystem.EventToUnit(event.eventId());
							$gameSystem.setSrpgActorCommandStatusWindowNeedRefresh(battlerArray, true);
							clearFlag = false;
						}
					}
				});
				if (clearFlag === true) $gameSystem.clearSrpgActorCommandStatusWindowNeedRefresh();
			}
		}
    };

//====================================================================
// Do not display HP/MP based on the tag.
//====================================================================
	Game_BattlerBase.prototype.srpgHideHpMp = function() {
		return false;
	};

    Game_Actor.prototype.srpgHideHpMp = function() {
		let value = false;
		this.states().forEach(function(state) {
            if (state && state.meta.showHpMp === 'true') value = true;
        }, this);
		if (value === true) return false;
		if (this.actor().meta.hideHpMp === 'true') return true;
		return false;
    };

	Game_Enemy.prototype.srpgHideHpMp = function() {
		let value = false;
		this.states().forEach(function(state) {
            if (state && state.meta.showHpMp === 'true') value = true;
        }, this);
		if (value === true) return false;
		if (this.enemy().meta.hideHpMp === 'true') return true;
		return false;
    };

	// Helpers compartilhados para desenhar HP/MP/TP ocultos (hideHpMp tag)
	Window_Base.prototype._srpgDrawHpHidden = function(actor, x, y, width) {
		width = width || 186;
		this.drawGauge(x, y, width, 1.0, this.hpGaugeColor1(), this.hpGaugeColor2());
		this.changeTextColor(this.systemColor());
		this.drawText(TextManager.hpA, x, y, 44);
		this.drawCurrentAndMax('???', '???', x, y, width, this.hpColor(actor), this.normalColor());
	};

	Window_Base.prototype._srpgDrawMpHidden = function(actor, x, y, width) {
		width = width || 186;
		this.drawGauge(x, y, width, 1.0, this.mpGaugeColor1(), this.mpGaugeColor2());
		this.changeTextColor(this.systemColor());
		this.drawText(TextManager.mpA, x, y, 44);
		this.drawCurrentAndMax('???', '???', x, y, width, this.mpColor(actor), this.normalColor());
	};

	Window_Base.prototype._srpgDrawTpHidden = function(actor, x, y, width) {
		width = width || 96;
		this.drawGauge(x, y, width, 1.0, this.tpGaugeColor1(), this.tpGaugeColor2());
		this.changeTextColor(this.systemColor());
		this.drawText(TextManager.tpA, x, y, 44);
		this.changeTextColor(this.tpColor(actor));
		this.drawText('???', x + width - 64, y, 64, 'right');
	};

	// ●Window_Base — HP/MP/TP ocultos via tag <hideHpMp:true>
	const srpgUXWindows_Window_Base_drawActorHp = Window_Base.prototype.drawActorHp;
	Window_Base.prototype.drawActorHp = function(actor, x, y, width) {
		if ($gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			this._srpgDrawHpHidden(actor, x, y, width);
		} else {
			srpgUXWindows_Window_Base_drawActorHp.call(this, actor, x, y, width);
		}
	};

	const srpgUXWindows_Window_Base_drawActorMp = Window_Base.prototype.drawActorMp;
	Window_Base.prototype.drawActorMp = function(actor, x, y, width) {
		if ($gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			this._srpgDrawMpHidden(actor, x, y, width);
		} else {
			srpgUXWindows_Window_Base_drawActorMp.call(this, actor, x, y, width);
		}
	};

	const srpgUXWindows_Window_Base_drawActorTp = Window_Base.prototype.drawActorTp;
	Window_Base.prototype.drawActorTp = function(actor, x, y, width) {
		if ($gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			this._srpgDrawTpHidden(actor, x, y, width);
		} else {
			srpgUXWindows_Window_Base_drawActorTp.call(this, actor, x, y, width);
		}
	};

	// ●Window_SrpgBattleStatus — mesma lógica sobre as barras animadas do core
	const srpgUXWindows_Window_SrpgBattleStatus_drawActorHp = Window_SrpgBattleStatus.prototype.drawActorHp;
	Window_SrpgBattleStatus.prototype.drawActorHp = function(actor, x, y, width) {
		if ($gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			this._srpgDrawHpHidden(actor, x, y, width);
		} else {
			srpgUXWindows_Window_SrpgBattleStatus_drawActorHp.call(this, actor, x, y, width);
		}
	};

	const srpgUXWindows_Window_SrpgBattleStatus_drawActorMp = Window_SrpgBattleStatus.prototype.drawActorMp;
	Window_SrpgBattleStatus.prototype.drawActorMp = function(actor, x, y, width) {
		if ($gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			this._srpgDrawMpHidden(actor, x, y, width);
		} else {
			srpgUXWindows_Window_SrpgBattleStatus_drawActorMp.call(this, actor, x, y, width);
		}
	};

	const srpgUXWindows_Window_SrpgBattleStatus_drawActorTp = Window_SrpgBattleStatus.prototype.drawActorTp;
	Window_SrpgBattleStatus.prototype.drawActorTp = function(actor, x, y, width) {
		if ($gameSystem.isSRPGMode() && actor.srpgHideHpMp()) {
			this._srpgDrawTpHidden(actor, x, y, width);
		} else {
			srpgUXWindows_Window_SrpgBattleStatus_drawActorTp.call(this, actor, x, y, width);
		}
	};

})();