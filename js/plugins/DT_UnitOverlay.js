//=============================================================================
// DT_UnitOverlay.js
//=============================================================================
/*:
 * @plugindesc v1.4 Popups de dano/cura, barras de HP e indicador de estados
 * sobre as unidades do mapa de batalha no Visual DigiTati. Requer DT_DTerminal e DT_MainMenu.
 * @author Walter
 *
 * @param Damage Font Size
 * @text Tamanho dos numeros de dano
 * @type number
 * @min 12
 * @default 28
 *
 * @param Option Name
 * @text Nome da opcao
 * @desc Nome da opcao que escolhe o estilo do indicador de estados na
 * unidade e do aviso de estado recebido. Vazio = sem opcao.
 * @default Visual dos estados
 *
 * @param Style Names
 * @text Nomes dos estilos
 * @desc Texto dos dois estilos na tela de Opcoes, separados por |.
 * @default DigiTati|Clássico
 *
 * @param Default State Style
 * @text Estilo padrao
 * @type select
 * @option DigiTati
 * @value 0
 * @option Classico
 * @value 1
 * @desc Estilo de quem ainda nao escolheu (e de todos, sem a opcao).
 * @default 0
 *
 * @param State Popup Duration
 * @text Duracao do aviso de estado
 * @type number
 * @min 30
 * @desc Tempo do selo com o nome do estado recebido ou removido. O popup e
 * atualizado 2 vezes por quadro: 150 fica cerca de 1,2 segundo na tela.
 * @default 150
 *
 * @param State Compact From
 * @text Selos so com icone a partir de
 * @type number
 * @min 2
 * @desc Com esta quantidade de estados no mesmo golpe, os selos mostram so o
 * icone, para nao cobrir o mapa.
 * @default 4
 *
 * @param State Cycle
 * @text Troca do indicador de estado
 * @type number
 * @min 15
 * @desc Quadros que cada estado fica no indicador sobre a unidade.
 * @default 60
 *
 * @help
 * ============================================================================
 * Sobre as unidades
 * ============================================================================
 *
 * So muda o visual; quem cria os popups continua sendo o Digimon_Popups, e
 * quem cria as barras e o SRPG_UnitMapInfo (as opcoes "HP Gauge" e
 * "HP Number" continuam valendo).
 *
 *   Numeros de dano  A folha TSR_Damage.png e desenhada na hora com a fonte
 *                    do jogo: dano branco, cura verde, MP roxo/ciano, e os
 *                    avisos (ERROU, ESQUIVOU, FRACO, RESISTE, IMUNE, SEM
 *                    EFEITO, CRITICO) em selos. O arquivo nao e usado.
 *   Textos           COUNTER!, buffs/debuffs e contadores de estado viram
 *                    selos (com seta desenhada e o icone do estado).
 *   Selos            Icones de estado, contadores, buffs e contra-ataque
 *                    ficam em fileiras centralizadas acima dos numeros de
 *                    dano (estados embaixo, buffs no meio, contra-ataque
 *                    em cima), sem se sobrepor. Selos que chegam enquanto
 *                    outros ainda estao na tela sobem acima deles.
 *   Estado recebido  Selo com o icone e o nome do estado (ciano); estado
 *                    removido fica apagado e riscado. Muitos estados no
 *                    mesmo golpe viram selos so com o icone.
 *   Estados na       Selo pequeno sobre a unidade, na posicao "State Icon Pos"
 *   unidade          do SRPG_UnitMapInfo, com o icone, os turnos restantes e
 *                    o contador do estado. Com mais de um estado ele troca
 *                    sozinho e os pontos mostram quantos sao. Estado novo
 *                    aparece na hora, com um pulo do selo.
 *   Estilo           A opcao "Visual dos estados" (secao Batalha das Opcoes)
 *                    escolhe entre os dois selos acima (DigiTati) e o estilo
 *                    Classico: o icone que gira sobre a unidade
 *                    (Sprite_StateIcon do SRPG_UnitMapInfo, com turnos do
 *                    YEP) e o icone solto do Digimon_Popups ao receber.
 *                    Troca na hora, inclusive no meio da batalha.
 *   Barra de HP      Barra arredondada com a cor do lado (ciano aliado,
 *                    vermelho inimigo; dourado/vermelho com HP baixo) e o
 *                    HP num selo embaixo. Unidades com <hideHpMp> mostram
 *                    ???, como na barra da unidade.
 *
 * Deve ficar abaixo do Digimon_Popups, SRPG_UnitMapInfo, DT_DTerminal e
 * DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.fillRoundRect) {
        console.error('DT_UnitOverlay: DT_DTerminal precisa estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_UnitOverlay');
    var _digitSize = Number(params['Damage Font Size'] || 28);
    var _statePopupDuration = Number(params['State Popup Duration'] || 150);
    var _stateCompactFrom = Number(params['State Compact From'] || 4);
    var _stateCycle = Number(params['State Cycle'] || 60);

    //=========================================================================
    // Opcao "Visual dos estados": DigiTati (0) ou Classico (1), como o
    // "Visual das cartas" do DT_CardGame. O simbolo e o mesmo da v1.3 (ja
    // esta na secao Batalha do DT_OptionsMenu).
    //=========================================================================

    var STYLE_DIGITATI = 0;
    var STYLE_CLASSIC = 1;
    var OPTION_SYMBOL = 'dtStateBadges';
    var _optionName = params['Option Name'] === undefined ?
        'Visual dos estados' : String(params['Option Name']).trim();
    var _styleNames = String(params['Style Names'] || 'DigiTati|Clássico').split('|');
    var _defaultStyle = Number(params['Default State Style']) === STYLE_CLASSIC ? STYLE_CLASSIC : STYLE_DIGITATI;

    ConfigManager[OPTION_SYMBOL] = _defaultStyle;

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[OPTION_SYMBOL] = this[OPTION_SYMBOL];
        return config;
    };

    // A v1.3 gravava true/false (liga/desliga): desligado vira Classico.
    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        var value = config[OPTION_SYMBOL];
        if (value === false) value = STYLE_CLASSIC;
        this[OPTION_SYMBOL] = value === STYLE_CLASSIC || value === STYLE_DIGITATI ? value : _defaultStyle;
    };

    function digiTatiStates() {
        var value = _optionName ? ConfigManager[OPTION_SYMBOL] : _defaultStyle;
        return value !== STYLE_CLASSIC;
    }

    if (_optionName) {
        var _Window_Options_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
        Window_Options.prototype.addGeneralOptions = function () {
            _Window_Options_addGeneralOptions.call(this);
            this.addCommand(_optionName, OPTION_SYMBOL);
        };

        var _Window_Options_statusText = Window_Options.prototype.statusText;
        Window_Options.prototype.statusText = function (index) {
            if (this.commandSymbol(index) === OPTION_SYMBOL) {
                var value = this.getConfigValue(OPTION_SYMBOL) === STYLE_CLASSIC ? STYLE_CLASSIC : STYLE_DIGITATI;
                return _styleNames[value] || (value === STYLE_CLASSIC ? 'Clássico' : 'DigiTati');
            }
            return _Window_Options_statusText.call(this, index);
        };

        ['processOk', 'cursorRight', 'cursorLeft'].forEach(function (method) {
            var base = Window_Options.prototype[method];
            Window_Options.prototype[method] = function () {
                if (this.commandSymbol(this.index()) === OPTION_SYMBOL) {
                    var value = this.getConfigValue(OPTION_SYMBOL) === STYLE_CLASSIC ? STYLE_DIGITATI : STYLE_CLASSIC;
                    this.changeValue(OPTION_SYMBOL, value);
                    return;
                }
                base.apply(this, arguments);
            };
        });
    }

    var PANEL_BG = 'rgba(8, 16, 34, 0.92)';
    var OUTLINE = 'rgba(8, 16, 34, 0.95)';
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var PURPLE = '#c49bff';

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Seta para cima/baixo desenhada (a fonte do jogo pode nao ter o
    // caractere).
    function drawTriangle(bitmap, cx, cy, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy + 3 * dir);
        ctx.lineTo(cx + 5, cy + 3 * dir);
        ctx.lineTo(cx, cy - 4 * dir);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function hidesHp(battler) {
        return !!(battler && battler.srpgHideHpMp && battler.srpgHideHpMp());
    }

    //=========================================================================
    // Folha de dano (no lugar de img/system/TSR_Damage.png) — mesma grade
    // do Digimon_Popups, entao o posicionamento e a animacao nao mudam
    //=========================================================================

    var Popups = window.DigimonPopups || null;
    var CELL_W = 24;
    var CELL_H = 32;
    var DIGIT_ROWS = [
        { row: 0, color: '#ffffff' },   // dano de HP
        { row: 1, color: GOOD },        // cura de HP
        { row: 2, color: PURPLE },      // dano de MP
        { row: 3, color: UI.ACCENT },   // cura de MP
        { row: 5, color: UI.GOLD_TEXT } // linha extra da folha original
    ];
    var LABELS = {
        miss: { text: 'ERROU', color: UI.MUTED },
        evade: { text: 'ESQUIVOU', color: UI.ACCENT },
        resist: { text: 'RESISTE', color: UI.MUTED },
        weak: { text: 'FRACO', color: UI.GOLD },
        immune: { text: 'IMUNE', color: UI.ACCENT },
        state_immune: { text: 'SEM EFEITO', color: UI.MUTED },
        critical: { text: 'CRÍTICO!', color: UI.POWER }
    };
    var _sheet = null;

    function damageSheet() {
        if (_sheet) return _sheet;
        var cols = Popups ? Popups.SheetCols : 15;
        var rows = Popups ? Popups.SheetRows : 8;
        var b = new Bitmap(cols * CELL_W, rows * CELL_H);
        // Cada digito na propria celula (o contorno nao invade a vizinha).
        var cell = new Bitmap(CELL_W, CELL_H);
        cell.outlineColor = OUTLINE;
        cell.outlineWidth = 6;
        cell.fontSize = _digitSize;
        DIGIT_ROWS.forEach(function (style) {
            if (style.row >= rows) return;
            cell.textColor = style.color;
            for (var d = 0; d < 10; d++) {
                cell.clear();
                cell.drawText(String(d), 0, 0, CELL_W, CELL_H, 'center');
                b.blt(cell, 0, 0, CELL_W, CELL_H, d * CELL_W, style.row * CELL_H);
            }
        });
        var effects = Popups ? Popups.Effects : {};
        Object.keys(LABELS).forEach(function (key) {
            var info = effects[key];
            if (!info) return;
            var label = LABELS[key];
            var spanW = info.wid * CELL_W;
            var x = info.col * CELL_W;
            var y = info.row * CELL_H;
            b.outlineWidth = 0;
            fitFont(b, label.text, spanW - 20, 16, 10);
            var w = Math.min(spanW - 2, Math.ceil(b.measureTextWidth(label.text)) + 22);
            var px = x + Math.floor((spanW - w) / 2);
            var h = 24;
            var py = y + Math.floor((CELL_H - h) / 2);
            UI.fillRoundRect(b, px, py, w, h, h / 2, PANEL_BG, label.color, 2);
            b.textColor = label.color === UI.MUTED ? '#e6eef7' : label.color;
            b.drawText(label.text, px, py, w, h, 'center');
        });
        _sheet = b;
        return b;
    }

    var _ImageManager_loadSystem = ImageManager.loadSystem;
    ImageManager.loadSystem = function (filename) {
        if (filename === 'TSR_Damage') return damageSheet();
        return _ImageManager_loadSystem.apply(this, arguments);
    };

    //=========================================================================
    // Popups de texto (COUNTER!, buff/debuff, contadores de estado)
    //=========================================================================

    // Rotulos curtos como na barra da unidade (o parametro 4 e Movimento).
    var PARAM_NAMES = ['HP', 'MP', 'ATK', 'DEF', 'MOV', 'DEF M', 'AGI', 'SORTE'];

    function pillBitmap(text, color, arrow, iconIndex) {
        var measure = new Bitmap(1, 1);
        measure.fontSize = 14;
        var textW = Math.ceil(measure.measureTextWidth(text));
        var h = 24;
        var w = textW + 18 + (arrow ? 14 : 0) + (iconIndex ? 22 : 0);
        var b = new Bitmap(w, h);
        UI.fillRoundRect(b, 1, 1, w - 2, h - 2, (h - 2) / 2, PANEL_BG, color, 2);
        var x = 9;
        if (iconIndex) {
            UI.drawIconScaled(b, iconIndex, x - 2, 3, 18);
            x += 20;
        }
        b.fontSize = 14;
        b.textColor = color;
        b.outlineWidth = 0;
        b.drawText(text, x, 0, textW + 2, h);
        if (arrow) drawTriangle(b, x + textW + 9, h / 2, arrow, color);
        return b;
    }

    // Nome do estado sem codigos, sem espacos sobrando e dentro da largura.
    function stateLabel(bitmap, state, maxWidth) {
        var text = String(state.name || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
        fitFont(bitmap, text, maxWidth, 14, 11);
        if (bitmap.measureTextWidth(text) <= maxWidth) return text;
        while (text.length > 1 && bitmap.measureTextWidth(text + '...') > maxWidth) {
            text = text.slice(0, -1);
        }
        return text.trim() + '...';
    }

    // Selo do estado recebido/removido; compact = so o icone.
    function statePillBitmap(state, removed, compact) {
        var color = removed ? UI.MUTED : UI.ACCENT;
        var h = 26;
        var measure = new Bitmap(1, 1);
        var text = compact ? '' : stateLabel(measure, state, 112);
        var textW = text ? Math.ceil(measure.measureTextWidth(text)) : 0;
        var w = compact ? h + 2 : textW + 42;
        var b = new Bitmap(w, h);
        UI.fillRoundRect(b, 1, 1, w - 2, h - 2, (h - 2) / 2, PANEL_BG, color, 2);
        b.paintOpacity = removed ? 110 : 255;
        UI.drawIconScaled(b, state.iconIndex, compact ? 5 : 8, 4, 18);
        b.paintOpacity = 255;
        if (text) {
            b.fontSize = measure.fontSize;
            b.outlineWidth = 0;
            b.textColor = removed ? UI.MUTED : '#ffffff';
            b.drawText(text, 30, 0, textW + 2, h);
        }
        if (removed) {
            b.fillRect(compact ? 6 : 28, Math.floor(h / 2), compact ? w - 12 : textW + 5, 2, color);
        }
        return b;
    }

    var PopupClass = Popups && Popups.Sprite_Popup;
    if (PopupClass) {
        var SP = PopupClass.prototype;
        var _applySetup = SP._applySetup;

        // A posicao dos selos e decidida depois, em dtLayoutBadges.
        SP._applySetup = function (desc) {
            this._dtType = desc.type;
            switch (desc.type) {
            case 'counter':
                this.dtCreatePill(pillBitmap('CONTRA-ATAQUE!', UI.GOLD), 0);
                return;
            case 'buff':
            case 'debuff':
                this.dtCreatePill(pillBitmap(PARAM_NAMES[desc.paramId] || '?',
                    desc.type === 'buff' ? GOOD : BAD, desc.type === 'buff' ? 1 : -1), 0);
                return;
            case 'state_added':
            case 'state_removed':
                var changed = $dataStates[desc.stateId];
                if (!digiTatiStates()) break; // Classico: icone do Digimon_Popups
                if (!changed || !changed.iconIndex) return;
                this.dtCreatePill(statePillBitmap(changed, desc.type === 'state_removed', desc.dtCompact), -1);
                this._duration = Math.max(this._duration, _statePopupDuration);
                return;
            case 'state_counter_add':
            case 'state_counter_remove':
                var state = $dataStates[desc.stateId];
                if (!state || !state.iconIndex) return;
                var up = desc.value > 0;
                this.dtCreatePill(pillBitmap((up ? '+' : '') + desc.value, up ? GOOD : BAD, 0, state.iconIndex), -1);
                return;
            }
            _applySetup.call(this, desc);
        };

        SP.dtCreatePill = function (bitmap, dy) {
            var sp = this._createChild(bitmap);
            sp.noFlash = true;
            sp.dy = dy;
        };

        //=====================================================================
        // Selos em fileiras acima da unidade. O Digimon_Popups espalha os
        // icones a cada 24 px (o icone tem 32) e poe os contadores todos no
        // mesmo ponto; aqui cada lote e arrumado em fileiras centralizadas,
        // acima do que ainda esta na tela.
        //=====================================================================

        // Fileira de cada tipo: 0 fica mais perto da unidade.
        var BADGE_GROUP = {
            state_added: 0,
            state_removed: 0,
            state_counter_add: 0,
            state_counter_remove: 0,
            buff: 1,
            debuff: 1,
            counter: 2
        };
        var BADGE_BOTTOM = -(CELL_H + 2); // logo acima dos numeros de dano
        var BADGE_GAP_X = 4;
        var BADGE_GAP_Y = 2;
        var BADGE_ROW_W = 150;

        // Topo do popup ja parado (os filhos animados param em y = 0).
        var restTop = function (popup) {
            var top = 0;
            popup.children.forEach(function (sp) {
                top = Math.min(top, (sp.noAnim ? sp.y : 0) - sp.height);
            });
            return popup.y + top;
        };

        // Centraliza os filhos no x do popup e devolve o tamanho do selo.
        var measureBadge = function (popup) {
            var left = Infinity;
            var right = -Infinity;
            var h = 0;
            popup.children.forEach(function (sp) {
                var l = sp.x - sp.width * sp.anchor.x;
                left = Math.min(left, l);
                right = Math.max(right, l + sp.width);
                h = Math.max(h, sp.height);
            });
            var shift = Math.round(-(left + right) / 2);
            popup.children.forEach(function (sp) {
                sp.x += shift;
                sp.dy = -1; // o lote inteiro pula junto
            });
            return { popup: popup, w: right - left, h: h };
        };

        Sprite_Character.prototype.dtLayoutBadges = function (start) {
            var groups = [[], [], []];
            var top = this.y + BADGE_BOTTOM + BADGE_GAP_Y;
            this._damages.forEach(function (popup, i) {
                if (!popup.isPlaying()) return;
                var group = BADGE_GROUP[popup._dtType];
                if (i >= start && group !== undefined) {
                    if (popup.children.length) groups[group].push(measureBadge(popup));
                } else {
                    top = Math.min(top, restTop(popup));
                }
            });
            var bottom = top - BADGE_GAP_Y;
            groups.forEach(function (list) {
                var rows = [];
                list.forEach(function (badge) {
                    var row = rows[rows.length - 1];
                    if (!row || row.w + BADGE_GAP_X + badge.w > BADGE_ROW_W) {
                        row = { badges: [], w: -BADGE_GAP_X, h: 0 };
                        rows.push(row);
                    }
                    row.badges.push(badge);
                    row.w += BADGE_GAP_X + badge.w;
                    row.h = Math.max(row.h, badge.h);
                });
                rows.forEach(function (row) {
                    var x = this.x - row.w / 2;
                    row.badges.forEach(function (badge) {
                        badge.popup.x = Math.round(x + badge.w / 2);
                        badge.popup.y = bottom;
                        x += badge.w + BADGE_GAP_X;
                    });
                    bottom -= row.h + BADGE_GAP_Y;
                }, this);
            }, this);
        };

        var _setupDamagePopup_MB = Sprite_Character.prototype.setupDamagePopup_MB;
        // Marca a fila antes de virar sprites: so aqui da para saber quantos
        // estados vieram no mesmo golpe.
        var markCompactStates = function (character) {
            var unit = $gameSystem.EventToUnit(character.eventId());
            var queue = unit && unit[1] && unit[1]._popupQueue;
            if (!queue) return;
            var list = queue.filter(function (desc) {
                return desc.type === 'state_added' || desc.type === 'state_removed';
            });
            if (list.length < _stateCompactFrom) return;
            list.forEach(function (desc) {
                desc.dtCompact = true;
            });
        };

        Sprite_Character.prototype.setupDamagePopup_MB = function () {
            var start = this._damages.length;
            markCompactStates(this._character);
            _setupDamagePopup_MB.call(this);
            if (this._damages.length > start) this.dtLayoutBadges(start);
        };
    }

    //=========================================================================
    // Barra e numero de HP (SRPG_UnitMapInfo) — as classes ficam na IIFE do
    // plugin; estilizadas quando o primeiro sprite e criado.
    //=========================================================================

    var GAUGE_W = 36;
    var GAUGE_H = 6;
    var NUMBER_W = 48;
    var NUMBER_H = 18;

    // Aliado na cor do personagem (DT_CharacterColors; sem grupo, ciano).
    function allyTheme(battler) {
        return UI.themeFor ? UI.themeFor(battler) : UI.baseTheme;
    }

    function gaugeColors(battler, rate) {
        if (rate > 0.66) {
            if (!battler.isActor()) return ['#c0304a', UI.POWER];
            var theme = allyTheme(battler);
            return [theme.deep, theme.color];
        }
        if (rate > 0.33) return ['#ff9d2a', UI.GOLD];
        return ['#a01828', '#ff5a5a'];
    }

    function drawUnitGauge() {
        if (!this.bitmap || this.bitmap.width !== GAUGE_W || this.bitmap.height !== GAUGE_H) {
            this.bitmap = new Bitmap(GAUGE_W, GAUGE_H);
        }
        var b = this.bitmap;
        b.clear();
        var battler = this._battler;
        if (!battler || this._hp === 0) return;
        var rate = hidesHp(battler) ? 1 : Math.max(0, Math.min(1, this._hp / Math.max(1, this._mhp)));
        var colors = gaugeColors(battler, rate);
        UI.fillRoundRect(b, 0, 0, GAUGE_W, GAUGE_H, 3, 'rgba(2, 6, 16, 0.88)', 'rgba(255, 255, 255, 0.30)', 1);
        var fw = Math.max(2, Math.round((GAUGE_W - 2) * rate));
        var fill = b._context.createLinearGradient(1, 0, 1 + fw, 0);
        fill.addColorStop(0, colors[0]);
        fill.addColorStop(1, colors[1]);
        UI.fillRoundRect(b, 1, 1, fw, GAUGE_H - 2, 2, fill, null);
        // Marcas a cada 1/6, como a barra segmentada antiga.
        for (var i = 1; i < 6; i++) {
            b.fillRect(1 + Math.round((GAUGE_W - 2) * i / 6), 1, 1, GAUGE_H - 2, 'rgba(2, 6, 16, 0.55)');
        }
    }

    function drawUnitNumber() {
        if (!this.bitmap || this.bitmap.width !== NUMBER_W || this.bitmap.height !== NUMBER_H) {
            this.bitmap = new Bitmap(NUMBER_W, NUMBER_H);
        }
        var b = this.bitmap;
        b.clear();
        var battler = this._battler;
        if (!battler || this._newNumber === 0) return;
        var actor = battler.isActor();
        var text = hidesHp(battler) ? '???' : String(this._newNumber);
        b.fontSize = 13;
        b.outlineWidth = 0;
        var pw = Math.min(NUMBER_W - 2, Math.ceil(b.measureTextWidth(text)) + 14);
        var px = Math.floor((NUMBER_W - pw) / 2);
        var theme = actor ? allyTheme(battler) : null;
        UI.fillRoundRect(b, px, 1, pw, NUMBER_H - 2, (NUMBER_H - 2) / 2, PANEL_BG,
            actor ? theme.soft : 'rgba(255, 122, 122, 0.50)', 1);
        b.textColor = actor ? theme.light : '#ffd0d0';
        b.drawText(text, px, 0, pw, NUMBER_H, 'center');
    }

    function styleSpriteClass(sprite, refresh) {
        if (!sprite) return;
        var proto = sprite.constructor.prototype;
        if (proto._dtStyled) return;
        proto._dtStyled = true;
        proto.refresh = refresh;
    }

    var _createhpGaugeSprite = Sprite_Character.prototype.createhpGaugeSprite;
    if (_createhpGaugeSprite) {
        Sprite_Character.prototype.createhpGaugeSprite = function () {
            _createhpGaugeSprite.call(this);
            styleSpriteClass(this._hpGaugeSprite, drawUnitGauge);
        };
    }

    var _createhpNumberSprite = Sprite_Character.prototype.createhpNumberSprite;
    if (_createhpNumberSprite) {
        Sprite_Character.prototype.createhpNumberSprite = function () {
            _createhpNumberSprite.call(this);
            styleSpriteClass(this._hpNumberSprite, drawUnitNumber);
        };
    }

    //=========================================================================
    // Indicador dos estados da unidade — substitui o Sprite_StateIcon que o
    // SRPG_UnitMapInfo poe no personagem (mesma posicao e mesmas regras:
    // so unidade viva, some com o estado Resgatado).
    //=========================================================================

    if (Sprite_Character.prototype.createStateIconSprite) {
        var infoParams = PluginManager.parameters('SRPG_UnitMapInfo');
        var STATE_POS_X = Number(infoParams['State Icon Pos X'] || 0);
        var STATE_POS_Y = Number(infoParams['State Icon Pos Y'] || -42);

        var CHIP = 24;
        var CHIP_BOX_W = 40;   // folga para os numeros passarem da borda
        var CHIP_BOX_H = 34;   // folga para os pontos embaixo
        var CHIP_X = (CHIP_BOX_W - CHIP) / 2;
        var CHIP_ICON = 20;
        var MAX_DOTS = 6;
        var LIST_WAIT = 6;     // quadros entre leituras dos estados
        var FADE = 8;
        var PULSE = 16;

        var stateEntries = function (battler) {
            var list = [];
            if (!battler || !battler.isAlive()) return list;
            battler.states().forEach(function (state) {
                if (!state || state.iconIndex <= 0) return;
                var turns = 0;
                if (state.autoRemovalTiming > 0 && state.showTurns !== false) {
                    turns = Math.ceil(battler.stateTurns ? battler.stateTurns(state.id) : 0) || 0;
                }
                var counter = battler.getStateCounter ? battler.getStateCounter(state.id) : undefined;
                list.push({
                    key: 's' + state.id,
                    icon: state.iconIndex,
                    turns: turns,
                    counter: counter === undefined ? '' : String(counter)
                });
            });
            for (var i = 0; i < 8; i++) {
                if (!battler._buffs[i]) continue;
                list.push({
                    key: 'b' + i + (battler._buffs[i] > 0 ? '+' : '-'),
                    icon: battler.buffIconIndex(battler._buffs[i], i),
                    turns: battler.buffTurns ? Math.ceil(battler.buffTurns(i)) || 0 : 0,
                    counter: ''
                });
            }
            return list;
        };

        var Sprite_DTUnitStates = function () {
            this.initialize.apply(this, arguments);
        };
        Sprite_DTUnitStates.prototype = Object.create(Sprite.prototype);
        Sprite_DTUnitStates.prototype.constructor = Sprite_DTUnitStates;

        Sprite_DTUnitStates.prototype.initialize = function (owner) {
            Sprite.prototype.initialize.call(this);
            this._dtOwner = owner;
            this._dtBattler = null;
            this._dtList = [];
            this._dtKnown = null;
            this._dtIndex = 0;
            this._dtTimer = 0;
            this._dtWait = 0;
            this._dtFade = 0;
            this._dtPulse = 0;
            this._dtSignature = '';
            this._dtBackColor = '';
            var anchorY = (CHIP / 2 + 1) / CHIP_BOX_H;
            this._dtBack = new Sprite(new Bitmap(CHIP_BOX_W, CHIP_BOX_H));
            this._dtFront = new Sprite(new Bitmap(CHIP_BOX_W, CHIP_BOX_H));
            [this._dtBack, this._dtFront].forEach(function (sprite) {
                sprite.anchor.x = 0.5;
                sprite.anchor.y = anchorY;
                this.addChild(sprite);
            }, this);
            this.visible = false;
        };

        Sprite_DTUnitStates.prototype.dtCurrentBattler = function () {
            var character = this._dtOwner._character;
            var unit = character && $gameSystem.EventToUnit(character.eventId());
            return unit ? unit[1] : null;
        };

        Sprite_DTUnitStates.prototype.update = function () {
            Sprite.prototype.update.call(this);
            if (--this._dtWait <= 0) {
                this._dtWait = LIST_WAIT;
                this.dtReadStates();
            }
            if (!this.visible) return;
            this.dtUpdateCycle();
            this.dtRedraw();
            this.dtUpdateMotion();
        };

        Sprite_DTUnitStates.prototype.dtReadStates = function () {
            var battler = this.dtCurrentBattler();
            if (battler !== this._dtBattler) {
                this._dtBattler = battler;
                this._dtKnown = null;
            }
            var currentKey = this._dtList[this._dtIndex] ? this._dtList[this._dtIndex].key : '';
            var list = stateEntries(battler);
            var known = {};
            var fresh = -1;
            var keep = -1;
            list.forEach(function (entry, i) {
                known[entry.key] = true;
                if (this._dtKnown && !this._dtKnown[entry.key] && fresh < 0) fresh = i;
                if (entry.key === currentKey) keep = i;
            }, this);
            this._dtKnown = known;
            this._dtList = list;
            if (fresh >= 0) {
                // Estado novo entra na frente da rotacao, com destaque.
                this.dtShow(fresh);
                this._dtPulse = PULSE;
            } else if (keep >= 0) {
                this._dtIndex = keep;
            } else if (list.length) {
                this.dtShow(this._dtIndex % list.length);
            }
            var owner = this._dtOwner;
            this.visible = list.length > 0 && (!owner.shouldShowHPGauge || owner.shouldShowHPGauge());
        };

        Sprite_DTUnitStates.prototype.dtShow = function (index) {
            this._dtIndex = index;
            this._dtTimer = 0;
            this._dtFade = FADE;
        };

        Sprite_DTUnitStates.prototype.dtUpdateCycle = function () {
            if (this._dtList.length < 2) return;
            if (++this._dtTimer >= _stateCycle) {
                this.dtShow((this._dtIndex + 1) % this._dtList.length);
            }
        };

        Sprite_DTUnitStates.prototype.dtColors = function () {
            var battler = this._dtBattler;
            if (!battler || !battler.isActor()) return { color: UI.POWER };
            return { color: allyTheme(battler).color };
        };

        Sprite_DTUnitStates.prototype.dtRedraw = function () {
            var entry = this._dtList[this._dtIndex];
            var iconSet = ImageManager.loadSystem('IconSet');
            if (!entry || !iconSet.isReady()) return;
            var colors = this.dtColors();
            var signature = [entry.icon, entry.turns, entry.counter, this._dtIndex,
                this._dtList.length, colors.color].join('|');
            if (signature === this._dtSignature) return;
            this._dtSignature = signature;
            this.dtDrawBack(colors);
            this.dtDrawFront(entry, colors);
        };

        Sprite_DTUnitStates.prototype.dtDrawBack = function (colors) {
            if (this._dtBackColor === colors.color) return;
            this._dtBackColor = colors.color;
            var b = this._dtBack.bitmap;
            b.clear();
            UI.fillRoundRect(b, CHIP_X, 1, CHIP, CHIP, 7, PANEL_BG, colors.color, 1.5);
        };

        Sprite_DTUnitStates.prototype.dtDrawFront = function (entry, colors) {
            var b = this._dtFront.bitmap;
            b.clear();
            var inset = (CHIP - CHIP_ICON) / 2;
            UI.drawIconScaled(b, entry.icon, CHIP_X + inset, 1 + inset, CHIP_ICON);
            b.fontSize = 13;
            b.outlineColor = OUTLINE;
            b.outlineWidth = 4;
            if (entry.turns > 0) {
                b.textColor = '#ffffff';
                b.drawText(String(entry.turns), 0, CHIP - 12, CHIP_BOX_W - 2, 16, 'right');
            }
            if (entry.counter) {
                b.textColor = UI.GOLD;
                b.drawText(entry.counter, 2, CHIP - 12, CHIP_BOX_W - 4, 16, 'left');
            }
            b.outlineWidth = 0;
            this.dtDrawDots(b, colors);
        };

        // Um ponto por estado; com mais de MAX_DOTS, o ponto aceso anda em
        // ciclo.
        Sprite_DTUnitStates.prototype.dtDrawDots = function (b, colors) {
            var total = this._dtList.length;
            if (total < 2) return;
            var count = Math.min(total, MAX_DOTS);
            var size = 3;
            var step = 5;
            var x = Math.floor((CHIP_BOX_W - (count - 1) * step - size) / 2);
            var y = CHIP + 4;
            var lit = this._dtIndex % count;
            for (var i = 0; i < count; i++) {
                b.fillRect(x - 1 + i * step, y - 1, size + 2, size + 2, OUTLINE);
                b.fillRect(x + i * step, y, size, size, i === lit ? colors.color : UI.MUTED);
            }
        };

        Sprite_DTUnitStates.prototype.dtUpdateMotion = function () {
            if (this._dtFade > 0) this._dtFade--;
            this._dtFront.opacity = 255 - Math.round(180 * this._dtFade / FADE);
            if (this._dtPulse > 0) this._dtPulse--;
            var bump = 1 + 0.4 * this._dtPulse / PULSE;
            this.scale.x = bump;
            this.scale.y = bump;
        };

        // Chamado todo quadro pelo SRPG_UnitMapInfo: se o estilo mudou, troca
        // o sprite que esta no personagem.
        var _createStateIconSprite = Sprite_Character.prototype.createStateIconSprite;
        Sprite_Character.prototype.createStateIconSprite = function () {
            var wantDT = digiTatiStates();
            var current = this._StateIconSprite;
            if (current && (current instanceof Sprite_DTUnitStates) !== wantDT) {
                this.removeChild(current);
                this._StateIconSprite = null;
            }
            if (this._StateIconSprite) return;
            if (!wantDT) {
                _createStateIconSprite.call(this);
                return;
            }
            var sprite = new Sprite_DTUnitStates(this);
            sprite.x = STATE_POS_X;
            sprite.y = STATE_POS_Y;
            sprite.z = 9;
            this._StateIconSprite = sprite;
            this.addChild(sprite);
        };
    }
})();
