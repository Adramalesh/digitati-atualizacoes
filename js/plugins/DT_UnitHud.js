//=============================================================================
// DT_UnitHud.js
//=============================================================================
/*:
 * @plugindesc v1.1 Barra de status da unidade no mapa de batalha (SRPG) no
 * Visual DigiTati + painel das passivas. Requer DT_DTerminal e DT_MainMenu.
 * @author Walter
 *
 * @param Hidden HUD Images
 * @text Imagens do HUDMaker a ocultar
 * @desc Imagens (Picture) do SRD_HUDMaker que eram o fundo da barra antiga,
 * separadas por ";". Ficam visiveis no editor do HUDMaker.
 * @default Estado
 *
 * @param Passive Hidden HUD
 * @text HUD antiga das passivas
 * @desc Elementos do SRD_HUDMaker cuja condicao contem um destes trechos
 * (separados por ";") ficam ocultos: as HUDs antigas das passivas.
 * @default $gameSwitches.value(2997);$gameSwitches.value(2998);$gameSwitches.value(3000)
 *
 * @param Passive Common Events
 * @text Eventos comuns das passivas
 * @desc Eventos comuns paralelos que alimentavam as HUDs antigas das
 * passivas. Ficam desligados. Separados por virgula.
 * @default 49,88,89
 *
 * @help
 * ============================================================================
 * HUD da unidade (mapa de batalha)
 * ============================================================================
 *
 * Redesenha a barra que aparece na parte de baixo da tela ao selecionar uma
 * unidade no mapa de batalha (Window_SrpgActorCommandStatus do SRPG_core,
 * que o SRPG_UX_Windows tinha transformado na barra compacta).
 *
 * As informacoes sao as mesmas da barra compacta:
 *   - rosto, nome, nivel, classe e estados;
 *   - HP e MP com os valores dentro das barras (<hideHpMp> continua
 *     mostrando ???);
 *   - ATK, AGI, CRT (critico) / DEF, MOV, EVA (evasao).
 * Acrescenta so o selo de situacao do menu de batalha (AGIU, IMPEDIDO, KO).
 *
 * Aliados usam o ciano do D-Terminal; inimigos, o vermelho. Quando ha mais
 * estados do que cabem, os icones vao passando a cada segundo.
 *
 * So muda o visual: quem abre e fecha a barra continua sendo o SRPG_core e
 * os plugins de SRPG. A janela do topo do SRPG_UX_TopActorStatus (preparo
 * da batalha) e a mesma classe e ganha o mesmo visual.
 *
 * No preparo da batalha, a barra tambem aparece ao escolher um agente ja
 * posicionado: fica aberta com o menu Trocar Posicao/Remover e enquanto se
 * escolhe o novo espaco (SRPG_BattlePrepare_DeployWidget).
 *
 * As imagens do SRD_HUDMaker listadas no parametro (fundo "Estado" da barra
 * antiga) ficam ocultas enquanto este plugin estiver ligado. Desligar o
 * plugin traz a barra antiga de volta, sem mexer no MapHUD.json.
 *
 * ============================================================================
 * Painel das passivas
 * ============================================================================
 *
 * Enquanto o agente escolhe para onde andar, um painel acima da barra (no
 * lugar das HUDs antigas do SRD_HUDMaker) mostra a passiva dele:
 *
 *   Motivado (estado 155, Buraimon e evolucoes)
 *       Contadores e chance de contra-atacar (CNT).
 *   Chakra (estado 209, Shurimon e evolucoes)
 *       Contadores e ataques extras do Momiji Oroshi: 1 a cada 5
 *       contadores, ate 4 + o bonus de vinculo (bondMomijiExtraLimit) —
 *       mesma conta do evento comum 29.
 *   Por Amor, Ate o Fim! (estado 147, Tsukaimon e evolucoes)
 *       Turnos extras ja ganhos neste turno (variavel 140) de quantos ele
 *       pode ganhar (variavel 139).
 *
 * Os eventos comuns 49, 88 e 89, que ligavam as HUDs antigas, ficam
 * desligados, e as pecas antigas do HUDMaker ficam ocultas. Para mudar o
 * que cada painel mostra, ver Window_DTPassiveHud.PASSIVES.
 *
 * Deve ficar abaixo do SRPG_core, SRPG_UX_Windows, SRPG_UX_TopActorStatus,
 * SRD_HUDMaker, DT_DTerminal e DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawValueGauge || !UI.drawActorPortrait) {
        console.error('DT_UnitHud: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (typeof Window_SrpgActorCommandStatus === 'undefined') {
        console.error('DT_UnitHud: SRPG_core precisa estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_UnitHud');
    var _hiddenImages = String(params['Hidden HUD Images'] === undefined ? 'Estado' : params['Hidden HUD Images'])
        .split(';')
        .map(function (name) { return name.trim(); })
        .filter(function (name) { return name; });
    var _passiveHidden = String(params['Passive Hidden HUD'] === undefined
        ? '$gameSwitches.value(2997);$gameSwitches.value(2998);$gameSwitches.value(3000)'
        : params['Passive Hidden HUD'])
        .split(';')
        .map(function (text) { return text.trim(); })
        .filter(function (text) { return text; });
    var _passiveEvents = String(params['Passive Common Events'] === undefined ? '49,88,89' : params['Passive Common Events'])
        .split(/[\s,;]+/)
        .map(Number)
        .filter(function (id) { return id > 0; });

    var PANEL_H = 74;      // mesma altura da faixa do personagem (DT_ActorMenus)
    var EDGE = 4;           // painel 4 px para dentro do conteudo: 12 px da borda da tela
    var FACE = 56;
    var GAUGE_H = 20;
    var CHIP_H = 24;
    var ICON = 20;
    var INTRO_FRAMES = 10;
    var PULSE_FRAMES = 10;
    var SLIDE = 14;
    // Sem o fundo escurecido dos menus: painel mais opaco para o mapa nao
    // atrapalhar a leitura.
    var PANEL_BG = 'rgba(8, 16, 34, 0.94)';

    // Estilo Digivice (parametro do DT_DTerminal): a HUD vira um aparelho.
    function digivice() {
        return !!(UI.isDigivice && UI.isDigivice());
    }

    var GRIP_W = 28;        // pegada com parafusos, a esquerda da tela
    var LED_W = 30;         // coluna dos LEDs, a direita da tela
    // LED aceso por situacao: verde = pode agir, ambar = agiu, vermelho =
    // impedido ou KO.
    var LEDS = [
        { rgb: '110, 255, 150', on: function (s) { return !s; } },
        { rgb: '255, 196, 64', on: function (s) { return s === 'AGIU'; } },
        { rgb: '255, 90, 90', on: function (s) { return s === 'IMPEDIDO' || s === 'KO'; } }
    ];

    var THEMES = {
        actor: {
            accent: UI.ACCENT,
            soft: UI.ACCENT_SOFT,
            tint: UI.accent(0.10),
            pill: UI.accent(0.22)
        },
        enemy: {
            accent: UI.POWER,
            soft: 'rgba(255, 122, 122, 0.35)',
            tint: 'rgba(255, 122, 122, 0.10)',
            pill: 'rgba(255, 122, 122, 0.22)'
        }
    };

    // Mesmos selos dos cartoes de aliados do menu de batalha (DT_MainMenu).
    var STATUS_STYLES = {
        KO: { fill: 'rgba(255, 122, 122, 0.18)', stroke: '#ff7a7a', color: '#ffb0b0' },
        IMPEDIDO: { fill: 'rgba(255, 196, 64, 0.16)', stroke: '#ffc440', color: '#ffd77a' },
        AGIU: { fill: 'rgba(255, 196, 64, 0.16)', stroke: '#ffc440', color: '#ffd77a' }
    };

    function percent(rate) {
        return Math.round(rate * 100) + '%';
    }

    function moveText(battler) {
        return battler.srpgMove ? String(battler.srpgMove()) : '-';
    }

    // Duas linhas, como na barra compacta: ATK/AGI/CRT e DEF/MOV/EVA.
    var STAT_ROWS = [
        [
            { label: 'ATK', value: function (b) { return String(b.atk); } },
            { label: 'AGI', value: function (b) { return String(b.agi); } },
            { label: 'CRT', value: function (b) { return percent(b.cri); } }
        ],
        [
            { label: 'DEF', value: function (b) { return String(b.def); } },
            { label: 'MOV', value: moveText },
            { label: 'EVA', value: function (b) { return percent(b.eva); } }
        ]
    ];

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function unitLevel(battler) {
        if (battler.isActor()) return battler.level;
        if (battler._level) return battler._level; // SRPG_UnitCore
        return Number(battler.enemy().meta.srpgLevel || 0);
    }

    function unitClassName(battler) {
        var cls = battler.currentClass ? battler.currentClass() : null;
        if (cls && cls.name) return cls.name;
        return battler.isEnemy() ? String(battler.enemy().meta.srpgClass || '') : '';
    }

    function unitStatus(battler) {
        if (battler.isDead()) return 'KO';
        if (battler.isRestricted()) return 'IMPEDIDO';
        if (battler.srpgTurnEnd && battler.srpgTurnEnd()) return 'AGIU';
        return '';
    }

    // Rosto do inimigo vem das tags <faceName> / <faceIndex> (SRPG_core).
    function enemyFace(enemy) {
        var meta = enemy.enemy().meta;
        var name = meta.faceName ? String(meta.faceName).trim() : '';
        return name ? { name: name, index: Number(meta.faceIndex || 0) } : null;
    }

    function portraitBitmap(battler) {
        if (battler.isActor()) {
            return battler.faceName() ? ImageManager.loadFace(battler.faceName()) : null;
        }
        var face = enemyFace(battler);
        if (face) return ImageManager.loadFace(face.name);
        return $gameSystem.isSideView()
            ? ImageManager.loadSvEnemy(battler.battlerName(), battler.battlerHue())
            : ImageManager.loadEnemy(battler.battlerName(), battler.battlerHue());
    }

    //=========================================================================
    // Window_SrpgActorCommandStatus — painel no lugar da barra compacta
    //=========================================================================

    var Hud = Window_SrpgActorCommandStatus.prototype;

    // Altura do painel e tamanho do rosto. A HUD do oponente (DT_OpponentInfo)
    // usa um painel mais alto.
    Hud.dtPanelHeight = function () {
        return PANEL_H;
    };

    Hud.dtFaceSize = function () {
        return FACE;
    };

    Hud.windowHeight = function () {
        return this.dtPanelHeight() + EDGE * 2 + this.standardPadding() * 2;
    };

    // O SRPG_UX_Windows ja forca a largura da tela e a altura da barra
    // compacta; aqui so troca a altura pela do painel.
    var _Hud_initialize = Hud.initialize;
    Hud.initialize = function () {
        this._dtIntro = 0;
        this._dtPulse = 0;
        this._dtWasOpen = false;
        this._dtShown = null;
        this._dtSignature = '';
        this._dtIconOverflow = false;
        this._dtWaitingImage = null;
        _Hud_initialize.apply(this, arguments);
        var h = this.windowHeight();
        this.move(0, Graphics.boxHeight - h, this.windowWidth(), h);
        this.createContents();
        this.opacity = 0;
    };

    // Trocar de unidade com a barra aberta (Q / W no movimento): piscada
    // curta, como na faixa do personagem dos menus.
    var _Hud_setBattler = Hud.setBattler;
    Hud.setBattler = function (battler) {
        if (battler && this.isOpen() && this._dtShown && this._dtShown !== battler) {
            this._dtPulse = PULSE_FRAMES;
        }
        if (battler) this._dtShown = battler;
        _Hud_setBattler.call(this, battler);
    };

    // Abre na hora: a entrada fica por conta do fade + deslize do conteudo.
    // (O MV so mostra o conteudo com a janela totalmente aberta.)
    Hud.updateOpen = function () {
        if (this._opening) {
            this.openness = 255;
            if (this.isOpen()) this._opening = false;
        }
    };

    Hud.update = function () {
        Window_Base.prototype.update.call(this);
        this.updateDTIntro();
        if (!this._battler || !this.isOpen()) return;
        this._stateIconTimer = (this._stateIconTimer || 0) + 1;
        if (this._stateIconTimer >= 60) {
            this._stateIconTimer = 0;
            if (this._dtIconOverflow) {
                this._stateIconIndex = (this._stateIconIndex || 0) + 1;
                this.refresh();
                return;
            }
        }
        // HP, estados etc. mudaram com a barra aberta: redesenha.
        if (this._stateIconTimer % 15 === 0 && this.dtSignature() !== this._dtSignature) {
            this.refresh();
        }
    };

    Hud.updateDTIntro = function () {
        var open = this.isOpen();
        if (open && !this._dtWasOpen) this._dtIntro = INTRO_FRAMES;
        this._dtWasOpen = open;
        var rate = 1;
        if (this._dtIntro > 0) {
            this._dtIntro--;
            rate = ease(1 - this._dtIntro / INTRO_FRAMES);
        }
        var opacity = 255 * rate;
        if (this._dtPulse > 0) {
            this._dtPulse--;
            opacity = Math.min(opacity, 255 - this._dtPulse * 8);
        }
        this.contentsOpacity = opacity;
        // Barra embaixo sobe; barra no topo (preparo da batalha) desce.
        var dir = this.y + this.height / 2 > Graphics.boxHeight / 2 ? 1 : -1;
        if (this._windowContentsSprite) {
            this._windowContentsSprite.y = this.padding + Math.round(SLIDE * (1 - rate)) * dir;
        }
    };

    Hud.dtSignature = function () {
        var b = this._battler;
        if (!b) return '';
        return [b.name(), unitLevel(b), b.hp, b.mhp, b.mp, b.mmp, b.atk, b.def, b.agi,
            b.cri, b.eva, moveText(b), unitStatus(b), b.allIcons().join(',')].join('|');
    };

    // Rosto ainda carregando: redesenha quando chegar.
    Hud.dtWatchImage = function (bitmap) {
        if (!bitmap || bitmap.isReady() || this._dtWaitingImage === bitmap) return;
        this._dtWaitingImage = bitmap;
        var win = this;
        var battler = this._battler;
        bitmap.addLoadListener(function () {
            if (win._dtWaitingImage === bitmap) win._dtWaitingImage = null;
            if (win._battler === battler) win.refresh();
        });
    };

    // Aliado na cor do personagem (DT_CharacterColors; sem grupo, ciano),
    // inimigo em vermelho. palette: tema completo do DTUI.
    function hudTheme(battler) {
        if (battler && battler.isEnemy()) return THEMES.enemy;
        var t = UI.themeFor(battler);
        if (!t || t === UI.baseTheme) return THEMES.actor;
        return { accent: t.color, soft: t.soft, tint: t.tint, pill: t.pill, palette: t };
    }

    // A HUD do oponente (DT_OpponentInfo) sobrescreve.
    Hud.dtTheme = function () {
        return hudTheme(this._battler);
    };

    Hud.dtColorSubject = function () {
        return this._battler && this._battler.isActor() ? this._battler : null;
    };

    // Moldura comum (painel, rosto e identidade) + corpo a direita.
    var _Hud_drawContents;
    Hud.drawContents = function () {
        UI.withTheme(UI.windowTheme(this), _Hud_drawContents, this);
    };

    _Hud_drawContents = function () {
        var b = this._battler;
        var c = this.contents;
        var theme = this.dtTheme();
        var panelH = this.dtPanelHeight();
        var face = this.dtFaceSize();
        var px = EDGE;
        var py = EDGE;
        var pw = c.width - EDGE * 2;
        var device = digivice();
        if (device) {
            this.dtDrawDevice(b, theme, px, py, pw, panelH);
            // O conteudo fica dentro da tela do aparelho.
            px += GRIP_W;
            pw -= GRIP_W + LED_W;
        } else {
            UI.fillRoundRect(c, px, py, pw, panelH, 14, PANEL_BG, theme.soft, 2);
            UI.drawCorners(c, px + 4, py + 4, pw - 8, panelH - 8, 12, theme.accent);
        }

        var fx = px + 12;
        var fy = py + Math.floor((panelH - face) / 2);
        UI.fillRoundRect(c, fx - 2, fy - 2, face + 4, face + 4, 10, theme.tint, device ? theme.accent : theme.soft, device ? 1.5 : 2);
        this.dtDrawPortrait(b, fx, fy, face);
        if (device) {
            // Linhas de varredura sobre o rosto.
            for (var ly = fy; ly < fy + face; ly += 2) c.fillRect(fx, ly, face, 1, 'rgba(0, 0, 0, 0.16)');
        }

        // Colunas: identidade (centrada na altura) | corpo (HP/MP e atributos).
        var right = px + pw - 12;
        var bodyX = right - Math.round(pw * 0.31) - 14 - Math.round(pw * 0.265);
        var idX = fx + face + 14;
        this.dtDrawIdentity(b, theme, idX, py + Math.floor((panelH - PANEL_H) / 2), bodyX - 14 - idX);
        this.dtDrawBody(b, bodyX, py, right - bodyX);

        this._dtSignature = this.dtSignature();
        this.resetFontSettings();
    };

    // Carcaca do aparelho: casca, parafusos e pegada a esquerda, LEDs de
    // situacao a direita e a tela de LCD no meio.
    Hud.dtDrawDevice = function (battler, theme, px, py, pw, panelH) {
        var c = this.contents;
        UI.drawDeviceShell(c, px, py, pw, panelH, 12, theme.accent, theme.soft);
        UI.drawScrew(c, px + 14, py + 17, 4.5);
        UI.drawScrew(c, px + 14, py + panelH - 17, 4.5);
        var rows = Math.max(0, Math.floor((panelH - 50) / 6) + 1);
        UI.drawGrip(c, px + 9, py + Math.round((panelH - (rows - 1) * 6 - 3) / 2), 10, rows);
        var status = unitStatus(battler);
        var ledX = px + pw - 15;
        var top = py + 22;
        var step = (panelH - 44) / 2;
        LEDS.forEach(function (led, i) {
            UI.drawLed(c, ledX, Math.round(top + step * i), 4.5, led.rgb, led.on(status));
        });
        UI.drawScreen(c, px + GRIP_W, py + 5, pw - GRIP_W - LED_W, panelH - 10, 8);
    };

    Hud.dtDrawBody = function (battler, x, py, w) {
        var c = this.contents;
        var statsW = Math.round((w - 14) * 0.539);
        var gaugeW = w - 14 - statsW;
        UI.drawValueGauge(c, x, py + 13, gaugeW, GAUGE_H, UI.hpGauge(battler));
        UI.drawValueGauge(c, x, py + PANEL_H - 13 - GAUGE_H, gaugeW, GAUGE_H, UI.mpGauge(battler));
        this.dtDrawStats(battler, x + gaugeW + 14, py, statsW);
    };

    Hud.dtDrawPortrait = function (battler, x, y, size) {
        this.dtWatchImage(portraitBitmap(battler));
        if (battler.isActor()) {
            UI.drawActorPortrait(this, battler, x, y, size);
            return;
        }
        var face = enemyFace(battler);
        if (face) {
            // drawActorPortrait so precisa de faceName()/faceIndex().
            UI.drawActorPortrait(this, {
                faceName: function () { return face.name; },
                faceIndex: function () { return face.index; }
            }, x, y, size);
        } else {
            this.drawEnemyFaceWhenNoFace(battler, x, y, size, size);
        }
    };

    // Linha 1: nome + nivel (+ situacao). Linha 2: classe e estados.
    Hud.dtDrawIdentity = function (battler, theme, x, py, w) {
        var c = this.contents;
        var pills = [];
        var level = unitLevel(battler);
        var device = digivice();
        if (level && !device) pills.push({ text: 'Nv. ' + level, fill: theme.pill, stroke: theme.accent, color: '#ffffff' });
        var status = device ? '' : unitStatus(battler);
        if (status) {
            var style = STATUS_STYLES[status];
            pills.push({ text: status, fill: style.fill, stroke: style.stroke, color: style.color });
        }
        c.fontSize = 12;
        var pillsW = 0;
        pills.forEach(function (pill) {
            pillsW += c.measureTextWidth(pill.text) + 20 + 6;
        });
        var badgeW = device && level ? levelBadgeWidth(c, level) : 0;
        if (badgeW) pillsW += badgeW + 6;
        var name = battler.name();
        var nameW = Math.max(40, w - pillsW - 4);
        fitFont(c, name, nameW, 21, 14);
        c.textColor = '#ffffff';
        c.drawText(name, x, py + 8, nameW, 30);
        var pillX = x + Math.min(c.measureTextWidth(name), nameW) + 10;
        if (badgeW) {
            drawLevelBadge(c, level, pillX, py + 12, badgeW, theme);
            pillX += badgeW + 6;
        }
        pills.forEach(function (pill) {
            pillX += UI.drawPill(c, pill.text, pillX, py + 13, 20, pill.fill, pill.stroke, pill.color, 12, false) + 6;
        });

        var icons = battler.allIcons();
        var step = ICON + 2;
        var slots = Math.max(0, Math.min(icons.length, Math.floor(w * 0.5 / step)));
        var iconsW = slots * step;
        var start = icons.length > slots ? (this._stateIconIndex || 0) % icons.length : 0;
        for (var i = 0; i < slots; i++) {
            UI.drawIconScaled(c, icons[(start + i) % icons.length], x + w - iconsW + i * step, py + 41, ICON);
        }
        this._dtIconOverflow = icons.length > slots;
        var className = unitClassName(battler);
        var classW = w - iconsW - 8;
        fitFont(c, className, classW, 14, 10);
        c.textColor = UI.MUTED;
        c.drawText(className, x, py + 39, classW, 24);
    };

    Hud.dtDrawStats = function (battler, x, py, w) {
        if (digivice()) {
            this.dtDrawLcdStats(battler, x, py, w);
            return;
        }
        var c = this.contents;
        var gap = 6;
        var chipW = Math.floor((w - gap * 2) / 3);
        STAT_ROWS.forEach(function (row, r) {
            var y = r === 0 ? py + 11 : py + PANEL_H - 11 - CHIP_H;
            row.forEach(function (stat, i) {
                var cx = x + i * (chipW + gap);
                UI.fillRoundRect(c, cx, y, chipW, CHIP_H, 7, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
                c.fontSize = 12;
                c.textColor = UI.MUTED;
                c.drawText(stat.label, cx + 8, y, chipW - 16, CHIP_H);
                c.fontSize = 16;
                c.textColor = '#ffffff';
                c.drawText(stat.value(battler), cx + 8, y, chipW - 16, CHIP_H, 'right');
            });
        });
    };

    // Atributos numa faixa unica de LCD, com divisorias (estilo Digivice).
    Hud.dtDrawLcdStats = function (battler, x, py, w) {
        var c = this.contents;
        var theme = this.dtTheme();
        var on = lcdOnColor(theme);
        var off = lcdOff(theme);
        var top = py + 9;
        var h = PANEL_H - 18;
        var ctx = c._context;
        ctx.save();
        UI.chamferPath(ctx, x, top, w, h, 5);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fill();
        ctx.strokeStyle = theme.soft;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        var cw = w / 3;
        var ch = h / 2;
        c.fillRect(x + 6, Math.round(top + ch), w - 12, 1, theme.soft);
        c.fillRect(Math.round(x + cw), top + 5, 1, h - 10, theme.soft);
        c.fillRect(Math.round(x + cw * 2), top + 5, 1, h - 10, theme.soft);
        STAT_ROWS.forEach(function (row, r) {
            row.forEach(function (stat, i) {
                var cx = Math.round(x + i * cw);
                var cy = Math.round(top + r * ch);
                c.fontSize = 11;
                c.textColor = UI.MUTED;
                c.drawText(stat.label, cx + 7, cy, cw - 14, ch);
                drawLcdValue(c, stat.value(battler), cx + cw - 7, cy, ch, cw - 14 - c.measureTextWidth(stat.label) - 6, on, off);
            });
        });
        c._setDirty();
    };

    function lcdOff(theme) {
        var rgb = theme.palette && theme.palette.rgb ? theme.palette.rgb : null;
        if (rgb) return 'rgba(' + rgb + ', 0.07)';
        return theme === THEMES.enemy ? 'rgba(255, 122, 122, 0.07)' : 'rgba(79, 216, 255, 0.07)';
    }

    function lcdOnColor(theme) {
        if (theme.palette && theme.palette.light) return theme.palette.light;
        return theme === THEMES.enemy ? '#ffc0c0' : '#c8f3ff';
    }

    // Valor em LCD alinhado a direita (com "%" pequeno); texto que nao e
    // numero (ex.: "-", "???") ou nao cabe vai em letra normal.
    function drawLcdValue(c, value, right, y, h, maxW, on, off) {
        var text = String(value);
        var pct = /%$/.test(text);
        var num = pct ? text.slice(0, -1) : text;
        if (UI.isLcdText(num)) {
            c.fontSize = 11;
            var pctW = pct ? c.measureTextWidth('%') + 1 : 0;
            var digits = Math.max(num.length, pct ? 2 : 3);
            var size = 14;
            while (size > 9 && UI.lcdWidth(new Array(digits + 1).join('8'), size) + pctW > maxW) size--;
            if (UI.lcdWidth(num, size) + pctW <= maxW) {
                if (pct) {
                    c.textColor = on;
                    c.drawText('%', right - pctW, y + 1, pctW, h, 'right');
                }
                UI.drawLcd(c, num, right - pctW, y + Math.round((h - size) / 2), size, on, off, true, digits);
                return;
            }
        }
        c.fontSize = 15;
        c.textColor = on;
        c.drawText(text, right - maxW, y, maxW, h, 'right');
    }

    // Visor do nivel: "NV" + numero em LCD.
    function levelBadgeWidth(c, level) {
        c.fontSize = 11;
        return Math.ceil(c.measureTextWidth('NV')) + 18 + UI.lcdWidth(String(level), 14);
    }

    function drawLevelBadge(c, level, x, y, w, theme) {
        var h = 21;
        UI.fillRoundRect(c, x, y, w, h, 7, 'rgba(5, 8, 10, 0.95)', theme.soft, 1.2);
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        c.drawText('NV', x + 7, y + 1, w, h);
        UI.drawLcd(c, String(level), x + w - 7, y + 4, 14, lcdOnColor(theme), lcdOff(theme), true);
    }

    // Para a HUD do oponente (DT_OpponentInfo) usar as mesmas medidas.
    Window_SrpgActorCommandStatus.DT_HUD = {
        THEMES: THEMES,
        themeFor: hudTheme,
        PANEL_H: PANEL_H,
        CHIP_H: CHIP_H,
        GAUGE_H: GAUGE_H,
        ICON: ICON
    };

    //=========================================================================
    // Window_DTPassiveHud — passiva do agente (Motivado, Chakra, Por Amor,
    // Ate o Fim!) acima da barra, enquanto ele escolhe para onde andar
    //=========================================================================

    var PASSIVE_W = 224;
    var PASSIVE_PAD = 10;
    var PASSIVE_TILES_Y = 40;   // abaixo do nome da passiva e da divisoria
    var TILE_H = 44;
    var TILE_GAP = 6;
    var CARD_GAP = 6;           // entre paineis e acima da barra
    var CARD_H = PASSIVE_TILES_Y + TILE_H + PASSIVE_PAD;
    var PIP_R = 5;
    var PIP_STEP = 14;

    function stateCounter(battler, stateId) {
        return battler.getStateCounter ? Number(battler.getStateCounter(stateId)) || 0 : 0;
    }

    // Cada passiva: o estado que mostra o painel e os quadros dele (rotulo
    // em cima, numero grande embaixo; embaixo a esquerda, uma observacao ou
    // bolinhas — cheias = ja usadas).
    var PASSIVES = [
        {
            // Motivado: Buraimon e evolucoes.
            stateId: 155,
            tiles: function (b) {
                return [
                    { label: 'Contadores', value: String(stateCounter(b, 155)) },
                    { label: 'Contra-ataque', value: percent(Math.max(0, Math.min(1, b.cnt))) }
                ];
            }
        },
        {
            // Chakra: Shurimon e evolucoes. Mesma conta do evento comum 29
            // (Momiji Oroshi): 1 ataque extra a cada 5 contadores, ate 4 +
            // o bonus de vinculo.
            stateId: 209,
            tiles: function (b) {
                var counters = stateCounter(b, 209);
                var limit = 4 + (b.tagValue ? Number(b.tagValue('bondMomijiExtraLimit')) || 0 : 0);
                return [
                    { label: 'Contadores', value: String(counters) },
                    { label: 'Ataques extras', value: '+' + Math.min(Math.floor(counters / 5), limit), note: 'máx. ' + limit }
                ];
            }
        },
        {
            // Por Amor, Ate o Fim!: Tsukaimon e evolucoes. Variavel 139 =
            // quantos turnos extras pode ganhar, 140 = quantos ja ganhou no
            // turno (as habilidades somam, o fim do turno zera).
            stateId: 147,
            tiles: function () {
                var total = Number($gameVariables.value(139)) || 0;
                var used = Number($gameVariables.value(140)) || 0;
                return [
                    { label: 'Turnos extras', value: used + '/' + total, pips: { count: total, filled: used } }
                ];
            }
        }
    ];

    // Mesma condicao das HUDs antigas: agente ativo escolhendo para onde
    // andar (switch 3007 do SRPG_PhaseSwitches).
    function passiveBattler() {
        if (!$gameSystem.isSRPGMode() || $gameSystem.isSubBattlePhase() !== 'actor_move') return null;
        var event = $gameTemp.activeEvent();
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        if (!unit || unit[0] !== 'actor' || !unit[1] || unit[1].isDead()) return null;
        return unit[1];
    }

    function drawPips(c, pips, x, cy, maxW) {
        var count = Math.min(pips.count, Math.max(1, Math.floor((maxW - PIP_R * 2) / PIP_STEP) + 1));
        var ctx = c._context;
        for (var i = 0; i < count; i++) {
            var used = i < pips.filled;
            ctx.save();
            ctx.beginPath();
            ctx.arc(x + PIP_R + i * PIP_STEP, cy, PIP_R, 0, Math.PI * 2);
            if (used) {
                ctx.fillStyle = UI.GOLD;
                ctx.fill();
            }
            ctx.strokeStyle = used ? UI.GOLD : UI.ACCENT_SOFT;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
        }
        c._setDirty();
    }

    function drawPassiveTile(c, tile, x, y, w, h) {
        UI.fillRoundRect(c, x, y, w, h, 9, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
        var label = tile.label.toUpperCase();
        fitFont(c, label, w - 16, 11, 8);
        c.textColor = UI.MUTED;
        c.drawText(label, x + 8, y + 2, w - 16, 16);

        var outlineColor = c.outlineColor;
        var outlineWidth = c.outlineWidth;
        c.outlineColor = 'rgba(0, 0, 0, 0.85)';
        c.outlineWidth = 4;
        fitFont(c, tile.value, w - 16, 24, 14);
        var valueW = Math.min(c.measureTextWidth(tile.value), w - 16);
        c.textColor = '#ffffff';
        c.drawText(tile.value, x + 8, y + h - 28, w - 16, 26, 'right');
        c.outlineColor = outlineColor;
        c.outlineWidth = outlineWidth;

        var leftW = w - 16 - valueW - 6;
        if (tile.pips && tile.pips.count > 0) {
            drawPips(c, tile.pips, x + 9, y + h - 14, leftW);
        } else if (tile.note) {
            fitFont(c, tile.note, leftW, 11, 8);
            c.textColor = UI.MUTED;
            c.drawText(tile.note, x + 8, y + h - 21, leftW, 16);
        }
    }

    function Window_DTPassiveHud() {
        this.initialize.apply(this, arguments);
    }

    Window_DTPassiveHud.prototype = Object.create(Window_Base.prototype);
    Window_DTPassiveHud.prototype.constructor = Window_DTPassiveHud;

    // Abre na hora e entra com o mesmo fade + deslize da barra.
    Window_DTPassiveHud.prototype.updateOpen = Hud.updateOpen;
    Window_DTPassiveHud.prototype.updateDTIntro = Hud.updateDTIntro;

    // statusWindow: a barra da unidade, para ficar logo acima dela.
    Window_DTPassiveHud.prototype.initialize = function (statusWindow) {
        this._statusWindow = statusWindow || null;
        this._battler = null;
        this._cards = [];
        this._dtSignature = '';
        this._dtIntro = 0;
        this._dtPulse = 0;
        this._dtWasOpen = false;
        Window_Base.prototype.initialize.call(this, 0, 0, PASSIVE_W, CARD_H);
        this.opacity = 0;
        this.openness = 0;
    };

    Window_DTPassiveHud.prototype.standardPadding = function () {
        return 0;
    };

    Window_DTPassiveHud.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        this.updateDTIntro();
    };

    Window_DTPassiveHud.prototype.dtCards = function (battler) {
        return PASSIVES.filter(function (passive) {
            return battler.isStateAffected(passive.stateId) && $dataStates[passive.stateId];
        }).map(function (passive) {
            var state = $dataStates[passive.stateId];
            return { icon: state.iconIndex, name: state.name, tiles: passive.tiles(battler) };
        });
    };

    // Chamado todo frame pela cena: redesenha so quando algum numero muda.
    Window_DTPassiveHud.prototype.dtSync = function (battler) {
        var cards = battler ? this.dtCards(battler) : [];
        if (cards.length === 0) {
            if (this.openness > 0 && !this._closing) this.close();
            return;
        }
        var signature = JSON.stringify(cards);
        if (battler !== this._battler || signature !== this._dtSignature) {
            this._battler = battler;
            this._cards = cards;
            this._dtSignature = signature;
            this.dtLayout();
        }
        if (!this.isOpen() && !this._opening) this.open();
    };

    // Encostado na barra da unidade (mesmo x do painel dela), crescendo
    // para cima.
    Window_DTPassiveHud.prototype.dtLayout = function () {
        var n = this._cards.length;
        var h = n * CARD_H + (n - 1) * CARD_GAP;
        var status = this._statusWindow;
        var x = status ? status.x + status.padding + EDGE : 12;
        var top = status ? status.y + status.padding + EDGE : Graphics.boxHeight - PANEL_H - 12;
        this.move(x, top - CARD_GAP - h, PASSIVE_W, h);
        this.createContents();
        this.refresh();
    };

    Window_DTPassiveHud.prototype.dtColorSubject = function () {
        return this._battler;
    };

    Window_DTPassiveHud.prototype.refresh = function () {
        UI.withTheme(UI.windowTheme(this), function () {
            this.contents.clear();
            this._cards.forEach(function (card, i) {
                this.dtDrawCard(card, i * (CARD_H + CARD_GAP));
            }, this);
            this.resetFontSettings();
        }, this);
    };

    Window_DTPassiveHud.prototype.dtDrawCard = function (card, top) {
        var c = this.contents;
        var theme = hudTheme(this._battler);
        var w = c.width;
        UI.fillRoundRect(c, 1, top + 1, w - 2, CARD_H - 2, 14, PANEL_BG, theme.soft, 2);
        UI.drawCorners(c, 5, top + 5, w - 10, CARD_H - 10, 12, theme.accent);

        var x = PASSIVE_PAD + 2;
        UI.drawIconScaled(c, card.icon, x, top + 8, ICON);
        x += ICON + 8;
        var title = String(card.name).toUpperCase();
        var titleW = w - PASSIVE_PAD - 2 - x;
        fitFont(c, title, titleW, 15, 10);
        c.textColor = theme.accent;
        c.drawText(title, x, top + 5, titleW, 26);
        c.fillRect(PASSIVE_PAD, top + PASSIVE_TILES_Y - 6, w - PASSIVE_PAD * 2, 1, theme.soft);

        var n = card.tiles.length;
        var tileW = Math.floor((w - PASSIVE_PAD * 2 - TILE_GAP * (n - 1)) / n);
        card.tiles.forEach(function (tile, i) {
            drawPassiveTile(c, tile, PASSIVE_PAD + i * (tileW + TILE_GAP), top + PASSIVE_TILES_Y, tileW, TILE_H);
        });
    };

    Window_DTPassiveHud.PASSIVES = PASSIVES;
    window.Window_DTPassiveHud = Window_DTPassiveHud;

    var _Scene_Map_createSrpgActorCommandStatusWindow = Scene_Map.prototype.createSrpgActorCommandStatusWindow;
    Scene_Map.prototype.createSrpgActorCommandStatusWindow = function () {
        _Scene_Map_createSrpgActorCommandStatusWindow.call(this);
        this._dtPassiveHud = new Window_DTPassiveHud(this._mapSrpgActorCommandStatusWindow);
        this.addWindow(this._dtPassiveHud);
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        this.dtSyncPrepareHud();
        _Scene_Map_update.call(this);
        if (this._dtPassiveHud) this._dtPassiveHud.dtSync(passiveBattler());
    };

    //=========================================================================
    // Preparo da batalha — a mesma barra ao escolher um agente
    //=========================================================================

    // Agente ja posicionado (<id:0>): o SRPG_BattlePrepare_DeployWidget abre
    // o menu Trocar Posicao/Remover (e depois a escolha do novo espaco) sem
    // pedir a barra. Agente fixo (<id:N>): o SRPG_BattlePrepare abre a janela
    // de inspecao antiga (SRPG_StatusWindow); no lugar dela, a barra, com o
    // alcance de movimento pintado como no combate.
    var PREPARE_PHASES = ['prepare_unit_actions', 'prepare_unit_move', 'status_window'];

    function prepareUnit() {
        if (!$gameSystem.isSRPGMode() || $gameSystem.isBattlePhase() !== 'battle_prepare') return null;
        if (PREPARE_PHASES.indexOf($gameSystem.isSubBattlePhase()) < 0) return null;
        var event = $gameTemp.activeEvent();
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        return unit && unit[0] === 'actor' && unit[1] ? unit : null;
    }

    function isPrepareActorInspection() {
        return $gameSystem.isSubBattlePhase() === 'status_window' && !!prepareUnit();
    }

    // Pede a barra pelo mesmo flag do SRPG_core (que abre e fecha a janela)
    // e o limpa quando o agente deixa de estar selecionado.
    Scene_Map.prototype.dtSyncPrepareHud = function () {
        var unit = prepareUnit();
        if (unit) {
            if (isPrepareActorInspection()) $gameSystem.clearSrpgStatusWindowNeedRefresh();
            var flag = $gameSystem.srpgActorCommandStatusWindowNeedRefresh();
            if (!flag || !flag[0] || !flag[1] || flag[1][1] !== unit[1]) {
                $gameSystem.setSrpgActorCommandStatusWindowNeedRefresh(unit);
            }
            this._dtPrepareHud = true;
        } else if (this._dtPrepareHud) {
            this._dtPrepareHud = false;
            $gameSystem.clearSrpgActorCommandStatusWindowNeedRefresh();
        }
    };

    // Troca no mesmo frame do clique, antes de a janela antiga abrir.
    var _Game_Player_startMapEvent = Game_Player.prototype.startMapEvent;
    Game_Player.prototype.startMapEvent = function (x, y, triggers, normal) {
        _Game_Player_startMapEvent.call(this, x, y, triggers, normal);
        var scene = SceneManager._scene;
        if (scene instanceof Scene_Map && prepareUnit()) scene.dtSyncPrepareHud();
    };

    // Na inspecao do agente fixo, OK passava a pagina da janela antiga; agora
    // fecha, como o Esc (que o SRPG_StatusWindow ja trata).
    var _Game_Player_triggerAction = Game_Player.prototype.triggerAction;
    Game_Player.prototype.triggerAction = function () {
        if (isPrepareActorInspection() && (Input.isTriggered('ok') || TouchInput.isTriggered())) {
            SoundManager.playCancel();
            $gameTemp.clearActiveEvent();
            $gameSystem.setSubBattlePhase('normal');
            $gameTemp.clearMoveTable();
            return true;
        }
        return _Game_Player_triggerAction.call(this);
    };

    // Eventos comuns que alimentavam as HUDs antigas das passivas.
    var _Game_CommonEvent_isActive = Game_CommonEvent.prototype.isActive;
    Game_CommonEvent.prototype.isActive = function () {
        if (_passiveEvents.indexOf(this._commonEventId) >= 0) return false;
        return _Game_CommonEvent_isActive.call(this);
    };

    //=========================================================================
    // SRD_HUDMaker — oculta o fundo da barra antiga e as HUDs antigas das
    // passivas. As classes de sprite ficam dentro da IIFE do HUDMaker; o
    // acesso e por HUDManager.types.
    //=========================================================================

    function hideHudElement(sprite) {
        sprite._isActive = false;
        sprite.visible = !!($gameTemp && $gameTemp.isManipulatingHud);
    }

    var hudTypes = typeof HUDManager !== 'undefined' && HUDManager.types ? HUDManager.types : null;
    var hudPicture = hudTypes && hudTypes.Picture;
    if (_hiddenImages.length > 0 && hudPicture && hudPicture.class) {
        var pictureProto = hudPicture.class.prototype;
        var _updateActivity = pictureProto.updateActivity;
        pictureProto.updateActivity = function () {
            _updateActivity.call(this);
            if (_hiddenImages.indexOf(String(this.Image)) >= 0) hideHudElement(this);
        };
    }

    if (_passiveHidden.length > 0 && hudTypes) {
        Object.keys(hudTypes).forEach(function (name) {
            var type = hudTypes[name];
            if (!type || !type.class || !type.class.prototype.updateActivity) return;
            var proto = type.class.prototype;
            var _typeUpdateActivity = proto.updateActivity;
            proto.updateActivity = function () {
                _typeUpdateActivity.call(this);
                var condition = String(this._condition || '');
                if (this._dtPassiveCondition !== condition) {
                    this._dtPassiveCondition = condition;
                    this._dtPassiveHidden = _passiveHidden.some(function (text) {
                        return condition.indexOf(text) >= 0;
                    });
                }
                if (this._dtPassiveHidden) hideHudElement(this);
            };
        });
    }
})();
