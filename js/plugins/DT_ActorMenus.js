//=============================================================================
// DT_ActorMenus.js
//=============================================================================
/*:
 * @plugindesc v1.4 Equipamentos, Habilidades e Estado no estilo
 * "Digivice/D-Terminal" (menu e mapa de batalha). Requer DT_DTerminal e
 * DT_MainMenu acima.
 * @author Walter
 *
 * @param Equip Command Icons
 * @text Icones dos comandos de Equipamentos
 * @desc comando=icone separados por ";" (equip, optimize, clear).
 * @default equip=135; optimize=87; clear=95
 *
 * @param Skill Type Icons
 * @text Icones dos tipos de habilidade
 * @desc tipo=icone separados por ";" (ID do tipo no Banco de Dados). Sem
 * icone = icone da 1a habilidade do tipo.
 * @default
 *
 * @param Status Tab Icons
 * @text Icones das abas de Estado
 * @desc aba=icone separados por ";" (general, parameters, attributes,
 * elements, states, passives).
 * @default general=84; parameters=34; attributes=3218; elements=448; states=81; passives=87
 *
 * @param Status Tab Names
 * @text Nomes curtos das abas de Estado
 * @desc aba=nome separados por ";". Sem nome = nome do YEP_StatusMenuCore.
 * @default states=Resistências
 *
 * @param Element Icons
 * @text Icones dos elementos
 * @desc elemento=icone separados por ";" (aba Tipos da tela de Estado).
 * @default 1=416; 2=448; 3=432
 *
 * @param Battle Skill Window
 * @text Visual no mapa de batalha
 * @desc Usa o mesmo visual no menu de acoes da unidade e nas listas de
 * habilidades e itens do mapa de batalha (SRPG).
 * @type boolean
 * @default true
 *
 * @param Battle Command Icons
 * @text Icones do menu de acoes (batalha)
 * @desc comando=icone separados por ";" so para trocar o padrao (attack,
 * skill, item, status_custom, wait...). Vazio = ver a ajuda.
 * @default
 *
 * @help
 * ============================================================================
 * Equipamentos, Habilidades e Estado
 * ============================================================================
 *
 * So muda o visual: comandos e regras continuam vindo do YEP_EquipCore,
 * YEP_ItemCore, YEP_SkillCore, YEP_SkillMasteryLevels, YEP_StatusMenuCore,
 * DreamX_StateDescriptions e do SRPG_core.
 *
 * As tres telas usam o cabecalho do menu principal, uma faixa com o
 * personagem (rosto, nivel, estados, HP/MP e experiencia) e o rodape com os
 * controles. Q / W trocam de personagem. O icone do cabecalho e o da opcao
 * que abriu a tela (Agentes / DigiArchive ou o comando da unidade no mapa
 * de batalha).
 *
 *   Equipamentos  Opcoes em abas, espacos em "chips" e, a direita, o item
 *                 com a comparacao de atributos (atual / novo). A
 *                 comparacao conta os states que o equipamento da
 *                 (Digicores, Defrays e Brincos, via DigicoreSystem).
 *   Habilidades   Tipos em abas, lista (com o nivel de maestria ao lado do
 *                 nome) e detalhes (custo, alcance, acerto, critico, alvo,
 *                 maestria e descricao). Na lista, Esquerda/Direita ou Q/W
 *                 trocam de tipo.
 *   Estado        Abas Geral / Atributos / Tipos / Resistencias / Efeitos.
 *                 Nos parametros, o valor base (classe e nivel) na cor
 *                 normal e, entre parenteses, o que vem de equipamentos,
 *                 estados, buffs e itens permanentes. Na Geral tambem ficam
 *                 as melhorias de itens (DT_DigimonItemTarget).
 *
 * Mapa de batalha (SRPG):
 *   Menu de acoes  Mesmo visual das opcoes do menu de Agentes. Icones:
 *                  habilidades = icone da aba do tipo na tela de
 *                  Habilidades ("Icones dos tipos de habilidade"); Estado e
 *                  Equipamentos = opcoes do DT_AgentSelectLayout; Item =
 *                  menu de itens (DT_MainMenu); os outros (Atacar, Esperar)
 *                  continuam os do BOB_BattleCommandList.
 *   Habilidades    Lista + detalhes, acima ou abaixo da barra de status. As
 *                  informacoes do SRPG_SkillStatusPanel (acerto, critico,
 *                  alcance e custo) ficam nos detalhes.
 *   Itens          Lista + detalhes do menu de itens (DT_ItemMenu). Mostra
 *                  o que a unidade que esta agindo pode usar.
 * O comando "Estado" ja abre a tela de Estado acima. O mapa fica guardado
 * enquanto ela esta aberta: na volta nada e remontado (sem a travada) e o
 * menu de acoes continua no mesmo comando.
 *
 * Defesa M. (parametro 5) nao e mostrada: nao e usada no jogo.
 *
 * Deve ficar abaixo de todos os plugins citados e do DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.drawValueGauge) {
        console.error('DT_ActorMenus: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_ActorMenus');

    function parsePairs(text) {
        var map = {};
        String(text).split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var key = pair.slice(0, cut).trim();
            if (key) map[key] = pair.slice(cut + 1).trim();
        });
        return map;
    }

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    // Parametro "number[]" de outro plugin ("[\"0\",\"1\"]").
    function parseList(text) {
        try {
            return JSON.parse(text).map(Number);
        } catch (e) {
            return null;
        }
    }

    var _equipIcons = parsePairs(paramText('Equip Command Icons', 'equip=135; optimize=87; clear=95'));
    // Chave numerica: "02=950" vale para o tipo 2.
    var _stypeIcons = {};
    (function (raw) {
        Object.keys(raw).forEach(function (key) {
            if (/^\d+$/.test(key)) _stypeIcons[Number(key)] = raw[key];
        });
    })(parsePairs(paramText('Skill Type Icons', '')));
    var _statusIcons = parsePairs(paramText('Status Tab Icons', 'general=84; parameters=34; attributes=3218; elements=448; states=81; passives=87'));
    var _statusNames = parsePairs(paramText('Status Tab Names', 'states=Resistências'));
    var _elementIcons = parsePairs(paramText('Element Icons', '1=416; 2=448; 3=432'));
    var _battleSkill = paramText('Battle Skill Window', 'true') !== 'false';

    // Icones do cabecalho = icone da opcao que abriu a tela. Quem abre
    // (opcoes do DT_AgentSelectLayout, comando "Estado" da unidade no mapa
    // de batalha) deixa { symbol, icon } em $gameTemp._dtAccessIcon. Sem
    // isso, vale o icone do comando no menu principal (DT_MainMenu).
    var _menuIcons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');

    function menuIcon(key, fallback) {
        var value = Number(_menuIcons[key] || 0);
        return value > 0 ? value : fallback;
    }

    function accessIcon(symbol, fallback) {
        var access = $gameTemp._dtAccessIcon;
        $gameTemp._dtAccessIcon = null;
        if (access && access.symbol === symbol && access.icon > 0) return access.icon;
        return menuIcon(symbol, fallback);
    }

    // Defesa M. (param 5) nao e usada no jogo.
    var HIDDEN_PARAMS = [5];
    var DEFAULT_PARAMS = [0, 1, 2, 3, 4, 6, 7];

    function visibleParams(list) {
        return (list || DEFAULT_PARAMS).filter(function (id) {
            return id >= 0 && id < 8 && HIDDEN_PARAMS.indexOf(id) < 0;
        });
    }

    // Mesmos atributos escolhidos no ALOE_X_YEP_Equip_StatusMenu_InBattleStatus.
    var _aloeParams = PluginManager.parameters('ALOE_X_YEP_Equip_StatusMenu_InBattleStatus');
    var EQUIP_PARAMS = visibleParams(parseList(_aloeParams.EquipParameters));
    var STATUS_PARAMS = visibleParams(parseList(_aloeParams.StatusGeneralParameters));

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var STRIP_H = 74;
    var TAB_ROW_H = 48;
    var TABS_H = TAB_ROW_H + 16 - 6;
    var SKILL_ROW_H = 46;
    var EQUIP_ITEM_ROW_H = 44;
    var TABLE_ROW_H = 24;
    var DETAIL_MARGIN = 18;
    var BATTLE_HEAD_H = 52;
    var BATTLE_LIST_W = 404;
    var LOCK_ICON = 2530;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var MP_COLOR = '#c49bff';
    // No mapa de batalha nao ha o fundo escurecido do menu: painel mais
    // opaco para o mapa nao atrapalhar a leitura.
    var BATTLE_PANEL_BG = 'rgba(8, 16, 34, 0.96)';

    //=========================================================================
    // Layout — retangulos visiveis dos paineis. Janelas com skinWindow
    // desenham o painel 3 px para dentro; as Window_DTPanel, 9 px.
    //=========================================================================

    function makeLayout(fullWidthTabs) {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var stripY = 12 + HEADER_H - 9 + GAP;
        var bodyY = stripY + STRIP_H + GAP;
        var bottom = footerY - 6;
        var innerW = w - EDGE * 2;
        var leftW = Math.floor((innerW - GAP) / 2);
        var rightX = EDGE + leftW + GAP;
        var listY = bodyY + TABS_H + GAP;
        return {
            strip: { x: EDGE, y: stripY, w: innerW, h: STRIP_H },
            tabs: { x: EDGE, y: bodyY, w: fullWidthTabs ? innerW : leftW, h: TABS_H },
            list: { x: EDGE, y: listY, w: leftW, h: bottom - listY },
            side: { x: rightX, y: bodyY, w: w - EDGE - rightX, h: bottom - bodyY },
            content: { x: EDGE, y: listY, w: innerW, h: bottom - listY },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function panelRect(p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    }

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function signed(n) {
        return (n > 0 ? '+' : '') + n;
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
    }

    function firstIconCode(text) {
        var match = /\\i\[(\d+)\]/i.exec(String(text || ''));
        return match ? Number(match[1]) : 0;
    }

    // Icone do comando atual (BOB_BattleCommandList guarda em .icon; senao,
    // um \i[] no nome).
    function currentCommandIcon(win) {
        if (!win || win.index() < 0) return 0;
        var command = win._list ? win._list[win.index()] : null;
        if (command && Number(command.icon) > 0) return Number(command.icon);
        return firstIconCode(win.commandName(win.index()));
    }

    function percentText(rate) {
        var value = Math.round(rate * 1000) / 10;
        return (value % 1 === 0 ? String(value) : value.toFixed(1)) + '%';
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Icone ampliado sem suavizar (pixel art nitida).
    function drawIconCrisp(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var ctx = bitmap._context;
        var smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        UI.drawIconScaled(bitmap, iconIndex, x, y, size);
        ctx.imageSmoothingEnabled = smooth;
    }

    function drawDot(bitmap, cx, cy, r, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // "X" desenhado (a fonte do jogo pode nao ter o caractere).
    function drawCross(bitmap, cx, cy, color, r) {
        r = r || 6;
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = r > 8 ? 3.5 : 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r);
        ctx.lineTo(cx + r, cy + r);
        ctx.moveTo(cx + r, cy - r);
        ctx.lineTo(cx - r, cy + r);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Setinha para a direita ("atual > novo").
    function drawCaret(bitmap, x, cy, color, s) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - s);
        ctx.lineTo(x + s, cy);
        ctx.lineTo(x, cy + s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Contador pequeno no canto da aba; right = borda direita.
    function drawBadge(bitmap, text, right, y, strong) {
        bitmap.fontSize = 11;
        var w = Math.max(18, bitmap.measureTextWidth(text) + 10);
        // Texto escuro em 11 px some na fonte pixelada: sempre branco.
        UI.fillRoundRect(bitmap, right - w, y, w, 16, 8,
            strong ? UI.accent(0.50) : UI.accent(0.22), strong ? UI.ACCENT : null, 1);
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, right - w, y, w, 16, 'center');
    }

    function drawChip(bitmap, x, y, w, h, selected) {
        UI.fillRoundRect(bitmap, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
    }

    function drawSectionTitle(bitmap, text, x, y, w, right) {
        bitmap.fontSize = 13;
        bitmap.textColor = UI.ACCENT;
        bitmap.drawText(text, x, y, w, 18);
        if (right) {
            bitmap.textColor = UI.MUTED;
            bitmap.drawText(right, x, y, w, 18, 'right');
        }
    }

    // Quebra o texto em linhas que cabem em maxWidth (fonte atual do bitmap).
    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        var current = '';
        String(text).split(/\s+/).forEach(function (word) {
            if (!word) return;
            var candidate = current ? current + ' ' + word : word;
            if (current && bitmap.measureTextWidth(candidate) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines;
    }

    function chipStyle(fill, stroke, color) {
        return { fill: fill, stroke: stroke, color: color };
    }

    // Cor do tema atual (personagem da tela/janela; ver DT_CharacterColors).
    function styleAccent() {
        return chipStyle(UI.accent(0.14), UI.ACCENT, UI.ACCENT);
    }

    var STYLE_GOLD = chipStyle('rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT);
    var STYLE_MUTED = chipStyle('rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.22)', UI.MUTED);
    var STYLE_GOOD = chipStyle('rgba(157, 255, 176, 0.14)', GOOD, GOOD);
    var STYLE_BAD = chipStyle('rgba(255, 122, 122, 0.16)', UI.POWER, BAD);

    // Selos em linha, quebrando dentro de maxWidth. Devolve onde terminaram.
    function drawPills(bitmap, pills, x, y, maxWidth, maxRows) {
        var px = x;
        var py = y;
        var rows = 1;
        var bottom = y;
        pills.forEach(function (pill) {
            bitmap.fontSize = 12;
            var pw = bitmap.measureTextWidth(pill.text) + 20;
            if (px > x && px + pw > x + maxWidth) {
                if (rows >= maxRows) return;
                rows++;
                px = x;
                py += 28;
            }
            px += UI.drawPill(bitmap, pill.text, px, py, 22, pill.style.fill, pill.style.stroke, pill.style.color, 12, false) + 6;
            bottom = py + 22;
        });
        return bottom;
    }

    // Cantoneiras como sprite filho de uma janela; refeitas se ela mudar de
    // tamanho.
    function attachCorners(win) {
        if (!win._dtCorners) {
            win._dtCorners = new Sprite();
            win.addChild(win._dtCorners);
        }
        var sprite = win._dtCorners;
        var color = UI.windowTheme(win).color;
        if (sprite._w === win.width && sprite._h === win.height && sprite._color === color) return;
        sprite._w = win.width;
        sprite._h = win.height;
        sprite._color = color;
        var bitmap = new Bitmap(Math.max(1, win.width), Math.max(1, win.height));
        UI.drawCorners(bitmap, 4, 4, win.width - 8, win.height - 8, 12, color);
        sprite.bitmap = bitmap;
    }

    // Brilho pulsando em volta do item selecionado (no lugar do cursor).
    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win, ix, iy) {
        var glow = win._dtGlow;
        if (!glow) return;
        var index = win.index();
        if (!win.active || !win.visible || index < 0 || index >= win.maxItems() || !win.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = win.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > win.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        var color = UI.windowTheme(win).color;
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height || glow._color !== color) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, ix, iy, rect.width - ix * 2, rect.height - iy * 2, 10, null, color, 2.5);
            glow.bitmap = bitmap;
            glow._color = color;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    // Selo de rolagem: setinha + quantos itens faltam ver, embaixo (itens
    // abaixo) e em cima (itens acima), quando a lista nao cabe na janela.
    function attachScrollHints(win) {
        win._dtScrollUp = createScrollHint(-1);
        win._dtScrollDown = createScrollHint(1);
        win.addChild(win._dtScrollUp);
        win.addChild(win._dtScrollDown);
    }

    function createScrollHint(dir) {
        var sprite = new Sprite();
        sprite._dtDir = dir;
        sprite._dtCount = -1;
        sprite.visible = false;
        return sprite;
    }

    function drawChevron(bitmap, cx, cy, dir, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 2 * dir);
        ctx.lineTo(cx, cy + 2 * dir);
        ctx.lineTo(cx + 4, cy - 2 * dir);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawScrollHint(sprite, count, color) {
        var text = '+' + count + (sprite._dtDir > 0 ? ' abaixo' : ' acima');
        var h = 20;
        var measure = new Bitmap(1, 1);
        measure.fontSize = 12;
        var w = 34 + Math.ceil(measure.measureTextWidth(text));
        var bitmap = new Bitmap(w, h);
        UI.fillRoundRect(bitmap, 1, 1, w - 2, h - 2, (h - 2) / 2, 'rgba(8, 16, 34, 0.96)', color, 1.5);
        drawChevron(bitmap, 13, h / 2, sprite._dtDir, color);
        bitmap.fontSize = 12;
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, 23, 0, w - 29, h);
        sprite.bitmap = bitmap;
        sprite._dtCount = count;
        sprite._dtColor = color;
    }

    function placeScrollHint(win, sprite, count) {
        sprite.visible = count > 0;
        if (!sprite.visible) return;
        var color = UI.windowTheme(win).color;
        if (sprite._dtCount !== count || sprite._dtColor !== color) drawScrollHint(sprite, count, color);
        // Centrado na borda do painel (como uma aba), balancando de leve.
        var h = sprite.bitmap.height;
        var bob = Math.round(Math.sin(Graphics.frameCount / 10) + 1) * sprite._dtDir;
        sprite.x = Math.floor((win.width - sprite.bitmap.width) / 2);
        sprite.y = sprite._dtDir > 0 ? win.height - Math.round(h / 2) - 7 + bob : 7 - Math.round(h / 2) + bob;
    }

    function updateScrollHints(win) {
        if (!win._dtScrollDown) return;
        var show = win.visible && win.isOpen() && win.maxItems() > 0;
        var cols = win.maxCols();
        var top = win.topRow();
        var above = show ? top * cols : 0;
        var below = show ? Math.max(0, win.maxItems() - (top + win.maxPageRows()) * cols) : 0;
        placeScrollHint(win, win._dtScrollUp, above);
        placeScrollHint(win, win._dtScrollDown, below);
        // As setas do windowskin ficam no lugar do selo.
        win.upArrowVisible = false;
        win.downArrowVisible = false;
    }

    // Redesenha o item que perdeu e o que ganhou a selecao.
    function redrawSelection(win, last, index) {
        if (last === index || !win.contents) return;
        if (last >= 0 && last < win.maxItems()) win.redrawItem(last);
        if (index >= 0 && index < win.maxItems()) win.redrawItem(index);
    }

    function redrawCurrent(win) {
        var index = win.index();
        if (win.contents && index >= 0 && index < win.maxItems()) win.redrawItem(index);
    }

    // As quebras (\n e <br>) das descricoes foram feitas para a janela de
    // ajuda antiga, mais larga. Aqui o texto e redistribuido: so continua
    // quebrando a linha depois de fim de frase (". ! ? : )").
    function descriptionText(text) {
        text = String(text || '').replace(/\r/g, '');
        text = text.replace(/[ \t]*(?:<br>|\n)[ \t]*/gi, '<dtbr>').replace(/(?:<dtbr>)+/g, '<dtbr>');
        text = text.replace(/([.!?:)])<dtbr>/g, '$1<br>').replace(/<dtbr>/g, ' ');
        return text.replace(/[ \t]{2,}/g, ' ').trim();
    }

    //=========================================================================
    // Texto com codigos (\i[], \c[]) e quebra automatica do YEP_MessageCore,
    // limitado a uma area: desenha num bitmap de rascunho e copia so o que
    // cabe (reduzindo a fonte antes de cortar).
    //=========================================================================

    function applyRichText(proto) {
        var baseNewLine = proto.processNewLine;

        // O RS_MessageAlign faz todo drawTextEx comecar em textPadding * 2,
        // ignorando o x pedido.
        proto.processAlign = function () {
        };

        proto.standardFontSize = function () {
            return this._dtFontSize || 17;
        };

        proto.wordwrapWidth = function () {
            return this._dtWrapRight || this.contents.width;
        };

        // Icones no meio do texto proporcionais a fonte. _checkWordWrapMode:
        // o YEP_MessageCore esta so medindo uma palavra.
        proto.processDrawIcon = function (iconIndex, textState) {
            var size = Math.min(22, this.contents.fontSize + 5);
            if (!this._checkWordWrapMode) {
                var h = textState.height || this.lineHeight();
                UI.drawIconScaled(this.contents, iconIndex, textState.x + 1, textState.y + Math.floor((h - size) / 2), size);
            }
            textState.x += size + 4;
        };

        // Guarda onde o texto terminou (o drawTextEx so devolve a largura).
        proto.processNewLine = function (textState) {
            baseNewLine.call(this, textState);
            if (!this._checkWordWrapMode) this._dtTextY = Math.max(this._dtTextY || 0, textState.y);
        };

        // Devolve a altura onde o texto terminou.
        proto.drawRichText = function (text, x, y, right, bottom, sizes) {
            var real = this.contents;
            if (!text || bottom - y < 12) return y;
            var scratch = this._dtScratch;
            if (!scratch || scratch.width !== real.width || scratch.height !== real.height) {
                scratch = this._dtScratch = new Bitmap(real.width, real.height);
            }
            sizes = sizes || [17, 15, 14];
            var endY = y;
            this._dtWrapRight = right;
            Object.defineProperty(this, 'contents', { value: scratch, configurable: true, writable: true });
            try {
                for (var i = 0; i < sizes.length; i++) {
                    scratch.clear();
                    this._dtFontSize = sizes[i];
                    this._dtTextY = y;
                    this.drawTextEx('<WordWrap>' + text, x, y);
                    endY = this._dtTextY + sizes[i] + 8;
                    if (endY <= bottom) break;
                }
            } finally {
                delete this.contents;
                this._dtFontSize = 0;
                this._dtWrapRight = 0;
            }
            var h = Math.min(bottom, endY) - y;
            if (h > 0) real.blt(scratch, 0, y, real.width, h, 0, y);
            this.resetFontSettings();
            return Math.min(bottom, endY);
        };
    }

    function Window_DTRichPanel() {
        this.initialize.apply(this, arguments);
    }

    Window_DTRichPanel.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTRichPanel.prototype.constructor = Window_DTRichPanel;
    applyRichText(Window_DTRichPanel.prototype);

    //=========================================================================
    // Dados
    //=========================================================================

    var SKILL_OCCASIONS = ['Uso: mapa e batalha', 'Uso: em batalha', 'Uso: fora de batalha', 'Não pode ser usada'];

    var SCOPES = {
        1: '1 inimigo',
        2: 'Todos os inimigos',
        3: '1 inimigo aleatório',
        4: '2 inimigos aleatórios',
        5: '3 inimigos aleatórios',
        6: '4 inimigos aleatórios',
        7: '1 aliado',
        8: 'Todos os aliados',
        9: '1 aliado caído',
        10: 'Aliados caídos',
        11: 'O próprio usuário'
    };

    var DAMAGE_TYPES = {
        1: 'Dano em HP',
        2: 'Dano em MP',
        3: 'Recupera HP',
        4: 'Recupera MP',
        5: 'Absorve HP',
        6: 'Absorve MP'
    };

    var PARAM_SHORT = { 0: 'HP', 1: 'MP', 2: 'ATK', 3: 'DEF', 4: 'MOV', 6: 'AGI', 7: 'SOR' };

    var EQUIP_COMMAND_TEXT = {
        equip: 'Escolha um espaço e troque o equipamento.',
        optimize: 'Equipa automaticamente os melhores itens da bolsa.',
        clear: 'Remove todos os equipamentos que podem ser removidos.',
        cancel: 'Volta para a tela anterior.'
    };

    var STATUS_TAB_TEXT = {
        general: 'Parâmetros, experiência e perfil',
        parameters: 'Parâmetros do personagem',
        attributes: 'Acerto, crítico, evasão e outras taxas',
        elements: 'Dano recebido de cada tipo',
        states: 'Chance de sofrer cada estado',
        passives: 'Efeitos ativos no momento'
    };

    var ATTRIBUTE_HELP = {
        hit: 'Chance de acertar ataques físicos.',
        eva: 'Chance de esquivar de ataques físicos.',
        cri: 'Chance de causar dano crítico.',
        cev: 'Chance de evitar golpes críticos.',
        mev: 'Chance de esquivar de habilidades.',
        mrf: 'Chance de refletir habilidades.',
        cnt: 'Chance de contra-atacar.',
        hrg: 'HP recuperado a cada turno.',
        mrg: 'MP recuperado a cada turno.',
        trg: 'TP recuperado a cada turno.',
        tgr: 'Chance de virar alvo dos inimigos.',
        grd: 'Redução de dano ao defender.',
        rec: 'Eficiência das curas recebidas.',
        pha: 'Eficiência dos itens usados.',
        mcr: 'Multiplicador do custo de MP.',
        tcr: 'Multiplicador do TP recebido.',
        pdr: 'Dano físico recebido.',
        mdr: 'Dano de habilidades recebido.',
        fdr: 'Dano recebido do terreno.',
        exr: 'Multiplicador da experiência recebida.'
    };

    function expRate(actor) {
        if (actor.isMaxLevel()) return 1;
        var base = actor.expForLevel(actor.level);
        var span = actor.nextLevelExp() - base;
        if (!(span > 0)) return 0;
        return Math.max(0, Math.min(1, (actor.currentExp() - base) / span));
    }

    function partyParamMax(actor) {
        var max = [1, 1, 1, 1, 1, 1, 1, 1];
        var members = $gameParty.allMembers().slice();
        if (actor && members.indexOf(actor) < 0) members.push(actor);
        members.forEach(function (member) {
            for (var i = 0; i < 8; i++) max[i] = Math.max(max[i], member.param(i));
        });
        return max;
    }

    function rateVerdict(rate, kind) {
        if (rate <= 0) return { text: 'IMUNE', style: STYLE_GOOD, color: GOOD };
        if (rate < 0.995) return { text: 'RESISTENTE', style: STYLE_GOOD, color: GOOD };
        if (rate > 1.005) return { text: kind === 'state' ? 'VULNERÁVEL' : 'FRAQUEZA', style: STYLE_BAD, color: BAD };
        return { text: 'NORMAL', style: STYLE_MUTED, color: '#ffffff' };
    }

    // Colunas do YEP_StatusMenuCore (Element/States/Attributes Column 1-4).
    function columnsOf(prefix) {
        var list = [];
        if (typeof Yanfly === 'undefined' || !Yanfly.Param) return list;
        [1, 2, 3, 4].forEach(function (n) {
            (Yanfly.Param[prefix + n] || []).forEach(function (value) {
                value = String(value).trim();
                if (value) list.push(value);
            });
        });
        return list;
    }

    function passiveStates(actor) {
        if (!actor) return [];
        return actor.statusMenuDescriptionStates ? actor.statusMenuDescriptionStates() : actor.states();
    }

    // Habilidades

    function isPassive(skill) {
        return skill.occasion === 3;
    }

    function countSkillsText(n) {
        return n === 1 ? '1 habilidade' : n + ' habilidades';
    }

    function skillCosts(actor, skill) {
        var parts = [];
        if (!actor) return parts;
        var mp = actor.skillMpCost(skill);
        var tp = actor.skillTpCost(skill);
        var hp = actor.skillHpCost ? actor.skillHpCost(skill) : 0;
        if (mp > 0) parts.push({ text: mp + ' ' + TextManager.mpA, color: MP_COLOR });
        if (tp > 0) parts.push({ text: tp + ' ' + TextManager.tpA, color: GOOD });
        if (hp > 0) parts.push({ text: hp + ' ' + TextManager.hpA, color: '#ffb0b0' });
        return parts;
    }

    // Mesma conta do SRPG_SkillStatusPanel.
    function skillHitRate(actor, skill) {
        var hasDamage = !!(skill.damage && skill.damage.type > 0);
        if (!hasDamage && !(skill.successRate > 0)) return null;
        try {
            var action = new Game_Action(actor);
            action.setItemObject(skill);
            return action.itemHit();
        } catch (e) {
            return skill.successRate / 100;
        }
    }

    var _defaultRange = Number(PluginManager.parameters('SRPG_RangeControl')['Default Range'] || 1);

    // Alcance-base (regra do SRPG_RangeControl sem os bonus de batalha): o
    // srpgSkillRange de algumas habilidades le a unidade ativa do mapa e
    // falha fora da batalha.
    function baseSkillRange(actor, skill) {
        var meta = skill.meta || {};
        var range = _defaultRange;
        if (Number(meta.srpgRange) === -1) {
            var weapon = actor.weapons()[0];
            if (weapon && weapon.meta.weaponRange) range = Number(weapon.meta.weaponRange);
            else if (actor.currentClass().meta.weaponRange) range = Number(actor.currentClass().meta.weaponRange);
            else if (actor.actor().meta.weaponRange) range = Number(actor.actor().meta.weaponRange);
        } else if (meta.srpgRange) {
            range = Number(meta.srpgRange);
        }
        try {
            if (actor.srpgRangePlus) range += actor.srpgRangePlus();
        } catch (e) {
            // so o alcance da habilidade
        }
        return range;
    }

    function skillRangeInfo(actor, skill) {
        if (!actor || !actor.srpgSkillRange) return null;
        var max;
        var min;
        try {
            max = actor.srpgSkillRange(skill);
        } catch (e) {
            max = baseSkillRange(actor, skill);
        }
        try {
            min = actor.srpgSkillMinRange ? actor.srpgSkillMinRange(skill) : 0;
        } catch (e) {
            min = Number(skill.meta && skill.meta.srpgMinRange) || 0;
        }
        if (!(max >= 0)) return null;
        var text = min > 0 && min <= max ? min + '-' + max : String(max);
        var area = Number(skill.meta && skill.meta.srpgAreaRange) || 0;
        return { text: text, area: area };
    }

    function masteryInfo(actor, skill) {
        if (!actor || !actor.skillMasteryLevel || !(skill.masteryMaxLevel > 0)) return null;
        var maxed = actor.isMaxedSkillMasteryLevel(skill);
        return {
            level: actor.skillMasteryLevel(skill),
            max: skill.masteryMaxLevel,
            maxed: maxed,
            rate: maxed ? 1 : Math.max(0, Math.min(1, actor.skillMasteryRate(skill)))
        };
    }

    // Mesmo filtro da lista (YEP_SkillCore + BOB_BattleCommandList).
    function skillsOfType(actor, stypeId) {
        if (!actor) return [];
        var probe = Object.create(Window_SkillList.prototype);
        probe._actor = actor;
        probe._stypeId = stypeId;
        return actor.skills().filter(function (skill) {
            try {
                return probe.includes(skill);
            } catch (e) {
                return skill.stypeId === stypeId;
            }
        });
    }

    var _stypeIconCache = {};

    function skillTypeIcon(stypeId, actor) {
        var value = Number(_stypeIcons[stypeId] || 0);
        if (value > 0) return value;
        var own = actor ? skillsOfType(actor, stypeId).filter(function (skill) {
            return skill.iconIndex > 0;
        })[0] : null;
        if (own) return own.iconIndex;
        if (_stypeIconCache[stypeId] === undefined) {
            _stypeIconCache[stypeId] = 0;
            $dataSkills.some(function (skill) {
                if (!skill || skill.stypeId !== stypeId || !skill.iconIndex) return false;
                _stypeIconCache[stypeId] = skill.iconIndex;
                return true;
            });
        }
        return _stypeIconCache[stypeId];
    }

    // Equipamentos

    function equipTypeLabel(item) {
        if (DataManager.isWeapon(item)) {
            return $dataSystem.weaponTypes[item.wtypeId] || $dataSystem.equipTypes[item.etypeId] || 'Arma';
        }
        if (DataManager.isArmor(item)) {
            return $dataSystem.equipTypes[item.etypeId] || $dataSystem.armorTypes[item.atypeId] || 'Equipamento';
        }
        return '';
    }

    // States que o equipamento da (Digicores, Defrays, Brincos...): o
    // DigicoreSystem aplica a troca na copia usada na comparacao.
    function previewEquipStates(actor, temp) {
        if (actor && temp && window.DigicoreSystem && DigicoreSystem.previewEquipChange) {
            DigicoreSystem.previewEquipChange(actor, temp);
        }
        return temp;
    }

    // Copia do ator sem o item do espaco (ou sem nenhum, slotIndex < 0) e
    // sem os states que eles dao: o que sobra do bonus e o que eles dao.
    function actorWithout(actor, slotIndex) {
        var copy = JsonEx.makeDeepCopy(actor);
        actor.equips().forEach(function (item, i) {
            if (item && (slotIndex < 0 || i === slotIndex)) copy.forceChangeEquip(i, null);
        });
        return previewEquipStates(actor, copy);
    }

    function itemBonusText(item) {
        if (!item || !item.params) return '';
        var parts = [];
        EQUIP_PARAMS.forEach(function (paramId) {
            var value = item.params[paramId];
            if (value && parts.length < 2) parts.push((PARAM_SHORT[paramId] || TextManager.param(paramId)) + ' ' + signed(value));
        });
        return parts.join('  ');
    }

    function showsQuantity(item) {
        if (!item || DataManager.isIndependent(item)) return false;
        return $gameParty.numItems(item) > 1;
    }

    function slotTypeName(actor, index) {
        if (!actor || index < 0) return '';
        return $dataSystem.equipTypes[actor.equipSlots()[index]] || '';
    }

    //=========================================================================
    // Window_DTActorStrip — faixa do personagem (rosto, nome, nivel,
    // estados, HP/MP e experiencia). Faz o papel do Window_SkillStatus.
    //=========================================================================

    function Window_DTActorStrip() {
        this.initialize.apply(this, arguments);
    }

    Window_DTActorStrip.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTActorStrip.prototype.constructor = Window_DTActorStrip;

    Window_DTActorStrip.prototype.initialize = function (x, y, width, height) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._actor = null;
        this._pulse = 0;
        this._waitingFace = '';
        this.refresh();
    };

    Window_DTActorStrip.prototype.setActor = function (actor) {
        if (this._actor === actor) return;
        if (this._actor) this._pulse = 10;
        this._actor = actor;
        this.refresh();
    };

    Window_DTActorStrip.prototype.reserveFaceImages = function () {
    };

    // Piscada curta ao trocar de personagem (Q / W).
    Window_DTActorStrip.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (this._pulse > 0) {
            this._pulse--;
            this.contentsOpacity = 255 - this._pulse * 8;
        }
    };

    // Rosto ainda carregando: redesenha quando chegar.
    Window_DTActorStrip.prototype.watchFace = function (actor) {
        var name = actor.faceName();
        if (!name || this._waitingFace === name) return;
        var bitmap = ImageManager.loadFace(name);
        if (bitmap.isReady()) return;
        this._waitingFace = name;
        var win = this;
        bitmap.addLoadListener(function () {
            win._waitingFace = '';
            if (win._actor === actor) win.refresh();
        });
    };

    Window_DTActorStrip.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 12, UI.ACCENT);
        var actor = this._actor;
        if (!actor) return;
        this.watchFace(actor);
        var size = c.height - 24;
        var px = 14;
        var py = Math.floor((c.height - size) / 2);
        UI.fillRoundRect(c, px - 2, py - 2, size + 4, size + 4, 10, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        UI.drawActorPortrait(this, actor, px, py, size);

        var tx = px + size + 14;
        var gx = Math.floor(c.width * 0.42);
        var gw = Math.min(240, Math.floor(c.width * 0.31));
        var ex = gx + gw + 20;
        this.drawIdentity(actor, tx, gx - 16 - tx);
        UI.drawValueGauge(c, gx, 13, gw, 20, UI.hpGauge(actor));
        UI.drawValueGauge(c, gx, c.height - 33, gw, 20, UI.mpGauge(actor));
        this.drawExp(actor, ex, c.width - 18 - ex);
        this.resetFontSettings();
    };

    Window_DTActorStrip.prototype.drawIdentity = function (actor, x, w) {
        var c = this.contents;
        var level = 'Nv. ' + actor.level;
        c.fontSize = 13;
        var pillW = c.measureTextWidth(level) + 20;
        var nameW = w - pillW - 10;
        fitFont(c, actor.name(), nameW, 22, 15);
        c.textColor = '#ffffff';
        c.drawText(actor.name(), x, 6, nameW, 30);
        var drawnW = Math.min(c.measureTextWidth(actor.name()), nameW);
        UI.drawPill(c, level, x + drawnW + 10, 11, 21, UI.accent(0.22), UI.ACCENT, '#ffffff', 13, false);
        // Classe a esquerda; estados a direita, na mesma linha.
        var icons = actor.allIcons();
        var shown = Math.max(0, Math.min(icons.length, Math.floor(w * 0.5 / 22)));
        var iconsW = shown * 22;
        for (var i = 0; i < shown; i++) {
            UI.drawIconScaled(c, icons[i], x + w - iconsW + i * 22, 43, 20);
        }
        var className = actor.currentClass() ? actor.currentClass().name : '';
        fitFont(c, className, w - iconsW - 8, 14, 10);
        c.textColor = UI.MUTED;
        c.drawText(className, x, 40, w - iconsW - 8, 24);
    };

    Window_DTActorStrip.prototype.drawExp = function (actor, x, w) {
        var c = this.contents;
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        if (actor.isMaxLevel()) {
            c.drawText('NÍVEL MÁXIMO', x, 10, w, 16);
            UI.drawBar(c, x, 34, w, 6, 1);
        } else {
            c.drawText('PRÓX. NÍVEL', x, 10, w, 16);
            c.fontSize = 15;
            c.textColor = '#ffffff';
            c.drawText(UI.formatNumber(actor.nextRequiredExp()) + ' EXP', x, 7, w, 20, 'right');
            UI.drawBar(c, x, 34, w, 6, expRate(actor));
        }
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        c.drawText('EXP TOTAL', x, 46, w, 16);
        c.textColor = '#c9d6e3';
        c.drawText(UI.formatNumber(actor.currentExp()), x, 46, w, 16, 'right');
    };

    //=========================================================================
    // Abas horizontais (mesmo visual das abas do menu de itens). Usado nas
    // opcoes de Equipamentos, nos tipos de Habilidade e nas abas de Estado.
    //=========================================================================

    function drawTabIcon(bitmap, icon, x, y, size) {
        if (icon === 'cross') {
            drawCross(bitmap, x + size / 2, y + size / 2, UI.MUTED, Math.round(size / 4));
        } else {
            UI.drawIconScaled(bitmap, icon, x, y, size);
        }
    }

    function drawTab(win, index) {
        var rect = win.itemRect(index);
        var c = win.contents;
        var current = index === win.index();
        var enabled = win.isCommandEnabled(index);
        var icon = win.tabIcon(index);
        var label = win.tabLabel(index);
        var badge = win.tabBadge ? win.tabBadge(index) : '';
        var x = rect.x + 1;
        var y = rect.y + 2;
        var w = rect.width - 2;
        var h = rect.height - 4;
        var fill = 'rgba(255, 255, 255, 0.05)';
        if (current) fill = win.active ? UI.accent(0.22) : UI.accent(0.12);
        UI.fillRoundRect(c, x, y, w, h, 10, fill, current ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        // Aba aberta enquanto o painel de baixo esta ativo: tracinho embaixo.
        if (current && !win.active) UI.fillRoundRect(c, x + w / 2 - 16, y + h - 4, 32, 3, 1.5, UI.ACCENT, null);
        c.paintOpacity = enabled ? 255 : 110;
        var color = current ? '#ffffff' : (enabled ? '#c9d6e3' : UI.MUTED);
        if (w >= 120) {
            // Aba larga: icone a esquerda do nome.
            fitFont(c, label, w - 52, 16, 11);
            var tw = Math.min(c.measureTextWidth(label), w - 52);
            var sx = x + Math.floor((w - 34 - tw) / 2);
            drawTabIcon(c, icon, sx, y + Math.floor((h - 26) / 2), 26);
            c.textColor = color;
            c.drawText(label, sx + 34, y, tw + 4, h);
        } else {
            drawTabIcon(c, icon, x + Math.floor((w - 24) / 2), y + 3, 24);
            fitFont(c, label, w - 8, 13, 10);
            c.textColor = color;
            c.drawText(label, x + 2, y + 27, w - 4, 16, 'center');
        }
        c.paintOpacity = 255;
        if (badge) drawBadge(c, badge, x + w - 4, y + 3, current);
        win.resetFontSettings();
    }

    function applyTabs(proto, Base) {
        proto.windowWidth = function () {
            return this._dtWidth || 240;
        };

        proto.windowHeight = function () {
            return this.fittingHeight(1);
        };

        proto.numVisibleRows = function () {
            return 1;
        };

        proto.maxCols = function () {
            return Math.max(1, this.maxItems());
        };

        proto.standardPadding = function () {
            return 8;
        };

        proto.lineHeight = function () {
            return TAB_ROW_H;
        };

        proto.spacing = function () {
            return 6;
        };

        proto.updateCursor = function () {
            this.setCursorRect(0, 0, 0, 0);
        };

        proto.processAlign = function () {
        };

        proto.update = function () {
            Base.prototype.update.call(this);
            updateGlow(this, 1, 2);
        };

        proto.select = function (index) {
            var last = this.index();
            Base.prototype.select.call(this, index);
            redrawSelection(this, last, index);
        };

        // A aba atual muda de estilo quando o painel de baixo assume.
        proto.activate = function () {
            Base.prototype.activate.call(this);
            redrawCurrent(this);
        };

        proto.deactivate = function () {
            Base.prototype.deactivate.call(this);
            redrawCurrent(this);
        };

        proto.drawItem = function (index) {
            drawTab(this, index);
        };
    }

    //=========================================================================
    // Lista de habilidades em "chips" (menu e mapa de batalha)
    //=========================================================================

    function drawSkillChip(win, index) {
        var skill = win._data[index];
        if (!skill) return;
        var actor = win._actor;
        var rect = win.itemRect(index);
        var c = win.contents;
        var selected = index === win.index();
        var enabled = win.isEnabled(skill);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        c.paintOpacity = enabled ? 255 : 150;
        win.drawIcon(skill.iconIndex, x + 8, y + Math.floor((h - Window_Base._iconHeight) / 2));
        c.paintOpacity = 255;

        var right = x + w - 10;
        if (isPassive(skill)) {
            right -= UI.drawPill(c, 'PASSIVA', right, y + (h - 20) / 2, 20, STYLE_GOLD.fill, STYLE_GOLD.stroke, STYLE_GOLD.color, 11, true) + 8;
        } else if (actor) {
            var costs = skillCosts(actor, skill);
            if (costs.length > 0) {
                var text = costs.map(function (part) {
                    return part.text;
                }).join(' · ');
                c.fontSize = 15;
                c.textColor = actor.canPaySkillCost(skill) ? costs[0].color : BAD;
                var cw = c.measureTextWidth(text);
                c.drawText(text, right - cw, y, cw, h, 'right');
                right -= cw + 10;
            }
        }
        var mastery = masteryInfo(actor, skill);
        var level = mastery ? masteryLevelText(mastery) : '';
        var tx = x + 48;
        var levelW = 0;
        if (level) {
            c.fontSize = 11;
            levelW = c.measureTextWidth(level) + 20;
        }
        var nameW = Math.max(40, right - tx - 4 - (level ? levelW + 6 : 0));
        fitFont(c, skill.name, nameW, 18, 13);
        if (enabled) {
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
        } else {
            c.textColor = UI.MUTED;
        }
        var textH = mastery ? h - 8 : h;
        c.drawText(skill.name, tx, y, nameW, textH);
        // Maestria (YEP_SkillMasteryLevels): nivel ao lado do nome e
        // barrinha embaixo.
        if (mastery) {
            var drawnW = Math.min(c.measureTextWidth(skill.name), nameW);
            var style = mastery.maxed ? STYLE_GOLD : styleAccent();
            UI.drawPill(c, level, tx + drawnW + 6, y + Math.floor((textH - 18) / 2), 18, style.fill, style.stroke, style.color, 11, false);
            UI.drawBar(c, tx, y + h - 10, Math.min(120, nameW), 4, mastery.rate);
        }
        win.resetFontSettings();
    }

    function masteryLevelText(mastery) {
        return mastery.maxed ? 'Nv MÁX' : 'Nv ' + mastery.level;
    }

    function drawEmptyList(win, text) {
        var c = win.contents;
        c.fontSize = 16;
        c.textColor = UI.MUTED;
        c.drawText(text, 0, Math.floor(c.height / 2) - 14, c.width, 28, 'center');
        win.resetFontSettings();
    }

    //=========================================================================
    // Window_DTSkillDetail — detalhes da habilidade (menu e mapa de batalha).
    // E a "janela de ajuda" da lista. Sem habilidade selecionada (menu),
    // mostra o resumo do tipo.
    //=========================================================================

    function Window_DTSkillDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSkillDetail.prototype = Object.create(Window_DTRichPanel.prototype);
    Window_DTSkillDetail.prototype.constructor = Window_DTSkillDetail;

    Window_DTSkillDetail.prototype.initialize = function (x, y, width, height, battle) {
        Window_DTRichPanel.prototype.initialize.call(this, x, y, width, height);
        this._battle = !!battle;
        this._item = null;
        this._list = null;
        this._types = null;
        this._key = null;
    };

    Window_DTSkillDetail.prototype.setListWindow = function (list) {
        this._list = list;
        this._key = null;
    };

    Window_DTSkillDetail.prototype.setTypeWindow = function (types) {
        this._types = types;
        this._key = null;
    };

    // Interface do Window_Help (setHelpWindowItem / clear / setText).
    Window_DTSkillDetail.prototype.setItem = function (item) {
        this._item = item;
        this.checkRedraw();
    };

    Window_DTSkillDetail.prototype.clear = function () {
        this._item = null;
    };

    Window_DTSkillDetail.prototype.setText = function () {
    };

    Window_DTSkillDetail.prototype.refresh = function () {
        this._key = null;
        this.checkRedraw();
    };

    Window_DTSkillDetail.prototype.actor = function () {
        return this._list ? this._list._actor : null;
    };

    Window_DTSkillDetail.prototype.currentItem = function () {
        if (this._battle) return this._item;
        return this._list && this._list.index() >= 0 ? this._item : null;
    };

    Window_DTSkillDetail.prototype.update = function () {
        Window_DTRichPanel.prototype.update.call(this);
        if (this.visible) this.checkRedraw();
    };

    // Redesenha so quando algo mudou (habilidade, personagem, MP, aba).
    Window_DTSkillDetail.prototype.checkRedraw = function () {
        var actor = this.actor();
        var item = this.currentItem();
        var key = [
            actor ? actor.actorId() : 0,
            actor ? actor.hp + '/' + actor.mp + '/' + actor.tp : '',
            item ? item.id : -1,
            this._types ? this._types.index() : -1,
            this._list ? this._list.maxItems() : 0
        ].join(':');
        if (key === this._key) return;
        this._key = key;
        this.redraw(actor, item);
    };

    Window_DTSkillDetail.prototype.redraw = function (actor, item) {
        var c = this.contents;
        c.clear();
        this.drawPanel(this._battle ? BATTLE_PANEL_BG : null);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        if (actor && item) {
            this.drawSkill(actor, item);
        } else if (actor && !this._battle) {
            this.drawOverview(actor);
        }
        this.resetFontSettings();
    };

    Window_DTSkillDetail.prototype.drawSkill = function (actor, skill) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var typeName = stripCodes($dataSystem.skillTypes[skill.stypeId] || TextManager.skill);
        var list = this._list;
        var position = list && list.index() >= 0 ? pad2(list.index() + 1) + ' / ' + pad2(list.maxItems()) : '';
        drawSectionTitle(c, typeName.toUpperCase(), L, 10, W, position);

        var box = 64;
        var by = 34;
        UI.fillRoundRect(c, L, by, box, box, 14, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        drawIconCrisp(c, skill.iconIndex, L + 8, by + 8, 48);
        var tx = L + box + 14;
        var tw = c.width - L - tx;
        fitFont(c, skill.name, tw, 22, 15);
        c.textColor = '#ffffff';
        c.drawText(skill.name, tx, by - 2, tw, 32);
        var pillsBottom = drawPills(c, this.skillPills(actor, skill), tx, by + 34, tw, 2);

        var statsTop = c.height - 12 - this.statsHeight(actor, skill);
        var descTop = Math.max(by + box, pillsBottom) + 12;
        this.drawRichText(descriptionText(skill.description), L, descTop, c.width - L, statsTop - 8);
        this.drawStats(actor, skill, statsTop);
    };

    Window_DTSkillDetail.prototype.skillPills = function (actor, skill) {
        var pills = [];
        if (isPassive(skill)) {
            pills.push({ text: 'PASSIVA', style: STYLE_GOLD });
            return pills;
        }
        if (SCOPES[skill.scope]) pills.push({ text: 'Alvo: ' + SCOPES[skill.scope], style: styleAccent() });
        var damage = skill.damage || {};
        if (DAMAGE_TYPES[damage.type]) pills.push({ text: DAMAGE_TYPES[damage.type], style: styleAccent() });
        if (damage.type > 0 && damage.elementId > 0 && $dataSystem.elements[damage.elementId]) {
            pills.push({ text: 'Tipo: ' + stripCodes($dataSystem.elements[damage.elementId]), style: styleAccent() });
        }
        if (!this._battle && SKILL_OCCASIONS[skill.occasion]) {
            pills.push({ text: SKILL_OCCASIONS[skill.occasion], style: skill.occasion === 0 ? STYLE_GOOD : STYLE_MUTED });
        }
        if (!actor.canPaySkillCost(skill)) {
            pills.push({ text: 'Custo insuficiente', style: STYLE_BAD });
        } else if (actor.isSkillSealed(skill.id) || actor.isSkillTypeSealed(skill.stypeId)) {
            pills.push({ text: 'Bloqueada', style: STYLE_BAD });
        }
        return pills;
    };

    Window_DTSkillDetail.prototype.statsHeight = function (actor, skill) {
        var h = isPassive(skill) ? 0 : 92;
        if (masteryInfo(actor, skill)) h += h > 0 ? 44 : 40;
        return h;
    };

    // Combate (o que o SRPG_SkillStatusPanel mostrava) e maestria.
    Window_DTSkillDetail.prototype.drawStats = function (actor, skill, top) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var y = top;
        if (!isPassive(skill)) {
            var costs = skillCosts(actor, skill);
            var range = skillRangeInfo(actor, skill);
            var hit = skillHitRate(actor, skill);
            var critical = !!(skill.damage && skill.damage.type > 0 && skill.damage.critical);
            var stats = [
                {
                    label: 'Custo',
                    value: costs.length > 0 ? costs.map(function (part) {
                        return part.text;
                    }).join(' · ') : 'Grátis',
                    color: costs.length > 0 ? (actor.canPaySkillCost(skill) ? costs[0].color : BAD) : '#ffffff'
                },
                { label: 'Alcance', value: range ? range.text + (range.area > 0 ? ' · Área ' + range.area : '') : '—' },
                { label: 'Acerto', value: hit === null ? '—' : Math.floor(hit * 100) + '%' },
                { label: 'Crítico', value: critical ? 'Sim' : 'Não', color: critical ? GOOD : '#ffffff' }
            ];
            drawSectionTitle(c, 'COMBATE', L, y, W, '');
            var colW = Math.floor((W - 8) / 2);
            stats.forEach(function (stat, i) {
                var x = L + (i % 2) * (colW + 8);
                var cy = y + 22 + Math.floor(i / 2) * 34;
                UI.fillRoundRect(c, x, cy, colW, 28, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
                c.fontSize = 13;
                c.textColor = UI.MUTED;
                c.drawText(stat.label, x + 10, cy, colW - 20, 28);
                var labelW = c.measureTextWidth(stat.label) + 8;
                fitFont(c, stat.value, colW - 20 - labelW, 15, 11);
                c.textColor = stat.color || '#ffffff';
                c.drawText(stat.value, x + 10 + labelW, cy, colW - 20 - labelW, 28, 'right');
            });
            y += 96;
        }
        var mastery = masteryInfo(actor, skill);
        if (mastery) {
            drawSectionTitle(c, 'MAESTRIA', L, y, W, mastery.maxed ? 'NÍVEL MÁXIMO' : 'Nv ' + mastery.level + ' / ' + mastery.max);
            UI.drawBar(c, L, y + 24, W, 6, mastery.rate);
        }
    };

    // Resumo do tipo selecionado nas abas (menu).
    Window_DTSkillDetail.prototype.drawOverview = function (actor) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var types = this._types;
        var index = types ? types.index() : -1;
        if (!types || index < 0 || types.maxItems() === 0) {
            c.fontSize = 16;
            c.textColor = UI.MUTED;
            c.drawText('Nenhuma habilidade.', 0, c.height / 2 - 14, c.width, 28, 'center');
            return;
        }
        var stypeId = types.currentExt();
        var skills = this._list ? this._list._data.filter(Boolean) : [];
        drawSectionTitle(c, 'TIPO DE HABILIDADE', L, 10, W, pad2(index + 1) + ' / ' + pad2(types.maxItems()));
        var box = 92;
        var bx = Math.floor((c.width - box) / 2);
        var by = 38;
        UI.fillRoundRect(c, bx, by, box, box, 22, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        c.paintOpacity = skills.length > 0 ? 255 : 140;
        drawIconCrisp(c, skillTypeIcon(stypeId, actor), bx + 14, by + 14, 64);
        c.paintOpacity = 255;
        var name = stripCodes(types.commandName(index));
        fitFont(c, name, W, 26, 18);
        c.textColor = '#ffffff';
        c.drawText(name, L, by + box + 8, W, 34, 'center');
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        c.drawText(countSkillsText(skills.length), L, by + box + 42, W, 22, 'center');

        // Previa das habilidades em duas colunas.
        var gy = by + box + 76;
        var rowH = 30;
        var colW = Math.floor((W - 8) / 2);
        var rows = Math.max(0, Math.floor((c.height - 56 - gy) / rowH));
        var capacity = rows * 2;
        skills.slice(0, capacity).forEach(function (skill, i) {
            var x = L + (i % 2) * (colW + 8);
            var y = gy + Math.floor(i / 2) * rowH;
            if (i === capacity - 1 && skills.length > capacity) {
                c.fontSize = 14;
                c.textColor = UI.MUTED;
                c.drawText('+' + (skills.length - capacity + 1), x, y, colW, rowH - 4, 'center');
                return;
            }
            UI.fillRoundRect(c, x, y, colW, rowH - 4, 7, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            UI.drawIconScaled(c, skill.iconIndex, x + 4, y + 2, 22);
            fitFont(c, skill.name, colW - 36, 13, 10);
            c.textColor = '#d8e4f0';
            c.drawText(skill.name, x + 30, y, colW - 36, rowH - 4);
        });

        c.fillRect(L, c.height - 46, W, 1, 'rgba(255, 255, 255, 0.12)');
        c.fontSize = 15;
        c.textColor = skills.length > 0 ? UI.ACCENT : UI.MUTED;
        c.drawText(skills.length > 0 ? 'Confirmar: ver as habilidades' : 'Nenhuma habilidade deste tipo.', L, c.height - 40, W, 26, 'center');
    };

    //=========================================================================
    // Window_DTSkillType — tipos de habilidade em abas (menu)
    //=========================================================================

    function Window_DTSkillType() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSkillType.prototype = Object.create(Window_SkillType.prototype);
    Window_DTSkillType.prototype.constructor = Window_DTSkillType;

    Window_DTSkillType.prototype.initialize = function (x, y, width) {
        this._dtWidth = width;
        Window_SkillType.prototype.initialize.call(this, x, y);
        UI.skinWindow(this);
        attachGlow(this);
    };

    applyTabs(Window_DTSkillType.prototype, Window_SkillType);

    Window_DTSkillType.prototype.tabIcon = function (index) {
        return skillTypeIcon(this._list[index].ext, this._actor);
    };

    Window_DTSkillType.prototype.tabLabel = function (index) {
        return stripCodes(this.commandName(index));
    };

    Window_DTSkillType.prototype.tabBadge = function (index) {
        var n = skillsOfType(this._actor, this._list[index].ext).length;
        return n > 0 ? String(n) : '';
    };

    //=========================================================================
    // Window_DTSkillList — lista de habilidades (menu)
    //=========================================================================

    function Window_DTSkillList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTSkillList.prototype = Object.create(Window_SkillList.prototype);
    Window_DTSkillList.prototype.constructor = Window_DTSkillList;

    Window_DTSkillList.prototype.initialize = function (x, y, width, height) {
        this._dtSwitchType = null;
        Window_SkillList.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        attachScrollHints(this);
    };

    Window_DTSkillList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTSkillList.prototype.maxCols = function () {
        return 1;
    };

    Window_DTSkillList.prototype.itemHeight = function () {
        return SKILL_ROW_H;
    };

    Window_DTSkillList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTSkillList.prototype.update = function () {
        Window_SkillList.prototype.update.call(this);
        updateGlow(this, 2, 3);
        updateScrollHints(this);
    };

    Window_DTSkillList.prototype.select = function (index) {
        var last = this.index();
        Window_SkillList.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTSkillList.prototype.drawItem = function (index) {
        drawSkillChip(this, index);
    };

    Window_DTSkillList.prototype.refresh = function () {
        Window_SkillList.prototype.refresh.call(this);
        var count = this.maxItems();
        if (count === 0) drawEmptyList(this, 'Nenhuma habilidade deste tipo.');
        if (this.index() >= count && this.index() > 0) this.select(Math.max(0, count - 1));
    };

    Window_DTSkillList.prototype.setTypeSwitcher = function (fn) {
        this._dtSwitchType = fn;
    };

    // A lista tem uma coluna so: Esquerda/Direita trocam de tipo.
    Window_DTSkillList.prototype.processCursorMove = function () {
        if (this.isOpenAndActive() && this._dtSwitchType) {
            var dir = 0;
            if (Input.isRepeated('right')) dir = 1;
            else if (Input.isRepeated('left')) dir = -1;
            if (dir !== 0) {
                this._dtSwitchType(dir, true);
                return;
            }
        }
        Window_SkillList.prototype.processCursorMove.call(this);
    };

    // Espaco pega a habilidade e a poe acima de outra. Ordem por personagem
    // e tipo, a mesma no menu e na batalha (ver DTUI.listSort).
    function skillSortKey(win) {
        var actorId = win._actor ? win._actor.actorId() : 0;
        return 'skill:' + actorId + ':' + win._stypeId;
    }

    if (UI.listSort) UI.listSort.install(Window_DTSkillList.prototype, skillSortKey);

    //=========================================================================
    // Equipamentos — opcoes em abas
    //=========================================================================

    function Window_DTEquipCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTEquipCommand.prototype = Object.create(Window_EquipCommand.prototype);
    Window_DTEquipCommand.prototype.constructor = Window_DTEquipCommand;

    Window_DTEquipCommand.prototype.initialize = function (x, y, width) {
        this._dtWidth = width;
        Window_EquipCommand.prototype.initialize.call(this, x, y, width);
        UI.skinWindow(this);
        attachGlow(this);
    };

    applyTabs(Window_DTEquipCommand.prototype, Window_EquipCommand);

    Window_DTEquipCommand.prototype.tabIcon = function (index) {
        var symbol = this.commandSymbol(index);
        if (symbol === 'cancel') return 'cross';
        return Number(_equipIcons[symbol] || 0);
    };

    Window_DTEquipCommand.prototype.tabLabel = function (index) {
        return stripCodes(this.commandName(index));
    };

    //=========================================================================
    // Equipamentos — espacos em "chips" (tipo, icone e nome)
    //=========================================================================

    function Window_DTEquipSlot() {
        this.initialize.apply(this, arguments);
    }

    Window_DTEquipSlot.prototype = Object.create(Window_EquipSlot.prototype);
    Window_DTEquipSlot.prototype.constructor = Window_DTEquipSlot;

    Window_DTEquipSlot.prototype.initialize = function (x, y, width, height) {
        this._dtLabelW = 80;
        Window_EquipSlot.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTEquipSlot.prototype.standardPadding = function () {
        return 10;
    };

    // Poucos espacos: chips mais altos; muitos: ate 38 px cada.
    Window_DTEquipSlot.prototype.itemHeight = function () {
        var n = Math.max(1, this.maxItems());
        var inner = this.height - this.padding * 2;
        return Math.max(38, Math.min(50, Math.floor(inner / n)));
    };

    Window_DTEquipSlot.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTEquipSlot.prototype.update = function () {
        Window_EquipSlot.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTEquipSlot.prototype.select = function (index) {
        var last = this.index();
        Window_EquipSlot.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTEquipSlot.prototype.refresh = function () {
        this._dtLabelW = this.slotLabelWidth();
        Window_EquipSlot.prototype.refresh.call(this);
    };

    Window_DTEquipSlot.prototype.slotLabelWidth = function () {
        var actor = this._actor;
        if (!actor || !this.contents) return 80;
        var c = this.contents;
        c.fontSize = 12;
        var width = 0;
        actor.equipSlots().forEach(function (typeId) {
            width = Math.max(width, c.measureTextWidth(String($dataSystem.equipTypes[typeId] || '').toUpperCase()));
        });
        this.resetFontSettings();
        return Math.max(60, Math.min(110, Math.ceil(width) + 6));
    };

    Window_DTEquipSlot.prototype.drawItem = function (index) {
        var actor = this._actor;
        if (!actor) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isEnabled(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        var labelW = this._dtLabelW;
        c.fontSize = 12;
        c.textColor = selected ? UI.ACCENT : UI.MUTED;
        c.drawText(String(this.slotName(index) || '').toUpperCase(), x + 12, y, labelW, h);
        c.fillRect(x + 14 + labelW, y + 8, 1, h - 16, 'rgba(255, 255, 255, 0.10)');

        var item = actor.equips()[index];
        var ix = x + 24 + labelW;
        var right = x + w - 10;
        if (!enabled) {
            UI.drawIconScaled(c, LOCK_ICON, right - 22, y + Math.floor((h - 22) / 2), 22);
            right -= 28;
        }
        c.paintOpacity = enabled ? 255 : 120;
        if (item) {
            this.drawIcon(item.iconIndex, ix, y + Math.floor((h - Window_Base._iconHeight) / 2));
            var nameW = Math.max(30, right - ix - 40);
            fitFont(c, item.name, nameW, 17, 12);
            c.textColor = item.textColor !== undefined ? this.textColor(item.textColor) : (selected ? '#ffffff' : '#d8e4f0');
            c.drawText(item.name, ix + 38, y, nameW, h);
        } else {
            UI.fillRoundRect(c, ix + 4, y + Math.floor((h - 24) / 2), 24, 24, 6, null, 'rgba(255, 255, 255, 0.18)', 1.5);
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            c.drawText('Vazio', ix + 38, y, right - ix - 40, h);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    //=========================================================================
    // Equipamentos — itens que podem ir no espaco escolhido
    //=========================================================================

    function Window_DTEquipItem() {
        this.initialize.apply(this, arguments);
    }

    Window_DTEquipItem.prototype = Object.create(Window_EquipItem.prototype);
    Window_DTEquipItem.prototype.constructor = Window_DTEquipItem;

    Window_DTEquipItem.prototype.initialize = function (x, y, width, height) {
        Window_EquipItem.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTEquipItem.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTEquipItem.prototype.maxCols = function () {
        return 1;
    };

    Window_DTEquipItem.prototype.itemHeight = function () {
        return EQUIP_ITEM_ROW_H;
    };

    Window_DTEquipItem.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTEquipItem.prototype.update = function () {
        Window_EquipItem.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTEquipItem.prototype.select = function (index) {
        var last = this.index();
        Window_EquipItem.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTEquipItem.prototype.refresh = function () {
        Window_EquipItem.prototype.refresh.call(this);
        if (this.maxItems() === 0) drawEmptyList(this, 'Nenhum item para este espaço.');
    };

    Window_DTEquipItem.prototype.drawItem = function (index) {
        var item = this._data[index];
        if (item === undefined) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        var textColor = selected ? '#ffffff' : '#d8e4f0';
        if (item === null) {
            drawCross(c, x + 24, y + h / 2, UI.MUTED);
            c.fontSize = 17;
            c.textColor = textColor;
            c.drawText(stripCodes(Yanfly.Param.EquipRemoveText || 'Remover'), x + 48, y, w - 58, h);
            this.resetFontSettings();
            return;
        }
        var enabled = this.isEnabled(item);
        c.paintOpacity = enabled ? 255 : 120;
        this.drawIcon(item.iconIndex, x + 8, y + Math.floor((h - Window_Base._iconHeight) / 2));
        c.paintOpacity = 255;
        // Da direita para a esquerda: o que o item da e a quantidade.
        var right = x + w - 10;
        var bonus = itemBonusText(item);
        if (bonus) {
            c.fontSize = 13;
            c.textColor = UI.ACCENT;
            var bw = c.measureTextWidth(bonus);
            c.drawText(bonus, right - bw, y, bw, h, 'right');
            right -= bw + 10;
        }
        if (showsQuantity(item)) {
            var amount = 'x' + $gameParty.numItems(item);
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            var aw = c.measureTextWidth(amount);
            c.drawText(amount, right - aw, y, aw, h, 'right');
            right -= aw + 10;
        }
        var nameW = Math.max(40, right - x - 52);
        fitFont(c, item.name, nameW, 17, 12);
        c.textColor = item.textColor !== undefined ? this.textColor(item.textColor) : textColor;
        c.drawText(item.name, x + 48, y, nameW, h);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTEquipDetail — item do espaco/selecionado e comparacao de
    // atributos. Faz o papel do Window_StatCompare (YEP_EquipCore) e do
    // Window_ItemInfo (YEP_ItemCore).
    //=========================================================================

    function Window_DTEquipDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTEquipDetail.prototype = Object.create(Window_DTRichPanel.prototype);
    Window_DTEquipDetail.prototype.constructor = Window_DTEquipDetail;

    Window_DTEquipDetail.prototype.initialize = function (x, y, width, height) {
        Window_DTRichPanel.prototype.initialize.call(this, x, y, width, height);
        this._actor = null;
        this._tempActor = null;
        this._item = null;
        this._windows = null;
        this._modeKey = '';
        this._dirty = true;
    };

    Window_DTEquipDetail.prototype.setWindows = function (command, slot, list) {
        this._windows = { command: command, slot: slot, list: list };
        this._dirty = true;
    };

    Window_DTEquipDetail.prototype.setActor = function (actor) {
        if (this._actor === actor) return;
        this._actor = actor;
        this._tempActor = null;
        this._dirty = true;
    };

    // A copia do YEP so troca o item; os states que ele da ou tira entram
    // aqui (uma vez por copia).
    Window_DTEquipDetail.prototype.setTempActor = function (tempActor) {
        if (this._tempActor === tempActor) return;
        if (tempActor && !tempActor._dtStatesPreviewed) {
            tempActor._dtStatesPreviewed = true;
            previewEquipStates(this._actor, tempActor);
        }
        this._tempActor = tempActor;
        this._dirty = true;
    };

    Window_DTEquipDetail.prototype.setItem = function (item) {
        if (this._item === item) return;
        this._item = item;
        this._dirty = true;
    };

    Window_DTEquipDetail.prototype.refresh = function () {
        this._dirty = true;
    };

    // command: opcoes; slot: escolhendo o espaco; item: escolhendo o item.
    Window_DTEquipDetail.prototype.mode = function () {
        var w = this._windows;
        if (!w) return 'command';
        if (w.list.active) return 'item';
        if (w.slot.active || w.slot.index() >= 0) return 'slot';
        return 'command';
    };

    Window_DTEquipDetail.prototype.update = function () {
        Window_DTRichPanel.prototype.update.call(this);
        var mode = this.mode();
        var key = mode + ':' + (mode === 'command' && this._windows ? this._windows.command.index() : '');
        if (key !== this._modeKey) {
            this._modeKey = key;
            this._dirty = true;
        }
        if (this._dirty) {
            this._dirty = false;
            this.redraw(mode);
        }
    };

    Window_DTEquipDetail.prototype.tableHeight = function () {
        return 24 + EQUIP_PARAMS.length * TABLE_ROW_H;
    };

    Window_DTEquipDetail.prototype.redraw = function (mode) {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var actor = this._actor;
        if (!actor) return;
        var tableTop = c.height - 12 - this.tableHeight();
        if (mode === 'command') {
            this.drawSummary(actor, tableTop);
        } else {
            this.drawItemCard(actor, mode, tableTop);
        }
        this.drawTable(actor, mode, tableTop);
        this.resetFontSettings();
    };

    // Opcoes ativas: espacos ocupados e o que a opcao faz.
    Window_DTEquipDetail.prototype.drawSummary = function (actor, limit) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var slots = actor.equipSlots();
        var equips = actor.equips();
        var used = 0;
        slots.forEach(function (typeId, i) {
            if (equips[i]) used++;
        });
        drawSectionTitle(c, 'EQUIPAMENTOS', L, 10, W, used + ' / ' + slots.length + ' OCUPADOS');
        var size = 34;
        var perRow = Math.max(1, Math.floor((W + 6) / (size + 6)));
        var y = 34;
        slots.forEach(function (typeId, i) {
            var bx = L + (i % perRow) * (size + 6);
            var by = y + Math.floor(i / perRow) * (size + 6);
            var item = equips[i];
            UI.fillRoundRect(c, bx, by, size, size, 8, item ? UI.accent(0.10) : 'rgba(255, 255, 255, 0.03)',
                item ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.14)', 1.5);
            if (item) UI.drawIconScaled(c, item.iconIndex, bx + 3, by + 3, size - 6);
        });
        y += Math.ceil(slots.length / perRow) * (size + 6) + 10;

        var w = this._windows;
        var symbol = w ? w.command.currentSymbol() : 'equip';
        var text = EQUIP_COMMAND_TEXT[symbol] || '';
        if (symbol === 'optimize' && Yanfly.Param.EquipNonOptimized && Yanfly.Param.EquipNonOptimized.length > 0) {
            var kept = Yanfly.Param.EquipNonOptimized.map(function (typeId) {
                return $dataSystem.equipTypes[typeId];
            }).filter(Boolean);
            if (kept.length > 0) text += ' Não mexe em: ' + kept.join(', ') + '.';
        }
        if (!text) return;
        c.fontSize = 15;
        c.textColor = '#c9d6e3';
        wrapLines(c, text, W).forEach(function (line, i) {
            if (y + i * 22 + 22 > limit - 8) return;
            c.drawText(line, L, y + i * 22, W, 22);
        });
    };

    Window_DTEquipDetail.prototype.drawItemCard = function (actor, mode, limit) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var w = this._windows;
        var slotIndex = w ? w.slot.index() : -1;
        var slots = actor.equipSlots();
        var slotName = slotTypeName(actor, slotIndex).toUpperCase();
        drawSectionTitle(c, (mode === 'item' ? 'TROCAR · ' : 'ESPAÇO · ') + slotName, L, 10, W,
            slotIndex >= 0 ? pad2(slotIndex + 1) + ' / ' + pad2(slots.length) : '');

        var current = slotIndex >= 0 ? actor.equips()[slotIndex] : null;
        var item = mode === 'item' ? this._item : current;
        var removing = mode === 'item' && !item;
        var box = 64;
        var by = 34;
        UI.fillRoundRect(c, L, by, box, box, 14, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        if (item) {
            drawIconCrisp(c, item.iconIndex, L + 8, by + 8, 48);
        } else if (removing) {
            drawCross(c, L + box / 2, by + box / 2, UI.MUTED, 12);
        }
        var tx = L + box + 14;
        var tw = c.width - L - tx;
        var name = 'Espaço vazio';
        if (item) name = item.name;
        else if (removing) name = 'Remover equipamento';
        fitFont(c, name, tw, 22, 15);
        if (item) {
            c.textColor = item.textColor !== undefined ? this.textColor(item.textColor) : '#ffffff';
        } else {
            c.textColor = UI.MUTED;
        }
        c.drawText(name, tx, by - 2, tw, 32);

        var pills = [];
        if (item) pills.push({ text: equipTypeLabel(item), style: styleAccent() });
        if (mode === 'slot') {
            if (slotIndex >= 0 && !w.slot.isEnabled(slotIndex)) pills.push({ text: 'Bloqueado', style: STYLE_BAD });
            else pills.push(item ? { text: 'Equipado', style: STYLE_GOOD } : { text: 'Vazio', style: STYLE_MUTED });
        } else if (item && item === current) {
            pills.push({ text: 'Atual', style: STYLE_MUTED });
        } else if (current) {
            pills.push({ text: 'Substitui: ' + current.name, style: STYLE_GOLD });
        }
        var pillsBottom = drawPills(c, pills, tx, by + 34, tw, 2);
        var descTop = Math.max(by + box, pillsBottom) + 12;
        if (item) {
            this.drawRichText(descriptionText(item.description), L, descTop, c.width - L, limit - 10);
            return;
        }
        var hint = removing ? 'O espaço fica vazio.' : 'Confirmar: escolher um item para este espaço.';
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        wrapLines(c, hint, W).forEach(function (line, i) {
            if (descTop + i * 22 + 22 > limit - 8) return;
            c.drawText(line, L, descTop + i * 22, W, 22);
        });
    };

    // Atributos atuais e, escolhendo um item, o valor novo e a diferenca.
    Window_DTEquipDetail.prototype.drawTable = function (actor, mode, top) {
        var c = this.contents;
        var L = DETAIL_MARGIN;
        var W = c.width - L * 2;
        var temp = mode === 'item' ? this._tempActor : null;
        var w = this._windows;
        var slotItem = mode === 'slot' && w && w.slot.index() >= 0 ? actor.equips()[w.slot.index()] : null;
        var legend = 'BÔNUS DOS EQUIPAMENTOS';
        if (mode === 'item') legend = temp ? 'ATUAL · NOVO' : '';
        else if (mode === 'slot') legend = slotItem ? 'BÔNUS DO ITEM' : '';
        drawSectionTitle(c, 'ATRIBUTOS', L, top, W, legend);
        // Bonus = diferenca para o ator sem o(s) item(ns): conta tambem os
        // states que o equipamento da (porcentagens, HP CHIP...).
        var bare = null;
        if (!temp && (mode !== 'slot' || slotItem)) bare = actorWithout(actor, mode === 'slot' ? w.slot.index() : -1);
        var rowH = TABLE_ROW_H;
        var curRight = L + W - 150;
        EQUIP_PARAMS.forEach(function (paramId, i) {
            var y = top + 24 + i * rowH;
            var h = rowH - 3;
            UI.fillRoundRect(c, L, y, W, h, 6, i % 2 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.07)', null);
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText(TextManager.param(paramId), L + 10, y, curRight - L - 80, h);
            var current = actor.param(paramId);
            c.fontSize = 15;
            c.textColor = '#ffffff';
            c.drawText(String(current), curRight - 70, y, 70, h, 'right');
            if (temp) {
                var next = temp.param(paramId);
                var diff = next - current;
                drawCaret(c, curRight + 10, y + h / 2, UI.MUTED, 5);
                c.fontSize = 15;
                if (diff > 0) c.textColor = GOOD;
                else if (diff < 0) c.textColor = BAD;
                else c.textColor = '#ffffff';
                c.drawText(String(next), curRight + 22, y, 60, h, 'right');
                if (diff !== 0) {
                    UI.drawPill(c, signed(diff), L + W - 6, y + 2, h - 4,
                        diff > 0 ? 'rgba(157, 255, 176, 0.16)' : 'rgba(255, 122, 122, 0.18)', null, diff > 0 ? GOOD : BAD, 11, true);
                }
            } else {
                var bonus = bare ? current - bare.param(paramId) : 0;
                if (bonus) {
                    c.fontSize = 13;
                    c.textColor = bonus > 0 ? UI.ACCENT : BAD;
                    c.drawText(signed(bonus), L + W - 76, y, 66, h, 'right');
                }
            }
        });
    };

    //=========================================================================
    // Estado — abas
    //=========================================================================

    function Window_DTStatusCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTStatusCommand.prototype = Object.create(Window_StatusCommand.prototype);
    Window_DTStatusCommand.prototype.constructor = Window_DTStatusCommand;

    Window_DTStatusCommand.prototype.initialize = function (x, y, width) {
        this._dtWidth = width;
        Window_StatusCommand.prototype.initialize.call(this);
        this.move(x, y, this.width, this.height);
        UI.skinWindow(this);
        attachGlow(this);
    };

    applyTabs(Window_DTStatusCommand.prototype, Window_StatusCommand);

    Window_DTStatusCommand.prototype.tabIcon = function (index) {
        var symbol = this.commandSymbol(index);
        if (symbol === 'cancel') return 'cross';
        return Number(_statusIcons[symbol] || 0);
    };

    Window_DTStatusCommand.prototype.tabLabel = function (index) {
        return _statusNames[this.commandSymbol(index)] || stripCodes(this.commandName(index));
    };

    //=========================================================================
    // Window_DTStatusInfo — conteudo das abas de Estado (no lugar do
    // Window_StatusInfo). Na aba de efeitos (DreamX_StateDescriptions) e uma
    // lista que rola.
    //=========================================================================

    function Window_DTStatusInfo() {
        this.initialize.apply(this, arguments);
    }

    Window_DTStatusInfo.prototype = Object.create(Window_StatusInfo.prototype);
    Window_DTStatusInfo.prototype.constructor = Window_DTStatusInfo;
    applyRichText(Window_DTStatusInfo.prototype);

    Window_DTStatusInfo.prototype.initialize = function (x, y, width, height, commandWindow) {
        this._commandWindow = commandWindow;
        this._actor = null;
        this._symbol = '';
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTStatusInfo.prototype.standardPadding = function () {
        return 10;
    };

    // O YEP_StatusMenuCore desenha todos os itens de uma vez.
    Window_DTStatusInfo.prototype.maxPageItems = function () {
        return Window_Selectable.prototype.maxPageItems.call(this);
    };

    Window_DTStatusInfo.prototype.maxItems = function () {
        return this._symbol === 'passives' ? passiveStates(this._actor).length : 0;
    };

    Window_DTStatusInfo.prototype.maxCols = function () {
        return 1;
    };

    Window_DTStatusInfo.prototype.itemHeight = function () {
        return this._symbol === 'passives' ? 76 : this.lineHeight();
    };

    Window_DTStatusInfo.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTStatusInfo.prototype.update = function () {
        Window_StatusInfo.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTStatusInfo.prototype.setSymbol = function (symbol) {
        if (this._symbol === symbol) return;
        this._symbol = symbol;
        this._scrollY = 0;
        this.refresh();
    };

    Window_DTStatusInfo.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTStatusInfo.prototype.drawInfoContents = function (symbol) {
        this.resetFontSettings();
        var actor = this._actor;
        if (!actor || !symbol) return;
        switch (symbol) {
        case 'passives':
            if (this.maxItems() > 0) {
                this.drawAllItems();
            } else {
                drawEmptyList(this, 'Nenhum efeito ativo no momento.');
            }
            break;
        case 'parameters':
            this.drawParameterRows(actor, STATUS_PARAMS, 14, 6, this.contents.width - 28);
            break;
        case 'attributes':
            this.drawAttributes(actor);
            break;
        case 'elements':
            this.drawElements(actor);
            break;
        case 'states':
            this.drawStates(actor);
            break;
        default:
            this.drawGeneral(actor);
            break;
        }
        this.resetFontSettings();
    };

    Window_DTStatusInfo.prototype.drawGeneral = function (actor) {
        var c = this.contents;
        var L = 14;
        var colW = Math.floor((c.width - L * 2 - 24) / 2);
        this.drawParameterRows(actor, STATUS_PARAMS, L, 6, colW);
        var rx = L + colW + 24;
        var y = this.drawExperience(actor, rx, 6, colW);
        y = this.drawItemRecords(actor, rx, y, colW);
        var profile = descriptionText(actor.profile());
        if (profile && y + 60 < c.height) {
            drawSectionTitle(c, 'PERFIL', rx, y + 8, colW, '');
            this.drawRichText(profile, rx, y + 32, rx + colW, c.height - 6, [16, 15, 14, 13]);
        }
    };

    // "(+12)" / "(-3)": o que o parametro ganha alem do base.
    function paramBonusText(bonus) {
        if (!bonus) return '';
        return '(' + (bonus > 0 ? '+' : '-') + UI.formatNumber(Math.abs(bonus)) + ')';
    }

    // Barras comparadas com o maior valor do grupo. Valor base (classe e
    // nivel) na cor normal; entre parenteses o ganho de equipamentos,
    // estados, buffs e itens permanentes.
    Window_DTStatusInfo.prototype.drawParameterRows = function (actor, list, x, y, w) {
        var c = this.contents;
        var max = partyParamMax(actor);
        var title = (typeof Yanfly !== 'undefined' && Yanfly.Param.StatusParamText) || 'Parâmetros';
        drawSectionTitle(c, String(title).toUpperCase(), x, y, w, '');
        var rowH = Math.min(38, Math.floor((c.height - y - 26) / Math.max(1, list.length)));
        var bonusW = 56;
        var baseW = 50;
        var baseRight = x + w - 10 - bonusW - 4;
        list.forEach(function (paramId, i) {
            var ry = y + 24 + i * rowH;
            var h = rowH - 6;
            UI.fillRoundRect(c, x, ry, w, h, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            var label = TextManager.param(paramId);
            fitFont(c, label, 116, 14, 10);
            c.textColor = UI.MUTED;
            c.drawText(label, x + 10, ry, 120, h);
            var value = actor.param(paramId);
            var base = Math.round(actor.paramBase(paramId));
            var bonus = paramBonusText(value - base);
            c.fontSize = 17;
            c.textColor = '#ffffff';
            c.drawText(UI.formatNumber(base), baseRight - baseW, ry, baseW, h, 'right');
            if (bonus) {
                fitFont(c, bonus, bonusW, 14, 10);
                c.textColor = value > base ? GOOD : BAD;
                c.drawText(bonus, baseRight + 4, ry, bonusW, h, 'left');
            }
            var barW = baseRight - baseW - 10 - (x + 136);
            UI.drawBar(c, x + 136, ry + Math.floor(h / 2) - 3, barW, 6, value / Math.max(1, max[paramId]));
        });
    };

    // Melhorias permanentes de itens (DT_DigimonItemTarget): icone, nome,
    // quantas vezes e o total. Devolve onde a secao terminou.
    Window_DTStatusInfo.prototype.drawItemRecords = function (actor, x, y, w) {
        var records = actor.dtItemRecords ? actor.dtItemRecords() : [];
        if (records.length === 0) return y;
        var c = this.contents;
        drawSectionTitle(c, 'MELHORIAS', x, y + 2, w, '');
        var cy = y + 26;
        records.forEach(function (record) {
            if (cy + 44 > c.height) return;
            UI.fillRoundRect(c, x, cy, w, 44, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            UI.drawIconScaled(c, record.item.iconIndex, x + 8, cy + 8, 28);
            var tx = x + 44;
            var right = x + w - 10;
            var times = record.count === 1 ? '1 vez' : record.count + ' vezes';
            right -= UI.drawPill(c, times, right, cy + 5, 18, STYLE_GOLD.fill, STYLE_GOLD.stroke, STYLE_GOLD.color, 11, true) + 6;
            var name = stripCodes(record.item.name);
            fitFont(c, name, right - tx, 15, 11);
            c.textColor = '#ffffff';
            c.drawText(name, tx, cy + 2, right - tx, 22);
            fitFont(c, record.text, x + w - 10 - tx, 13, 10);
            c.textColor = GOOD;
            c.drawText(record.text, tx, cy + 22, x + w - 10 - tx, 20);
            cy += 50;
        });
        this.resetFontSettings();
        return cy;
    };

    // Devolve onde a secao terminou.
    Window_DTStatusInfo.prototype.drawExperience = function (actor, x, y, w) {
        var c = this.contents;
        var title = (typeof Yanfly !== 'undefined' && Yanfly.Param.StatusExpText) || 'Experiência';
        drawSectionTitle(c, String(title).toUpperCase(), x, y, w, 'Nv. ' + actor.level);
        var cy = y + 24;
        function card(label, value, h) {
            UI.fillRoundRect(c, x, cy, w, h, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText(label, x + 10, cy, w - 20, 30);
            c.fontSize = 17;
            c.textColor = '#ffffff';
            c.drawText(value, x + 10, cy, w - 20, 30, 'right');
        }
        card('EXP TOTAL', UI.formatNumber(actor.currentExp()), 30);
        cy += 36;
        if (actor.isMaxLevel()) {
            card('NÍVEL MÁXIMO', '—', 30);
            return cy + 36;
        }
        card('PRÓXIMO NÍVEL', UI.formatNumber(actor.nextRequiredExp()), 44);
        UI.drawBar(c, x + 10, cy + 31, w - 20, 6, expRate(actor));
        cy += 50;
        card('EXP PARA O NV. ' + (actor.level + 1), UI.formatNumber(actor.nextLevelExp()), 30);
        return cy + 36;
    };

    Window_DTStatusInfo.prototype.drawAttributes = function (actor) {
        var c = this.contents;
        var L = 14;
        var W = c.width - L * 2;
        var list = columnsOf('StatusAttriCol').map(function (attr) {
            return attr.toLowerCase();
        });
        var title = (typeof Yanfly !== 'undefined' && Yanfly.Param.StatusAttributes) || 'Atributos';
        drawSectionTitle(c, String(title).toUpperCase(), L, 6, W, '');
        if (list.length === 0) return;
        var rowH = Math.min(56, Math.floor((c.height - 30) / list.length));
        var decimals = (typeof Yanfly !== 'undefined' && Yanfly.Param.StatusAttrDec) || 0;
        list.forEach(function (attr, i) {
            var y = 30 + i * rowH;
            var h = rowH - 8;
            UI.fillRoundRect(c, L, y, W, h, 10, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1.5);
            var name = stripCodes(Yanfly.Param['StatusAttr_' + attr] || attr.toUpperCase());
            var help = ATTRIBUTE_HELP[attr] || '';
            var textH = help && h >= 40 ? Math.floor(h / 2) + 2 : h;
            fitFont(c, name, 270, 16, 11);
            c.textColor = '#ffffff';
            c.drawText(name, L + 14, y + (help && h >= 40 ? 3 : 0), 270, textH);
            if (help && h >= 40) {
                c.fontSize = 12;
                c.textColor = UI.MUTED;
                c.drawText(help, L + 14, y + textH - 2, 290, h - textH);
            }
            var rate = Number(actor[attr]) || 0;
            c.fontSize = 20;
            c.textColor = '#ffffff';
            c.drawText((rate * 100).toFixed(decimals) + '%', L + W - 110, y, 96, h, 'right');
            UI.drawBar(c, L + 310, y + Math.floor(h / 2) - 3, W - 310 - 126, 6, Math.max(0, Math.min(1, rate)));
        });
    };

    // Tipos (Vacina / Data / Virus): cartoes com o dano recebido.
    Window_DTStatusInfo.prototype.drawElements = function (actor) {
        var c = this.contents;
        var L = 14;
        var W = c.width - L * 2;
        var ids = columnsOf('StatusEleCol').map(Number).filter(function (id) {
            return id > 0 && $dataSystem.elements[id];
        });
        var title = (typeof Yanfly !== 'undefined' && Yanfly.Param.StatusElements) || 'Tipos';
        drawSectionTitle(c, stripCodes(title).toUpperCase(), L, 6, W, 'DANO RECEBIDO');
        if (ids.length === 0) return;
        var cols = Math.min(4, ids.length);
        var rows = Math.ceil(ids.length / cols);
        var gap = 12;
        var cardW = Math.floor((W - gap * (cols - 1)) / cols);
        var cardH = Math.min(200, Math.floor((c.height - 34 - gap * (rows - 1)) / rows));
        var top = 30 + Math.max(0, Math.floor((c.height - 34 - rows * cardH - gap * (rows - 1)) / 2));
        ids.forEach(function (id, i) {
            var x = L + (i % cols) * (cardW + gap);
            var y = top + Math.floor(i / cols) * (cardH + gap);
            var rate = actor.elementRate(id);
            var verdict = rateVerdict(rate, 'element');
            UI.fillRoundRect(c, x, y, cardW, cardH, 14, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.12)', 1.5);
            var name = stripCodes($dataSystem.elements[id]);
            var icon = Number(_elementIcons[id] || 0);
            if (cardH >= 160) {
                var box = 60;
                var bx = x + Math.floor((cardW - box) / 2);
                UI.fillRoundRect(c, bx, y + 14, box, box, 14, UI.accent(0.10), UI.ACCENT_SOFT, 2);
                drawIconCrisp(c, icon, bx + 6, y + 20, 48);
                fitFont(c, name, cardW - 20, 20, 12);
                c.textColor = '#ffffff';
                c.drawText(name, x + 10, y + 80, cardW - 20, 28, 'center');
                c.fontSize = 32;
                c.textColor = verdict.color;
                c.drawText(percentText(rate), x + 10, y + 108, cardW - 20, 40, 'center');
                c.fontSize = 12;
                var pw = c.measureTextWidth(verdict.text) + 20;
                UI.drawPill(c, verdict.text, x + Math.floor((cardW - pw) / 2), y + cardH - 34, 22,
                    verdict.style.fill, verdict.style.stroke, verdict.style.color, 12, false);
            } else {
                // Muitos tipos: cartao compacto (icone, nome e valor).
                UI.drawIconScaled(c, icon, x + 10, y + Math.floor((cardH - 32) / 2), 32);
                fitFont(c, name, cardW - 120, 16, 11);
                c.textColor = '#ffffff';
                c.drawText(name, x + 50, y, cardW - 120, cardH);
                c.fontSize = 20;
                c.textColor = verdict.color;
                c.drawText(percentText(rate), x + 10, y, cardW - 20, cardH, 'right');
            }
        });
    };

    // Estados: chance de sofrer (0% = imune).
    Window_DTStatusInfo.prototype.drawStates = function (actor) {
        var c = this.contents;
        var L = 14;
        var W = c.width - L * 2;
        var ids = columnsOf('StatusStateCol').map(Number).filter(function (id) {
            return id > 0 && $dataStates[id];
        });
        var title = (typeof Yanfly !== 'undefined' && Yanfly.Param.StatusStates) || 'Resistências';
        drawSectionTitle(c, stripCodes(title).toUpperCase(), L, 6, W, 'CHANCE DE SOFRER');
        if (ids.length === 0) return;
        var cols = ids.length > 3 ? 2 : 1;
        var gap = 10;
        var colW = Math.floor((W - gap * (cols - 1)) / cols);
        var rows = Math.ceil(ids.length / cols);
        var rowH = Math.min(70, Math.floor((c.height - 30) / rows));
        ids.forEach(function (id, i) {
            var state = $dataStates[id];
            var x = L + (i % cols) * (colW + gap);
            var y = 30 + Math.floor(i / cols) * rowH;
            var h = rowH - 8;
            var rate = actor.isStateResist(id) ? 0 : actor.stateRate(id);
            var verdict = rateVerdict(rate, 'state');
            UI.fillRoundRect(c, x, y, colW, h, 10, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1.5);
            var box = Math.min(40, h - 10);
            var by = y + Math.floor((h - box) / 2);
            UI.fillRoundRect(c, x + 10, by, box, box, 9, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
            UI.drawIconScaled(c, state.iconIndex, x + 10 + Math.floor((box - 28) / 2), by + Math.floor((box - 28) / 2), 28);
            var tx = x + box + 22;
            var tw = colW - box - 22 - 90;
            fitFont(c, stripCodes(state.name), tw, 16, 11);
            c.textColor = '#ffffff';
            c.drawText(stripCodes(state.name), tx, y + 4, tw, 24);
            UI.drawPill(c, verdict.text, tx, y + h - 26, 20, verdict.style.fill, verdict.style.stroke, verdict.style.color, 11, false);
            c.fontSize = 22;
            c.textColor = verdict.color;
            c.drawText(percentText(rate), x + colW - 100, y, 88, h, 'right');
        });
    };

    // Contador do estado (YEP_BuffsStatesCore); undefined = estado sem contador.
    function stateCounterText(actor, stateId) {
        var value = actor.getStateCounter ? actor.getStateCounter(stateId) : undefined;
        if (value === undefined || value === null || value === '') return '';
        var n = Number(value);
        if (!isFinite(n)) return String(value);
        return n === 1 ? '1 contador' : n + ' contadores';
    }

    // Efeitos (DreamX_StateDescriptions): icone, nome, turnos, contadores e
    // descricao. Turnos na direita; contadores logo a esquerda deles.
    Window_DTStatusInfo.prototype.drawItem = function (index) {
        if (this._symbol !== 'passives') return;
        var actor = this._actor;
        var state = passiveStates(actor)[index];
        if (!state) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = this.active && index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        var box = 44;
        var by = y + Math.floor((h - box) / 2);
        UI.fillRoundRect(c, x + 10, by, box, box, 10, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
        UI.drawIconScaled(c, state.iconIndex, x + 16, by + 6, 32);
        var tx = x + box + 22;
        var right = x + w - 12;
        var turns = actor._stateTurns ? actor._stateTurns[state.id] : 0;
        if (state.autoRemovalTiming > 0 && turns > 0) {
            right -= UI.drawPill(c, turns === 1 ? '1 turno' : turns + ' turnos', right, y + 6, 20,
                styleAccent().fill, styleAccent().stroke, styleAccent().color, 11, true) + 8;
        }
        var counter = stateCounterText(actor, state.id);
        if (counter) {
            right -= UI.drawPill(c, counter, right, y + 6, 20,
                STYLE_GOLD.fill, STYLE_GOLD.stroke, STYLE_GOLD.color, 11, true) + 8;
        }
        fitFont(c, stripCodes(state.name), right - tx, 17, 12);
        c.textColor = '#ffffff';
        c.drawText(stripCodes(state.name), tx, y + 2, right - tx, 26);
        var text = String((state.meta && state.meta.stateDescription) || '').trim();
        if (text) {
            this.drawRichText(descriptionText(text), tx, y + 28, x + w - 12, y + h - 2, [14, 13, 12]);
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Telas: fundo, cabecalho, rodape e animacoes (as tres usam o mesmo)
    //=========================================================================

    // No mapa SRPG, com o menu de acoes aberto, $gameParty.members() vem vazio
    // (a subfase nao e 'normal'): nao ha para quem trocar.
    function canSwitchActor(scene) {
        var members = $gameParty.members();
        return members.length > 1 && members.indexOf(scene.actor()) >= 0;
    }

    function actorSwitchHint(scene) {
        return canSwitchActor(scene) ? '    Q / W: trocar personagem' : '';
    }

    // Tira Q / W da janela, em vez de deixar um handler que nao faz nada: o
    // processPagedown desativa a janela antes de chama-lo.
    function disableActorSwitch(scene) {
        [scene._commandWindow, scene._skillTypeWindow].forEach(function (win) {
            if (!win) return;
            delete win._handlers.pagedown;
            delete win._handlers.pageup;
        });
    }

    function actorSwitchLines(scene) {
        if (!canSwitchActor(scene)) return [];
        var members = $gameParty.members();
        var index = members.indexOf(scene.actor());
        return [{ text: pad2(index + 1) + ' / ' + pad2(members.length) }, { text: 'Q / W: trocar' }];
    }

    function createChrome(scene, info) {
        var layout = scene._dtLayout;
        scene._dtFrame = 0;
        scene._dtFade = 1;
        scene._dtOutro = null;
        scene._dtHeaderKey = null;
        scene._dtHintText = null;
        $gameParty.members().forEach(function (actor) {
            if (actor.faceName()) ImageManager.reserveFace(actor.faceName());
        });

        scene._dtDimmer = UI.createMenuBackdrop();
        scene.addChildAt(scene._dtDimmer, scene.getChildIndex(scene._windowLayer));
        scene._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: info.icon,
            tag: info.tag,
            title: info.title,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return actorSwitchLines(scene);
            }
        });
        scene.addChildAt(scene._dtHeader, scene.getChildIndex(scene._windowLayer));

        // Barra fina no rodape com um ponto piscando e a dica de controles.
        var f = layout.footer;
        scene._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        scene._dtFooter.x = f.x;
        scene._dtFooter.y = f.y;
        scene.addChildAt(scene._dtFooter, scene.getChildIndex(scene._windowLayer));
        scene._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        scene._dtFooterDot.x = f.x + 18;
        scene._dtFooterDot.y = f.y + f.h / 2;
        scene.addChildAt(scene._dtFooterDot, scene.getChildIndex(scene._windowLayer));

        // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, UI.accent(0), UI.accent(0.35), true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, UI.accent(0.35), UI.accent(0), true);
        scene._dtScanline = new Sprite(bmp);
        scene._dtScanline.opacity = 0;
        scene.addChild(scene._dtScanline);

        // Grupos de animacao: top desce, left/right deslizam, up sobe.
        scene._dtBase = [];
        Object.keys(info.groups).forEach(function (group) {
            info.groups[group].forEach(function (win) {
                if (!win) return;
                win._dtGroup = group;
                scene._dtBase.push({ win: win, group: group, x: win.x, y: win.y });
            });
        });
        (info.outro || []).forEach(function (entry) {
            if (entry.win) entry.win._dtGroup = entry.group;
        });
    }

    function setHint(scene, text) {
        if (scene._dtHintText === text) return;
        scene._dtHintText = text;
        var bmp = scene._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    }

    var GROUP_OFFSETS = { top: [0, -20], left: [-40, 0], right: [40, 0], up: [0, 20] };
    var GROUP_DELAYS = { top: 3, left: 6, right: 9, up: 6 };

    // Entrada: cabecalho em fade, faixa e abas descendo, paineis pelos lados,
    // com a varredura descendo pela tela.
    function updateIntro(scene) {
        var f = scene._dtFrame;
        if (f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        scene._dtHeader.alpha = e0;
        scene._dtFooter.opacity = 255 * e0;
        scene._dtFade = e0;
        scene._dtBase.forEach(function (base) {
            var e = ease((f - GROUP_DELAYS[base.group]) / 18);
            var off = GROUP_OFFSETS[base.group];
            base.win.x = base.x + Math.round((1 - e) * off[0]);
            base.win.y = base.y + Math.round((1 - e) * off[1]);
            base.win.alpha = e;
        });
        var line = scene._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    function startOutro(scene) {
        if (!scene._dtHeader || scene._dtOutro !== null) return;
        scene._dtOutro = 0;
        var from = { header: scene._dtHeader.alpha, windows: [] };
        scene._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        scene._dtOutroFrom = from;
    }

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    function updateOutro(scene) {
        var f = Math.min(++scene._dtOutro, OUTRO_FRAMES);
        var from = scene._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        from.windows.forEach(function (e) {
            var win = e.win;
            var group = win._dtGroup;
            if (group === 'left') {
                win.x = e.x - Math.round((1 - kList) * 40);
                win.alpha = e.alpha * kList;
            } else if (group === 'right') {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (group === 'top') {
                win.y = e.y - Math.round((1 - kList) * 20);
                win.alpha = e.alpha * kList;
            } else if (group === 'up') {
                win.y = e.y + Math.round((1 - kSide) * 20);
                win.alpha = e.alpha * kSide;
            } else {
                win.alpha = e.alpha * kSide;
            }
        });
        scene._dtHeader.alpha = from.header * kAll;
        scene._dtFade = kAll;
        scene._dtFooter.opacity = 255 * kAll;
        scene._dtDimmer.opacity = 255 * kAll;
        var line = scene._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    // Ponto (UI.createDotSprite) redesenhado na cor atual.
    function recolorDot(sprite) {
        if (!sprite || !sprite.bitmap) return;
        var bitmap = sprite.bitmap;
        var ctx = bitmap._context;
        bitmap.clear();
        ctx.fillStyle = UI.ACCENT;
        ctx.beginPath();
        ctx.arc(5, 5, 4, 0, Math.PI * 2);
        ctx.fill();
        bitmap._setDirty();
    }

    // O que foi desenhado uma vez so na cor do personagem anterior: pontos,
    // cabecalho, rodape e cantoneiras das janelas.
    function recolorChrome(scene) {
        recolorDot(scene._dtFooterDot);
        if (scene._dtHeader) {
            recolorDot(scene._dtHeader._onlineDot);
            scene._dtHeader.refresh();
        }
        scene._dtHintText = null;
        scene._windowLayer.children.forEach(function (win) {
            if (win._dtCorners) attachCorners(win);
        });
    }

    function hookScene(SceneClass) {
        var _start = SceneClass.prototype.start;
        SceneClass.prototype.start = function () {
            _start.call(this);
            if (!canSwitchActor(this)) disableActorSwitch(this);
        };

        var _update = SceneClass.prototype.update;
        SceneClass.prototype.update = function () {
            _update.call(this);
            if (!this._dtHeader) return;
            this._dtFrame++;
            if (this._dtOutro !== null) {
                updateOutro(this);
            } else {
                updateIntro(this);
            }
            if (this.updateDTScene) this.updateDTScene();
            var right = actorSwitchLines(this).map(function (line) {
                return line.text;
            }).join(',');
            var key = this.dtHeaderSubtitle() + '|' + right;
            if (key !== this._dtHeaderKey) {
                this._dtHeaderKey = key;
                this._dtHeader.refresh();
            }
            // Q / W para outro personagem: a cor da tela muda (DT_CharacterColors).
            var color = UI.ACCENT;
            if (this._dtThemeColor !== color) {
                if (this._dtThemeColor) recolorChrome(this);
                this._dtThemeColor = color;
            }
            setHint(this, this.dtHintText());
            this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
        };

        var _stop = SceneClass.prototype.stop;
        SceneClass.prototype.stop = function () {
            _stop.call(this);
            startOutro(this);
        };

        var _isBusy = SceneClass.prototype.isBusy;
        SceneClass.prototype.isBusy = function () {
            var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
            return outro || _isBusy.call(this);
        };
    }

    //=========================================================================
    // Scene_Equip (YEP_EquipCore)
    //=========================================================================

    var _Scene_Equip_create = Scene_Equip.prototype.create;
    Scene_Equip.prototype.create = function () {
        this._dtLayout = makeLayout(false);
        _Scene_Equip_create.call(this);
        this._helpWindow.hide();
        createChrome(this, {
            icon: accessIcon('equip', 135),
            tag: 'D-TERMINAL · EQUIPAMENTOS',
            title: 'Equipamentos',
            groups: {
                top: [this._statusWindow, this._commandWindow],
                left: [this._slotWindow, this._itemWindow],
                right: [this._compareWindow]
            }
        });
    };

    Scene_Equip.prototype.createCommandWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        var win = new Window_DTEquipCommand(r.x, r.y, r.w);
        win.setHelpWindow(this._helpWindow);
        win.setHandler('equip', this.commandEquip.bind(this));
        win.setHandler('optimize', this.commandOptimize.bind(this));
        win.setHandler('clear', this.commandClear.bind(this));
        win.setHandler('cancel', this.popScene.bind(this));
        win.setHandler('pagedown', this.nextActor.bind(this));
        win.setHandler('pageup', this.previousActor.bind(this));
        this._commandWindow = win;
        this.addWindow(win);
    };

    Scene_Equip.prototype.createStatusWindow = function () {
        var r = panelRect(this._dtLayout.strip);
        this._statusWindow = new Window_DTActorStrip(r.x, r.y, r.w, r.h);
        this.addWindow(this._statusWindow);
    };

    Scene_Equip.prototype.createSlotWindow = function () {
        var r = skinRect(this._dtLayout.list);
        this._slotWindow = new Window_DTEquipSlot(r.x, r.y, r.w, r.h);
        this._slotWindow.setHelpWindow(this._helpWindow);
        this._slotWindow.setHandler('ok', this.onSlotOk.bind(this));
        this._slotWindow.setHandler('cancel', this.onSlotCancel.bind(this));
        this.addWindow(this._slotWindow);
    };

    // Os itens ficam no lugar dos espacos (como no YEP_EquipCore).
    Scene_Equip.prototype.createItemWindow = function () {
        var r = skinRect(this._dtLayout.list);
        this._itemWindow = new Window_DTEquipItem(r.x, r.y, r.w, r.h);
        this._itemWindow.setHelpWindow(this._helpWindow);
        this._itemWindow.setHandler('ok', this.onItemOk.bind(this));
        this._itemWindow.setHandler('cancel', this.onItemCancel.bind(this));
        this._slotWindow.setItemWindow(this._itemWindow);
        this.addWindow(this._itemWindow);
        this._itemWindow.hide();
    };

    // Comparacao e informacoes do item num painel so.
    Scene_Equip.prototype.createCompareWindow = function () {
        var r = panelRect(this._dtLayout.side);
        var win = new Window_DTEquipDetail(r.x, r.y, r.w, r.h);
        win.setWindows(this._commandWindow, this._slotWindow, this._itemWindow);
        this._compareWindow = win;
        this._infoWindow = win;
        this._slotWindow.setStatusWindow(win);
        this._itemWindow.setStatusWindow(win);
        this._slotWindow.setInfoWindow(win);
        this._itemWindow.setInfoWindow(win);
        this.addWindow(win);
        this._lowerRightWindows = [win];
    };

    // A troca muda os atributos do personagem: refaz a comparacao.
    var _Scene_Equip_onItemOk = Scene_Equip.prototype.onItemOk;
    Scene_Equip.prototype.onItemOk = function () {
        _Scene_Equip_onItemOk.call(this);
        this._compareWindow.refresh();
    };

    Scene_Equip.prototype.updateDTScene = function () {
        this._slotWindow.visible = !this._itemWindow.visible;
    };

    Scene_Equip.prototype.dtHeaderSubtitle = function () {
        var actor = this.actor();
        if (!actor) return '';
        var slot = this._slotWindow;
        if (this._itemWindow.active) return 'Escolha o novo item: ' + slotTypeName(actor, slot.index());
        if (slot.active) return 'Escolha o espaço que quer trocar';
        var slots = actor.equipSlots();
        var equips = actor.equips();
        var used = slots.filter(function (typeId, i) {
            return !!equips[i];
        }).length;
        return actor.name() + '  ·  ' + used + ' de ' + slots.length + (slots.length === 1 ? ' espaço ocupado' : ' espaços ocupados');
    };

    Scene_Equip.prototype.dtHintText = function () {
        if (this._itemWindow.active) return 'Cima / Baixo: item    Confirmar: equipar    Cancelar: voltar';
        if (this._slotWindow.active) return 'Cima / Baixo: espaço    Confirmar: trocar    Cancelar: voltar';
        return 'Esq. / Dir.: opção    Confirmar: selecionar' + actorSwitchHint(this) + '    Cancelar: sair';
    };

    hookScene(Scene_Equip);

    //=========================================================================
    // Scene_Skill
    //=========================================================================

    var _Scene_Skill_create = Scene_Skill.prototype.create;
    Scene_Skill.prototype.create = function () {
        this._dtLayout = makeLayout(false);
        _Scene_Skill_create.call(this);
        this._helpWindow.hide();
        createChrome(this, {
            icon: accessIcon('skill', 79),
            tag: 'D-TERMINAL · HABILIDADES',
            title: 'Habilidades',
            groups: {
                top: [this._statusWindow, this._skillTypeWindow],
                left: [this._itemWindow],
                right: [this._dtDetail]
            },
            outro: [{ win: this._actorWindow, group: 'right' }]
        });
    };

    Scene_Skill.prototype.createSkillTypeWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        var win = new Window_DTSkillType(r.x, r.y, r.w);
        win.setHelpWindow(this._helpWindow);
        win.setHandler('skill', this.commandSkill.bind(this));
        win.setHandler('cancel', this.popScene.bind(this));
        win.setHandler('pagedown', this.nextActor.bind(this));
        win.setHandler('pageup', this.previousActor.bind(this));
        this._skillTypeWindow = win;
        this.addWindow(win);
    };

    Scene_Skill.prototype.createStatusWindow = function () {
        var r = panelRect(this._dtLayout.strip);
        this._statusWindow = new Window_DTActorStrip(r.x, r.y, r.w, r.h);
        this.addWindow(this._statusWindow);
    };

    Scene_Skill.prototype.createItemWindow = function () {
        var d = panelRect(this._dtLayout.side);
        this._dtDetail = new Window_DTSkillDetail(d.x, d.y, d.w, d.h, false);
        this._dtDetail.setTypeWindow(this._skillTypeWindow);
        this.addWindow(this._dtDetail);
        var r = skinRect(this._dtLayout.list);
        var win = new Window_DTSkillList(r.x, r.y, r.w, r.h);
        win.setHelpWindow(this._dtDetail);
        win.setHandler('ok', this.onItemOk.bind(this));
        win.setHandler('cancel', this.onItemCancel.bind(this));
        win.setHandler('pagedown', this.dtSwitchSkillType.bind(this, 1, false));
        win.setHandler('pageup', this.dtSwitchSkillType.bind(this, -1, false));
        win.setTypeSwitcher(this.dtSwitchSkillType.bind(this));
        this._skillTypeWindow.setSkillWindow(win);
        this._itemWindow = win;
        this.addWindow(win);
        this._dtDetail.setListWindow(win);
    };

    // Escolha do alvo: cartoes do grupo (DT_MainMenu) no lugar dos detalhes.
    var _Scene_Skill_createActorWindow = Scene_Skill.prototype.createActorWindow;
    Scene_Skill.prototype.createActorWindow = function () {
        _Scene_Skill_createActorWindow.call(this);
        var r = skinRect(this._dtLayout.side);
        var win = this._actorWindow;
        // Com 5 linhas os icones de estado cobririam a barra de MP.
        win.numVisibleRows = function () {
            return 4;
        };
        win.move(r.x, r.y, r.w, r.h);
        win.createContents();
        win.refresh();
        UI.skinWindow(win);
        attachCorners(win);
    };

    Scene_Skill.prototype.showSubWindow = function (window) {
        Scene_ItemBase.prototype.showSubWindow.call(this, window);
        if (window === this._actorWindow) window.x = skinRect(this._dtLayout.side).x;
    };

    // Troca de tipo direto da lista (Esquerda/Direita, Q/W).
    Scene_Skill.prototype.dtSwitchSkillType = function (dir, playSound) {
        var types = this._skillTypeWindow;
        var list = this._itemWindow;
        var n = types.maxItems();
        if (n <= 1) {
            list.activate();
            return;
        }
        if (playSound) SoundManager.playCursor();
        list.deactivate();
        types.select((types.index() + dir + n) % n);
        list.setStypeId(types.currentExt());
        list.activate();
        list.select(0);
    };

    Scene_Skill.prototype.updateDTScene = function () {
        this._dtDetail.visible = !this._actorWindow.visible;
    };

    Scene_Skill.prototype.dtHeaderSubtitle = function () {
        if (this._actorWindow && this._actorWindow.active) {
            var item = this.item();
            return item ? 'Usar ' + item.name + ' em quem?' : 'Usar em quem?';
        }
        var actor = this.actor();
        if (!actor) return '';
        var types = this._skillTypeWindow;
        if (this._itemWindow.active && types.index() >= 0) {
            var picked = this._itemWindow.dtPickedItem ? this._itemWindow.dtPickedItem() : null;
            if (picked) return 'Movendo ' + stripCodes(picked.name) + '  ·  escolha a habilidade que vai ficar abaixo';
            return stripCodes(types.commandName(types.index())) + '  ·  ' + countSkillsText(this._itemWindow.maxItems());
        }
        return actor.name() + '  ·  ' + countSkillsText(actor.skills().length);
    };

    Scene_Skill.prototype.dtHintText = function () {
        if (this._actorWindow.active) return 'Cima / Baixo: escolher    Confirmar: usar    Cancelar: voltar';
        if (this._itemWindow.active) {
            if (this._itemWindow.dtPickedItem && this._itemWindow.dtPickedItem()) return UI.listSort.PICK_HINT;
            var sortHint = this._itemWindow.dtPickedItem ? '    ' + UI.listSort.HINT : '';
            return 'Cima / Baixo: habilidade    Esq. / Dir.: tipo    Confirmar: usar' + sortHint + '    Cancelar: voltar';
        }
        return 'Esq. / Dir.: tipo    Confirmar: ver habilidades' + actorSwitchHint(this) + '    Cancelar: sair';
    };

    hookScene(Scene_Skill);

    //=========================================================================
    // Scene_Status (YEP_StatusMenuCore + DreamX_StateDescriptions)
    //=========================================================================

    var _Scene_Status_create = Scene_Status.prototype.create;
    Scene_Status.prototype.create = function () {
        this._dtLayout = makeLayout(true);
        _Scene_Status_create.call(this);
        this._helpWindow.hide();
        createChrome(this, {
            icon: accessIcon('status', 84),
            tag: 'D-TERMINAL · ESTADO',
            title: TextManager.status || 'Estado',
            groups: {
                top: [this._statusWindow, this._commandWindow],
                up: [this._infoWindow]
            }
        });
    };

    Scene_Status.prototype.createCommandWindow = function () {
        var r = skinRect(this._dtLayout.tabs);
        this._commandWindow = new Window_DTStatusCommand(r.x, r.y, r.w);
        this.setCommandWindowHandlers();
        this.addWindow(this._commandWindow);
    };

    Scene_Status.prototype.createStatusWindow = function () {
        var r = panelRect(this._dtLayout.strip);
        this._statusWindow = new Window_DTActorStrip(r.x, r.y, r.w, r.h);
        this.addWindow(this._statusWindow);
    };

    Scene_Status.prototype.createInfoWindow = function () {
        var r = skinRect(this._dtLayout.content);
        this._infoWindow = new Window_DTStatusInfo(r.x, r.y, r.w, r.h, this._commandWindow);
        this._commandWindow.setInfoWindow(this._infoWindow);
        this.addWindow(this._infoWindow);
        this._infoWindow.setHandler('cancel', this.onInfoCancel.bind(this));
    };

    // Sem efeitos ativos nao ha o que rolar.
    var _Scene_Status_commandPassives = Scene_Status.prototype.commandPassives;
    if (_Scene_Status_commandPassives) {
        Scene_Status.prototype.commandPassives = function () {
            if (this._infoWindow.maxItems() <= 0) {
                SoundManager.playBuzzer();
                this._commandWindow.activate();
                return;
            }
            SoundManager.playOk();
            _Scene_Status_commandPassives.call(this);
        };
    }

    Scene_Status.prototype.dtHeaderSubtitle = function () {
        var actor = this.actor();
        var cmd = this._commandWindow;
        var symbol = cmd.currentSymbol();
        var text = STATUS_TAB_TEXT[symbol] || (cmd.index() >= 0 ? stripCodes(cmd.commandName(cmd.index())) : '');
        return actor ? actor.name() + '  ·  ' + text : text;
    };

    Scene_Status.prototype.dtHintText = function () {
        var info = this._infoWindow;
        if (info.active) return 'Cima / Baixo: rolar    Cancelar: voltar';
        if (this._commandWindow.currentSymbol() === 'passives' && info.maxItems() > info.maxPageItems()) {
            return 'Esq. / Dir.: aba    Confirmar: ver todos' + actorSwitchHint(this) + '    Cancelar: sair';
        }
        return 'Esq. / Dir.: aba' + actorSwitchHint(this) + '    Cancelar: sair';
    };

    hookScene(Scene_Status);

    //=========================================================================
    // Mapa de batalha (SRPG) — lista de habilidades do comando da unidade
    //=========================================================================

    // Cabecalho fino: tipo escolhido no comando (nome e MP ja estao na
    // barra de status da unidade).
    function Window_DTBattleSkillHeader() {
        this.initialize.apply(this, arguments);
    }

    Window_DTBattleSkillHeader.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTBattleSkillHeader.prototype.constructor = Window_DTBattleSkillHeader;

    // tag/fallbackIcon/fallbackTitle: a mesma janela serve as listas de
    // habilidades e de itens.
    Window_DTBattleSkillHeader.prototype.initialize = function (x, y, width, height, tag, fallbackIcon, fallbackTitle) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._tag = tag || 'D-TERMINAL · HABILIDADES';
        this._fallbackIcon = fallbackIcon || menuIcon('skill', 79);
        this._fallbackTitle = fallbackTitle || 'Habilidades';
        this._title = '';
        this._icon = 0;
        this._key = null;
    };

    Window_DTBattleSkillHeader.prototype.setTitle = function (title, icon) {
        this._title = title;
        this._icon = icon;
        this._key = null;
    };

    Window_DTBattleSkillHeader.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (this.visible) this.checkRefresh();
    };

    Window_DTBattleSkillHeader.prototype.sortLabel = function () {
        var list = this._dtList;
        return list && list.dtOrderHint ? list.dtOrderHint() : '';
    };

    Window_DTBattleSkillHeader.prototype.checkRefresh = function () {
        var key = this._title + '|' + this._icon + '|' + this.sortLabel();
        if (key === this._key) return;
        this._key = key;
        this.refresh();
    };

    Window_DTBattleSkillHeader.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel(BATTLE_PANEL_BG);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 10, UI.ACCENT);
        var size = c.height - 16;
        UI.fillRoundRect(c, 10, 8, size, size, 9, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
        UI.drawIconScaled(c, this._icon || this._fallbackIcon, 14, 12, size - 8);
        var tx = 10 + size + 12;
        var right = c.width - 14;
        // Dica da ordem manual (Espaco move), no canto direito.
        var order = this.sortLabel();
        if (order) {
            var pillH = 24;
            right -= UI.drawPill(c, order, right, Math.floor((c.height - pillH) / 2), pillH,
                UI.accent(0.12), UI.ACCENT_SOFT, '#ffffff', 13, true) + 10;
        }
        var tw = right - tx;
        var title = this._title || this._fallbackTitle;
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText(this._tag, tx, 3, tw, 18);
        fitFont(c, title, tw, 21, 14);
        c.textColor = '#ffffff';
        c.drawText(title, tx, 19, tw, 30);
        this.resetFontSettings();
    };

    function Window_DTBattleSkill() {
        this.initialize.apply(this, arguments);
    }

    Window_DTBattleSkill.prototype = Object.create(Window_BattleSkill.prototype);
    Window_DTBattleSkill.prototype.constructor = Window_DTBattleSkill;

    Window_DTBattleSkill.prototype.initialize = function (x, y, width, height) {
        this._dtHeader = null;
        Window_BattleSkill.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this, BATTLE_PANEL_BG);
        attachCorners(this);
        attachGlow(this);
        attachScrollHints(this);
    };

    Window_DTBattleSkill.prototype.setHeaderWindow = function (header) {
        this._dtHeader = header;
        header._dtList = this;
    };

    Window_DTBattleSkill.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTBattleSkill.prototype.maxCols = function () {
        return 1;
    };

    Window_DTBattleSkill.prototype.itemHeight = function () {
        return SKILL_ROW_H;
    };

    Window_DTBattleSkill.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTBattleSkill.prototype.update = function () {
        Window_BattleSkill.prototype.update.call(this);
        updateGlow(this, 2, 3);
        updateScrollHints(this);
    };

    Window_DTBattleSkill.prototype.select = function (index) {
        var last = this.index();
        Window_BattleSkill.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTBattleSkill.prototype.drawItem = function (index) {
        drawSkillChip(this, index);
    };

    Window_DTBattleSkill.prototype.refresh = function () {
        Window_BattleSkill.prototype.refresh.call(this);
        if (this.maxItems() === 0) drawEmptyList(this, 'Nenhuma habilidade.');
        attachCorners(this); // na cor da unidade da vez
    };

    Window_DTBattleSkill.prototype.show = function () {
        Window_BattleSkill.prototype.show.call(this);
        if (this._dtHeader) this._dtHeader.show();
    };

    Window_DTBattleSkill.prototype.hide = function () {
        Window_BattleSkill.prototype.hide.call(this);
        if (this._dtHeader) this._dtHeader.hide();
    };

    if (UI.listSort) UI.listSort.install(Window_DTBattleSkill.prototype, skillSortKey);

    function placePanel(win, p) {
        var r = panelRect(p);
        win.move(r.x, r.y, r.w, r.h);
        win.createContents();
    }

    if (_battleSkill) {
        // No lugar da lista do SRPG_core e do painel do SRPG_SkillStatusPanel
        // (os ganchos dele no Window_BattleSkill ficam sem painel e nao fazem
        // nada).
        Scene_Map.prototype.createSkillWindow = function () {
            this._dtSkillHeader = new Window_DTBattleSkillHeader(0, 0, 200, 70);
            this._dtSkillDetail = new Window_DTSkillDetail(0, 0, 200, 200, true);
            this._skillWindow = new Window_DTBattleSkill(0, 0, 200, 200);
            this._skillWindow.setHelpWindow(this._dtSkillDetail);
            this._skillWindow.setHeaderWindow(this._dtSkillHeader);
            this._skillWindow.setHandler('ok', this.onSkillOk.bind(this));
            this._skillWindow.setHandler('cancel', this.onSkillCancel.bind(this));
            this._dtSkillDetail.setListWindow(this._skillWindow);
            this.addWindow(this._dtSkillHeader);
            this.addWindow(this._dtSkillDetail);
            this.addWindow(this._skillWindow);
            this.layoutDTBattleSkill();
            this._dtSkillHeader.hide();
            this._dtSkillDetail.hide();
        };

        // Area livre acima ou abaixo da barra de status da unidade (ela
        // muda de lugar conforme a posicao do evento, ver SRPG_core).
        Scene_Map.prototype.dtBattleSkillArea = function () {
            var bar = this._mapSrpgActorCommandStatusWindow;
            var top = 12;
            var bottom = Graphics.boxHeight - 12;
            if (bar) {
                if (bar.y + bar.height / 2 > Graphics.boxHeight / 2) {
                    bottom = bar.y - 4;
                } else {
                    top = bar.y + bar.height + 4;
                }
            }
            return { top: top, bottom: bottom };
        };

        // Cabecalho em cima, lista a esquerda e detalhes a direita.
        Scene_Map.prototype.layoutDTBattlePanels = function (header, detail, list, cacheKey) {
            if (!header) return;
            var area = this.dtBattleSkillArea();
            var key = area.top + ':' + area.bottom;
            if (this[cacheKey] === key) return;
            this[cacheKey] = key;
            var x = 16;
            var w = Graphics.boxWidth - 32;
            var bodyY = area.top + BATTLE_HEAD_H + GAP;
            var bodyH = area.bottom - bodyY;
            placePanel(header, { x: x, y: area.top, w: w, h: BATTLE_HEAD_H });
            header.refresh();
            placePanel(detail, { x: x + BATTLE_LIST_W + GAP, y: bodyY, w: w - BATTLE_LIST_W - GAP, h: bodyH });
            detail.refresh();
            var r = skinRect({ x: x, y: bodyY, w: BATTLE_LIST_W, h: bodyH });
            list.move(r.x, r.y, r.w, r.h);
            list.createContents();
            list.refresh();
            attachCorners(list);
        };

        Scene_Map.prototype.layoutDTBattleSkill = function () {
            this.layoutDTBattlePanels(this._dtSkillHeader, this._dtSkillDetail, this._skillWindow, '_dtSkillLayoutKey');
        };

        // O nome (e o icone) do comando vira o titulo da lista.
        var _Scene_Map_commandSkill = Scene_Map.prototype.commandSkill;
        Scene_Map.prototype.commandSkill = function () {
            var cmd = this._mapSrpgActorCommandWindow;
            if (this._dtSkillHeader && cmd) {
                var name = cmd.index() >= 0 ? cmd.commandName(cmd.index()) : '';
                this._dtSkillHeader.setTitle(stripCodes(name), currentCommandIcon(cmd));
                this.layoutDTBattleSkill();
            }
            _Scene_Map_commandSkill.call(this);
        };
    }

    //=========================================================================
    // Mapa de batalha (SRPG) — lista de itens do comando da unidade. Usa os
    // "chips" e o painel de detalhes do menu de itens (DT_ItemMenu).
    //=========================================================================

    var BATTLE_ITEM_ROW_H = 50;     // mesma altura da lista do menu de itens
    var ItemListProto = window.Window_DTItemList ? window.Window_DTItemList.prototype : null;
    var ItemDetailClass = window.Window_DTItemDetail || null;

    function activeUnitActor() {
        var event = $gameTemp.activeEvent ? $gameTemp.activeEvent() : null;
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        return unit && unit[0] === 'actor' ? unit[1] : null;
    }

    function Window_DTBattleItem() {
        this.initialize.apply(this, arguments);
    }

    Window_DTBattleItem.prototype = Object.create(Window_BattleItem.prototype);
    Window_DTBattleItem.prototype.constructor = Window_DTBattleItem;

    Window_DTBattleItem.prototype.initialize = function (x, y, width, height) {
        this._dtHeader = null;
        Window_BattleItem.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this, BATTLE_PANEL_BG);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTBattleItem.prototype.setHeaderWindow = function (header) {
        this._dtHeader = header;
        header._dtList = this;
    };

    Window_DTBattleItem.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTBattleItem.prototype.maxCols = function () {
        return 1;
    };

    Window_DTBattleItem.prototype.itemHeight = function () {
        return BATTLE_ITEM_ROW_H;
    };

    Window_DTBattleItem.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTBattleItem.prototype.update = function () {
        Window_BattleItem.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTBattleItem.prototype.select = function (index) {
        var last = this.index();
        Window_BattleItem.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // O Window_BattleItem pergunta ao $gameParty.canUse, que olha
    // $gameParty.members() — vazio no mapa de batalha SRPG, entao a lista
    // ficava sempre vazia. Aqui vale a unidade que esta agindo.
    Window_DTBattleItem.prototype.includes = function (item) {
        var actor = activeUnitActor();
        if (!actor) return Window_BattleItem.prototype.includes.call(this, item);
        if (!item || !DataManager.isItem(item)) return false;
        if ($gameParty.isGlossaryHiddenItem && $gameParty.isGlossaryHiddenItem(item)) return false;
        return actor.canUse(item);
    };

    Window_DTBattleItem.prototype.isEnabled = function (item) {
        var actor = activeUnitActor();
        if (!actor) return Window_BattleItem.prototype.isEnabled.call(this, item);
        return !!item && actor.canUse(item);
    };

    Window_DTBattleItem.prototype.drawItem = function (index) {
        ItemListProto.drawItem.call(this, index);
    };

    Window_DTBattleItem.prototype.refresh = function () {
        Window_BattleItem.prototype.refresh.call(this);
        var count = this.maxItems();
        if (count === 0) drawEmptyList(this, 'Nenhum item para usar.');
        if (this.index() >= count && this.index() > 0) this.select(Math.max(0, count - 1));
        attachCorners(this); // na cor da unidade da vez
    };

    Window_DTBattleItem.prototype.show = function () {
        Window_BattleItem.prototype.show.call(this);
        if (this._dtHeader) this._dtHeader.show();
    };

    Window_DTBattleItem.prototype.hide = function () {
        Window_BattleItem.prototype.hide.call(this);
        if (this._dtHeader) this._dtHeader.hide();
    };

    // So aparecem consumiveis: mesma ordem da aba Consumiveis do menu.
    if (UI.listSort) {
        UI.listSort.install(Window_DTBattleItem.prototype, function () {
            return 'item:Consumable';
        });
    }

    // Detalhes do item (mesmo painel do menu de itens), com o fundo opaco
    // da batalha.
    function Window_DTBattleItemDetail() {
        this.initialize.apply(this, arguments);
    }

    if (ItemDetailClass) {
        Window_DTBattleItemDetail.prototype = Object.create(ItemDetailClass.prototype);
        Window_DTBattleItemDetail.prototype.constructor = Window_DTBattleItemDetail;

        Window_DTBattleItemDetail.prototype.drawPanel = function () {
            UI.Window_DTPanel.prototype.drawPanel.call(this, BATTLE_PANEL_BG);
        };

        // Interface do Window_Help.
        Window_DTBattleItemDetail.prototype.clear = function () {
            this.setItem(null);
        };

        Window_DTBattleItemDetail.prototype.setText = function () {
        };

        // Sem abas na batalha: sem item, so o painel vazio.
        Window_DTBattleItemDetail.prototype.drawCategoryOverview = function () {
        };
    }

    if (_battleSkill && ItemListProto && ItemDetailClass) {
        Scene_Map.prototype.createItemWindow = function () {
            this._dtItemHeader = new Window_DTBattleSkillHeader(0, 0, 200, 70, 'D-TERMINAL · ITENS', menuIcon('item', 176), 'Itens');
            this._dtItemDetail = new Window_DTBattleItemDetail(0, 0, 200, 200);
            this._itemWindow = new Window_DTBattleItem(0, 0, 200, 200);
            this._itemWindow.setHelpWindow(this._dtItemDetail);
            this._itemWindow.setHeaderWindow(this._dtItemHeader);
            this._itemWindow.setHandler('ok', this.onItemOk.bind(this));
            this._itemWindow.setHandler('cancel', this.onItemCancel.bind(this));
            this.addWindow(this._dtItemHeader);
            this.addWindow(this._dtItemDetail);
            this.addWindow(this._itemWindow);
            this.layoutDTBattleItem();
            this._dtItemHeader.hide();
            this._dtItemDetail.hide();
        };

        Scene_Map.prototype.layoutDTBattleItem = function () {
            this.layoutDTBattlePanels(this._dtItemHeader, this._dtItemDetail, this._itemWindow, '_dtItemLayoutKey');
        };

        // O nome (e o icone) do comando vira o titulo da lista.
        var _Scene_Map_commandItem = Scene_Map.prototype.commandItem;
        Scene_Map.prototype.commandItem = function () {
            var cmd = this._mapSrpgActorCommandWindow;
            if (this._dtItemHeader && cmd) {
                var name = cmd.index() >= 0 ? cmd.commandName(cmd.index()) : '';
                this._dtItemHeader.setTitle(stripCodes(name), currentCommandIcon(cmd));
                this.layoutDTBattleItem();
            }
            _Scene_Map_commandItem.call(this);
        };
    }

    //=========================================================================
    // Mapa de batalha (SRPG) — menu de acoes da unidade, no visual das
    // opcoes do menu de Agentes. Os icones sao os mesmos do menu de Agentes
    // (Equipamentos / Habilidades / Estado), das abas de Habilidades (um por
    // tipo) e do menu de itens.
    //=========================================================================

    var ACTION_ROW_H = 40;
    var ACTION_W = 236;
    var _battleCommandIcons = parsePairs(paramText('Battle Command Icons', ''));
    var _agentIcons = parsePairs(PluginManager.parameters('DT_AgentSelectLayout')['Command Icons'] || '');

    function agentIcon(symbol, fallback) {
        var value = Number(_agentIcons[symbol] || 0);
        return value > 0 ? value : fallback;
    }

    function battleCommandIcon(command, actor) {
        var custom = Number(_battleCommandIcons[command.symbol] || 0);
        if (custom > 0) return custom;
        switch (command.symbol) {
        case 'skill':
            return skillTypeIcon(Number(command.ext), actor) || agentIcon('skill', 952);
        case 'status_custom':
        case 'status':
            return agentIcon('status', 953);
        case 'equip':
            return agentIcon('equip', 951);
        case 'item':
            return menuIcon('item', 176);
        default:
            return Number(command.icon) || 0;
        }
    }

    function drawActionCommand(win, index) {
        var command = win._list[index];
        if (!command) return;
        var rect = win.itemRect(index);
        var c = win.contents;
        var selected = index === win.index();
        var enabled = win.isCommandEnabled(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        c.paintOpacity = enabled ? 255 : 110;
        if (command.icon) UI.drawIconScaled(c, command.icon, x + 8, y + Math.floor((h - 26) / 2), 26);
        var right = x + w - 10;
        // Habilidade direto no menu (BOB_BattleCommandList "Skill:x"): custo.
        if (command.symbol === 'customSkill' && command.ext && win._actor) {
            var costs = skillCosts(win._actor, command.ext);
            if (costs.length > 0) {
                c.fontSize = 13;
                c.textColor = win._actor.canPaySkillCost(command.ext) ? costs[0].color : BAD;
                var cw = c.measureTextWidth(costs[0].text);
                c.drawText(costs[0].text, right - cw, y, cw, h, 'right');
                right -= cw + 8;
            }
        }
        var name = stripCodes(win.commandName(index));
        var tx = x + 42;
        fitFont(c, name, right - tx, 18, 12);
        if (enabled) {
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
        } else {
            c.textColor = UI.MUTED;
        }
        c.drawText(name, tx, y, right - tx, h);
        c.paintOpacity = 255;
        win.resetFontSettings();
    }

    // _dtBase: classe da janela (Window_ActorCommand no menu da unidade;
    // Window_Command em menus novos, ex.: DT_OpponentInfo).
    var ACTOR_COMMAND_METHODS = {
        windowWidth: function () {
            return ACTION_W;
        },
        standardPadding: function () {
            return 10;
        },
        lineHeight: function () {
            return ACTION_ROW_H;
        },
        updateCursor: function () {
            this.setCursorRect(0, 0, 0, 0);
        },
        update: function () {
            this._dtBase.update.call(this);
            updateGlow(this, 2, 3);
        },
        select: function (index) {
            var last = this.index();
            this._dtBase.select.call(this, index);
            redrawSelection(this, last, index);
        },
        drawItem: function (index) {
            UI.withTheme(UI.windowTheme(this), function () {
                drawActionCommand(this, index);
            }, this);
        }
    };

    // Visual do menu de acoes da unidade numa janela de comandos ja criada.
    function styleBattleCommandWindow(win, base) {
        if (!win || win._dtBattleCommand) return;
        win._dtBattleCommand = true;
        win._dtBase = base || Window_ActorCommand.prototype;
        Object.keys(ACTOR_COMMAND_METHODS).forEach(function (name) {
            win[name] = ACTOR_COMMAND_METHODS[name];
        });
        // Menu da unidade: cor do personagem. Menus sem ator (ex.: oponente)
        // seguem o tema atual.
        win.dtColorSubject = function () {
            return this._actor || null;
        };
        win.updatePadding();
        win.move(win.x, win.y, win.windowWidth(), win.windowHeight());
        win.createContents();
        UI.skinWindow(win, BATTLE_PANEL_BG);
        attachGlow(win);
    }

    // Icones trocados depois que todos os plugins montaram a lista.
    var _Window_ActorCommand_makeCommandList = Window_ActorCommand.prototype.makeCommandList;
    Window_ActorCommand.prototype.makeCommandList = function () {
        _Window_ActorCommand_makeCommandList.call(this);
        if (!this._dtBattleCommand) return;
        var actor = this._actor;
        this._list.forEach(function (command) {
            var icon = battleCommandIcon(command, actor);
            if (icon > 0) command.icon = icon;
        });
    };

    if (_battleSkill) {
        // So a janela do mapa de batalha muda (a do Scene_Battle continua).
        var _Scene_Map_createSrpgActorCommandWindow = Scene_Map.prototype.createSrpgActorCommandWindow;
        Scene_Map.prototype.createSrpgActorCommandWindow = function () {
            _Scene_Map_createSrpgActorCommandWindow.call(this);
            // Pelo DTUI: o DT_BattleCommand troca o visual.
            UI.styleBattleCommandWindow(this._mapSrpgActorCommandWindow, Window_ActorCommand.prototype);
        };
    }

    // Mapa guardado enquanto a tela de Estado da batalha esta aberta (abaixo).
    var _keepMapOnce = false;
    var _keptMap = null;

    // "Estado" no comando da unidade: o cabecalho usa o icone do comando.
    var _Scene_Map_commandStatus_Custom = Scene_Map.prototype.commandStatus_Custom;
    if (_Scene_Map_commandStatus_Custom) {
        Scene_Map.prototype.commandStatus_Custom = function () {
            var icon = currentCommandIcon(this._mapSrpgActorCommandWindow);
            $gameTemp._dtAccessIcon = icon > 0 ? { symbol: 'status', icon: icon } : null;
            _keepMapOnce = true;
            _Scene_Map_commandStatus_Custom.call(this);
        };
    }

    //=========================================================================
    // "Estado" na batalha sem remontar o mapa. A Scene_Status e outra cena:
    // na volta o MV criaria o Scene_Map inteiro de novo (spriteset e ~30
    // janelas, 120-140 ms num quadro so) e o menu de acoes voltaria ao
    // primeiro comando. O mapa fica guardado enquanto o Estado esta aberto e
    // volta como estava (~9 ms).
    //=========================================================================

    // Sai do mapa sem desmontar nada; so a foto de fundo do menu.
    function suspendMapTerminate() {
        SceneManager.snapForBackground();
    }

    // Mapa guardado que nao vai mais voltar (a tela de Estado foi para
    // outra cena): desmonta de verdade, sem trocar a foto de fundo atual.
    function disposeKeptMap() {
        var scene = _keptMap;
        _keptMap = null;
        if (!scene) return;
        var snap = SceneManager.snapForBackground;
        SceneManager.snapForBackground = function () {};
        try {
            scene.terminate();
        } finally {
            SceneManager.snapForBackground = snap;
        }
    }

    // O que o start faria; create/start de novo remontariam tudo.
    Scene_Map.prototype.dtResumeKeptMap = function () {
        this._active = true;
        this.menuCalling = false;
        SceneManager.clearStack();
        var command = this._mapSrpgActorCommandWindow;
        if (command && command.isOpen() && $gameSystem.isSubBattlePhase() === 'actor_command_window') {
            command.activate();
        }
        var hud = this._mapSrpgActorCommandStatusWindow;
        if (hud && hud._battler) hud.refresh();
    };

    var _SceneManager_changeScene = SceneManager.changeScene;
    SceneManager.changeScene = function () {
        if (this.isSceneChanging() && !this.isCurrentSceneBusy()) {
            var keep = _keepMapOnce;
            _keepMapOnce = false;
            if (_keptMap) {
                if (this._nextScene instanceof Scene_Map && !$gamePlayer.isTransferring()) {
                    this._scene.terminate();
                    this._scene.detachReservation();
                    this._previousClass = this._scene.constructor;
                    this._scene = _keptMap;
                    _keptMap = null;
                    this._nextScene = null;
                    this._scene.attachReservation();
                    this._scene.dtResumeKeptMap();
                    this._sceneStarted = true;
                    return;
                }
                disposeKeptMap();
            } else if (keep && this._scene instanceof Scene_Map && this._nextScene instanceof Scene_Status) {
                var map = this._scene;
                map.terminate = suspendMapTerminate;
                try {
                    _SceneManager_changeScene.call(this);
                } finally {
                    delete map.terminate;
                }
                _keptMap = map;
                return;
            }
        }
        _SceneManager_changeScene.call(this);
    };

    //=========================================================================
    // Cor do personagem nas janelas do mapa de batalha (DT_CharacterColors):
    // a unidade que esta agindo. Nos menus (Habilidades, Equipamento,
    // Estado) a tela inteira ja usa a cor do personagem aberto.
    //=========================================================================

    function themeMethods(proto, names) {
        names.forEach(function (name) {
            var base = proto[name];
            if (typeof base !== 'function') return;
            proto[name] = function () {
                var self = this;
                var args = arguments;
                return UI.withTheme(UI.windowTheme(this), function () {
                    return base.apply(self, args);
                });
            };
        });
    }

    Window_DTBattleSkillHeader.prototype.dtColorSubject = function () {
        return activeUnitActor();
    };
    themeMethods(Window_DTBattleSkillHeader.prototype, ['refresh']);

    Window_DTBattleSkill.prototype.dtColorSubject = function () {
        return this._actor || activeUnitActor();
    };
    themeMethods(Window_DTBattleSkill.prototype, ['refresh', 'drawItem']);

    Window_DTSkillDetail.prototype.dtColorSubject = function () {
        return this._battle ? this.actor() || activeUnitActor() : null;
    };
    themeMethods(Window_DTSkillDetail.prototype, ['redraw']);

    Window_DTBattleItem.prototype.dtColorSubject = function () {
        return activeUnitActor();
    };
    themeMethods(Window_DTBattleItem.prototype, ['refresh', 'drawItem']);

    if (ItemDetailClass) {
        Window_DTBattleItemDetail.prototype.dtColorSubject = function () {
            return activeUnitActor();
        };
        themeMethods(Window_DTBattleItemDetail.prototype, ['refresh']);
    }

    UI.themeMethods = themeMethods;

    // Usados pelo DT_OpponentInfo (menu e efeitos do oponente no mapa de
    // batalha), para ter o mesmo visual do menu da unidade.
    UI.BATTLE_PANEL_BG = BATTLE_PANEL_BG;
    UI.Window_DTBattleHeader = Window_DTBattleSkillHeader;
    UI.styleBattleCommandWindow = styleBattleCommandWindow;
    UI.battleCommandIcon = battleCommandIcon;
    UI.attachCorners = attachCorners;
    UI.elementIcon = function (elementId) {
        return Number(_elementIcons[elementId] || 0);
    };

    window.Window_DTActorStrip = Window_DTActorStrip;
    window.Window_DTSkillDetail = Window_DTSkillDetail;
    window.Window_DTEquipDetail = Window_DTEquipDetail;
    window.Window_DTStatusInfo = Window_DTStatusInfo;
})();
