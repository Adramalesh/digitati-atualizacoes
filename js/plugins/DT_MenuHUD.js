//=============================================================================
// DT_MenuHUD.js
//=============================================================================

/*:
 * @plugindesc v1.0 Adiciona uma terceira categoria de HUD ("Menu HUD") ao
 * SRD_HUDMaker, para a tela de menu (Scene_Menu), sem alterar o plugin original.
 * @author Digimon Tactics
 *
 * @param Menu Global Condition
 * @desc Condicao (JS) que precisa ser verdadeira para o Menu HUD ficar ativo.
 * Vazio = sempre ativo. Espelha os campos Map/Battle Global Condition.
 * @default
 *
 * @param HUD Layer
 * @desc below = HUD atras das janelas do menu (igual Mapa/Batalha).
 * above = HUD na frente das janelas.
 * @type select
 * @option below
 * @option above
 * @default below
 *
 * @param Seed Encomenda Piece
 * @desc Se true, cria data/MenuHUD.json ja contendo a peca "Encomenda"
 * (id 12, switch 51) copiada do MapHUD. So vale na primeira execucao.
 * @type boolean
 * @default true
 *
 * @help
 * ============================================================================
 * O que este plugin faz
 * ============================================================================
 *
 * O SRD_HUDMaker so cria HUD em Scene_Map e Scene_Battle. Este plugin adiciona
 * uma terceira categoria, o "Menu HUD", com dados proprios em data/MenuHUD.json
 * e com o editor do F12 funcionando dentro do menu.
 *
 * Nenhum arquivo de terceiros e alterado. O SRD_HUDMaker tem 3 pontos que
 * assumem apenas Mapa/Batalha, e todos os 3 sao propriedades de objetos globais,
 * entao sao interceptados aqui de fora:
 *
 *   1. HUDManager.setupWindowHtml  - o gate que libera o editor
 *   2. HUDManager.save             - if Scene_Map ... else -> $dataBattleHUD
 *   3. SRD.HUDMaker.saveData       - if Scene_Map ... else -> BattleHUD.json
 *
 * Os dois "else" sao o motivo de este plugin existir: sem interceptar, salvar
 * pelo editor dentro do menu sobrescreveria o seu data/BattleHUD.json.
 *
 * ============================================================================
 * Ordem de carregamento
 * ============================================================================
 *
 * Depois de SRD_SuperToolsEngine.js e SRD_HUDMaker.js.
 * Carregue por ultimo entre os plugins que mexem em Scene_Menu (SRPG_core,
 * YEP_MainMenuManager, SRPG_BattlePrepare), para envolver a versao final de
 * Scene_Menu.prototype.create/start.
 *
 * ============================================================================
 * ATENCAO - deploy
 * ============================================================================
 *
 * data/MenuHUD.json so e criado automaticamente durante o Test Play (NW.js).
 * Se voce empacotar o jogo sem nunca ter rodado um Test Play com este plugin
 * ativo, o arquivo nao existira e o jogo NAO INICIA (o carregamento do banco
 * de dados falha). Rode o Test Play uma vez antes de fazer o build.
 * Vale a mesma regra que MapHUD.json e BattleHUD.json ja seguem.
 *
 * ============================================================================
 * Condicoes das pecas
 * ============================================================================
 *
 * O SRD_HUDMaker faz eval do campo "Condition" de cada peca a cada frame e,
 * se der erro, mostra um alert() bloqueante e trava a condicao em 'false'.
 * Nas pecas do Menu HUD use apenas coisas que existem fora do mapa, como
 * $gameSwitches, $gameVariables e $gameParty. Evite referencias a membros da
 * cena do mapa (SceneManager._scene._algumaCoisa) sem uma guarda.
 *
 * ============================================================================
 * Observacao
 * ============================================================================
 *
 * Assim como o HUD do mapa e o de batalha, o Menu HUD e um arquivo de banco de
 * dados, nao um dado de savefile. Mover uma peca altera data/MenuHUD.json e
 * vale para todos os saves.
 */

var $dataMenuHUD = [];

(function () {

	//-----------------------------------------------------------------------------
	// Guard
	//-----------------------------------------------------------------------------

	if (typeof Imported === 'undefined' || !Imported["SumRndmDde HUD Maker"] ||
		typeof HUDManager === 'undefined' || typeof MapHUD === 'undefined' ||
		typeof SRD === 'undefined' || !SRD.HUDMaker) {
		console.warn('DT_MenuHUD: SRD_HUDMaker nao encontrado. Carregue DT_MenuHUD.js depois de SRD_HUDMaker.js.');
		return;
	}

	if (typeof MakerManager === 'undefined' || typeof FileManager === 'undefined') {
		console.warn('DT_MenuHUD: SRD_SuperToolsEngine nao encontrado.');
		return;
	}

	//-----------------------------------------------------------------------------
	// Parametros
	//-----------------------------------------------------------------------------

	var params = PluginManager.parameters('DT_MenuHUD');

	var MENU_CONDITION = String(params['Menu Global Condition'] || '');
	var HUD_LAYER = String(params['HUD Layer'] || 'below').trim().toLowerCase();
	var SEED_ENABLED = String(params['Seed Encomenda Piece'] || 'true').trim().toLowerCase() === 'true';

	var MENU_FILE = 'MenuHUD.json';

	// Copia exata da peca id 12 do data/MapHUD.json.
	var SEED_DATA = [{
		"type": "Picture",
		"Condition": "$gameSwitches.value(51) == true && $gameSwitches.value(29) == false && $gameSwitches.value(35) == false",
		"Layer": "0",
		"Image": "Encomenda",
		"Scale X": "1",
		"Scale Y": "1",
		"Opacity": "255",
		"Hue": "0",
		"Blend": "10",
		"animateInfo": {
			"x": { "spd": 0, "loop": false, "min": 0, "max": 0 },
			"y": { "spd": 0.2, "loop": false, "min": 1, "max": 5 },
			"s": { "spd": 0, "loop": false, "min": 1, "max": 1 },
			"r": { "spd": 0, "loop": false, "min": 0, "max": 0 }
		},
		"id": 12,
		"x": 698,
		"y": 596
	}];

	//-----------------------------------------------------------------------------
	// Registro do arquivo de dados
	//-----------------------------------------------------------------------------

	DataManager._testExceptions.push(MENU_FILE);
	DataManager._databaseFiles.push({ name: '$dataMenuHUD', src: MENU_FILE });

	if (SRD.HUDMaker.isPlaytest) {
		FileManager.checkDataExists(MENU_FILE, JSON.stringify(SEED_ENABLED ? SEED_DATA : []));
	}

	//-----------------------------------------------------------------------------
	// MenuHUD
	//-----------------------------------------------------------------------------

	function MenuHUD() {
		this.initialize.apply(this, arguments);
	}

	MenuHUD.prototype = Object.create(MapHUD.prototype);
	MenuHUD.prototype.constructor = MenuHUD;

	MenuHUD.prototype.updateActivity = function () {
		try {
			// eslint-disable-next-line no-eval
			this._isActive = MENU_CONDITION ? !!eval(MENU_CONDITION) : true;
		} catch (e) {
			this._isActive = true;
			console.log("Menu HUD ERROR:" + e);
		}
		this.visible = this._isActive || $gameTemp.isManipulatingHud;
	};

	// Nao herda a do MapHUD: aquela consulta $gameMap.isEventRunning() contra o
	// mapa que ficou por baixo do menu, o que nao faz sentido nesta cena.
	MenuHUD.prototype.updateVisibility = function () {
		if ($gameTemp.isManipulatingHud) return;
		if (this.opacity < 255) this.opacity += 10;
	};

	//-----------------------------------------------------------------------------
	// HUDManager - intercepta os 3 pontos que assumem so Mapa/Batalha
	//-----------------------------------------------------------------------------

	function isMenuScene() {
		return !!SceneManager._scene && SceneManager._scene.constructor === Scene_Menu;
	}

	var _DT_HUDManager_setupWindowHtml = HUDManager.setupWindowHtml;
	HUDManager.setupWindowHtml = function () {
		if (isMenuScene()) {
			if (!Utils.RPGMAKER_VERSION || Utils.RPGMAKER_VERSION < '1.3.0') {
				alert("HUD Maker requires your project to be at v1.3.0 or greater!");
				return;
			}
			MakerManager.style.innerHTML = this.getStyle();
			MakerManager.window.title = "Super Tools Engine  -  HUD Maker (Menu)  |  SumRndmDde";
			MakerManager.mode = 'hud';
			this.setupMakerHtml();
			SceneManager._scene.startHud();
			return;
		}
		_DT_HUDManager_setupWindowHtml.call(this);
	};

	// O loop de x/y precisa ser replicado porque o original acopla a sincronia
	// dos sprites ao branch "if Scene_Map ... else -> $dataBattleHUD".
	var _DT_HUDManager_save = HUDManager.save;
	HUDManager.save = function () {
		if (isMenuScene()) {
			for (var i = 0; i < this._sprites.length; i++) {
				var spr = this._sprites[i];
				if (!spr) continue;
				this._data[i].x = spr._originalX;
				this._data[i].y = spr._originalY;
			}
			$dataMenuHUD = JsonEx.makeDeepCopy(this._data);
			SRD.HUDMaker.saveData();
			return;
		}
		_DT_HUDManager_save.call(this);
	};

	var _DT_SRD_HUDMaker_saveData = SRD.HUDMaker.saveData;
	SRD.HUDMaker.saveData = function () {
		if (isMenuScene()) {
			FileManager.saveData($dataMenuHUD, MENU_FILE);
			return;
		}
		_DT_SRD_HUDMaker_saveData.call(this);
	};

	//-----------------------------------------------------------------------------
	// Scene_Menu
	//-----------------------------------------------------------------------------

	var _DT_Scene_Menu_create = Scene_Menu.prototype.create;
	Scene_Menu.prototype.create = function () {
		_DT_Scene_Menu_create.call(this);
		this.createHudLowerLayer();
	};

	var _DT_Scene_Menu_start = Scene_Menu.prototype.start;
	Scene_Menu.prototype.start = function () {
		_DT_Scene_Menu_start.call(this);
		if (this._hud) {
			HUDManager.setup($dataMenuHUD, this._hud);
			this._hud.refresh();
			this.createHudUpperLayer();
		}
	};

	Scene_Menu.prototype.createHudLowerLayer = function () {
		if (SRD.HUDMaker.isPlaytest) this.createHudBackground();
		this.createHud();
	};

	Scene_Menu.prototype.createHudUpperLayer = function () {
		if (SRD.HUDMaker.isPlaytest) this.addHudLines();
		if (this._fadeSprite) {
			this.removeChild(this._fadeSprite);
			this.addChild(this._fadeSprite);
		}
	};

	// Insere abaixo da camada de janelas (padrao) ou no topo, conforme o parametro.
	Scene_Menu.prototype.addHudChild = function (child) {
		var index = this._windowLayer ? this.children.indexOf(this._windowLayer) : -1;
		if (HUD_LAYER === 'above' || index < 0) {
			this.addChild(child);
		} else {
			this.addChildAt(child, index);
		}
	};

	Scene_Menu.prototype.createHudBackground = function () {
		this._hudBackground = new Sprite(new Bitmap(Graphics.boxWidth, Graphics.boxHeight));
		this._hudBackground.bitmap.fillRect(0, 0, Graphics.boxWidth, Graphics.boxHeight, 'rgba(0, 0, 0, 0.3)');
		this._hudBackground.opacity = 0;
		this.addHudChild(this._hudBackground);
	};

	Scene_Menu.prototype.createHud = function () {
		this._hud = new MenuHUD();
		this.addHudChild(this._hud);
	};

	Scene_Menu.prototype.addHudLines = function () {
		var highlight = HUDManager.getHighlight();
		if (!highlight) return;
		this.addChild(highlight.getHorizontalLine());
		this.addChild(highlight.getVerticalLine());
	};

	Scene_Menu.prototype.startHud = function () {
		if (!this._hudBackground) return;
		this._hudBackground.opacity = 255;
		HUDManager.createWindow();
		$gameTemp.isManipulatingHud = true;
	};

	// Obrigatorio: HUDManager.onFinish chama SceneManager._scene.endHud().
	Scene_Menu.prototype.endHud = function () {
		if (this._hudBackground) this._hudBackground.opacity = 0;
		$gameTemp.isManipulatingHud = false;
	};

})();
