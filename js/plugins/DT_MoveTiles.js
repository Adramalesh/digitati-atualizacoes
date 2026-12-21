//=============================================================================
// DT_MoveTiles.js
//=============================================================================
/*:
 * @plugindesc v1.0 Quadrados de movimento e alcance do SRPG no Visual DigiTati.
 * Aliados so mostram o alcance depois de escolher a habilidade.
 * @author Walter
 *
 * @param Hide Actor Range
 * @text Esconder alcance dos aliados
 * @type boolean
 * @desc Ao selecionar um aliado (mover, menu de comandos, inspecao) mostra
 * so o movimento. O alcance aparece ao escolher a habilidade ou o item.
 * @default true
 *
 * @param Move Color
 * @text Cor do movimento
 * @desc Cor CSS dos quadrados de movimento.
 * @default #4fd8ff
 *
 * @param Attack Color
 * @text Cor do alcance (ataque)
 * @desc Cor CSS do alcance de ataque (e da zona de ameaca dos oponentes).
 * @default #ff3d5e
 *
 * @param Support Color
 * @text Cor do alcance (suporte)
 * @desc Cor CSS do alcance de habilidade/item que mira aliados (cura,
 * buff). Vazio = mesma cor do ataque.
 * @default #6dffa8
 *
 * @param Area Color
 * @text Cor da area (AoE)
 * @desc Cor CSS da area de efeito sob o cursor (SRPG_AoE).
 * @default #ffc440
 *
 * @param Entry Ripple
 * @text Onda de entrada
 * @type boolean
 * @desc Os quadrados aparecem em onda a partir da unidade.
 * @default true
 *
 * @param Intensity Default
 * @text Intensidade padrao
 * @type select
 * @option 1 - Sutil
 * @value 1
 * @option 2 - Padrão
 * @value 2
 * @option 3 - Forte
 * @value 3
 * @option 4 - Muito forte
 * @value 4
 * @option 5 - Máxima
 * @value 5
 * @desc Nivel usado ate o jogador mudar a opcao "Intensidade da grade".
 * @default 2
 *
 * @param Intensity Option Name
 * @text Nome da opcao
 * @desc Nome da opcao na tela de Opcoes (curto: nomes longos sao cortados no
 * painel). Vazio = sem opcao (fica sempre a intensidade padrao).
 * @default Intensidade da grade
 *
 * @help
 * ============================================================================
 * Quadrados de movimento e alcance
 * ============================================================================
 *
 * Redesenha os quadrados do SRPG_core (Sprite_SrpgMoveTile) e a area do
 * SRPG_AoE no Visual DigiTati:
 *
 *   - cada zona (movimento, alcance, aura) vira uma regiao unica: fundo
 *     translucido, contorno so na borda externa com cantos arredondados e
 *     brilho por dentro da borda;
 *   - linhas continuas (com friso escuro) dividem os quadrados por dentro;
 *   - os quadrados aparecem em onda a partir da unidade e, de tempos em
 *     tempos, um pulso de dados corre da unidade para fora.
 *
 * Cores: movimento em ciano, ataque em vermelho, habilidade/item de
 * suporte (mira aliados) em verde, area de efeito em dourado, troca de
 * posicao no preparo em dourado. Auras (SRPG_AuraSkill) usam a cor da nota.
 *
 * ============================================================================
 * Alcance dos aliados
 * ============================================================================
 *
 * Com "Esconder alcance dos aliados" ligado, um aliado selecionado mostra so
 * o movimento (ao mover, no menu de comandos e na inspecao). O alcance
 * aparece depois de escolher a habilidade ou o item (selecao de alvo).
 * Oponentes continuam mostrando movimento + alcance (zona de ameaca).
 *
 * So muda o desenho: as listas de movimento/alcance do SRPG continuam
 * iguais (IA, ataque rapido do SRPG_UX_Cursor etc. nao sao afetados).
 *
 * ============================================================================
 * Intensidade (opcao do jogador)
 * ============================================================================
 *
 * A tela de Opcoes ganha "Intensidade da grade", com 5 niveis (Sutil,
 * Padrão, Forte, Muito forte, Máxima): fundo mais forte, contorno mais
 * grosso, linhas internas mais marcadas e brilho maior. Fica gravada no
 * config (vale para todos os saves).
 * No DT_OptionsMenu aparece como barra de niveis, com uma previa dos
 * quadrados sobre o mapa. Para colocar na secao Batalha, acrescente
 * dtTileIntensity ao parametro Secoes do DT_OptionsMenu.
 *
 * Deve ficar abaixo do SRPG_core, SRPG_AoE, SRPG_BattleUI, SRPG_AuraSkill e
 * DT_DTerminal.
 *
 * Script (testes): DTMoveTiles.refresh()
 */

(function () {
    'use strict';

    if (!window.DTUI) {
        console.error('DT_MoveTiles: DT_DTerminal precisa estar acima deste plugin.');
        return;
    }
    if (!window.Sprite_SrpgMoveTile) {
        console.error('DT_MoveTiles: SRPG_core precisa estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_MoveTiles');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined || String(value).trim() === '' ? fallback : String(value).trim();
    }

    function paramBool(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : String(value) === 'true';
    }

    function clampLevel(value, fallback) {
        value = Math.round(Number(value));
        return value >= 1 && value <= INTENSITY.length ? value : fallback;
    }

    var _hideActorRange = paramBool('Hide Actor Range', true);
    var _moveColor = paramText('Move Color', UI.ACCENT);
    var _attackColor = paramText('Attack Color', '#ff3d5e');
    var _supportColor = paramText('Support Color', _attackColor);
    var _areaColor = paramText('Area Color', UI.GOLD);
    var _ripple = paramBool('Entry Ripple', true);
    var _intensityName = params['Intensity Option Name'] === undefined ?
        'Intensidade da grade' : String(params['Intensity Option Name']).trim();

    var aoeParams = PluginManager.parameters('SRPG_AoE');
    var _aoeOneSquare = String(aoeParams['Show One Square AoE'] || 'false') === 'true';

    // Aliado selecionado que ainda nao escolheu a habilidade.
    var PRE_SKILL_PHASES = ['actor_phase', 'battle_prepare'];
    var PRE_SKILL_SUBPHASES = ['actor_move', 'actor_command_window', 'status_window'];
    // Subfases em que os quadrados de alcance sao da acao ja escolhida.
    var TARGET_SUBPHASES = ['actor_target', 'actor_targetArea', 'battle_window', 'invoke_action'];

    var LOOKS = {
        move: { id: 'move', color: _moveColor, fill: 0.22 },
        attack: { id: 'attack', color: _attackColor, fill: 0.30 },
        support: { id: 'support', color: _supportColor, fill: 0.28 },
        select: { id: 'select', color: UI.GOLD, fill: 0.30 },
        area: { id: 'area', color: _areaColor, fill: 0.34 },
        areaSupport: { id: 'areaSupport', color: _supportColor, fill: 0.34 }
    };
    var _auraLooks = {};

    // Fundo escuro dos paineis DigiTati por baixo da cor: destaca a regiao
    // em terreno claro.
    var SHADE_COLOR = 'rgb(8, 16, 34)';
    var SHADE_ALPHA = 0.22;
    var FILL_MAX = 0.60;
    var LINE_ALPHA = 1;
    var LINE_SHADOW = 'rgba(8, 16, 34, 0.55)';

    // Niveis da opcao "Intensidade da grade". fill/shade multiplicam
    // o fundo da cor e o fundo escuro; glow = opacidade do brilho;
    // grid/gridShadow = opacidade das linhas internas e do friso escuro ao
    // lado delas; line = espessura do contorno (quadrado de 48 px); base =
    // opacidade minima do pulso.
    var INTENSITY_SYMBOL = 'dtTileIntensity';
    var INTENSITY_LABELS = ['Sutil', 'Padrão', 'Forte', 'Muito forte', 'Máxima'];
    var INTENSITY = [
        { fill: 0.65, shade: 0.60, glow: 0.30, grid: 0.50, gridShadow: 0.30, line: 2, base: 0.75 },
        { fill: 1.00, shade: 1.00, glow: 0.45, grid: 0.80, gridShadow: 0.45, line: 2, base: 0.85 },
        { fill: 1.40, shade: 1.25, glow: 0.60, grid: 0.88, gridShadow: 0.50, line: 3, base: 0.92 },
        { fill: 1.80, shade: 1.45, glow: 0.75, grid: 0.95, gridShadow: 0.55, line: 3, base: 1.00 },
        { fill: 2.20, shade: 1.65, glow: 0.90, grid: 1.00, gridShadow: 0.60, line: 4, base: 1.00 }
    ];
    var _intensityDefault = clampLevel(Number(params['Intensity Default']), 2);

    var ENTRY_FRAMES = 12;
    var RIPPLE_STEP = 1.5;
    var RIPPLE_MAX = 24;
    var PING_PERIOD = 150;
    var PING_SPEED = 0.3;
    var PING_WIDTH = 1.6;
    // Acima dos quadrados (z 0) e abaixo dos personagens (z 1).
    var AREA_Z = 0.5;

    var EDGE_N = 1;
    var EDGE_E = 2;
    var EDGE_S = 4;
    var EDGE_W = 8;
    var IN_NE = 16;
    var IN_SE = 32;
    var IN_SW = 64;
    var IN_NW = 128;
    var EDGE_ALL = EDGE_N | EDGE_E | EDGE_S | EDGE_W;

    //=========================================================================
    // Opcao "Intensidade da grade", gravada no config
    //=========================================================================

    ConfigManager[INTENSITY_SYMBOL] = _intensityDefault;

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[INTENSITY_SYMBOL] = this[INTENSITY_SYMBOL];
        return config;
    };

    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        this[INTENSITY_SYMBOL] = clampLevel(config[INTENSITY_SYMBOL], _intensityDefault);
    };

    function intensityLevel() {
        if (!_intensityName) return _intensityDefault;
        return clampLevel(ConfigManager[INTENSITY_SYMBOL], _intensityDefault);
    }

    function intensity(level) {
        return INTENSITY[(level || intensityLevel()) - 1];
    }

    function intensityLabel(level) {
        return INTENSITY_LABELS[level - 1] || String(level);
    }

    if (_intensityName) {
        var _Window_Options_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
        Window_Options.prototype.addGeneralOptions = function () {
            _Window_Options_addGeneralOptions.call(this);
            this.addCommand(_intensityName, INTENSITY_SYMBOL);
        };

        var _Window_Options_statusText = Window_Options.prototype.statusText;
        Window_Options.prototype.statusText = function (index) {
            if (this.commandSymbol(index) === INTENSITY_SYMBOL) {
                return intensityLabel(clampLevel(this.getConfigValue(INTENSITY_SYMBOL), _intensityDefault));
            }
            return _Window_Options_statusText.call(this, index);
        };

        // Dir./Esq. sobem/descem um nivel; Confirmar da a volta (como volume).
        var STEP = { processOk: 0, cursorRight: 1, cursorLeft: -1 };
        Object.keys(STEP).forEach(function (method) {
            var base = Window_Options.prototype[method];
            Window_Options.prototype[method] = function () {
                if (this.commandSymbol(this.index()) !== INTENSITY_SYMBOL) {
                    base.apply(this, arguments);
                    return;
                }
                var max = INTENSITY.length;
                var value = clampLevel(this.getConfigValue(INTENSITY_SYMBOL), _intensityDefault);
                var step = STEP[method];
                value = step === 0 ? value % max + 1 : Math.max(1, Math.min(max, value + step));
                this.changeValue(INTENSITY_SYMBOL, value);
            };
        });

        // Barra de niveis + previa no DT_OptionsMenu.
        window.DTUI.optionLevels = window.DTUI.optionLevels || {};
        window.DTUI.optionLevels[INTENSITY_SYMBOL] = {
            max: INTENSITY.length,
            labels: INTENSITY_LABELS,
            preview: function (bitmap, x, y, w, h, level) {
                drawPreview(bitmap, x, y, w, h, level);
            }
        };
    }

    //=========================================================================
    // Estado da batalha
    //=========================================================================

    function activeUnit() {
        var event = $gameTemp.activeEvent();
        if (!event || !event.eventId) return null;
        return $gameSystem.EventToUnit(event.eventId()) || null;
    }

    function hideActorAttack() {
        if (!_hideActorRange || !$gameSystem.isSRPGMode()) return false;
        if (PRE_SKILL_PHASES.indexOf($gameSystem.isBattlePhase()) < 0) return false;
        if (PRE_SKILL_SUBPHASES.indexOf($gameSystem.isSubBattlePhase()) < 0) return false;
        var unit = activeUnit();
        return !!unit && unit[0] === 'actor';
    }

    function actionIsSupport() {
        var unit = activeUnit();
        var battler = unit && unit[1];
        var action = battler && battler.currentAction ? battler.currentAction() : null;
        return !!(action && action.item() && action.isForFriend());
    }

    function attackLook() {
        if (!$gameSystem.isSRPGMode()) return 'attack';
        var sub = $gameSystem.isSubBattlePhase();
        if (sub === 'exchange_position') return 'select';
        if (TARGET_SUBPHASES.indexOf(sub) >= 0 && actionIsSupport()) return 'support';
        return 'attack';
    }

    function auraLook(color) {
        color = color || _moveColor;
        if (!_auraLooks[color]) _auraLooks[color] = { id: 'aura:' + color, color: color, fill: 0.20 };
        return _auraLooks[color];
    }

    // pos[2] da lista de movimento: false = movimento, true = alcance,
    // ['Aura', cor] = SRPG_AuraSkill.
    function tileLook(flag, sig) {
        if (flag === true) return sig.hide ? null : LOOKS[sig.attack];
        if (Array.isArray(flag)) return flag[0] === 'Aura' ? auraLook(flag[1]) : LOOKS.move;
        if (flag === 'AoE') return LOOKS.area;
        return LOOKS.move;
    }

    //=========================================================================
    // Desenho de um quadrado (bitmaps compartilhados por cor + vizinhos)
    //=========================================================================

    var _bitmapCache = {};

    function hasCell(set, x, y) {
        return set[x + ',' + y] === true;
    }

    function cellMask(set, x, y) {
        var n = hasCell(set, x, y - 1);
        var e = hasCell(set, x + 1, y);
        var s = hasCell(set, x, y + 1);
        var w = hasCell(set, x - 1, y);
        var mask = 0;
        if (!n) mask |= EDGE_N;
        if (!e) mask |= EDGE_E;
        if (!s) mask |= EDGE_S;
        if (!w) mask |= EDGE_W;
        if (n && e && !hasCell(set, x + 1, y - 1)) mask |= IN_NE;
        if (s && e && !hasCell(set, x + 1, y + 1)) mask |= IN_SE;
        if (s && w && !hasCell(set, x - 1, y + 1)) mask |= IN_SW;
        if (n && w && !hasCell(set, x - 1, y - 1)) mask |= IN_NW;
        return mask;
    }

    // Cantos arredondados = quinas externas da regiao.
    function roundCorners(mask) {
        return {
            nw: !!(mask & EDGE_N) && !!(mask & EDGE_W),
            ne: !!(mask & EDGE_N) && !!(mask & EDGE_E),
            se: !!(mask & EDGE_S) && !!(mask & EDGE_E),
            sw: !!(mask & EDGE_S) && !!(mask & EDGE_W)
        };
    }

    function digivice() {
        var dtui = window.DTUI;
        return !!(dtui && dtui.isDigivice && dtui.isDigivice());
    }

    function shapePath(ctx, w, h, c, r) {
        if (digivice()) {
            ctx.beginPath();
            ctx.moveTo(c.nw ? r : 0, 0);
            ctx.lineTo(c.ne ? w - r : w, 0);
            if (c.ne) ctx.lineTo(w, r);
            ctx.lineTo(w, c.se ? h - r : h);
            if (c.se) ctx.lineTo(w - r, h);
            ctx.lineTo(c.sw ? r : 0, h);
            if (c.sw) ctx.lineTo(0, h - r);
            ctx.lineTo(0, c.nw ? r : 0);
            ctx.closePath();
            return;
        }
        ctx.beginPath();
        ctx.moveTo(c.nw ? r : 0, 0);
        ctx.lineTo(c.ne ? w - r : w, 0);
        if (c.ne) ctx.arcTo(w, 0, w, r, r);
        ctx.lineTo(w, c.se ? h - r : h);
        if (c.se) ctx.arcTo(w, h, w - r, h, r);
        ctx.lineTo(c.sw ? r : 0, h);
        if (c.sw) ctx.arcTo(0, h, 0, h - r, r);
        ctx.lineTo(0, c.nw ? r : 0);
        if (c.nw) ctx.arcTo(0, 0, r, 0, r);
        ctx.closePath();
    }

    // Contorno so nos lados sem vizinho; as linhas vao ate a beira do
    // quadrado para emendar com as do vizinho.
    function strokeEdges(ctx, w, h, mask, c, r, line) {
        var o = line / 2;
        ctx.beginPath();
        if (mask & EDGE_N) {
            ctx.moveTo(c.nw ? r : 0, o);
            ctx.lineTo(c.ne ? w - r : w, o);
        }
        if (mask & EDGE_E) {
            ctx.moveTo(w - o, c.ne ? r : 0);
            ctx.lineTo(w - o, c.se ? h - r : h);
        }
        if (mask & EDGE_S) {
            ctx.moveTo(c.sw ? r : 0, h - o);
            ctx.lineTo(c.se ? w - r : w, h - o);
        }
        if (mask & EDGE_W) {
            ctx.moveTo(o, c.nw ? r : 0);
            ctx.lineTo(o, c.sw ? h - r : h);
        }
        var cut = digivice();
        if (cut) {
            // Diagonais entre as pontas das bordas (canto cortado).
            if (c.nw) { ctx.moveTo(o, r); ctx.lineTo(r, o); }
            if (c.ne) { ctx.moveTo(w - r, o); ctx.lineTo(w - o, r); }
            if (c.se) { ctx.moveTo(w - o, h - r); ctx.lineTo(w - r, h - o); }
            if (c.sw) { ctx.moveTo(r, h - o); ctx.lineTo(o, h - r); }
            ctx.stroke();
            return;
        }
        if (c.nw) {
            ctx.moveTo(o, r);
            ctx.arc(r, r, r - o, Math.PI, Math.PI * 1.5);
        }
        if (c.ne) {
            ctx.moveTo(w - r, o);
            ctx.arc(w - r, r, r - o, Math.PI * 1.5, Math.PI * 2);
        }
        if (c.se) {
            ctx.moveTo(w - o, h - r);
            ctx.arc(w - r, h - r, r - o, 0, Math.PI * 0.5);
        }
        if (c.sw) {
            ctx.moveTo(r, h - o);
            ctx.arc(r, h - r, r - o, Math.PI * 0.5, Math.PI);
        }
        ctx.stroke();
    }

    // Linhas internas: nos lados com vizinho, uma linha na cor da zona colada
    // na divisa (os dois quadrados juntos formam uma linha continua) e um
    // friso escuro logo ao lado, que a destaca em terreno claro.
    function drawGrid(ctx, w, h, mask, k, lv, color) {
        var t = Math.max(1, Math.round(k));
        ctx.fillStyle = SHADE_COLOR;
        ctx.globalAlpha = lv.gridShadow;
        if (!(mask & EDGE_N)) ctx.fillRect(0, t, w, t);
        if (!(mask & EDGE_S)) ctx.fillRect(0, h - 2 * t, w, t);
        if (!(mask & EDGE_W)) ctx.fillRect(t, 0, t, h);
        if (!(mask & EDGE_E)) ctx.fillRect(w - 2 * t, 0, t, h);
        ctx.fillStyle = color;
        ctx.globalAlpha = lv.grid;
        if (!(mask & EDGE_N)) ctx.fillRect(0, 0, w, t);
        if (!(mask & EDGE_S)) ctx.fillRect(0, h - t, w, t);
        if (!(mask & EDGE_W)) ctx.fillRect(0, 0, t, h);
        if (!(mask & EDGE_E)) ctx.fillRect(w - t, 0, t, h);
    }

    function drawTile(bitmap, look, mask, level) {
        var ctx = bitmap._context;
        var w = bitmap.width;
        var h = bitmap.height;
        var k = Math.min(w, h) / 48;
        var lv = intensity(level);
        var r = Math.max(3, Math.round(8 * k));
        var line = Math.max(2, Math.round(lv.line * k));
        var band = Math.max(2, Math.round(3 * k));
        var c = roundCorners(mask);
        var i;

        ctx.save();
        shapePath(ctx, w, h, c, r);
        ctx.clip();
        ctx.fillStyle = SHADE_COLOR;
        ctx.globalAlpha = SHADE_ALPHA * lv.shade;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = look.color;
        ctx.globalAlpha = Math.min(FILL_MAX, look.fill * lv.fill);
        ctx.fillRect(0, 0, w, h);
        // Brilho por dentro da borda externa.
        for (i = 0; i < 4; i++) {
            var o = line + i * band;
            ctx.globalAlpha = lv.glow * (1 - i / 4);
            if (mask & EDGE_N) ctx.fillRect(0, o, w, band);
            if (mask & EDGE_S) ctx.fillRect(0, h - o - band, w, band);
            if (mask & EDGE_W) ctx.fillRect(o, 0, band, h);
            if (mask & EDGE_E) ctx.fillRect(w - o - band, 0, band, h);
        }
        drawGrid(ctx, w, h, mask, k, lv, look.color);
        // Sombra escura por dentro do contorno.
        ctx.globalAlpha = 1;
        ctx.strokeStyle = LINE_SHADOW;
        ctx.lineWidth = line * 3;
        strokeEdges(ctx, w, h, mask, c, r, line);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = LINE_ALPHA;
        ctx.strokeStyle = look.color;
        ctx.fillStyle = look.color;
        ctx.lineWidth = line;
        strokeEdges(ctx, w, h, mask, c, r, line);
        // Quinas internas: fecha o encontro das bordas dos dois vizinhos.
        if (mask & IN_NW) ctx.fillRect(0, 0, line, line);
        if (mask & IN_NE) ctx.fillRect(w - line, 0, line, line);
        if (mask & IN_SE) ctx.fillRect(w - line, h - line, line, line);
        if (mask & IN_SW) ctx.fillRect(0, h - line, line, line);
        ctx.restore();

        bitmap._setDirty();
    }

    // size/level opcionais: tamanho do quadrado do mapa e nivel da opcao.
    function tileBitmap(look, mask, size, level) {
        var w = size || $gameMap.tileWidth();
        var h = size || $gameMap.tileHeight();
        level = level || intensityLevel();
        var key = w + 'x' + h + '|' + level + '|' + look.color + '|' + look.fill + '|' + mask + '|' + (digivice() ? 'd' : 'p');
        var bitmap = _bitmapCache[key];
        if (!bitmap) {
            bitmap = new Bitmap(w, h);
            drawTile(bitmap, look, mask, level);
            _bitmapCache[key] = bitmap;
        }
        return bitmap;
    }

    // Previa da tela de Opcoes: movimento com o alcance em volta, sobre o
    // mapa (fundo da cena, o mesmo que fica atras do menu).
    var PREVIEW_ROWS = [
        'AAMMMMAA',
        'AMMMMMMA',
        'AAMMMMAA'
    ];

    function drawPreview(bitmap, x, y, w, h, level) {
        var rows = PREVIEW_ROWS.length;
        var cols = PREVIEW_ROWS[0].length;
        var size = Math.max(8, Math.floor(Math.min(w / cols, h / rows)));
        var ox = x + Math.floor((w - size * cols) / 2);
        var oy = y + Math.floor((h - size * rows) / 2);
        var sets = { M: {}, A: {} };
        PREVIEW_ROWS.forEach(function (row, ry) {
            row.split('').forEach(function (ch, rx) {
                if (sets[ch]) sets[ch][rx + ',' + ry] = true;
            });
        });
        var ctx = bitmap._context;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        var bg = SceneManager.backgroundBitmap();
        var source = bg && (bg._canvas || bg._image);
        if (source && bg.width > 0) {
            // Mesma escala do mapa (quadrado de 48 px), recortado do centro.
            var scale = $gameMap && $gameMap.tileWidth ? $gameMap.tileWidth() / size : 48 / size;
            var sw = Math.min(bg.width, w * scale);
            var sh = Math.min(bg.height, h * scale);
            ctx.drawImage(source, (bg.width - sw) / 2, (bg.height - sh) / 2, sw, sh, x, y, w, h);
        } else {
            ctx.fillStyle = '#3f6b35';
            ctx.fillRect(x, y, w, h);
        }
        PREVIEW_ROWS.forEach(function (row, ry) {
            row.split('').forEach(function (ch, rx) {
                if (!sets[ch]) return;
                var look = ch === 'M' ? LOOKS.move : LOOKS.attack;
                var tile = tileBitmap(look, cellMask(sets[ch], rx, ry), size, level);
                ctx.drawImage(tile._canvas, ox + rx * size, oy + ry * size);
            });
        });
        ctx.restore();
        bitmap._setDirty();
    }

    // Pulso de dados que sai da unidade de tempos em tempos (0..1).
    function pingBoost(dist) {
        var ring = (Graphics.frameCount % PING_PERIOD) * PING_SPEED;
        var d = Math.abs(dist - ring);
        return d >= PING_WIDTH ? 0 : 1 - d / PING_WIDTH;
    }

    //=========================================================================
    // Sprite_SrpgMoveTile
    //=========================================================================

    // Sem bitmap proprio: usa os bitmaps compartilhados de tileBitmap().
    Sprite_SrpgMoveTile.prototype.createBitmap = function () {
        this.anchor.x = 0.5;
        this.anchor.y = 0.5;
        this.blendMode = Graphics.BLEND_NORMAL;
    };

    Sprite_SrpgMoveTile.prototype.dtSetTile = function (x, y, bitmap, dist, instant) {
        this._posX = x;
        this._posY = y;
        this.bitmap = bitmap;
        this._dtDist = dist;
        this._dtAge = instant ? ENTRY_FRAMES : -Math.min(dist * RIPPLE_STEP, RIPPLE_MAX);
        this.updatePosition();
        this.dtApplyAnimation();
        this.visible = true;
    };

    // Chamada direta (sem vizinhos): quadrado com contorno completo.
    Sprite_SrpgMoveTile.prototype.setThisMoveTile = function (x, y, attackFlag) {
        var look = tileLook(attackFlag, { hide: false, attack: 'attack' });
        this.dtSetTile(x, y, tileBitmap(look, EDGE_ALL), 0, true);
    };

    Sprite_SrpgMoveTile.prototype.clearThisMoveTile = function () {
        this._frameCount = 0;
        this._posX = -1;
        this._posY = -1;
        this.visible = false;
    };

    Sprite_SrpgMoveTile.prototype.updateAnimation = function () {
        this._dtAge = (this._dtAge || 0) + 1;
        this.dtApplyAnimation();
    };

    Sprite_SrpgMoveTile.prototype.dtApplyAnimation = function () {
        var t = Math.max(0, Math.min(1, (this._dtAge || 0) / ENTRY_FRAMES));
        var e = 1 - Math.pow(1 - t, 3);
        var base = intensity().base;
        var pulse = base + (1 - base) * pingBoost(this._dtDist || 0);
        this.opacity = Math.round(255 * e * pulse);
        this.scale.x = this.scale.y = 0.55 + 0.45 * e;
    };

    //=========================================================================
    // Spriteset_Map
    //=========================================================================

    function tileSignature(list) {
        return {
            list: list,
            length: list.length,
            hide: hideActorAttack(),
            attack: attackLook(),
            level: intensityLevel()
        };
    }

    function sameSignature(a, b) {
        return !!a && a.list === b.list && a.length === b.length &&
            a.hide === b.hide && a.attack === b.attack && a.level === b.level;
    }

    function rippleOrigin(cells) {
        var event = $gameTemp.activeEvent();
        if (event && event.posX) return { x: event.posX(), y: event.posY() };
        return cells.length > 0 ? cells[0] : { x: 0, y: 0 };
    }

    // Reconstroi quando a lista muda (nova lista, tamanho, reset do SRPG) ou
    // quando muda o que deve aparecer (alcance escondido, cor do alcance,
    // intensidade).
    Spriteset_Map.prototype.updateSrpgMoveTile = function () {
        if (!this._srpgMoveTile) return;
        var reset = $gameTemp.resetMoveList();
        if (reset) $gameTemp.setResetMoveList(false);
        if (!$gameTemp.isMoveListValid()) {
            if (this._dtTileSig) this.dtClearMoveTiles();
            return;
        }
        var sig = tileSignature($gameTemp.moveList());
        if (reset || !sameSignature(this._dtTileSig, sig)) this.dtBuildMoveTiles(sig);
    };

    Spriteset_Map.prototype.dtClearMoveTiles = function () {
        var tiles = this._srpgMoveTile;
        for (var i = 0; i < tiles.length; i++) {
            if (tiles[i].isThisMoveTileValid()) tiles[i].clearThisMoveTile();
        }
        this._dtTileSig = null;
        this._dtTileCells = {};
    };

    Spriteset_Map.prototype.dtBuildMoveTiles = function (sig) {
        var tiles = this._srpgMoveTile;
        var list = sig.list;
        var previous = this._dtTileCells || {};
        var seen = {};
        var sets = {};
        var cells = [];
        var i;
        for (i = 0; i < list.length; i++) {
            var pos = list[i];
            var look = tileLook(pos[2], sig);
            if (!look) continue;
            var key = pos[0] + ',' + pos[1];
            var id = look.id + '@' + key;
            if (seen[id]) continue;
            seen[id] = true;
            if (!sets[look.id]) sets[look.id] = {};
            sets[look.id][key] = true;
            cells.push({ x: pos[0], y: pos[1], look: look, id: id });
        }
        var origin = rippleOrigin(cells);
        var count = Math.min(cells.length, tiles.length);
        for (i = 0; i < count; i++) {
            var cell = cells[i];
            var mask = cellMask(sets[cell.look.id], cell.x, cell.y);
            var dist = Math.abs(cell.x - origin.x) + Math.abs(cell.y - origin.y);
            // Quadrado que ja estava na tela nao refaz a entrada.
            var instant = !_ripple || previous[cell.id] === true;
            tiles[i].dtSetTile(cell.x, cell.y, tileBitmap(cell.look, mask), dist, instant);
        }
        for (; i < tiles.length; i++) {
            if (tiles[i].isThisMoveTileValid()) tiles[i].clearThisMoveTile();
        }
        this._dtTileCells = seen;
        this._dtTileSig = sig;
    };

    //=========================================================================
    // Sprite_SrpgAoE (area de efeito sob o cursor)
    //=========================================================================

    if (window.Sprite_SrpgAoE) {
        // O original redesenhava a area todo quadro (_minSize nunca era
        // guardado); aqui so quando a forma, a cor ou a intensidade mudam.
        Sprite_SrpgAoE.prototype.setAoE = function (x, y, size, minSize, type, dir) {
            this._posX = x;
            this._posY = y;
            this.blendMode = Graphics.BLEND_NORMAL;
            this.z = AREA_Z;
            var look = actionIsSupport() ? LOOKS.areaSupport : LOOKS.area;
            var key = [size, minSize, type, dir, look.id, intensityLevel(), digivice() ? 'd' : 'p'].join('|');
            if (this._dtAreaKey !== key) {
                this._dtAreaKey = key;
                this._size = size;
                this._minSize = minSize;
                this._type = type;
                this._dir = dir;
                this._dtAreaLook = look;
                this.redrawArea(size, minSize, type, dir);
            }
        };

        Sprite_SrpgAoE.prototype.redrawArea = function (size, minSize, type, dir) {
            var tw = $gameMap.tileWidth();
            var th = $gameMap.tileHeight();
            var span = 1 + size * 2;
            this.bitmap = new Bitmap(tw * span, th * span);
            if (!_aoeOneSquare && size <= 0) return;
            var look = this._dtAreaLook || LOOKS.area;
            var set = {};
            var x, y;
            for (x = 0; x < span; x++) {
                for (y = 0; y < span; y++) {
                    if ($gameMap.inArea(x - size, y - size, size, minSize, type, dir)) set[x + ',' + y] = true;
                }
            }
            for (x = 0; x < span; x++) {
                for (y = 0; y < span; y++) {
                    if (!hasCell(set, x, y)) continue;
                    this.bitmap.blt(tileBitmap(look, cellMask(set, x, y)), 0, 0, tw, th, x * tw, y * th);
                }
            }
        };

        Sprite_SrpgAoE.prototype.updateAnimation = function () {
            this.opacity = 215 + Math.round(40 * Math.sin(Graphics.frameCount * 0.1));
        };
    }

    //=========================================================================
    // Testes
    //=========================================================================

    window.DTMoveTiles = {
        refresh: function () {
            _bitmapCache = {};
            var scene = SceneManager._scene;
            if (scene && scene._spriteset) scene._spriteset._dtTileSig = null;
            $gameTemp.setResetMoveList(true);
        }
    };

    //=========================================================================
    // Ordem dos sprites do mapa
    //=========================================================================

    // O SRPG_core deixa mais de mil quadrados invisiveis no tilemap e o motor
    // reordena tudo a cada quadro. A lista quase sempre ja esta em ordem: uma
    // passada confere isso, e so ordena de novo quando algum sprite trocou.
    var _Tilemap_sortChildren = Tilemap.prototype._sortChildren;
    Tilemap.prototype._sortChildren = function () {
        var list = this.children;
        for (var i = 1; i < list.length; i++) {
            if (!(this._compareChildOrder(list[i - 1], list[i]) <= 0)) {
                _Tilemap_sortChildren.call(this);
                return;
            }
        }
    };
})();
