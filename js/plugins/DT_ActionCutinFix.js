//=============================================================================
// DT_ActionCutinFix.js
//=============================================================================
/*:
 * @plugindesc v1.1 Cutin do Irina_ActionCutins so quando o golpe vai ser
 * critico, no Visual DigiTati, com opcao para desligar. Requer Irina_ActionCutins.
 * @author Walter
 *
 * @param Option Name
 * @text Nome da opcao
 * @desc Nome da opcao na tela de Opcoes que liga/desliga os cutins
 * (curto: nomes longos sao cortados). Vazio = sem opcao.
 * @default Cutin de crítico
 *
 * @param Style
 * @text Visual
 * @type select
 * @option DigiTati
 * @option Irina
 * @desc DigiTati = faixa escura na cor do personagem (requer DT_DTerminal).
 * Irina = visual original do Irina_ActionCutins.
 * @default DigiTati
 *
 * @help
 * ============================================================================
 * Como funciona
 * ============================================================================
 *
 * Coloque este plugin ABAIXO do Irina_ActionCutins.
 *
 * O cutin (rosto de quem ataca com linhas de velocidade) so aparece quando o
 * golpe vai ser critico. Para saber isso antes do golpe, no comeco da acao
 * (batalha no mapa: antes da fase 'start' da fila de habilidades do
 * SRPG_core; batalha normal: no "perform start") o plugin sorteia acerto,
 * esquiva e critico de cada alvo com as mesmas chances de sempre, e o
 * primeiro golpe em cada alvo usa esse sorteio (os golpes seguintes de uma
 * habilidade com varios golpes sorteiam normal). Assim o cutin nunca aparece
 * num golpe que erra ou que nao e critico. A fila espera o cutin acabar.
 *
 * - Vale para ataque normal e habilidades com dano. Habilidades sem dano
 *   nunca sao criticas, entao nunca mostram cutin.
 * - Em habilidade em area, so o alvo principal conta (os outros alvos sao
 *   acoes escondidas do SRPG_AoEAnimation e nao mostram cutin).
 * - <No Action Cutin> na nota da habilidade/item: nunca mostra.
 * - As notas de aparencia do Irina (<Action Cutin Hue: n>, <Action Cutin
 *   Sound Filename: x> etc.) continuam valendo na habilidade.
 * - Rosto: notas do Irina no ator/classe/inimigo; senao a face do ator; no
 *   inimigo, <faceName:x> e <faceIndex:n> (as mesmas do SRPG). Sem imagem
 *   nenhuma, o cutin nao aparece.
 * - A opcao desligada esconde todos os cutins (tambem os de sequencia e de
 *   chamada de script), mas o critico continua sendo sorteado igual.
 *
 * Visual DigiTati (param Visual): faixa escura com linhas de dados na cor
 * do personagem (DT_CharacterColors; oponente em vermelho), rosto com bordas
 * esfumadas e cantoneiras, nome, "CRITICO!" em dourado e a habilidade com o
 * icone. Som, tremor de tela e duracao seguem o Irina (parametros e notas
 * <Action Cutin Sound ...>, <Action Cutin Shake ...>, <Action Cutin
 * Duration: n>); o clarao de tela do Irina fica de fora (a faixa ja tem o
 * dela). Imagem que nao e face (Picture/SV/Battler) entra inteira.
 *
 * Correcoes do Irina_ActionCutins:
 * - Sequencia ACTION CUTIN: SHAKE OFF e SOUND OFF ligavam; DURATION e
 *   OPACITY SPEED gravavam "true"; SHIFT Y mudava o X; HUE virava texto.
 * - <Action Cutin Flash Color: r, g, b, forca> nao funcionava.
 * - <Action Cutin Anti-Alias> do ator era sempre ignorado.
 * - Na batalha normal (Scene_Battle) criava uma segunda camada vazia.
 *
 * Depuracao: DTAC.lastRolls guarda o ultimo sorteio feito.
 */

(function () {
    'use strict';

    if (!Imported.Irina_ActionCutins || typeof TilingSprite_ActionCutin === 'undefined') {
        console.warn('DT_ActionCutinFix: coloque abaixo do Irina_ActionCutins.');
        return;
    }

    var DTAC = window.DTAC = window.DTAC || {};
    DTAC.version = 1.1;
    DTAC.lastRolls = [];

    var IRINA = Imported.Irina_ActionCutins;

    //=========================================================================
    // Opcao "Cutin de critico", gravada no config
    //=========================================================================
    var OPTION_SYMBOL = 'dtActionCutins';
    var params = PluginManager.parameters('DT_ActionCutinFix');
    var _optionName = params['Option Name'] === undefined ?
        'Cutin de crítico' : String(params['Option Name']).trim();

    ConfigManager[OPTION_SYMBOL] = true;

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[OPTION_SYMBOL] = this[OPTION_SYMBOL];
        return config;
    };

    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        this[OPTION_SYMBOL] = config[OPTION_SYMBOL] !== false;
    };

    DTAC.enabled = function () {
        return !_optionName || ConfigManager[OPTION_SYMBOL] !== false;
    };

    if (_optionName) {
        var _Window_Options_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
        Window_Options.prototype.addGeneralOptions = function () {
            _Window_Options_addGeneralOptions.call(this);
            this.addCommand(_optionName, OPTION_SYMBOL);
        };
    }

    //=========================================================================
    // Quando um cutin pode aparecer
    //=========================================================================
    DTAC.hasCutinImage = function (battler) {
        var data = battler.getActionCutinFaceData();
        return !!(data && data.faceName);
    };

    var _checkActionCutinValid = IRINA.checkActionCutinValid;
    IRINA.checkActionCutinValid = function (battler) {
        if (!DTAC.enabled()) return false;
        if (!_checkActionCutinValid.call(this, battler)) return false;
        if (battler instanceof Game_Battler) return DTAC.hasCutinImage(battler);
        return true;
    };

    //=========================================================================
    // Sorteio antecipado de acerto/esquiva/critico
    //=========================================================================
    // Mesma ordem do Game_Action.apply (e do SRPG_AoEAnimation).
    DTAC.rollAction = function (action, targets) {
        if (action._dtCutinRolls) return action._dtCutinRolls;
        var rolls = [];
        var item = action.item();
        if (item && item.damage && item.damage.type > 0) {
            targets.forEach(function (target) {
                if (!target || !action.testApply(target)) return;
                if (rolls.some(function (r) { return r.target === target; })) return;
                var roll = { target: target, used: false };
                roll.missed = Math.random() >= action.itemHit(target);
                roll.evaded = !roll.missed && Math.random() < action.itemEva(target);
                roll.critical = !roll.missed && !roll.evaded &&
                    Math.random() < action.itemCri(target);
                rolls.push(roll);
            });
        }
        action._dtCutinRolls = rolls;
        DTAC.lastRolls = rolls;
        return rolls;
    };

    function takeRoll(action, target) {
        var rolls = action._dtCutinRolls;
        if (!rolls) return null;
        for (var i = 0; i < rolls.length; i++) {
            if (rolls[i].target === target && !rolls[i].used) {
                rolls[i].used = true;
                return rolls[i];
            }
        }
        return null;
    }

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        var roll = takeRoll(this, target);
        if (!roll) return _Game_Action_apply.call(this, target);
        var previous = this._dtForcedRoll;
        this._dtForcedRoll = roll;
        try {
            return _Game_Action_apply.call(this, target);
        } finally {
            this._dtForcedRoll = previous;
        }
    };

    // Math.random() fica em [0, 1): chance 1 sempre passa, 0 nunca.
    function forcedRoll(action, target) {
        var roll = action._dtForcedRoll;
        return roll && roll.target === target ? roll : null;
    }

    var _Game_Action_itemHit = Game_Action.prototype.itemHit;
    Game_Action.prototype.itemHit = function (target) {
        var roll = forcedRoll(this, target);
        if (roll) return roll.missed ? 0 : 1;
        return _Game_Action_itemHit.call(this, target);
    };

    var _Game_Action_itemEva = Game_Action.prototype.itemEva;
    Game_Action.prototype.itemEva = function (target) {
        var roll = forcedRoll(this, target);
        if (roll) return roll.evaded ? 1 : 0;
        return _Game_Action_itemEva.call(this, target);
    };

    var _Game_Action_itemCri = Game_Action.prototype.itemCri;
    Game_Action.prototype.itemCri = function (target) {
        var roll = forcedRoll(this, target);
        if (roll) return roll.critical ? 1 : 0;
        return _Game_Action_itemCri.call(this, target);
    };

    // Substitui a regra do Irina (todas as habilidades/certeiras etc.).
    Window_BattleLog.prototype.checkActionCutinAvailable = function (action) {
        if (!DTAC.enabled() || !action || !action.item()) return false;
        if (action.isHideAnimation && action.isHideAnimation()) return false;
        if (/<No Action Cutin>/i.test(action.item().note || '')) return false;
        var rolls = DTAC.rollAction(action, BattleManager._targets || []);
        return rolls.some(function (r) { return r.critical; });
    };

    //=========================================================================
    // Batalha no mapa: a fila do SRPG_core nao passa pelo "perform start".
    // O cutin entra antes da fase 'start' e a fila espera ele acabar.
    //=========================================================================
    DTAC.isCutinPlaying = function (scene) {
        var container = scene && scene._actionCutinContainer;
        return !!(container && container.children.length > 0);
    };

    DTAC.startMapCutin = function (scene, data) {
        var action = data.action;
        var user = data.user;
        var target = data.target;
        if (!action || !action.item() || !user || !target) return false;
        // A mesma acao pode voltar numa batalha seguinte: sorteio sempre novo.
        action._dtCutinRolls = null;
        if (!DTAC.enabled()) return false;
        if (action.isHideAnimation && action.isHideAnimation()) return false;
        if (/<No Action Cutin>/i.test(action.item().note || '')) return false;
        // Mesmo cancelamento da fase 'start' do SRPG_core.
        if (!user.canMove() || !user.isAlive() || !target.isAlive()) return false;
        if (!user.canUse(action.item()) && !action._forcing) return false;
        var rolls = DTAC.rollAction(action, [target]);
        if (!rolls.some(function (r) { return r.critical; })) return false;
        DTAC.withItem(action.item(), function () {
            $actionCutin(user, $actionCutinSettings(action.item()));
        });
        return DTAC.isCutinPlaying(scene);
    };

    // $actionCutin nao recebe a habilidade; o visual DigiTati mostra o nome.
    DTAC.withItem = function (item, fn) {
        var previous = DTAC._cutinItem;
        DTAC._cutinItem = item;
        try {
            fn();
        } finally {
            DTAC._cutinItem = previous;
        }
    };

    var _Window_BattleLog_performActionCutin = Window_BattleLog.prototype.performActionCutin;
    Window_BattleLog.prototype.performActionCutin = function (subject, action) {
        var self = this;
        var args = arguments;
        DTAC.withItem(action && action.item(), function () {
            _Window_BattleLog_performActionCutin.apply(self, args);
        });
    };

    if (Scene_Map.prototype.srpgInvokeMapSkill) {
        var _Scene_Map_srpgInvokeMapSkill = Scene_Map.prototype.srpgInvokeMapSkill;
        Scene_Map.prototype.srpgInvokeMapSkill = function (data) {
            if (data && data.phase === 'start' && !data._dtCutinChecked) {
                data._dtCutinChecked = true;
                if (DTAC.startMapCutin(this, data)) {
                    this._srpgSkillList.unshift(data);
                    return;
                }
            }
            return _Scene_Map_srpgInvokeMapSkill.apply(this, arguments);
        };

        var _Scene_Map_waitingForSkill = Scene_Map.prototype.waitingForSkill;
        Scene_Map.prototype.waitingForSkill = function () {
            if (DTAC.isCutinPlaying(this)) return true;
            return _Scene_Map_waitingForSkill.apply(this, arguments);
        };
    }

    //=========================================================================
    // Rosto do inimigo pelas notas <faceName>/<faceIndex> do SRPG
    //=========================================================================
    var IRINA_FACE_TAG = /<Action Cutin (Picture|Face|SV|Battler):/i;

    var _getActionCutinFaceData = Game_Battler.prototype.getActionCutinFaceData;
    Game_Battler.prototype.getActionCutinFaceData = function () {
        var data = _getActionCutinFaceData.call(this);
        if (this._actionCutinFaceData !== undefined || !this.isEnemy()) return data;
        var enemy = this.enemy();
        if (!enemy || IRINA_FACE_TAG.test(enemy.note || '')) return data;
        if (enemy.meta.faceName) {
            data.faceName = String(enemy.meta.faceName).trim();
            data.faceMode = 'face';
            data.faceIndex = Number(enemy.meta.faceIndex) || 0;
        }
        return data;
    };

    //=========================================================================
    // Visual DigiTati
    //=========================================================================
    var _style = String(params['Style'] || 'DigiTati').trim().toLowerCase();

    var BAND_H = 196;
    var FACE_W = 236;
    var FACE_CX = 168;
    var TEXT_GAP = 312;
    var CLOSE_FRAMES = 14;

    function clamp01(v) {
        return Math.max(0, Math.min(1, v));
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function easeOutBack(t) {
        var c = 1.6;
        return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
    }

    // Lado da unidade no SRPG (um ator pode estar do lado inimigo).
    function isOpponent(battler) {
        if ($gameSystem.isSRPGMode && $gameSystem.isSRPGMode() && battler.event) {
            var event = battler.event();
            var unit = event && $gameSystem.EventToUnit(event.eventId());
            if (unit) return unit[0] === 'enemy';
        }
        return battler.isEnemy();
    }

    function themeOf(battler, opponent) {
        var UI = window.DTUI;
        if (opponent) return UI.makeTheme(UI.POWER);
        return UI.themeFor(battler) || UI.baseTheme;
    }

    // Recorte da imagem do rosto conforme o tipo (mesmos tipos do Irina).
    function faceSourceRect(data, bitmap) {
        if (data.faceMode === 'face') {
            var fw = Window_Base._faceWidth;
            var fh = Window_Base._faceHeight;
            return [data.faceIndex % 4 * fw, Math.floor(data.faceIndex / 4) * fh, fw, fh];
        }
        if (data.faceMode === 'svbattler') {
            var sw = bitmap.width / 9;
            var sh = bitmap.height / 6;
            return [data.faceIndex % 9 * sw, Math.floor(data.faceIndex / 9) * sh, sw, sh];
        }
        return [0, 0, bitmap.width, bitmap.height];
    }

    function loadFaceBitmap(data) {
        switch (data.faceMode) {
        case 'picture':
            return ImageManager.loadPicture(data.faceName);
        case 'svbattler':
            return ImageManager.loadSvActor(data.faceName);
        case 'battler':
            return $gameSystem.isSideView() ? ImageManager.loadSvEnemy(data.faceName, data.faceHue) :
                ImageManager.loadEnemy(data.faceName, data.faceHue);
        default:
            return ImageManager.loadFace(data.faceName);
        }
    }

    DTAC.useDigiTati = function () {
        return _style !== 'irina' && !!(window.DTUI && window.DTUI.makeTheme && window.DTUI.themeFor);
    };

    function Sprite_DTCritCutin() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTCritCutin.prototype = Object.create(Sprite.prototype);
    Sprite_DTCritCutin.prototype.constructor = Sprite_DTCritCutin;

    Sprite_DTCritCutin.prototype.initialize = function (battler, settings, item) {
        Sprite.prototype.initialize.call(this);
        this._dtBattler = battler;
        this._dtSettings = settings;
        this._dtItem = item || null;
        this._dtTime = 0;
        this._dtDuration = Math.max(40, Number(settings.duration) || 90);
        this._dtDir = isOpponent(battler) ? -1 : 1;
        this._dtTheme = themeOf(battler, this._dtDir < 0);
        this._dtOwnBitmaps = [];
        this._dtFaceData = battler.getActionCutinFaceData();
        this._dtFaceSource = loadFaceBitmap(this._dtFaceData);
        this._dtFaceDrawn = false;
        this._dtW = Graphics.boxWidth;
        this._dtFaceX = this._dtDir > 0 ? FACE_CX : this._dtW - FACE_CX;
        this.createDtShade();
        this._dtLayer = new Sprite();
        this._dtLayer.y = Math.round(Graphics.boxHeight / 2);
        this.addChild(this._dtLayer);
        this.createDtBand();
        this.createDtStreaks();
        this.createDtFace();
        this.createDtText();
        this.createDtCritText();
        this.createDtFlash();
        this.playDtEffects();
        this.updateDtAnimation();
    };

    Sprite_DTCritCutin.prototype.dtBitmap = function (w, h) {
        var bitmap = new Bitmap(w, h);
        this._dtOwnBitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTCritCutin.prototype.dtRgba = function (alpha) {
        return 'rgba(' + this._dtTheme.rgb + ', ' + alpha + ')';
    };

    Sprite_DTCritCutin.prototype.createDtShade = function () {
        this._dtShade = new Sprite(this.dtBitmap(this._dtW, Graphics.boxHeight));
        this._dtShade.bitmap.fillAll('#000000');
        this._dtShade.opacity = 0;
        this.addChild(this._dtShade);
    };

    Sprite_DTCritCutin.prototype.createDtBand = function () {
        var w = this._dtW;
        var h = BAND_H;
        var dir = this._dtDir;
        var bitmap = this.dtBitmap(w, h);
        var ctx = bitmap._context;
        var dark = 'rgba(6, 12, 28, 0.95)';
        var x;
        var y;
        ctx.save();
        // Fundo escuro com a cor do personagem por cima no lado do rosto.
        ctx.fillStyle = dark;
        ctx.fillRect(0, 0, w, h);
        var base = ctx.createLinearGradient(0, 0, w, 0);
        base.addColorStop(dir > 0 ? 0 : 1, this.dtRgba(0.38));
        base.addColorStop(dir > 0 ? 0.45 : 0.55, this.dtRgba(0));
        base.addColorStop(dir > 0 ? 1 : 0, this.dtRgba(0));
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        var glow = ctx.createRadialGradient(this._dtFaceX, h / 2, 10, this._dtFaceX, h / 2, 210);
        glow.addColorStop(0, this.dtRgba(0.5));
        glow.addColorStop(1, this.dtRgba(0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        // Faixas diagonais e grade de pontos.
        ctx.strokeStyle = this.dtRgba(0.07);
        ctx.lineWidth = 12;
        for (x = -h; x < w + h; x += 38) {
            ctx.beginPath();
            ctx.moveTo(x, h);
            ctx.lineTo(x + h * 0.7 * dir, 0);
            ctx.stroke();
        }
        ctx.fillStyle = this.dtRgba(0.09);
        for (y = 10; y < h; y += 12) {
            for (x = (y / 12) % 2 ? 6 : 12; x < w; x += 12) ctx.fillRect(x, y, 2, 2);
        }
        // Linhas de varredura.
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        for (y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
        // Bordas com brilho.
        ctx.fillStyle = this.dtRgba(0.22);
        ctx.fillRect(0, 3, w, 5);
        ctx.fillRect(0, h - 8, w, 5);
        ctx.fillStyle = this._dtTheme.color;
        ctx.fillRect(0, 0, w, 3);
        ctx.fillRect(0, h - 3, w, 3);
        ctx.restore();
        // Cantoneiras em volta do rosto.
        var fx = this._dtFaceX - FACE_W / 2 + 18;
        var fw = FACE_W - 36;
        var len = 18;
        var t = 2;
        var color = this._dtTheme.color;
        [[fx, 14], [fx + fw - len, 14]].forEach(function (p) {
            bitmap.fillRect(p[0], p[1], len, t, color);
        });
        [[fx, h - 14 - t], [fx + fw - len, h - 14 - t]].forEach(function (p) {
            bitmap.fillRect(p[0], p[1], len, t, color);
        });
        [[fx, 14], [fx + fw - t, 14], [fx, h - 14 - len], [fx + fw - t, h - 14 - len]].forEach(function (p) {
            bitmap.fillRect(p[0], p[1], t, len, color);
        });
        this._dtBand = new Sprite(bitmap);
        this._dtBand.y = -h / 2;
        this._dtLayer.addChild(this._dtBand);
    };

    Sprite_DTCritCutin.prototype.createDtStreaks = function () {
        var w = this._dtW;
        var h = BAND_H;
        var bitmap = this.dtBitmap(w, h);
        var ctx = bitmap._context;
        var seed = 7;
        function rand() {
            seed = (seed * 9301 + 49297) % 233280;
            return seed / 233280;
        }
        // Linhas no tom claro do personagem (light e um hex #rrggbb).
        var n = parseInt(String(this._dtTheme.light || '#ffffff').replace('#', ''), 16) || 0xffffff;
        var light = (n >> 16 & 255) + ', ' + (n >> 8 & 255) + ', ' + (n & 255);
        ctx.save();
        for (var i = 0; i < 46; i++) {
            var len = 50 + rand() * 230;
            var x = rand() * (w - len);
            var y = 10 + rand() * (h - 20);
            var thick = rand() < 0.75 ? 1 : 2;
            var alpha = 0.2 + rand() * 0.5;
            var grad = ctx.createLinearGradient(x, 0, x + len, 0);
            grad.addColorStop(this._dtDir > 0 ? 1 : 0, 'rgba(' + light + ', ' + alpha + ')');
            grad.addColorStop(this._dtDir > 0 ? 0 : 1, 'rgba(' + light + ', 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(x, y, len, thick);
        }
        ctx.restore();
        bitmap._setDirty();
        this._dtStreaks = new TilingSprite(bitmap);
        this._dtStreaks.move(0, -h / 2, w, h);
        this._dtStreaks.blendMode = Graphics.BLEND_ADD;
        this._dtLayer.addChild(this._dtStreaks);
    };

    Sprite_DTCritCutin.prototype.createDtFace = function () {
        this._dtFace = new Sprite(this.dtBitmap(FACE_W, BAND_H));
        this._dtFace.anchor.x = 0.5;
        this._dtFace.anchor.y = 0.5;
        this._dtFace.opacity = 0;
        this._dtLayer.addChild(this._dtFace);
        this.tryDrawDtFace();
    };

    Sprite_DTCritCutin.prototype.tryDrawDtFace = function () {
        var source = this._dtFaceSource;
        if (this._dtFaceDrawn || !source || !source.isReady()) return;
        this._dtFaceDrawn = true;
        if (source.width <= 0) return;
        var bitmap = this._dtFace.bitmap;
        var rect = faceSourceRect(this._dtFaceData, source);
        var scale = FACE_W / rect[2];
        var dh = rect[3] * scale;
        // Rosto maior que a faixa: corta mais embaixo que em cima (olhos).
        var dy = dh > BAND_H ? -(dh - BAND_H) * 0.3 : (BAND_H - dh) / 2;
        bitmap.blt(source, rect[0], rect[1], rect[2], rect[3], 0, Math.round(dy), FACE_W, Math.round(dh));
        var ctx = bitmap._context;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        var fade = ctx.createLinearGradient(0, 0, FACE_W, 0);
        fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
        fade.addColorStop(0.18, 'rgba(0, 0, 0, 1)');
        fade.addColorStop(0.82, 'rgba(0, 0, 0, 1)');
        fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, FACE_W, BAND_H);
        ctx.restore();
        bitmap._setDirty();
    };

    Sprite_DTCritCutin.prototype.textArea = function () {
        var x = this._dtDir > 0 ? TEXT_GAP : 40;
        return { x: x, width: this._dtW - TEXT_GAP - 40, align: this._dtDir > 0 ? 'left' : 'right' };
    };

    Sprite_DTCritCutin.prototype.createDtText = function () {
        var area = this.textArea();
        var bitmap = this.dtBitmap(this._dtW, BAND_H);
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.6)';
        bitmap.outlineWidth = 4;
        bitmap.fontSize = 26;
        bitmap.textColor = '#ffffff';
        bitmap.drawText(this._dtBattler.name(), area.x, 22, area.width, 32, area.align);
        // Traco na cor do personagem sob o nome.
        var lineW = 220;
        var lineX = this._dtDir > 0 ? area.x : area.x + area.width - lineW;
        bitmap.gradientFillRect(lineX, 58, lineW, 2,
            this._dtDir > 0 ? this._dtTheme.color : this.dtRgba(0),
            this._dtDir > 0 ? this.dtRgba(0) : this._dtTheme.color);
        var item = this._dtItem;
        if (item && item.name) {
            bitmap.fontSize = 20;
            bitmap.textColor = window.DTUI.MUTED;
            var size = 24;
            var textW = bitmap.measureTextWidth(item.name);
            var iconX = this._dtDir > 0 ? area.x : area.x + area.width - textW - size - 8;
            var y = 146;
            if (item.iconIndex) window.DTUI.drawIconScaled(bitmap, item.iconIndex, iconX, y + 2, size);
            var textX = item.iconIndex ? iconX + size + 8 : iconX;
            bitmap.drawText(item.name, textX, y, textW + 4, 28, 'left');
        }
        this._dtText = new Sprite(bitmap);
        this._dtText.y = -BAND_H / 2;
        this._dtText.opacity = 0;
        this._dtLayer.addChild(this._dtText);
    };

    Sprite_DTCritCutin.prototype.createDtCritText = function () {
        var text = 'CRÍTICO!';
        var w = 380;
        var h = 92;
        var bitmap = this.dtBitmap(w, h);
        var ctx = bitmap._context;
        ctx.save();
        ctx.font = 'italic bold 66px ' + bitmap.fontFace;
        ctx.textBaseline = 'alphabetic';
        var tw = ctx.measureText(text).width;
        var x = this._dtDir > 0 ? 8 : w - 8 - tw;
        var y = 70;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 9;
        ctx.strokeStyle = 'rgba(8, 16, 34, 0.95)';
        ctx.strokeText(text, x, y);
        var fill = ctx.createLinearGradient(0, 18, 0, y);
        fill.addColorStop(0, '#fff3c4');
        fill.addColorStop(0.45, window.DTUI.GOLD_TEXT);
        fill.addColorStop(1, window.DTUI.GOLD);
        ctx.fillStyle = fill;
        ctx.fillText(text, x, y);
        ctx.restore();
        bitmap._setDirty();
        var area = this.textArea();
        this._dtCrit = new Sprite(bitmap);
        this._dtCrit.anchor.x = this._dtDir > 0 ? 0 : 1;
        this._dtCrit.anchor.y = 0.5;
        this._dtCrit.x = this._dtDir > 0 ? area.x - 8 : area.x + area.width + 8;
        this._dtCrit.y = 6;
        this._dtCrit.opacity = 0;
        this._dtLayer.addChild(this._dtCrit);
    };

    Sprite_DTCritCutin.prototype.createDtFlash = function () {
        this._dtFlash = new Sprite(this.dtBitmap(this._dtW, BAND_H));
        this._dtFlash.bitmap.fillAll('#ffffff');
        this._dtFlash.y = -BAND_H / 2;
        this._dtFlash.blendMode = Graphics.BLEND_ADD;
        this._dtFlash.opacity = 0;
        this._dtLayer.addChild(this._dtFlash);
    };

    Sprite_DTCritCutin.prototype.playDtEffects = function () {
        var s = this._dtSettings;
        if (s.shake) $gameScreen.startShake(s.shakePower, s.shakeSpeed, s.shakeDuration);
        if (s.sound && s.soundName) {
            AudioManager.playSe({ name: s.soundName, volume: s.soundVolume, pitch: s.soundPitch, pan: s.soundPan });
        }
    };

    Sprite_DTCritCutin.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this.tryDrawDtFace();
        this._dtTime++;
        this.updateDtAnimation();
        if (this._dtTime >= this._dtDuration) this.finishDt();
    };

    Sprite_DTCritCutin.prototype.updateDtAnimation = function () {
        var t = this._dtTime;
        var dir = this._dtDir;
        var closeStart = this._dtDuration - CLOSE_FRAMES;
        var open = clamp01(t / 9);
        var close = t > closeStart ? clamp01((t - closeStart) / CLOSE_FRAMES) : 0;
        var shown = 1 - close * close;
        this._dtLayer.scale.y = Math.max(0.001, easeOutBack(open) * shown);
        this._dtShade.opacity = 100 * open * shown;
        this._dtStreaks.origin.x -= 26 * dir;
        var fp = easeOutCubic(clamp01((t - 3) / 14));
        this._dtFace.x = this._dtFaceX - dir * (1 - fp) * 180 + dir * t * 0.25;
        this._dtFace.opacity = 255 * fp * shown;
        var tp = easeOutCubic(clamp01((t - 7) / 12));
        this._dtText.x = dir * (1 - tp) * 120;
        this._dtText.opacity = 255 * tp * shown;
        var cp = easeOutCubic(clamp01((t - 9) / 9));
        var pop = 1 + (1 - cp) * 0.6;
        this._dtCrit.scale.x = this._dtCrit.scale.y = pop;
        this._dtCrit.opacity = 255 * cp * shown;
        this._dtFlash.opacity = t < 6 ? 0 : Math.max(0, 190 - (t - 6) * 20);
    };

    Sprite_DTCritCutin.prototype.finishDt = function () {
        if (this.parent) this.parent.removeChild(this);
        this._dtOwnBitmaps.forEach(function (bitmap) {
            if (bitmap._baseTexture) bitmap._baseTexture.destroy();
        });
        this._dtOwnBitmaps = [];
    };

    DTAC.Sprite_DTCritCutin = Sprite_DTCritCutin;

    var _actionCutin = window.$actionCutin;
    window.$actionCutin = function (battler, settings) {
        if (!DTAC.useDigiTati() || !(battler instanceof Game_Battler)) {
            return _actionCutin.apply(this, arguments);
        }
        if (!IRINA.checkActionCutinValid(battler)) return;
        var sprite = new Sprite_DTCritCutin(battler, settings || $actionCutinSettings(), DTAC._cutinItem);
        SceneManager._scene._actionCutinContainer.addChild(sprite);
    };

    //=========================================================================
    // Correcoes do Irina_ActionCutins
    //=========================================================================
    var _updateSettingsToItem = IRINA.updateSettingsToItem;
    IRINA.updateSettingsToItem = function (item, settings) {
        _updateSettingsToItem.call(this, item, settings);
        var match = item && item.note && item.note.match(/<Action Cutin Flash Color:\s*([^>]*)>/i);
        if (match) {
            var color = match[1].split(',').map(function (n) { return Number(n) || 0; });
            while (color.length < 4) color.push(color.length < 3 ? 0 : 170);
            settings.flashColor = color.slice(0, 4);
        }
    };

    var _setForcedSettings = TilingSprite_ActionCutin.prototype.setForcedSettings;
    TilingSprite_ActionCutin.prototype.setForcedSettings = function () {
        var antiAlias = this._antiAlias;
        _setForcedSettings.call(this);
        if (this._settings.forcedAntiAlias === 0) this._antiAlias = antiAlias;
    };

    Scene_Battle.prototype.createFailSafeActionCutinContainer = function () {
        if (this._actionCutinContainer) return;
        var index = this.children.indexOf(this._windowLayer);
        if (IRINA.aboveOrBelowWindowLayer) index += 1;
        this._actionCutinContainer = new Sprite();
        this.addChildAt(this._actionCutinContainer, index);
    };

    function expr(value) {
        return new Function('return (' + value + ');').call(BattleManager);
    }

    var BLEND_MODES = ['NORMAL', 'ADDITIVE', 'MULTIPLY', 'SCREEN'];
    var NUMBER_ARGS = [
        [/^BORDER THICKNESS\s+(.+)$/i, 'borderThickness'],
        [/^SCREEN X\s+(.+)$/i, 'x'],
        [/^SCREEN Y\s+(.+)$/i, 'y'],
        [/^WIDTH\s+(.+)$/i, 'width'],
        [/^HEIGHT\s+(.+)$/i, 'height'],
        [/^SPEED X\s+(.+)$/i, 'speedX'],
        [/^SPEED Y\s+(.+)$/i, 'speedY'],
        [/^SHIFT X\s+(.+)$/i, 'shiftDistanceX'],
        [/^SHIFT Y\s+(.+)$/i, 'shiftDistanceY'],
        [/^SHIFT FRAMES\s+(.+)$/i, 'shiftFrames'],
        [/^DURATION\s+(.+)$/i, 'duration'],
        [/^OPACITY SPEED\s+(.+)$/i, 'opacitySpeed'],
        [/^FORCED SCALE\s+(.+)$/i, 'forcedScale']
    ];

    BattleManager.actionActionCutin = function (string, actionArgs) {
        var battlers = this.makeActionTargets(string);
        var settings = $actionCutinSettings();
        var template = 'DEFAULT';
        actionArgs.forEach(function (rawArg) {
            var arg = String(rawArg).trim();
            var m;
            for (var i = 0; i < NUMBER_ARGS.length; i++) {
                m = arg.match(NUMBER_ARGS[i][0]);
                if (m) {
                    settings[NUMBER_ARGS[i][1]] = expr(m[1]);
                    return;
                }
            }
            if ((m = arg.match(/^TEMPLATE\s+(.+)$/i))) {
                template = m[1].trim().toUpperCase();
            } else if ((m = arg.match(/^IMG\s+(.+)$/i))) {
                settings.backgroundImg = m[1].trim();
            } else if ((m = arg.match(/^HUE\s+(.+)$/i))) {
                settings.backgroundHue = (Number(m[1]) || 0).clamp(0, 360);
            } else if ((m = arg.match(/^BLENDMODE\s+(.+)$/i))) {
                var mode = BLEND_MODES.indexOf(m[1].trim().toUpperCase());
                if (mode >= 0) settings.blendMode = mode;
            } else if ((m = arg.match(/^BORDER COLOR\s+(.+)$/i))) {
                settings.borderColor = m[1].trim();
            } else if ((m = arg.match(/^(FLASH|SHAKE|SOUND)\s+(ON|OFF)$/i))) {
                settings[m[1].toLowerCase()] = m[2].toUpperCase() === 'ON';
            } else if ((m = arg.match(/^FORCED ANTIALIAS\s+(ON|OFF)$/i))) {
                settings.forcedAntiAlias = m[1].toUpperCase() === 'ON';
            } else if ((m = arg.match(/^FORCED OFFSET\s+(\S+)\s+(\S+)$/i))) {
                settings.forcedOffsetX = Number(m[1]) || 0;
                settings.forcedOffsetY = Number(m[2]) || 0;
            }
        });
        $actionCutinTemplate(battlers, settings, template);
        return false;
    };
})();
