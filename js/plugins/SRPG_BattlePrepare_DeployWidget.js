/*:
 * @plugindesc v1.2 Substitui a lista de texto da fase de preparo SRPG por uma
 * faixa de retratos no mapa para escolher quem ocupa um espaço vazio, e por
 * um pequeno menu (Trocar Posição/Remover) ao clicar numa unidade já
 * posicionada.
 * @author Digimon Tactics
 *
 * @help
 * Carregar depois de SRPG_core.js e SRPG_BattlePrepare.js.
 *
 * - Clicar num espaço <type:actor><id:0> vazio abre a faixa de retratos dos
 *   personagens restantes para escolher quem vai ocupar aquele espaço.
 * - Clicar num espaço já ocupado abre um menu pequeno: "Trocar Posição"
 *   (seleciona a unidade - ela toca a animação "selecionado" de
 *   SRPG_MapviewBattler - e o jogador anda até outro espaço azul e confirma
 *   para mover/trocar) ou "Remover" (tira a unidade da batalha).
 */

(function () {

	var STRIP_COLS = 6;
	var STRIP_HEIGHT = 140;
	var STRIP_ARROW_RIGHT_ICON = 2448;
	var STRIP_ARROW_LEFT_ICON = 2450;

	//-----------------------------------------------------------------------------
	// Game_Temp - guarda o espaço vazio aguardando escolha de personagem.
	// Não reaproveitamos setActiveEvent aqui porque SRPG_MapviewBattler.js
	// sobrescreve setActiveEvent assumindo que o evento já tem um battler
	// (EventToUnit(...)[1]), o que não existe ainda num espaço vazio.
	//-----------------------------------------------------------------------------

	Game_Temp.prototype.setSrpgDeployTargetEvent = function (event) {
		this._srpgDeployTargetEvent = event;
	};

	Game_Temp.prototype.srpgDeployTargetEvent = function () {
		return this._srpgDeployTargetEvent;
	};

	Game_Temp.prototype.clearSrpgDeployTargetEvent = function () {
		this._srpgDeployTargetEvent = null;
	};

	//-----------------------------------------------------------------------------
	// Window_SrpgDeployPrompt - linha de instrução acima da faixa de retratos
	//-----------------------------------------------------------------------------

	function Window_SrpgDeployPrompt(x, y, width, height) {
		this.initialize.apply(this, arguments);
	}

	Window_SrpgDeployPrompt.prototype = Object.create(Window_Base.prototype);
	Window_SrpgDeployPrompt.prototype.constructor = Window_SrpgDeployPrompt;

	Window_SrpgDeployPrompt.prototype.initialize = function (x, y, width, height) {
		Window_Base.prototype.initialize.call(this, x, y, width, height);
		this._text = '';
	};

	Window_SrpgDeployPrompt.prototype.setText = function (text) {
		if (this._text === text) return;
		this._text = text;
		this.refresh();
	};

	Window_SrpgDeployPrompt.prototype.refresh = function () {
		this.contents.clear();
		this.drawText(this._text, this.textPadding(), 0, this.contentsWidth() - this.textPadding() * 2, 'center');
	};

	//-----------------------------------------------------------------------------
	// Window_SrpgDeployStrip - faixa horizontal de retratos dos personagens
	// restantes, usada para preencher um espaço vazio.
	//-----------------------------------------------------------------------------

	function Window_SrpgDeployStrip(x, y, width, height) {
		this.initialize.apply(this, arguments);
	}

	Window_SrpgDeployStrip.prototype = Object.create(Window_Selectable.prototype);
	Window_SrpgDeployStrip.prototype.constructor = Window_SrpgDeployStrip;

	Window_SrpgDeployStrip.prototype.initialize = function (x, y, width, height) {
		Window_Selectable.prototype.initialize.call(this, x, y, width, height);
		this.refresh();
	};

	Window_SrpgDeployStrip.prototype.maxItems = function () {
		return $gameParty.getRemainingActorList().length;
	};

	Window_SrpgDeployStrip.prototype.maxCols = function () {
		return STRIP_COLS;
	};

	Window_SrpgDeployStrip.prototype.itemHeight = function () {
		return this.contentsHeight();
	};

	Window_SrpgDeployStrip.prototype.currentActorId = function () {
		return $gameParty.getRemainingActorList()[this.index()];
	};

	Window_SrpgDeployStrip.prototype.drawItem = function (index) {
		var actorId = $gameParty.getRemainingActorList()[index];
		var actor = actorId ? $gameActors.actor(actorId) : null;
		if (!actor) return;
		var rect = this.itemRect(index);
		var spriteX = rect.x + rect.width / 2;
		var spriteY = rect.y + rect.height - 16;
		this.drawCharacter(actor.characterName(), actor.characterIndex(), spriteX, spriteY);
		this.drawText(actor.name(), rect.x, rect.y, rect.width, 'center');
	};

	//ao trocar o personagem em destaque na faixa, mostra a janela de status
	//dedicada (Window_SrpgDeployStatus, abaixo) com rosto/nome/HP/MP/TP dele.
	Window_SrpgDeployStrip.prototype.select = function (index) {
		Window_Selectable.prototype.select.call(this, index);
		this.updateStatusPreview();
	};

	Window_SrpgDeployStrip.prototype.updateStatusPreview = function () {
		var actorId = this.currentActorId();
		var statusWindow = SceneManager._scene._srpgDeployStatusWindow;
		if (!statusWindow) return;
		if (!actorId) {
			statusWindow.clearBattler();
			return;
		}
		statusWindow.setBattler($gameActors.actor(actorId));
	};

	//setas indicando que há mais personagens fora da página visível da faixa.
	//Substituem as setas padrão (cima/baixo) do Window_Selectable, que aqui
	//não fazem sentido porque a faixa é navegada para os lados.
	Window_SrpgDeployStrip.prototype._createAllParts = function () {
		Window_Selectable.prototype._createAllParts.call(this);
		this._srpgArrowLeft = this._createSrpgArrowSprite(STRIP_ARROW_LEFT_ICON);
		this._srpgArrowRight = this._createSrpgArrowSprite(STRIP_ARROW_RIGHT_ICON);
		this._srpgArrowTimer = 0;
	};

	Window_SrpgDeployStrip.prototype._createSrpgArrowSprite = function (iconIndex) {
		var pw = Window_Base._iconWidth;
		var ph = Window_Base._iconHeight;
		var sprite = new Sprite(ImageManager.loadSystem('IconSet'));
		sprite.setFrame(iconIndex % 16 * pw, Math.floor(iconIndex / 16) * ph, pw, ph);
		sprite.anchor.x = 0.5;
		sprite.anchor.y = 0.5;
		sprite.visible = false;
		this.addChild(sprite);
		return sprite;
	};

	Window_SrpgDeployStrip.prototype._updateArrows = function () {
		this.downArrowVisible = false;
		this.upArrowVisible = false;
		Window_Selectable.prototype._updateArrows.call(this);
		if (!this._srpgArrowLeft) return;
		var shown = this.isOpen() && this.visible;
		this._srpgArrowTimer = (this._srpgArrowTimer + 1) % 60;
		var offset = Math.round(Math.sin(this._srpgArrowTimer / 60 * Math.PI * 2) * 3);
		var y = this.height / 2;
		this._srpgArrowLeft.visible = shown && this.topRow() > 0;
		this._srpgArrowLeft.move(this.padding / 2 + 8 - offset, y);
		this._srpgArrowRight.visible = shown && this.topRow() < this.maxTopRow();
		this._srpgArrowRight.move(this.width - this.padding / 2 - 8 + offset, y);
	};

	//-----------------------------------------------------------------------------
	// Window_SrpgDeployStatus - cópia independente de Window_SrpgActorCommandStatus
	// (SRPG_core.js), dedicada à pré-visualização na faixa de retratos. Não é
	// compartilhada com o resto do jogo, então abrir/fechar direto (sem fila de
	// flag) é seguro - ela não processa input, só desenha.
	//-----------------------------------------------------------------------------

	function Window_SrpgDeployStatus(x, y) {
		this.initialize.apply(this, arguments);
	}

	Window_SrpgDeployStatus.prototype = Object.create(Window_Base.prototype);
	Window_SrpgDeployStatus.prototype.constructor = Window_SrpgDeployStatus;

	Window_SrpgDeployStatus.prototype.standardPadding = function () { return 8; };
	Window_SrpgDeployStatus.prototype.standardFontSize = function () { return 18; };
	Window_SrpgDeployStatus.prototype.lineHeight = function () { return 28; };
	Window_SrpgDeployStatus.prototype.windowWidth = function () { return Graphics.boxWidth; };
	Window_SrpgDeployStatus.prototype.windowHeight = function () { return this.fittingHeight(2); };
	Window_SrpgDeployStatus.prototype.contentsWidth = function () { return Graphics.boxWidth - this.standardPadding() * 2; };

	Window_SrpgDeployStatus.prototype.initialize = function (x, y) {
		var width = this.windowWidth();
		var height = this.windowHeight();
		this._battler = null;
		this._stateIconIndex = 0;
		this._stateIconTimer = 0;
		Window_Base.prototype.initialize.call(this, x, y, width, height);
		this.createContents();
		this.opacity = 0; // fundo e moldura transparentes — só o conteúdo é desenhado, igual ao Window_SrpgActorCommandStatus (SRPG_UX_Windows.js)
		this.openness = 0;
		this.refresh();
	};

	Window_SrpgDeployStatus.prototype.setBattler = function (battler) {
		this._battler = battler;
		this._stateIconIndex = 0;
		this._stateIconTimer = 0;
		this.refresh();
		this.open();
	};

	Window_SrpgDeployStatus.prototype.clearBattler = function () {
		this._battler = null;
		this.refresh();
		this.close();
	};

	Window_SrpgDeployStatus.prototype.refresh = function () {
		this.contents.clear();
		if (!this._battler) return;
		this.drawContents();
	};

	// Faz o ícone de estado girar a cada 60 frames, igual ao Window_SrpgActorCommandStatus (SRPG_UX_Windows.js)
	Window_SrpgDeployStatus.prototype.update = function () {
		Window_Base.prototype.update.call(this);
		if (!this._battler) return;
		this._stateIconTimer++;
		if (this._stateIconTimer >= 60) {
			this._stateIconTimer = 0;
			var icons = this._battler.allIcons();
			if (icons.length > 1) {
				this._stateIconIndex = (this._stateIconIndex + 1) % icons.length;
				this.refresh();
			}
		}
	};

	// drawFace com escala real em vez do crop padrão do RPG Maker
	Window_SrpgDeployStatus.prototype.drawFace = function (faceName, faceIndex, x, y, width, height) {
		width = width || Window_Base._faceWidth;
		height = height || Window_Base._faceHeight;
		var pw = Window_Base._faceWidth;
		var ph = Window_Base._faceHeight;
		var bitmap = ImageManager.loadFace(faceName);
		var sx = (faceIndex % 4) * pw;
		var sy = Math.floor(faceIndex / 4) * ph;
		this.contents.blt(bitmap, sx, sy, pw, ph, x, y, width, height);
	};

	// Desenha só 1 ícone de estado por vez (20x20, escalado), girando entre todos
	Window_SrpgDeployStatus.prototype._drawSingleStateIcon = function (battler, x, y, size) {
		size = size || 20;
		var icons = battler.allIcons();
		if (!icons || icons.length === 0) return;
		var iconId = icons[this._stateIconIndex % icons.length];
		if (!iconId) return;
		var pw = Window_Base._iconWidth;
		var ph = Window_Base._iconHeight;
		var sx = iconId % 16 * pw;
		var sy = Math.floor(iconId / 16) * ph;
		this.contents.blt(ImageManager.loadSystem('IconSet'), sx, sy, pw, ph, x, y, size, size);
	};

	// Barra de gauge com os números atual/total desenhados DENTRO da barra (não cortam o resto da linha)
	Window_SrpgDeployStatus.prototype._drawGaugeBar = function (battler, x, y, width, type) {
		var hidden = battler.srpgHideHpMp && battler.srpgHideHpMp();
		var rate, cur, max, c1, c2, label;
		if (type === 'hp') {
			rate = hidden ? 1.0 : battler.hpRate();
			cur = hidden ? '???' : String(battler.hp);
			max = hidden ? '???' : String(battler.mhp);
			c1 = this.hpGaugeColor1(); c2 = this.hpGaugeColor2();
			label = TextManager.hpA;
		} else {
			rate = hidden ? 1.0 : battler.mpRate();
			cur = hidden ? '???' : String(battler.mp);
			max = hidden ? '???' : String(battler.mmp);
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

	// Layout idêntico ao Window_SrpgActorCommandStatus (SRPG_UX_Windows.js):
	// L0: Face | Nome(dinâmico) | Classe/Estágio | barra de HP+números | ATK | AGI | CRT%
	// L1:       | Nível + ícone |                | barra de MP+números | DEF | MOV | EVA%
	Window_SrpgDeployStatus.prototype.drawContents = function () {
		var battler = this._battler;
		var lh = this.lineHeight();
		var faceW = 56;
		var cx = faceW + 6;
		var cw = this.contents.width;
		var bx = Math.round(cw * 255 / 800);
		var s1x = Math.round(cw * 440 / 800);
		var s2x = Math.round(cw * 518 / 800);
		var s3x = Math.round(cw * 596 / 800);
		var barW = s1x - bx - 8;
		var lw = 34;
		var vw = s2x - s1x - lw - 2;

		this.drawActorFace(battler, 0, 0, faceW, faceW);

		// Linha 0: Nome | Classe/Estágio | barra de HP+números | ATK | AGI | CRT%
		var nameWidth = this.textWidth(battler.name());
		this.drawActorName(battler, cx, 0, nameWidth + 4);
		var classX = cx + nameWidth + 10;
		var classW = Math.max(0, bx - classX - 6);
		if (classW > 0) {
			this.drawActorClass(battler, classX, 0, classW);
		}
		this._drawGaugeBar(battler, bx, 0, barW, 'hp');

		var atk = String(battler.atk);
		var agi = String(battler.agi);
		var crit = Math.round(battler.cri * 100) + '%';
		this.changeTextColor(this.systemColor());
		this.drawText('ATK', s1x, 0, lw);
		this.resetTextColor();
		this.drawText(atk, s1x + lw, 0, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('AGI', s2x, 0, lw);
		this.resetTextColor();
		this.drawText(agi, s2x + lw, 0, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('CRT', s3x, 0, lw);
		this.resetTextColor();
		this.drawText(crit, s3x + lw, 0, vw);

		// Linha 1: Nível + ícone de estado | barra de MP+números | DEF | MOV | EVA%
		this.drawActorLevel(battler, cx, lh);
		this._drawSingleStateIcon(battler, cx + 58, lh + 4, 20);
		this._drawGaugeBar(battler, bx, lh, barW, 'mp');

		var def = String(battler.def);
		var move = battler.srpgMove ? String(battler.srpgMove()) : '-';
		var eva = Math.round(battler.eva * 100) + '%';
		this.changeTextColor(this.systemColor());
		this.drawText('DEF', s1x, lh, lw);
		this.resetTextColor();
		this.drawText(def, s1x + lw, lh, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('MOV', s2x, lh, lw);
		this.resetTextColor();
		this.drawText(move, s2x + lw, lh, vw);
		this.changeTextColor(this.systemColor());
		this.drawText('EVA', s3x, lh, lw);
		this.resetTextColor();
		this.drawText(eva, s3x + lw, lh, vw);
	};

	//-----------------------------------------------------------------------------
	// Window_SrpgUnitActions - menu pequeno (Trocar Posição/Remover) mostrado
	// ao clicar numa unidade já posicionada.
	//-----------------------------------------------------------------------------

	function Window_SrpgUnitActions() {
		this.initialize.apply(this, arguments);
	}

	Window_SrpgUnitActions.prototype = Object.create(Window_Command.prototype);
	Window_SrpgUnitActions.prototype.constructor = Window_SrpgUnitActions;

	Window_SrpgUnitActions.prototype.initialize = function () {
		Window_Command.prototype.initialize.call(this, 0, 0);
	};

	Window_SrpgUnitActions.prototype.windowWidth = function () {
		return 220;
	};

	Window_SrpgUnitActions.prototype.makeCommandList = function () {
		this.addCommand('Trocar Posição', 'move', true);
		this.addCommand('Remover', 'remove', $gameParty.canRemoveActor());
	};

	//-----------------------------------------------------------------------------
	// Scene_Map - cria a faixa de retratos, a linha de instrução e o menu
	// de ações da unidade.
	//-----------------------------------------------------------------------------

	var _DeployWidget_SceneMap_createAllWindows = Scene_Map.prototype.createAllWindows;
	Scene_Map.prototype.createAllWindows = function () {
		_DeployWidget_SceneMap_createAllWindows.call(this);

		this._srpgDeployStripWindow = new Window_SrpgDeployStrip(0, Graphics.boxHeight - STRIP_HEIGHT, Graphics.boxWidth, STRIP_HEIGHT);
		this._srpgDeployStripWindow.hide();
		this._srpgDeployStripWindow.deactivate();
		this.addWindow(this._srpgDeployStripWindow);

		var promptHeight = this._srpgDeployStripWindow.fittingHeight(1);
		this._srpgDeployPromptWindow = new Window_SrpgDeployPrompt(0, Graphics.boxHeight - STRIP_HEIGHT - promptHeight, Graphics.boxWidth, promptHeight);
		this._srpgDeployPromptWindow.hide();
		this.addWindow(this._srpgDeployPromptWindow);

		this._srpgDeployStatusWindow = new Window_SrpgDeployStatus(0, 0);
		this.addWindow(this._srpgDeployStatusWindow);

		this._srpgUnitActionsWindow = new Window_SrpgUnitActions();
		this._srpgUnitActionsWindow.x = Math.max((Graphics.boxWidth - this._srpgUnitActionsWindow.windowWidth()) / 2, 0);
		this._srpgUnitActionsWindow.y = Math.max(Graphics.boxHeight / 2 - this._srpgUnitActionsWindow.windowHeight() - 48, 0);
		this._srpgUnitActionsWindow.setHandler('move', this.commandStartMoveSelectedUnit.bind(this));
		this._srpgUnitActionsWindow.setHandler('remove', this.commandRemoveSelectedUnit.bind(this));
		this._srpgUnitActionsWindow.setHandler('cancel', this.cancelUnitActions.bind(this));
		this._srpgUnitActionsWindow.hide();
		this._srpgUnitActionsWindow.deactivate();
		this.addWindow(this._srpgUnitActionsWindow);
	};

	//-----------------------------------------------------------------------------
	// Faixa de retratos para ocupar um espaço vazio
	//-----------------------------------------------------------------------------

	Scene_Map.prototype.showDeployStrip = function () {
		this._srpgDeployStripWindow.refresh();
		this._srpgDeployStripWindow.select(0);
		this._srpgDeployStripWindow.show();
		this._srpgDeployStripWindow.activate();
		this._srpgDeployStripWindow.setHandler('ok', this.commandDeployEmptyActor.bind(this));
		this._srpgDeployStripWindow.setHandler('cancel', this.cancelDeployEmptyActor.bind(this));
		this._srpgDeployPromptWindow.setText('Pressione OK para posicionar um personagem aqui');
		this._srpgDeployPromptWindow.show();
	};

	Scene_Map.prototype.hideDeployStrip = function () {
		this._srpgDeployStripWindow.hide();
		this._srpgDeployStripWindow.deactivate();
		this._srpgDeployPromptWindow.hide();
		this._srpgDeployStatusWindow.clearBattler();
	};

	Scene_Map.prototype.commandDeployEmptyActor = function () {
		var actorId = this._srpgDeployStripWindow.currentActorId();
		var event = $gameTemp.srpgDeployTargetEvent();
		SoundManager.playOk();
		$gameParty.srpgBattlePrepareSelectEmptyActor(event, actorId);
		$gameTemp.clearSrpgDeployTargetEvent();
		$gameSystem.setSubBattlePhase('normal');
		this.hideDeployStrip();
	};

	Scene_Map.prototype.cancelDeployEmptyActor = function () {
		SoundManager.playCancel();
		$gameTemp.clearSrpgDeployTargetEvent();
		$gameSystem.setSubBattlePhase('normal');
		this.hideDeployStrip();
	};

	//-----------------------------------------------------------------------------
	// Menu Trocar Posição / Remover para uma unidade já posicionada
	//-----------------------------------------------------------------------------

	Scene_Map.prototype.showUnitActions = function () {
		this._srpgUnitActionsWindow.refresh();
		this._srpgUnitActionsWindow.select(0);
		this._srpgUnitActionsWindow.show();
		this._srpgUnitActionsWindow.activate();
	};

	Scene_Map.prototype.commandStartMoveSelectedUnit = function () {
		this._srpgUnitActionsWindow.hide();
		this._srpgUnitActionsWindow.deactivate();
		$gameSystem.setSubBattlePhase('prepare_unit_move');
	};

	Scene_Map.prototype.commandRemoveSelectedUnit = function () {
		if (!$gameParty.canRemoveActor()) {
			SoundManager.playBuzzer();
			return;
		}
		this._srpgUnitActionsWindow.hide();
		this._srpgUnitActionsWindow.deactivate();
		this.commandRemove();
	};

	Scene_Map.prototype.cancelUnitActions = function () {
		SoundManager.playCancel();
		this._srpgUnitActionsWindow.hide();
		this._srpgUnitActionsWindow.deactivate();
		$gameTemp.clearActiveEvent();
		$gameSystem.setSubBattlePhase('normal');
	};

	//-----------------------------------------------------------------------------
	// Mover/trocar a unidade selecionada para outro espaço azul
	//-----------------------------------------------------------------------------

	Scene_Map.prototype.srpgPrepareMoveSelectedUnit = function (targetEvent) {
		var originEvent = $gameTemp.activeEvent();
		if (!originEvent) return;
		if (targetEvent.eventId() === originEvent.eventId()) {
			SoundManager.playCancel();
			$gameTemp.clearActiveEvent();
			$gameSystem.setSubBattlePhase('normal');
			this._srpgDeployPromptWindow.hide();
			return;
		}
		SoundManager.playOk();
		if (!targetEvent.isErased()) {
			originEvent.swap(targetEvent);
		} else {
			var battlerArray = $gameSystem.EventToUnit(originEvent.eventId());
			var actorId = battlerArray[1].actorId();
			targetEvent.appear();
			$gameMap.changeActor(targetEvent.eventId(), actorId);
			$gameSystem._EventToUnit[originEvent.eventId()] = null;
			originEvent.setType('');
			originEvent.erase();
		}
		$gameTemp.clearActiveEvent();
		$gameSystem.setSubBattlePhase('normal');
		this._srpgDeployPromptWindow.hide();
		$gameTemp.setResetMoveList(true);
		$gameTemp.srpgMakePrepareTable();
	};

	//-----------------------------------------------------------------------------
	// Game_Player - intercepta o clique em espaços <type:actor><id:0>.
	//-----------------------------------------------------------------------------

	var _DeployWidget_Game_Player_startMapEvent = Game_Player.prototype.startMapEvent;
	Game_Player.prototype.startMapEvent = function (x, y, triggers, normal) {
		if ($gameSystem.isSRPGMode() === true && !$gameMap.isEventRunning() && $gameSystem.isBattlePhase() === 'battle_prepare') {
			if ($gameSystem.isSubBattlePhase() === 'normal' && triggers[0] === 0) {
				var event = $gameMap.eventsXy(x, y)[0];
				if (event && event.event().meta.type === 'actor' && Number(event.event().meta.id) === 0) {
					if (event.isErased()) {
						if ($gameParty.getRemainingActorList().length > 0 && $gameParty.canAddActor()) {
							SoundManager.playOk();
							$gameTemp.setSrpgDeployTargetEvent(event);
							$gameSystem.setSubBattlePhase('prepare_deploy_pick');
						} else {
							SoundManager.playBuzzer();
						}
					} else {
						SoundManager.playOk();
						$gameTemp.setActiveEvent(event);
						$gameSystem.setSubBattlePhase('prepare_unit_actions');
						//não ativar a janela aqui: o mesmo "ok" que disparou este clique
						//ainda está "triggered" neste frame e seria processado de novo
						//pela janela recém-ativada (fecharia sozinha). Scene_Map.update
						//abre a janela no frame seguinte, quando o input já foi limpo.
					}
					return;
				}
			} else if ($gameSystem.isSubBattlePhase() === 'prepare_unit_move' && triggers[0] === 0) {
				var targetEvent = $gameMap.eventsXy(x, y)[0];
				if (targetEvent && targetEvent.event().meta.type === 'actor' && Number(targetEvent.event().meta.id) === 0) {
					SceneManager._scene.srpgPrepareMoveSelectedUnit(targetEvent);
				} else {
					SoundManager.playBuzzer();
				}
				return;
			}
		}
		_DeployWidget_Game_Player_startMapEvent.call(this, x, y, triggers, normal);
	};

	var _DeployWidget_Game_Player_canMove = Game_Player.prototype.canMove;
	Game_Player.prototype.canMove = function () {
		if ($gameSystem.isSRPGMode() === true &&
			($gameSystem.isSubBattlePhase() === 'prepare_deploy_pick' || $gameSystem.isSubBattlePhase() === 'prepare_unit_actions')) {
			return false;
		}
		return _DeployWidget_Game_Player_canMove.call(this);
	};

	//-----------------------------------------------------------------------------
	// Scene_Map - bloquear o menu, abrir a faixa quando necessário, e permitir
	// cancelar a seleção de unidade com o botão de cancelar.
	//-----------------------------------------------------------------------------

	var _DeployWidget_srpgCanNotUpdateCallMenu = Scene_Map.prototype.srpgCanNotUpdateCallMenu;
	Scene_Map.prototype.srpgCanNotUpdateCallMenu = function () {
		return _DeployWidget_srpgCanNotUpdateCallMenu.call(this) ||
			$gameSystem.isSubBattlePhase() === 'prepare_deploy_pick' ||
			$gameSystem.isSubBattlePhase() === 'prepare_unit_actions' ||
			$gameSystem.isSubBattlePhase() === 'prepare_unit_move';
	};

	var _DeployWidget_SceneMap_update = Scene_Map.prototype.update;
	Scene_Map.prototype.update = function () {
		_DeployWidget_SceneMap_update.call(this);
		if ($gameSystem.isSRPGMode() && $gameSystem.isBattlePhase() === 'battle_prepare') {
			if ($gameSystem.isSubBattlePhase() === 'prepare_deploy_pick') {
				if (!this._srpgDeployStripWindow.visible) this.showDeployStrip();
			} else if ($gameSystem.isSubBattlePhase() === 'prepare_unit_actions') {
				if (!this._srpgUnitActionsWindow.visible) this.showUnitActions();
			} else if ($gameSystem.isSubBattlePhase() === 'prepare_unit_move') {
				if (Input.isTriggered('cancel') || TouchInput.isCancelled()) {
					SoundManager.playCancel();
					$gameTemp.clearActiveEvent();
					$gameSystem.setSubBattlePhase('normal');
					this._srpgDeployPromptWindow.hide();
				}
			}
		}
	};

	// Exposto globalmente para que outros plugins (ex.: SRPG_UX_TopActorStatus.js)
	// possam aliasar Window_SrpgDeployStrip.prototype a partir de fora desta IIFE.
	window.Window_SrpgDeployStrip = Window_SrpgDeployStrip;

})();
