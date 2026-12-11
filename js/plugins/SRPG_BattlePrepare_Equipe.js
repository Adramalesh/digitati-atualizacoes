/*:
 * @plugindesc v1.0 Tela "Equipe" da fase de preparação SRPG: lista completa
 * do elenco disponível (allMembers) com painel de detalhe + grade de
 * miniaturas + submenu Equipar/Habilidades/Estado, no mesmo estilo de
 * DT_AgentSelectLayout.js. Atores mortos são ocultados.
 * @author Digimon Tactics
 *
 * @help
 * Mesma limitação de DT_AgentSelectLayout.js: aquele plugin declara suas
 * classes dentro da própria IIFE e não as expõe globalmente, então este
 * plugin define seu próprio conjunto de classes (Window_PrepActorDetail,
 * Window_PrepRosterGrid, Sprite_PrepAgentHighlight, Window_PrepActorCommand,
 * Scene_SrpgEquipe) em vez de reaproveitar as de Agentes.
 *
 * O comando de menu "Equipe" (symbol 'equipe') é configurado via
 * YEP_MainMenuManager (Main Bind: this.commandEquipe.bind(this)).
 *
 * Carregar depois de SRPG_core.js, SRPG_BattlePrepare.js e
 * YEP_MainMenuManager.js.
 */

(function () {

	var DETAIL_HEIGHT = 196;
	var DETAIL_FACE_SIZE = 112;
	var DETAIL_BAR_WIDTH = 200;
	var GRID_COLS = 3;
	var GRID_ITEM_HEIGHT = 130;
	var GRID_FACE_SIZE = 48;

	//-----------------------------------------------------------------------------
	// roster helper - hides dead actors from the Equipe screen
	//-----------------------------------------------------------------------------

	function srpgEquipeRoster() {
		return $gameParty.allMembers().filter(function (actor) {
			return actor.isAlive();
		});
	}

	//-----------------------------------------------------------------------------
	// Window_PrepActorDetail
	//-----------------------------------------------------------------------------

	function Window_PrepActorDetail() {
		this.initialize.apply(this, arguments);
	}

	Window_PrepActorDetail.prototype = Object.create(Window_Base.prototype);
	Window_PrepActorDetail.prototype.constructor = Window_PrepActorDetail;

	Window_PrepActorDetail.prototype.initialize = function (x, y, width, height) {
		Window_Base.prototype.initialize.call(this, x, y, width, height);
		this._actor = null;
	};

	Window_PrepActorDetail.prototype.setActor = function (actor) {
		if (this._actor !== actor) {
			this._actor = actor;
			this.refresh();
		}
	};

	Window_PrepActorDetail.prototype.refresh = function () {
		this.contents.clear();
		var actor = this._actor;
		if (!actor) return;
		var faceSize = DETAIL_FACE_SIZE;
		var padding = this.textPadding();
		var x = padding;
		var y = padding;
		this.drawActorFace(actor, x, y, faceSize, faceSize);
		var lineHeight = this.lineHeight();
		var x2 = x + faceSize + padding * 2;
		var width2 = this.contentsWidth() - x2 - padding;
		this.drawActorName(actor, x2, y, Math.min(180, width2));
		this.drawActorClass(actor, x2 + 190, y, width2 - 190);
		this.drawActorLevel(actor, x2, y + lineHeight);
		this.drawActorIcons(actor, x2 + 140, y + lineHeight);
		var barWidth = Math.min(DETAIL_BAR_WIDTH, width2);
		this.drawActorHp(actor, x2, y + lineHeight * 2, barWidth);
		this.drawActorMp(actor, x2, y + lineHeight * 3, barWidth);
	};

	//-----------------------------------------------------------------------------
	// Sprite_PrepAgentHighlight
	// Mostra o sprite "<characterName>_selecionado" do agente destacado na
	// grade, tocando a animação de andar (mesma convenção de Agentes).
	//-----------------------------------------------------------------------------

	var SELECTED_PATTERNS = [0, 1, 2, 1];
	var SELECTED_ANIM_WAIT = 12;

	function Sprite_PrepAgentHighlight() {
		Sprite.prototype.initialize.call(this);
		this._characterName = '';
		this._characterIndex = 0;
		this._animCount = 0;
		this._patternIndex = 0;
		this.anchor.x = 0.5;
		this.anchor.y = 1;
		this.visible = false;
	}

	Sprite_PrepAgentHighlight.prototype = Object.create(Sprite.prototype);
	Sprite_PrepAgentHighlight.prototype.constructor = Sprite_PrepAgentHighlight;

	Sprite_PrepAgentHighlight.prototype.setActor = function (actor) {
		if (!actor) {
			this.visible = false;
			return;
		}
		this.visible = true;
		var name = actor.characterName();
		var index = actor.characterIndex();
		if (this._characterName !== name || this._characterIndex !== index) {
			this._characterName = name;
			this._characterIndex = index;
			this._animCount = 0;
			this._patternIndex = 0;
			this.bitmap = ImageManager.loadCharacter(name + '_selecionado');
			this.bitmap.addLoadListener(this.updateFrame.bind(this));
		}
	};

	Sprite_PrepAgentHighlight.prototype.updateFrame = function () {
		var bitmap = this.bitmap;
		var big = ImageManager.isBigCharacter(this._characterName);
		var pw = bitmap.width / (big ? 3 : 12);
		var ph = bitmap.height / (big ? 4 : 8);
		var n = this._characterIndex;
		var pattern = SELECTED_PATTERNS[this._patternIndex];
		var sx = (n % 4 * 3 + pattern) * pw;
		var sy = Math.floor(n / 4) * 4 * ph;
		this.setFrame(sx, sy, pw, ph);
	};

	Sprite_PrepAgentHighlight.prototype.update = function () {
		Sprite.prototype.update.call(this);
		if (!this.visible) return;
		this._animCount++;
		if (this._animCount >= SELECTED_ANIM_WAIT) {
			this._animCount = 0;
			this._patternIndex = (this._patternIndex + 1) % SELECTED_PATTERNS.length;
			this.updateFrame();
		}
	};

	//-----------------------------------------------------------------------------
	// Window_PrepRosterGrid
	//-----------------------------------------------------------------------------

	function Window_PrepRosterGrid(x, y, width, height) {
		this.initialize.apply(this, arguments);
	}

	Window_PrepRosterGrid.prototype = Object.create(Window_Selectable.prototype);
	Window_PrepRosterGrid.prototype.constructor = Window_PrepRosterGrid;

	Window_PrepRosterGrid.prototype.initialize = function (x, y, width, height) {
		this._hideSpriteIndex = -1;
		Window_Selectable.prototype.initialize.call(this, x, y, width, height);
		this.loadImages();
		this.refresh();
	};

	Window_PrepRosterGrid.prototype.loadImages = function () {
		srpgEquipeRoster().forEach(function (actor) {
			ImageManager.loadFace(actor.faceName());
			ImageManager.loadCharacter(actor.characterName());
		});
	};

	Window_PrepRosterGrid.prototype.maxItems = function () {
		return srpgEquipeRoster().length;
	};

	Window_PrepRosterGrid.prototype.itemWidth = function () {
		return Math.floor((this.width - this.padding * 2) / this.maxCols());
	};

	Window_PrepRosterGrid.prototype.itemHeight = function () {
		return GRID_ITEM_HEIGHT;
	};

	Window_PrepRosterGrid.prototype.maxCols = function () {
		return GRID_COLS;
	};

	Window_PrepRosterGrid.prototype.setDetailWindow = function (detailWindow) {
		this.setHelpWindow(detailWindow);
	};

	Window_PrepRosterGrid.prototype.setHighlightSprite = function (sprite) {
		this._highlightSprite = sprite;
		this.updateHighlightSprite();
	};

	Window_PrepRosterGrid.prototype.updateHighlightSprite = function () {
		if (!this._highlightSprite) return;
		var newIndex = this.index();
		var actor = srpgEquipeRoster()[newIndex];
		this._highlightSprite.setActor(actor);
		var nextHideIndex = actor ? newIndex : -1;
		if (this._hideSpriteIndex !== nextHideIndex) {
			var oldIndex = this._hideSpriteIndex;
			this._hideSpriteIndex = nextHideIndex;
			this.redrawItem(oldIndex);
			this.redrawItem(nextHideIndex);
		}
		if (!actor) return;
		var rect = this.itemRect(newIndex);
		this._highlightSprite.x = this.x + this.padding + rect.x + 4 + GRID_FACE_SIZE / 2;
		this._highlightSprite.y = this.y + this.padding + rect.y + rect.height - 8;
	};

	Window_PrepRosterGrid.prototype.updateHelp = function () {
		if (this._helpWindow) {
			this._helpWindow.setActor(srpgEquipeRoster()[this.index()]);
		}
		this.updateHighlightSprite();
	};

	Window_PrepRosterGrid.prototype.selectLast = function () {
		this.select(0);
	};

	Window_PrepRosterGrid.prototype.drawItem = function (index) {
		var actor = srpgEquipeRoster()[index];
		if (!actor) return;
		var rect = this.itemRect(index);
		if (index !== this._hideSpriteIndex) {
			this.changePaintOpacity(actor.isBattleMember());
			var spriteX = rect.x + 4 + GRID_FACE_SIZE / 2;
			var spriteY = rect.y + rect.height - 8;
			this.drawCharacter(actor.characterName(), actor.characterIndex(), spriteX, spriteY);
			this.changePaintOpacity(true);
		}
		var x = rect.x + GRID_FACE_SIZE + 12;
		var y = rect.y + 4;
		var width = rect.width - GRID_FACE_SIZE - 16;
		this.drawActorName(actor, x, y, width);
		this.drawActorLevel(actor, x, y + this.lineHeight());
	};

	//-----------------------------------------------------------------------------
	// Window_PrepActorCommand
	// Submenu inline Equipar/Habilidades/Estado/Voltar (mesmo conjunto de
	// Agentes), aberto sobre o painel de detalhe quando um agente é escolhido.
	//-----------------------------------------------------------------------------

	function Window_PrepActorCommand(x, y, width, height) {
		this.initialize.apply(this, arguments);
	}

	Window_PrepActorCommand.prototype = Object.create(Window_Command.prototype);
	Window_PrepActorCommand.prototype.constructor = Window_PrepActorCommand;

	Window_PrepActorCommand.prototype.initialize = function (x, y, width, height) {
		this._dtWidth = width;
		this._dtHeight = height;
		Window_Command.prototype.initialize.call(this, x, y);
	};

	Window_PrepActorCommand.prototype.windowWidth = function () {
		return this._dtWidth;
	};

	Window_PrepActorCommand.prototype.windowHeight = function () {
		return this._dtHeight;
	};

	Window_PrepActorCommand.prototype.standardPadding = function () {
		return 10;
	};

	Window_PrepActorCommand.prototype.standardFontSize = function () {
		return 18;
	};

	Window_PrepActorCommand.prototype.lineHeight = function () {
		return 26;
	};

	Window_PrepActorCommand.prototype.makeCommandList = function () {
		this.addCommand('Equipamentos', 'equip');
		this.addCommand('Habilidades', 'skill');
		this.addCommand('Estado', 'status');
		this.addCommand('Voltar', 'cancel');
	};

	//-----------------------------------------------------------------------------
	// Scene_SrpgEquipe
	//-----------------------------------------------------------------------------

	function Scene_SrpgEquipe() {
		this.initialize.apply(this, arguments);
	}

	Scene_SrpgEquipe.prototype = Object.create(Scene_MenuBase.prototype);
	Scene_SrpgEquipe.prototype.constructor = Scene_SrpgEquipe;

	Scene_SrpgEquipe.prototype.initialize = function () {
		Scene_MenuBase.prototype.initialize.call(this);
	};

	Scene_SrpgEquipe.prototype.create = function () {
		Scene_MenuBase.prototype.create.call(this);
		this.createDetailWindow();
		this.createGridWindow();
		this.createCommandWindow();
		this.createHighlightSprite();
	};

	Scene_SrpgEquipe.prototype.createDetailWindow = function () {
		this._detailWindow = new Window_PrepActorDetail(0, 0, Graphics.boxWidth, DETAIL_HEIGHT);
		this.addWindow(this._detailWindow);
	};

	Scene_SrpgEquipe.prototype.createGridWindow = function () {
		var y = this._detailWindow.height;
		var height = Graphics.boxHeight - y;
		this._gridWindow = new Window_PrepRosterGrid(0, y, Graphics.boxWidth, height);
		this._gridWindow.setDetailWindow(this._detailWindow);
		this.addWindow(this._gridWindow);
	};

	Scene_SrpgEquipe.prototype.createCommandWindow = function () {
		var detailPadding = this._detailWindow.padding;
		var detailTextPadding = this._detailWindow.textPadding();
		var x2 = detailTextPadding + DETAIL_FACE_SIZE + detailTextPadding * 2;
		var x = detailPadding + x2 + DETAIL_BAR_WIDTH + 24;
		var nameRowBottom = detailPadding + detailTextPadding + this._detailWindow.lineHeight();
		var y = nameRowBottom + 4;
		var width = Graphics.boxWidth - x - detailPadding;
		var height = DETAIL_HEIGHT - y - 8;
		this._commandWindow = new Window_PrepActorCommand(x, y, width, height);
		this._commandWindow.setHandler('equip', this.onCommandEquip.bind(this));
		this._commandWindow.setHandler('skill', this.onCommandSkill.bind(this));
		this._commandWindow.setHandler('status', this.onCommandStatus.bind(this));
		this._commandWindow.setHandler('cancel', this.onCommandCancel.bind(this));
		this._commandWindow.hide();
		this._commandWindow.deactivate();
		this.addWindow(this._commandWindow);
	};

	Scene_SrpgEquipe.prototype.createHighlightSprite = function () {
		this._highlightSprite = new Sprite_PrepAgentHighlight();
		this.addChild(this._highlightSprite);
		this._gridWindow.setHighlightSprite(this._highlightSprite);
	};

	Scene_SrpgEquipe.prototype.start = function () {
		Scene_MenuBase.prototype.start.call(this);
		this._gridWindow.refresh();
		this._gridWindow.selectLast();
		this._gridWindow.activate();
		this._gridWindow.updateHelp();
		this._gridWindow.setHandler('ok', this.onPersonalOk.bind(this));
		this._gridWindow.setHandler('cancel', this.onPersonalCancel.bind(this));
	};

	Scene_SrpgEquipe.prototype.onPersonalOk = function () {
		this._selectedActor = srpgEquipeRoster()[this._gridWindow.index()];
		this._gridWindow.deactivate();
		this._commandWindow.select(0);
		this._commandWindow.show();
		this._commandWindow.activate();
	};

	Scene_SrpgEquipe.prototype.onPersonalCancel = function () {
		this.popScene();
	};

	Scene_SrpgEquipe.prototype.onCommandEquip = function () {
		$gameParty.setMenuActor(this._selectedActor);
		SceneManager.push(Scene_Equip);
	};

	Scene_SrpgEquipe.prototype.onCommandSkill = function () {
		$gameParty.setMenuActor(this._selectedActor);
		SceneManager.push(Scene_Skill);
	};

	Scene_SrpgEquipe.prototype.onCommandStatus = function () {
		$gameParty.setMenuActor(this._selectedActor);
		SceneManager.push(Scene_Status);
	};

	Scene_SrpgEquipe.prototype.onCommandCancel = function () {
		this._commandWindow.hide();
		this._commandWindow.deactivate();
		this._gridWindow.activate();
		this._gridWindow.updateHelp();
	};

	//-----------------------------------------------------------------------------
	// Comando de menu "Equipe" (registrado via YEP_MainMenuManager, symbol 'equipe')
	//-----------------------------------------------------------------------------

	Scene_Menu.prototype.commandEquipe = function () {
		SceneManager.push(Scene_SrpgEquipe);
	};

	//-----------------------------------------------------------------------------
	// Esconde a lista lateral de personagens (Window_MenuStatus) no menu
	// principal durante o preparo de batalha - Formação/Equipar/Habilidades
	// não existem mais como comandos, então essa janela nunca precisa
	// aparecer aqui (fora do battle_prepare ela continua funcionando normal).
	//-----------------------------------------------------------------------------

	var _Equipe_SceneMenu_createStatusWindow = Scene_Menu.prototype.createStatusWindow;
	Scene_Menu.prototype.createStatusWindow = function () {
		_Equipe_SceneMenu_createStatusWindow.call(this);
		if ($gameSystem.isSRPGMode() && $gameSystem.isBattlePhase() === 'battle_prepare') {
			this._statusWindow.hide();
		}
	};

})();
