//=============================================================================
// DT_MainMenu.js
//=============================================================================
/*:
 * @plugindesc v2.0 Menu principal no estilo "Digivice/D-Terminal" (mesma
 * linguagem do D-Terminal e do Update). Requer DT_DTerminal acima.
 * @author Walter
 *
 * @param Menu Icon
 * @text Icone do cabecalho
 * @type number
 * @default 882
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Command Icons
 * @text Icones dos comandos
 * @desc simbolo=icone separados por ";". "ceN" = comando que chama o
 * Evento Comum N. "power" desenha o simbolo de desligar.
 * @default turnEnd=220; finish prepare=97; equipe=1655; item=176; ActorItems=135; equip=135; quest=87; deckEdit=914; status=84; status_custom=84; class=81; skill=79; formation=75; options=1604; save=1605; gameEnd=power; mushAchievements=4795; dtBattleLog=187; autoBattle=75; winLoseCondition=93; dtEscape=74; synthesis=219; ce16=886; ce15=186; ce32=882
 *
 * @param Command Descriptions
 * @text Descricoes dos comandos
 * @desc simbolo=texto separados por ";" (mostradas no painel da direita).
 * "ceN" = comando que chama o Evento Comum N.
 * @default item=Itens e consumíveis da bolsa.; ActorItems=Equipe itens nos seus personagens.; equip=Troque os equipamentos dos personagens.; quest=Acompanhe suas missões ativas e concluídas.; deckEdit=Monte e edite seus decks de cartas.; status=Veja os atributos dos personagens.; status_custom=Veja os atributos dos personagens.; ce16=Gerencie os Agentes e seus Digimon parceiros.; ce15=Consulte o arquivo de Digimon e os vínculos.; ce32=E-mails, Site Desapega, cartas, Digipédia e dicas.; mushAchievements=Veja as conquistas desbloqueadas.; options=Som, controles e configurações do jogo.; save=Salve ou carregue o seu progresso.; gameEnd=Volte para a tela de título.; turnEnd=Encerre o turno da sua equipe.; finish prepare=Comece a batalha com a equipe escolhida.; equipe=Escolha quem vai para a batalha.; dtBattleLog=Histórico das ações desta batalha.; winLoseCondition=Condições de vitória e derrota.; dtEscape=Saia da luta e volte para onde estava antes dela.; autoBattle=Deixe a IA agir neste turno.; synthesis=Combine itens para criar novos.; formation=Mude a ordem do grupo.
 *
 * @param Hidden In Battle
 * @text Comandos escondidos na batalha
 * @desc Simbolos (separados por ";") que nao aparecem depois que a batalha
 * SRPG comeca (no preparo continuam). Padrao: save = Salvar/Carregar.
 * @default save
 *
 * @param D-Terminal Common Event
 * @text Evento Comum do D-Terminal
 * @desc Comando que ganha o status ao vivo (e-mails / encomenda) no painel.
 * @type common_event
 * @default 32
 *
 * @param Use SRD Window Layout
 * @text Usar layout do editor de janelas do SRD
 * @desc false = ignora o layout antigo do Scene_Menu salvo em data/Windows.json
 * (SRD_SuperToolsEngine), que empurrava os comandos para o canto.
 * @type boolean
 * @default false
 *
 * @help
 * ============================================================================
 * Menu principal
 * ============================================================================
 *
 * So muda o visual: os comandos, a ordem, as condicoes e o que cada um faz
 * continuam vindo do YEP_MainMenuManager e dos outros plugins (SRPG,
 * Conquistas, Log de Batalha...). Deve ficar abaixo de todos eles.
 *
 * Tres situacoes:
 *   Mapa         Cabecalho (local, tempo de jogo, bytes), comandos em chips
 *                com icone a esquerda e, a direita, o app selecionado em
 *                destaque + mini cartoes do grupo. Se a janela de
 *                personagens aparecer, ela ocupa esse espaco.
 *   Preparacao   Comandos e requisito de membros centralizados.
 *   Batalha SRPG Comandos centralizados e cartoes ao abrir "Status"; quem
 *                ja agiu fica apagado com o selo "AGIU". Os comandos de
 *                "Comandos escondidos na batalha" (Salvar/Carregar) nao
 *                aparecem.
 *
 * O SRD_SuperToolsEngine aplica, ao abrir cada cena, o layout salvo pelo
 * editor de janelas (F12) em data/Windows.json. O layout antigo do
 * Scene_Menu desfazia este visual, por isso ele e ignorado por padrao (o
 * arquivo nao e alterado; as outras cenas continuam usando o SRD).
 */

(function () {
    'use strict';

    if (!window.DTUI) {
        console.error('DT_MainMenu: DT_DTerminal precisa estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_MainMenu');

    var DEFAULT_ICONS = 'turnEnd=220; finish prepare=97; equipe=1655; item=176; ActorItems=135; equip=135; quest=87; deckEdit=914; status=84; status_custom=84; class=81; skill=79; formation=75; options=1604; save=1605; gameEnd=power; mushAchievements=4795; dtBattleLog=187; autoBattle=75; winLoseCondition=93; dtEscape=74; synthesis=219; ce16=886; ce15=186; ce32=882';
    var DEFAULT_DESCRIPTIONS = 'item=Itens e consumíveis da bolsa.; ActorItems=Equipe itens nos seus personagens.; equip=Troque os equipamentos dos personagens.; quest=Acompanhe suas missões ativas e concluídas.; deckEdit=Monte e edite seus decks de cartas.; status=Veja os atributos dos personagens.; status_custom=Veja os atributos dos personagens.; ce16=Gerencie os Agentes e seus Digimon parceiros.; ce15=Consulte o arquivo de Digimon e os vínculos.; ce32=E-mails, Site Desapega, cartas, Digipédia e dicas.; mushAchievements=Veja as conquistas desbloqueadas.; options=Som, controles e configurações do jogo.; save=Salve ou carregue o seu progresso.; gameEnd=Volte para a tela de título.; turnEnd=Encerre o turno da sua equipe.; finish prepare=Comece a batalha com a equipe escolhida.; equipe=Escolha quem vai para a batalha.; dtBattleLog=Histórico das ações desta batalha.; winLoseCondition=Condições de vitória e derrota.; dtEscape=Saia da luta e volte para onde estava antes dela.; autoBattle=Deixe a IA agir neste turno.; synthesis=Combine itens para criar novos.; formation=Mude a ordem do grupo.';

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

    var _menuIcon = Number(params['Menu Icon'] || 882);
    var _currencyIcon = Number(params['Currency Icon'] || 464);
    var _commandIcons = parsePairs(params['Command Icons'] || DEFAULT_ICONS);
    var _commandDescriptions = parsePairs(params['Command Descriptions'] || DEFAULT_DESCRIPTIONS);
    var _dTerminalCe = Number(params['D-Terminal Common Event'] || 32);
    var _useSrdLayout = String(params['Use SRD Window Layout'] || 'false') === 'true';
    var _hiddenInBattle = String(params['Hidden In Battle'] === undefined ? 'save' : params['Hidden In Battle'])
        .split(';')
        .map(function (symbol) { return symbol.trim(); })
        .filter(function (symbol) { return symbol; });

    var HEADER_H = 84;
    var TOP = 12 + HEADER_H + 8;
    var FOOTER_H = 30;
    var ROW_H = 44;
    var MIN_ROW_H = 36;
    var LOCK_ICON = 2530;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;

    function menuContext() {
        if (!$gameSystem.isSRPGMode || !$gameSystem.isSRPGMode()) return 'map';
        return $gameSystem.isBattlePhase() === 'battle_prepare' ? 'prepare' : 'battle';
    }

    function footerY() {
        return Graphics.boxHeight - FOOTER_H - 8;
    }

    function contentBottom() {
        return footerY() - 8;
    }

    function commandKey(command) {
        if (!command) return '';
        if (command.symbol === 'common event') return 'ce' + command.ext;
        return command.symbol;
    }

    function commandIcon(command) {
        var value = _commandIcons[commandKey(command)];
        if (value === undefined && command && /^glossary\d+$/.test(command.symbol)) return 189;
        if (value === 'power') return 'power';
        return Number(value || 0);
    }

    function commandDescription(command) {
        var text = _commandDescriptions[commandKey(command)];
        if (text) return text;
        if (command && /^glossary\d+$/.test(command.symbol)) return 'Abra o glossário.';
        return '';
    }

    function commandLiveStatus(command) {
        if (command && command.symbol === 'common event' && Number(command.ext) === _dTerminalCe && UI.dTerminalStatus) {
            return UI.dTerminalStatus();
        }
        // DT_AgentSelectLayout: vinculo com escolha pendente (DigiArchive).
        var bond = window.DTBondAlert;
        if (command && command.symbol === 'common event' && bond && Number(command.ext) === bond.commonEventId()) {
            return bond.statusLines();
        }
        return [];
    }

    //=========================================================================
    // Aliados do mapa (menu de batalha SRPG)
    //=========================================================================

    var _turnVarId = Number(PluginManager.parameters('SRPG_core')['turnVarID'] || 3);

    // Forma anterior -> formas seguintes, pelas transferencias de skill do
    // DT_UpdateSystem (ex.: Gururumon > Astamon).
    function evolutionMap() {
        var map = {};
        var system = window.DT_UpdateSystem;
        ((system && system.TRANSFERS) || []).forEach(function (transfer) {
            if (!map[transfer.from]) map[transfer.from] = [];
            map[transfer.from].push(transfer.to);
        });
        return map;
    }

    // Todos os aliados colocados no mapa, inclusive os que cairam. Uma forma
    // anterior some quando alguma forma seguinte dela (em qualquer ponto da
    // linha evolutiva) esta entre os aliados: apos uma digievolucao, so a
    // nova forma aparece.
    function mapAllies() {
        var ids = ($gameSystem.srpgAllActors && $gameSystem.srpgAllActors()) || [];
        var present = {};
        var list = [];
        ids.forEach(function (eventId) {
            var unit = $gameSystem.EventToUnit(eventId);
            var actor = unit && unit[0] === 'actor' ? unit[1] : null;
            if (!actor || present[actor.actorId()]) return;
            present[actor.actorId()] = true;
            list.push(actor);
        });
        var evolves = evolutionMap();
        function laterFormPresent(actorId, visited) {
            var next = evolves[actorId] || [];
            for (var i = 0; i < next.length; i++) {
                var id = next[i];
                if (visited[id]) continue;
                visited[id] = true;
                if (present[id] || laterFormPresent(id, visited)) return true;
            }
            return false;
        }
        list = list.filter(function (actor) {
            return !laterFormPresent(actor.actorId(), {});
        });
        // Em campo primeiro; fora de combate no fim.
        return list.filter(function (actor) { return !actor.isDead(); })
            .concat(list.filter(function (actor) { return actor.isDead(); }));
    }

    // Tempo de jogo desde o ultimo save: o MV guarda o frameCount do momento
    // do save em _framesOnSave (e o load restaura esse contador), entao a
    // conta tambem vale logo depois de carregar um save antigo.
    function lastSaveText() {
        if (!$gameSystem.saveCount()) return 'Última vez salvo: nunca';
        var seconds = Math.max(0, Math.floor((Graphics.frameCount - ($gameSystem._framesOnSave || 0)) / 60));
        if (seconds < 60) return 'Última vez salvo: agora há pouco';
        var minutes = Math.floor(seconds / 60);
        if (minutes < 60) return 'Última vez salvo: há ' + minutes + ' min';
        return 'Última vez salvo: há ' + Math.floor(minutes / 60) + ' h ' + pad2(minutes % 60) + ' min';
    }

    // Rostos reduzidos em etapas (metade por vez) e guardados em cache.
    // Reduzir 144px -> 48px de uma vez so pula pixels e serrilha a imagem.
    var FACE_INSET = 2; // corta a borda da celula (linhas da grade em alguns sheets)
    var _faceCache = {};

    function smoothCanvas(width, height) {
        var canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        return canvas;
    }

    function scaledFace(faceName, faceIndex, size) {
        // Tamanho <= 0 deixaria o laco de reducao abaixo sem fim.
        if (!(size > 0)) return null;
        var key = faceName + ':' + faceIndex + ':' + size;
        if (_faceCache[key]) return _faceCache[key];
        var source = ImageManager.loadFace(faceName);
        if (!source.isReady() || source.width <= 0) return null;
        var image = source._canvas; // o mesmo que o blt do MV usa
        var fw = Window_Base._faceWidth;
        var fh = Window_Base._faceHeight;
        var sx = faceIndex % 4 * fw + FACE_INSET;
        var sy = Math.floor(faceIndex / 4) * fh + FACE_INSET;
        // Recorte quadrado (sheets menores que 576x288 nao cortam a celula).
        var s = Math.min(fw, fh, source.width - sx + FACE_INSET, source.height - sy + FACE_INSET) - FACE_INSET * 2;
        if (s <= 0) return null;
        var current = smoothCanvas(s, s);
        current.getContext('2d').drawImage(image, sx, sy, s, s, 0, 0, s, s);
        var currentSize = s;
        while (currentSize / 2 >= size) {
            var half = Math.floor(currentSize / 2);
            var next = smoothCanvas(half, half);
            next.getContext('2d').drawImage(current, 0, 0, currentSize, currentSize, 0, 0, half, half);
            current = next;
            currentSize = half;
        }
        var bitmap = new Bitmap(size, size);
        bitmap._context.imageSmoothingEnabled = true;
        bitmap._context.imageSmoothingQuality = 'high';
        bitmap._context.drawImage(current, 0, 0, currentSize, currentSize, 0, 0, size, size);
        bitmap._setDirty();
        _faceCache[key] = bitmap;
        return bitmap;
    }

    // Rosto escalado (ou o sprite do mapa, se o ator nao tiver rosto).
    function drawActorPortrait(win, actor, x, y, size) {
        var c = win.contents;
        if (actor.faceName()) {
            var face = scaledFace(actor.faceName(), actor.faceIndex(), size);
            if (face) c.blt(face, 0, 0, size, size, x, y);
        } else {
            win.drawActorCharacter(actor, x + size / 2, y + size - 4);
        }
    }

    // Barra com o rotulo e os valores (atual/maximo) por dentro.
    function drawValueGauge(bitmap, x, y, w, h, g) {
        if (UI.isDigivice && UI.isDigivice()) {
            drawDigiviceGauge(bitmap, x, y, w, h, g);
            return;
        }
        var ctx = bitmap._context;
        UI.fillRoundRect(bitmap, x, y, w, h, 4, 'rgba(2, 6, 16, 0.78)', 'rgba(255, 255, 255, 0.16)', 1);
        var rate = Math.max(0, Math.min(1, g.rate));
        if (rate > 0) {
            var fillW = Math.max(4, Math.floor((w - 2) * rate));
            var fill = ctx.createLinearGradient(x + 1, 0, x + 1 + fillW, 0);
            fill.addColorStop(0, g.c1);
            fill.addColorStop(1, g.c2);
            UI.fillRoundRect(bitmap, x + 1, y + 1, fillW, h - 2, 3, fill, null);
            // Brilho em cima e sombra embaixo, como numa barra de HUD.
            var shine = ctx.createLinearGradient(0, y + 1, 0, y + h - 1);
            shine.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
            shine.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
            shine.addColorStop(1, 'rgba(0, 0, 0, 0.20)');
            UI.fillRoundRect(bitmap, x + 1, y + 1, fillW, h - 2, 3, shine, null);
        }
        var outlineColor = bitmap.outlineColor;
        var outlineWidth = bitmap.outlineWidth;
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.85)';
        bitmap.outlineWidth = 3;
        bitmap.fontSize = Math.max(10, h - 4);
        var valueW = bitmap.measureTextWidth(g.value);
        // Barra estreita: o valor tem prioridade sobre o rotulo.
        if (bitmap.measureTextWidth(g.label) + valueW + 16 <= w) {
            bitmap.textColor = g.tint;
            bitmap.drawText(g.label, x + 6, y, w - 12, h);
        }
        bitmap.textColor = '#ffffff';
        bitmap.drawText(g.value, x + 6, y, w - 12, h, 'right');
        bitmap.outlineColor = outlineColor;
        bitmap.outlineWidth = outlineWidth;
    }

    // Estilo Digivice: etiqueta com o rotulo, medidor em blocos e o valor
    // atual em LCD (o maximo em letra pequena). Sem espaco, so os blocos com
    // o valor por cima.
    function drawDigiviceGauge(bitmap, x, y, w, h, g) {
        var ctx = bitmap._context;
        var rate = Math.max(0, Math.min(1, g.rate));
        var m = /^(\d+)\/(\d+)$/.exec(String(g.value));
        var lcdH = Math.max(8, h - 4);
        bitmap.fontSize = Math.max(10, Math.round(h * 0.55));
        var labelW = Math.max(26, Math.round(bitmap.measureTextWidth(g.label) + h * 0.76 + 8));
        var current = m ? m[1] : '';
        var maxText = m ? '/' + m[2] : '';
        var digits = m ? Math.max(3, m[2].length) : 0;
        var valueW = m ? UI.lcdWidth(new Array(digits + 1).join('8'), lcdH) + 4 + bitmap.measureTextWidth(maxText)
            : bitmap.measureTextWidth(g.value);
        var barX = x + labelW + 6;
        var barW = w - labelW - 6 - valueW - 8;
        if (barW < 40) {
            UI.drawSegBar(bitmap, x, y + 2, w, h - 4, rate, g.c1, g.c2);
            var oc = bitmap.outlineColor;
            var ow = bitmap.outlineWidth;
            bitmap.outlineColor = 'rgba(0, 0, 0, 0.85)';
            bitmap.outlineWidth = 3;
            bitmap.fontSize = Math.max(10, h - 4);
            bitmap.textColor = '#ffffff';
            bitmap.drawText(g.value, x + 6, y, w - 12, h, 'right');
            bitmap.outlineColor = oc;
            bitmap.outlineWidth = ow;
            return;
        }
        // Etiqueta do rotulo na cor do recurso.
        var k = Math.max(2, Math.round(h * 0.38));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x, y + h / 2);
        ctx.lineTo(x + k, y);
        ctx.lineTo(x + labelW - k, y);
        ctx.lineTo(x + labelW, y + h / 2);
        ctx.lineTo(x + labelW - k, y + h);
        ctx.lineTo(x + k, y + h);
        ctx.closePath();
        ctx.fillStyle = g.c2;
        ctx.fill();
        ctx.restore();
        var outlineColor = bitmap.outlineColor;
        var outlineWidth = bitmap.outlineWidth;
        bitmap.outlineWidth = 0;
        bitmap.textColor = '#06101c';
        bitmap.drawText(g.label, x, y + 1, labelW, h, 'center');
        UI.drawSegBar(bitmap, barX, y + 2, barW, h - 4, rate, g.c1, g.c2);
        var right = x + w;
        if (m) {
            bitmap.textColor = UI.MUTED;
            bitmap.fontSize = Math.max(10, Math.round(h * 0.55));
            var maxW = bitmap.measureTextWidth(maxText);
            bitmap.drawText(maxText, right - maxW, y + Math.round(h * 0.15), maxW, h, 'left');
            UI.drawLcd(bitmap, current, right - maxW - 3, y + Math.round((h - lcdH) / 2), lcdH,
                g.tint, 'rgba(255, 255, 255, 0.05)', true, digits);
        } else {
            bitmap.outlineColor = 'rgba(0, 0, 0, 0.85)';
            bitmap.outlineWidth = 3;
            bitmap.fontSize = Math.max(10, h - 4);
            bitmap.textColor = '#ffffff';
            bitmap.drawText(g.value, right - valueW, y, valueW, h, 'right');
        }
        bitmap.outlineColor = outlineColor;
        bitmap.outlineWidth = outlineWidth;
    }

    // HP e MP tem cores fixas (de recurso), mesmo com a cor do personagem.
    function hpGauge(actor) {
        var hidden = actor.srpgHideHpMp && actor.srpgHideHpMp();
        var base = UI.baseTheme;
        return {
            label: TextManager.hpA,
            value: hidden ? '???/???' : actor.hp + '/' + actor.mhp,
            rate: hidden ? 1 : actor.hpRate(),
            c1: base.deep,
            c2: base.color,
            tint: base.light
        };
    }

    function mpGauge(actor) {
        var hidden = actor.srpgHideHpMp && actor.srpgHideHpMp();
        return {
            label: TextManager.mpA,
            value: hidden ? '???/???' : actor.mp + '/' + actor.mmp,
            rate: hidden ? 1 : actor.mpRate(),
            c1: '#7a4dff',
            c2: '#c49bff',
            tint: '#ebe0ff'
        };
    }

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    // Cantoneiras de HUD nos quatro cantos de um retangulo.
    function drawCorners(bitmap, x, y, w, h, len, color) {
        if (UI.isDigivice && UI.isDigivice()) {
            drawDeviceCorners(bitmap, x, y, w, h, len, color);
            return;
        }
        var t = 2;
        bitmap.fillRect(x, y, len, t, color);
        bitmap.fillRect(x, y, t, len, color);
        bitmap.fillRect(x + w - len, y, len, t, color);
        bitmap.fillRect(x + w - t, y, t, len, color);
        bitmap.fillRect(x, y + h - t, len, t, color);
        bitmap.fillRect(x, y + h - len, t, len, color);
        bitmap.fillRect(x + w - len, y + h - t, len, t, color);
        bitmap.fillRect(x + w - t, y + h - len, t, len, color);
    }

    // Estilo Digivice: diagonal cheia nos cantos de cima-esquerda e
    // baixo-direita (acompanhando o canto cortado) e marcas curtas nos outros.
    function drawDeviceCorners(bitmap, x, y, w, h, len, color) {
        var ctx = bitmap._context;
        var d = Math.max(6, Math.round(len * 0.8));
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'square';
        ctx.beginPath();
        ctx.moveTo(x, y + d);
        ctx.lineTo(x + d, y);
        ctx.moveTo(x + w, y + h - d);
        ctx.lineTo(x + w - d, y + h);
        ctx.stroke();
        ctx.restore();
        var tick = Math.max(4, Math.round(len * 0.5));
        bitmap.fillRect(x + w - tick, y, tick, 2, color);
        bitmap.fillRect(x, y + h - 2, tick, 2, color);
        bitmap._setDirty();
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

    function drawCaret(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - 6);
        ctx.lineTo(x + 8, cy);
        ctx.lineTo(x, cy + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function createDotSprite(color) {
        var bitmap = new Bitmap(10, 10);
        var ctx = bitmap._context;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(5, 5, 4, 0, Math.PI * 2);
        ctx.fill();
        bitmap._setDirty();
        var sprite = new Sprite(bitmap);
        sprite.anchor.x = 0.5;
        sprite.anchor.y = 0.5;
        return sprite;
    }

    // Cantoneiras como sprite filho de uma janela (acompanham a janela).
    function attachCorners(win) {
        if (!win) return;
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
        drawCorners(bitmap, 4, 4, win.width - 8, win.height - 8, 12, color);
        sprite.bitmap = bitmap;
    }

    //=========================================================================
    // Window_MenuCommand — comandos em "chips" com icone e brilho no
    // selecionado (no lugar do cursor do windowskin)
    //=========================================================================

    var _Window_MenuCommand_initialize = Window_MenuCommand.prototype.initialize;
    Window_MenuCommand.prototype.initialize = function (x, y) {
        _Window_MenuCommand_initialize.call(this, x, y);
        this._dtGlow = new Sprite();
        this._dtGlow.opacity = 0;
        this.addChild(this._dtGlow);
        this._dtNews = new Sprite();
        this._dtNews.visible = false;
        this.addChild(this._dtNews);
        this._dtBondNews = new Sprite();
        this._dtBondNews.visible = false;
        this.addChild(this._dtBondNews);
    };

    Window_MenuCommand.prototype.standardPadding = function () {
        return 10;
    };

    // Depois de "Iniciar Batalha" (contexto de batalha), alguns comandos
    // somem (ex.: Salvar/Carregar). No preparo e fora da batalha continuam.
    var _Window_MenuCommand_makeCommandList = Window_MenuCommand.prototype.makeCommandList;
    Window_MenuCommand.prototype.makeCommandList = function () {
        _Window_MenuCommand_makeCommandList.call(this);
        if (_hiddenInBattle.length === 0 || menuContext() !== 'battle') return;
        this._list = this._list.filter(function (command) {
            return _hiddenInBattle.indexOf(command.symbol) < 0;
        });
    };

    Window_MenuCommand.prototype.lineHeight = function () {
        return this._dtRowH || ROW_H;
    };

    Window_MenuCommand.prototype.standardFontSize = function () {
        return 19;
    };

    Window_MenuCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // O RS_MessageAlign faz todo drawTextEx comecar em textPadding * 2,
    // ignorando o x pedido (nomes com codigos \i[] cairiam sobre o icone).
    Window_MenuCommand.prototype.processAlign = function () {
    };

    // Todos os eventos comuns usam o simbolo 'common event'; guardar tambem o
    // ext faz o cursor voltar ao comando certo (ex.: D-Terminal), nao ao 1o.
    var _Window_MenuCommand_processOk = Window_MenuCommand.prototype.processOk;
    Window_MenuCommand.prototype.processOk = function () {
        Window_MenuCommand._dtLastExt = this.currentExt();
        _Window_MenuCommand_processOk.call(this);
    };

    var _Window_MenuCommand_selectLast = Window_MenuCommand.prototype.selectLast;
    Window_MenuCommand.prototype.selectLast = function () {
        _Window_MenuCommand_selectLast.call(this);
        var symbol = Window_MenuCommand._lastCommandSymbol;
        var ext = Window_MenuCommand._dtLastExt;
        for (var i = 0; i < this._list.length; i++) {
            if (this._list[i].symbol === symbol && this._list[i].ext === ext) {
                this.select(i);
                return;
            }
        }
    };

    Window_MenuCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_MenuCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        this.updateDTGlow();
        this.updateDTNews();
    };

    // Icones piscando ao lado do D-Terminal: E-mail enquanto houver e-mail
    // nao lido (DT_Email) e Site Desapega enquanto houver novidade
    // (encomenda que chegou ou item novo), ate o site ser aberto.
    // Ao lado do DigiArchive: vinculo com escolha pendente
    // (DT_AgentSelectLayout, window.DTBondAlert).
    var NEWS_ICON_SIZE = 26;
    var NEWS_ICON_GAP = 4;

    function newsIcons() {
        var icons = [];
        var mail = window.DTEmail;
        var shop = window.DTDesapega;
        if (mail && mail.unreadCount() > 0) icons.push(mail.mailIcon());
        if (shop && shop.hasNews()) icons.push(shop.siteIcon());
        return icons;
    }

    function bondNewsIcons() {
        var bond = window.DTBondAlert;
        return bond && bond.hasPending() ? [bond.icon()] : [];
    }

    Window_MenuCommand.prototype.commonEventIndex = function (commonEventId) {
        for (var i = 0; i < this._list.length; i++) {
            var command = this._list[i];
            if (command.symbol === 'common event' && Number(command.ext) === commonEventId) return i;
        }
        return -1;
    };

    Window_MenuCommand.prototype.dTerminalIndex = function () {
        return this.commonEventIndex(_dTerminalCe);
    };

    Window_MenuCommand.prototype.updateDTNews = function () {
        if (!this._dtNews) return;
        // A condicao dos itens da Desapega e codigo JS: nao precisa rodar
        // todo frame.
        if (this.isOpen() && (this._dtNewsCheck === undefined || Graphics.frameCount - this._dtNewsCheck >= 30)) {
            this._dtNewsCheck = Graphics.frameCount;
            this._dtNewsIcons = newsIcons();
            this._dtBondNewsIcons = bondNewsIcons();
        }
        this.updateDTNewsSprite(this._dtNews, this._dtNewsIcons, _dTerminalCe);
        var bond = window.DTBondAlert;
        if (this._dtBondNews) {
            this.updateDTNewsSprite(this._dtBondNews, this._dtBondNewsIcons, bond ? bond.commonEventId() : 0);
        }
    };

    Window_MenuCommand.prototype.updateDTNewsSprite = function (sprite, icons, commonEventId) {
        if (!this.isOpen() || !icons || icons.length === 0 || !commonEventId) {
            sprite.visible = false;
            return;
        }
        var index = this.commonEventIndex(commonEventId);
        var rect = index >= 0 ? this.itemRect(index) : null;
        if (!rect || rect.y < 0 || rect.y + rect.height > this.contentsHeight()) {
            sprite.visible = false;
            return;
        }
        var key = icons.join(',');
        if (sprite._dtKey !== key) {
            if (!ImageManager.loadSystem('IconSet').isReady()) {
                sprite.visible = false;
                return;
            }
            var bitmap = new Bitmap(icons.length * (NEWS_ICON_SIZE + NEWS_ICON_GAP) - NEWS_ICON_GAP, NEWS_ICON_SIZE);
            icons.forEach(function (icon, i) {
                UI.drawIconScaled(bitmap, icon, i * (NEWS_ICON_SIZE + NEWS_ICON_GAP), 0, NEWS_ICON_SIZE);
            });
            sprite.bitmap = bitmap;
            sprite._dtKey = key;
        }
        // A esquerda da seta do item selecionado.
        sprite.visible = true;
        sprite.x = this.padding + rect.x + rect.width - 30 - sprite.bitmap.width;
        sprite.y = this.padding + rect.y + (rect.height - NEWS_ICON_SIZE) / 2;
        sprite.opacity = 60 + (Math.sin(Graphics.frameCount / 7) + 1) / 2 * 195;
    };

    Window_MenuCommand.prototype.updateDTGlow = function () {
        var glow = this._dtGlow;
        if (!glow) return;
        var index = this.index();
        if (!this.active || index < 0 || !this.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var w = this.contentsWidth();
        var h = this.itemHeight();
        if (!glow.bitmap || glow.bitmap.width !== w || glow.bitmap.height !== h) {
            var bitmap = new Bitmap(w, h);
            UI.fillRoundRect(bitmap, 2, 3, w - 4, h - 6, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        var rect = this.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > this.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        glow.x = this.padding + rect.x;
        glow.y = this.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    };

    Window_MenuCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var cy = y + h / 2;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        if (selected) drawCaret(c, x + w - 18, cy, UI.ACCENT);

        var icon = commandIcon(this._list[index]);
        c.paintOpacity = enabled ? 255 : 110;
        if (icon === 'power') {
            UI.drawPowerSymbol(c, x + 22, cy + 2, 9, UI.POWER);
        } else {
            UI.drawIconScaled(c, icon, x + 8, cy - 14, 28);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
        this.changePaintOpacity(enabled);
        var name = this.commandName(index);
        var tx = x + 44;
        var tw = w - 44 - (selected ? 26 : 10);
        if (/\\/.test(name)) {
            this.drawTextEx(name, tx, y + (h - this.contents.fontSize - 8) / 2);
        } else {
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
            c.drawText(name, tx, y, tw, h, 'left');
        }
        this.changePaintOpacity(true);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_MenuStatus — cartoes dos personagens
    //=========================================================================

    Window_MenuStatus.prototype.standardPadding = function () {
        return 10;
    };

    Window_MenuStatus.prototype.numVisibleRows = function () {
        return 5;
    };

    Window_MenuStatus.prototype.drawItem = function (index) {
        var actor = $gameParty.members()[index];
        if (!actor) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var context = menuContext();
        var dim = false;
        var locked = false;
        var badge = '';
        if (context === 'prepare') {
            dim = !!($gameParty.inRemainingActorList && $gameParty.inRemainingActorList(actor.actorId()));
            locked = !!($gameParty.inLockedActorList && $gameParty.inLockedActorList(actor.actorId()));
        } else if (context === 'battle') {
            if (actor.srpgTurnEnd && actor.srpgTurnEnd()) {
                dim = true;
                badge = 'AGIU';
            } else if (actor.isRestricted()) {
                dim = true;
                badge = 'IMPEDIDO';
            }
        }
        var pending = index === this._pendingIndex;
        UI.fillRoundRect(c, x, y, w, h, 12,
            pending ? 'rgba(255, 196, 64, 0.14)' : 'rgba(255, 255, 255, 0.05)',
            pending ? UI.GOLD : 'rgba(255, 255, 255, 0.08)', 1.5);

        c.paintOpacity = dim ? 120 : 255;
        var size = h - 14;
        var px = x + 8;
        var py = y + 7;
        UI.fillRoundRect(c, px - 2, py - 2, size + 4, size + 4, 10, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        drawActorPortrait(this, actor, px, py, size);
        if (locked) UI.drawIconScaled(c, LOCK_ICON, px + size - 22, py + size - 22, 24);

        var tx = px + size + 14;
        var tw = x + w - 12 - tx;
        c.fontSize = 20;
        c.textColor = '#ffffff';
        c.drawText(actor.name(), tx, y + 4, tw - 150, 28);
        var nameW = Math.min(c.measureTextWidth(actor.name()), tw - 150);
        UI.drawPill(c, 'Nv. ' + actor.level, tx + nameW + 10, y + 8, 22, UI.ACCENT, null, UI.DARK_TEXT, 13, false);
        if (badge) UI.drawPill(c, badge, x + w - 10, y + 8, 22, 'rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT, 12, true);
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        var className = actor.currentClass() ? actor.currentClass().name : '';
        c.drawText(className, tx, y + 30, tw - 110, 20);

        // HP e MP lado a lado, com rotulo e valores dentro das barras.
        var colW = Math.floor((tw - 16) / 2);
        var gy = y + h - 26;
        [hpGauge(actor), mpGauge(actor)].forEach(function (g, i) {
            drawValueGauge(c, tx + i * (colW + 16), gy, colW, 18, g);
        });
        this.resetFontSettings();
        // Estados: mesmos icones (e regras) de sempre, no canto direito.
        var icons = actor.states().length + actor._buffs.filter(function (b) { return b !== 0; }).length;
        if (icons > 0 && !badge) this.drawActorIcons(actor, x + w - 10 - Window_Base._iconWidth * 3, y + 34, Window_Base._iconWidth * 3);
        c.paintOpacity = 255;
    };

    // Cada cartao com a cor do personagem (DT_CharacterColors).
    var _Window_MenuStatus_drawItem = Window_MenuStatus.prototype.drawItem;
    Window_MenuStatus.prototype.drawItem = function (index) {
        var actor = $gameParty.members()[index];
        UI.withTheme(actor ? UI.themeFor(actor) : null, function () {
            _Window_MenuStatus_drawItem.call(this, index);
        }, this);
    };

    //=========================================================================
    // Window_DTMenuHeader — cabecalho com cantoneiras, sinal e "ONLINE"
    //=========================================================================

    function Window_DTMenuHeader() {
        this.initialize.apply(this, arguments);
    }

    Window_DTMenuHeader.prototype = Object.create(UI.Window_DTHeader.prototype);
    Window_DTMenuHeader.prototype.constructor = Window_DTMenuHeader;

    Window_DTMenuHeader.prototype.initialize = function (x, y, width, height, info) {
        UI.Window_DTHeader.prototype.initialize.call(this, x, y, width, height, info);
        this._onlineDot = createDotSprite(UI.ACCENT);
        this.addChild(this._onlineDot);
        this.refresh();
    };

    Window_DTMenuHeader.prototype.refresh = function () {
        UI.Window_DTHeader.prototype.refresh.call(this);
        var c = this.contents;
        drawCorners(c, 3, 3, c.width - 6, c.height - 6, 12, UI.ACCENT);
        // Ponto "online" + barras de sinal logo depois da tag.
        var compact = c.height < 90;
        var tagX = c.height - 28 + 34;
        c.fontSize = 14;
        var bx = tagX + c.measureTextWidth(this._info.tag) + 16;
        var baseY = compact ? 19 : 23;
        for (var i = 0; i < 4; i++) {
            var bh = 4 + i * 3;
            c.fillRect(bx + 14 + i * 5, baseY - bh, 3, bh, UI.ACCENT);
        }
        this.resetFontSettings();
        if (this._onlineDot) {
            this._onlineDot.x = this.padding + bx + 4;
            this._onlineDot.y = this.padding + baseY - 5;
        }
        if (this._info.turn) this.drawTurnBadge();
    };

    // Selo do turno atual (menu de batalha), com os bytes ao lado. Substitui
    // a janelinha de turno do SRPG_BattleUI que ficava sobre o rodape.
    Window_DTMenuHeader.prototype.drawTurnBadge = function () {
        var c = this.contents;
        var bw = 112;
        var bh = c.height - 12;
        var bx = c.width - 8 - bw;
        var by = 6;
        UI.fillRoundRect(c, bx, by, bw, bh, 12, UI.accent(0.12), UI.ACCENT, 2);
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText('TURNO', bx, by + 3, bw, 16, 'center');
        c.fontSize = 32;
        c.textColor = '#ffffff';
        c.drawText(pad2(Number(this._info.turn()) || 0), bx, by + 18, bw, bh - 20, 'center');
        var gold = UI.formatNumber($gameParty.gold());
        c.fontSize = 18;
        var tw = c.measureTextWidth(gold);
        var gx = bx - 16 - tw;
        c.textColor = '#ffffff';
        c.drawText(gold, gx, 6, tw, 28, 'right');
        UI.drawIconScaled(c, _currencyIcon, gx - 30, 7, 26);
        this.resetFontSettings();
    };

    Window_DTMenuHeader.prototype.update = function () {
        UI.Window_DTHeader.prototype.update.call(this);
        if (this._onlineDot) this._onlineDot.opacity = 110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145;
    };

    //=========================================================================
    // Window_DTMenuPreview — app selecionado em destaque + mini cartoes do
    // grupo (lado direito do menu no mapa)
    //=========================================================================

    var PREVIEW_GROUP_Y = 206;
    var MINI_CARD_H = 66;
    var MINI_CARD_GAP = 10;
    var MAX_MINI_CARDS = 6;

    function Window_DTMenuPreview() {
        this.initialize.apply(this, arguments);
    }

    Window_DTMenuPreview.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTMenuPreview.prototype.constructor = Window_DTMenuPreview;

    Window_DTMenuPreview.prototype.initialize = function (x, y, width, height) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._command = null;
        this._index = -1;
        this._total = 0;
        this._enabled = true;
    };

    Window_DTMenuPreview.prototype.setCommand = function (command, index, total, enabled) {
        this._command = command;
        this._index = index;
        this._total = total;
        this._enabled = enabled;
        this.refresh();
    };

    Window_DTMenuPreview.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        this.drawCommandInfo();
        this.drawGroup();
        this.resetFontSettings();
    };

    Window_DTMenuPreview.prototype.drawCommandInfo = function () {
        var c = this.contents;
        var command = this._command;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('APP SELECIONADO', 20, 12, 300, 20);
        if (!command) return;
        c.textColor = UI.MUTED;
        c.drawText(pad2(this._index + 1) + ' / ' + pad2(this._total), 20, 12, c.width - 40, 20, 'right');

        UI.fillRoundRect(c, 20, 38, 84, 84, 18, UI.accent(0.10), UI.ACCENT_SOFT, 2);
        var icon = commandIcon(command);
        c.paintOpacity = this._enabled ? 255 : 120;
        if (icon === 'power') {
            UI.drawPowerSymbol(c, 62, 82, 20, UI.POWER);
        } else {
            UI.drawIconScaled(c, icon, 30, 48, 64);
        }
        c.paintOpacity = 255;

        var name = String(command.name).replace(/\\[A-Za-z]+\[[^\]]*\]/g, '');
        c.fontSize = 26;
        c.textColor = this._enabled ? '#ffffff' : UI.MUTED;
        c.drawText(name, 122, 40, c.width - 142, 34);

        // Ao lado do icone, abaixo do nome: status ao vivo (ex.: D-Terminal)
        // ou o selo de disponibilidade do comando.
        var lines = this._enabled ? commandLiveStatus(command) : [];
        if (lines.length > 0) {
            var ly = 78;
            lines.slice(0, 2).forEach(function (line) {
                UI.fillRoundRect(c, 122, ly + 7, 6, 6, 3, UI.ACCENT, null);
                c.fontSize = 15;
                c.textColor = UI.ACCENT;
                c.drawText(line, 136, ly, c.width - 156, 20);
                ly += 22;
            });
        } else if (this._enabled) {
            UI.drawPill(c, 'DISPONÍVEL', 122, 82, 22, UI.accent(0.14), UI.ACCENT, UI.ACCENT, 12, false);
        } else {
            UI.drawPill(c, 'INDISPONÍVEL NO MOMENTO', 122, 82, 22, 'rgba(255, 196, 64, 0.14)', UI.GOLD, UI.GOLD_TEXT, 12, false);
        }

        // Descricao abaixo do icone, na largura toda do painel. Quebra de
        // linha propria: o drawTextEx do RS_MessageAlign ignora o x inicial.
        var description = commandDescription(command);
        if (description) {
            c.fontSize = 16;
            c.textColor = '#c9d6e3';
            wrapLines(c, description, c.width - 40).slice(0, 2).forEach(function (line, i) {
                c.drawText(line, 20, 136 + i * 22, c.width - 40, 22);
            });
        }
        c.fillRect(20, PREVIEW_GROUP_Y - 12, c.width - 40, 1, 'rgba(255, 255, 255, 0.14)');
    };

    Window_DTMenuPreview.prototype.drawGroup = function () {
        var c = this.contents;
        var members = $gameParty.members();
        var n = members.length;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('GRUPO · ' + n + (n === 1 ? ' MEMBRO' : ' MEMBROS'), 20, PREVIEW_GROUP_Y, 300, 20);
        var cardW = Math.floor((c.width - 40 - 12) / 2);
        var startY = PREVIEW_GROUP_Y + 26;
        var shown = Math.min(n, MAX_MINI_CARDS);
        for (var i = 0; i < shown; i++) {
            var cx = 20 + (i % 2) * (cardW + 12);
            var cy = startY + Math.floor(i / 2) * (MINI_CARD_H + MINI_CARD_GAP);
            if (i === MAX_MINI_CARDS - 1 && n > MAX_MINI_CARDS) {
                UI.fillRoundRect(c, cx, cy, cardW, MINI_CARD_H, 10, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.08)', 1.5);
                c.fontSize = 20;
                c.textColor = UI.MUTED;
                c.drawText('+' + (n - MAX_MINI_CARDS + 1), cx, cy, cardW, MINI_CARD_H, 'center');
            } else {
                this.drawMiniCard(members[i], cx, cy, cardW, MINI_CARD_H);
            }
        }
    };

    Window_DTMenuPreview.prototype.drawMiniCard = function (actor, x, y, w, h) {
        var c = this.contents;
        UI.fillRoundRect(c, x, y, w, h, 10, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.08)', 1.5);
        var fs = 48;
        var fx = x + 8;
        var fy = y + Math.floor((h - fs) / 2);
        UI.fillRoundRect(c, fx - 2, fy - 2, fs + 4, fs + 4, 9, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
        drawActorPortrait(this, actor, fx, fy, fs);
        var tx = fx + fs + 10;
        var tw = x + w - 8 - tx;
        // Mesmo visual dos cartoes do menu de batalha: nivel em fonte branca
        // e HP/MP com rotulo e valores dentro das barras.
        var pillW = UI.drawPill(c, 'Nv. ' + actor.level, x + w - 8, y + 6, 18, UI.accent(0.22), UI.ACCENT, '#ffffff', 11, true);
        c.fontSize = 16;
        c.textColor = '#ffffff';
        c.drawText(actor.name(), tx, y + 4, tw - pillW - 6, 22);
        drawValueGauge(c, tx, y + 27, tw, 16, hpGauge(actor));
        drawValueGauge(c, tx, y + 46, tw, 16, mpGauge(actor));
    };

    var _Window_DTMenuPreview_drawMiniCard = Window_DTMenuPreview.prototype.drawMiniCard;
    Window_DTMenuPreview.prototype.drawMiniCard = function (actor) {
        var args = arguments;
        UI.withTheme(UI.themeFor(actor), function () {
            _Window_DTMenuPreview_drawMiniCard.apply(this, args);
        }, this);
    };

    //=========================================================================
    // Window_DTAllyGrid — todos os aliados do mapa (lado direito do menu de
    // batalha). Quem caiu fica escurecido com o selo "KO".
    //=========================================================================

    var ALLY_STATUS_STYLES = {
        KO: { fill: 'rgba(255, 122, 122, 0.18)', stroke: '#ff7a7a', color: '#ffb0b0' },
        IMPEDIDO: { fill: 'rgba(255, 196, 64, 0.16)', stroke: '#ffc440', color: '#ffd77a' },
        AGIU: { fill: 'rgba(255, 196, 64, 0.16)', stroke: '#ffc440', color: '#ffd77a' }
    };

    function allyStatus(actor) {
        if (actor.isDead()) return 'KO';
        if (actor.isRestricted()) return 'IMPEDIDO';
        if (actor.srpgTurnEnd && actor.srpgTurnEnd()) return 'AGIU';
        return '';
    }

    function Window_DTAllyGrid() {
        this.initialize.apply(this, arguments);
    }

    Window_DTAllyGrid.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTAllyGrid.prototype.constructor = Window_DTAllyGrid;

    Window_DTAllyGrid.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var allies = mapAllies();
        var down = allies.filter(function (actor) { return actor.isDead(); }).length;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('ALIADOS NO MAPA', 20, 12, 300, 20);
        c.textColor = UI.MUTED;
        c.drawText((allies.length - down) + ' EM CAMPO' + (down > 0 ? '  ·  ' + down + ' KO' : ''), 20, 12, c.width - 40, 20, 'right');
        if (allies.length === 0) {
            c.fontSize = 16;
            c.drawText('Nenhum aliado no mapa.', 0, c.height / 2 - 14, c.width, 28, 'center');
            this.resetFontSettings();
            return;
        }
        // Ate 10 aliados: 2 colunas; mais que isso: 3 colunas compactas.
        var compact = allies.length > 10;
        var cols = compact ? 3 : 2;
        var gapX = compact ? 10 : 12;
        var gapY = compact ? 8 : 10;
        var cardH = compact ? 58 : 66;
        var cardW = Math.floor((c.width - 40 - gapX * (cols - 1)) / cols);
        var startY = 40;
        var rows = Math.floor((c.height - startY - 8 + gapY) / (cardH + gapY));
        var capacity = rows * cols;
        var shown = Math.min(allies.length, capacity);
        for (var i = 0; i < shown; i++) {
            var x = 20 + (i % cols) * (cardW + gapX);
            var y = startY + Math.floor(i / cols) * (cardH + gapY);
            if (i === capacity - 1 && allies.length > capacity) {
                UI.fillRoundRect(c, x, y, cardW, cardH, 10, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.08)', 1.5);
                c.fontSize = 20;
                c.textColor = UI.MUTED;
                c.drawText('+' + (allies.length - capacity + 1), x, y, cardW, cardH, 'center');
            } else {
                this.drawAllyCard(allies[i], x, y, cardW, cardH, compact);
            }
        }
        this.resetFontSettings();
    };

    Window_DTAllyGrid.prototype.drawAllyCard = function (actor, x, y, w, h, compact) {
        var c = this.contents;
        var status = allyStatus(actor);
        var down = status === 'KO';
        UI.fillRoundRect(c, x, y, w, h, 10,
            down ? 'rgba(0, 0, 0, 0.40)' : 'rgba(255, 255, 255, 0.05)',
            down ? 'rgba(255, 122, 122, 0.30)' : 'rgba(255, 255, 255, 0.08)', 1.5);

        // Fora de combate: tudo mais escuro/apagado (menos o selo "KO").
        var dimOpacity = down ? 100 : 255;
        c.paintOpacity = dimOpacity;
        var fs = compact ? 40 : 48;
        var fx = x + 8;
        var fy = y + Math.floor((h - fs) / 2);
        UI.fillRoundRect(c, fx - 2, fy - 2, fs + 4, fs + 4, 9, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
        drawActorPortrait(this, actor, fx, fy, fs);
        c.paintOpacity = 255;
        if (down) UI.fillRoundRect(c, fx, fy, fs, fs, 8, 'rgba(2, 6, 16, 0.55)', null);

        var tx = fx + fs + 10;
        var tw = x + w - 8 - tx;
        var style = ALLY_STATUS_STYLES[status];
        var tagW = 0;
        if (compact) {
            // Sem espaco para selo: nivel (ou situacao) em texto a direita.
            c.fontSize = 11;
            c.textColor = style ? style.color : '#ffffff';
            var tag = status || 'Nv. ' + actor.level;
            tagW = c.measureTextWidth(tag) + 6;
            c.drawText(tag, tx, y + 4, tw, 18, 'right');
        } else {
            // Nivel com fonte branca: fundo translucido para manter o contraste.
            tagW = (style
                ? UI.drawPill(c, status, x + w - 8, y + 6, 18, style.fill, style.stroke, style.color, 11, true)
                : UI.drawPill(c, 'Nv. ' + actor.level, x + w - 8, y + 6, 18, UI.accent(0.22), UI.ACCENT, '#ffffff', 11, true)) + 6;
        }
        c.paintOpacity = dimOpacity;
        c.fontSize = compact ? 14 : 16;
        c.textColor = down ? UI.MUTED : '#ffffff';
        c.drawText(actor.name(), tx, y + (compact ? 2 : 4), tw - tagW, 22);

        // HP e MP com rotulo e valores dentro das barras.
        var barH = compact ? 14 : 16;
        var barY = y + (compact ? 22 : 27);
        drawValueGauge(c, tx, barY, tw, barH, hpGauge(actor));
        drawValueGauge(c, tx, barY + barH + 3, tw, barH, mpGauge(actor));
        c.paintOpacity = 255;
    };

    var _Window_DTAllyGrid_drawAllyCard = Window_DTAllyGrid.prototype.drawAllyCard;
    Window_DTAllyGrid.prototype.drawAllyCard = function (actor) {
        var args = arguments;
        UI.withTheme(UI.themeFor(actor), function () {
            _Window_DTAllyGrid_drawAllyCard.apply(this, args);
        }, this);
    };

    //=========================================================================
    // Scene_Menu — fundo, cabecalho, painel, rodape, posicoes e animacao
    //=========================================================================

    // O layout antigo do editor de janelas do SRD (data/Windows.json) e
    // aplicado depois do create e desfazia este visual.
    if (!_useSrdLayout) {
        Scene_Menu.prototype.initCustomWindowPositions = function () {
        };
    }

    // O YEP_MainMenuManager fecha o menu e roda o evento comum no mapa; o
    // D-Terminal ve esta marca e, ao ser desligado, volta para o menu.
    var _Scene_Menu_callCommonEvent = Scene_Menu.prototype.callCommonEvent;
    if (_Scene_Menu_callCommonEvent) {
        Scene_Menu.prototype.callCommonEvent = function () {
            $gameTemp._dtMenuRequest = Number(this._commandWindow.currentExt()) === _dTerminalCe;
            _Scene_Menu_callCommonEvent.call(this);
        };
    }

    var _Scene_Menu_create = Scene_Menu.prototype.create;
    Scene_Menu.prototype.create = function () {
        _Scene_Menu_create.call(this);
        this._dtContext = menuContext();
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        if (this._dtContext === 'battle') {
            mapAllies().forEach(function (actor) {
                if (actor.faceName()) ImageManager.reserveFace(actor.faceName());
            });
        }
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.layoutDTWindows();
        this.createDTSidePanel();
        this.createDTScanline();
    };

    var _Scene_Menu_start = Scene_Menu.prototype.start;
    Scene_Menu.prototype.start = function () {
        _Scene_Menu_start.call(this);
        // Reaplica as posicoes caso algo tenha mexido nelas depois do create.
        this.layoutDTWindows();
        this._dtFrame = 0;
        this._dtLastCommand = null;
        if (this._dtHeader) this._dtHeader.refresh();
        if (this._dtSide) this._dtSide.refresh();
    };

    // Fundo escurecido com grade e linhas finas (tambem usado pelo
    // DT_ItemMenu, via DTUI.createMenuBackdrop).
    function createMenuBackdrop() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bmp = new Bitmap(w, h);
        bmp.fillAll('rgba(2, 6, 16, 0.62)');
        bmp.gradientFillRect(0, 0, w, 200, 'rgba(10, 40, 80, 0.55)', 'rgba(10, 40, 80, 0)', true);
        var x;
        var y;
        for (x = 0; x < w; x += 32) bmp.fillRect(x, 0, 1, h, UI.accent(0.035));
        for (y = 0; y < h; y += 32) bmp.fillRect(0, y, w, 1, UI.accent(0.035));
        for (y = 0; y < h; y += 4) bmp.fillRect(0, y, w, 1, UI.accent(0.025));
        return new Sprite(bmp);
    }

    Scene_Menu.prototype.createDTBackground = function () {
        this._dtDimmer = createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Menu.prototype.createDTHeader = function () {
        var context = this._dtContext;
        var scene = this;
        var tags = { map: 'D-TERMINAL · MENU PRINCIPAL', prepare: 'D-TERMINAL · PREPARAÇÃO', battle: 'D-TERMINAL · MENU DE BATALHA' };
        var info = {
            icon: _menuIcon,
            tag: tags[context],
            title: $gameMap.displayName() || 'Digimundo',
            subtitle: function () {
                return 'Tempo de jogo  ' + $gameSystem.playtimeText();
            },
            right: function () {
                return [
                    { text: UI.formatNumber($gameParty.gold()), icon: _currencyIcon },
                    { text: lastSaveText() }
                ];
            }
        };
        if (context === 'battle') {
            // Batalha: sem subtitulo (os aliados ja aparecem no painel) e selo
            // "TURNO" (com os bytes ao lado) desenhado pelo Window_DTMenuHeader.
            info.subtitle = '';
            info.right = null;
            info.reserveRight = 290;
            info.turn = function () {
                return scene._turnWindow ? scene._turnWindow.value() : $gameVariables.value(_turnVarId);
            };
        }
        this._dtHeader = new Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, info);
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Menu.prototype.createDTFooter = function () {
        this._dtFooter = new Sprite(new Bitmap(Graphics.boxWidth - 32, FOOTER_H));
        this._dtFooter.x = 16;
        this._dtFooter.y = footerY();
        this.addChildAt(this._dtFooter, this.getChildIndex(this._windowLayer));
        this._dtFooterDot = createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = 16 + 18;
        this._dtFooterDot.y = footerY() + FOOTER_H / 2;
        this.addChildAt(this._dtFooterDot, this.getChildIndex(this._windowLayer));
        this._dtHintText = null;
    };

    Scene_Menu.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        // Centralizada na area a direita do rotulo, para nao encostar nele.
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    // Lado direito: app selecionado + grupo (mapa) ou aliados do mapa (batalha).
    Scene_Menu.prototype.createDTSidePanel = function () {
        var sx = 16 + this._commandWindow.width + 8;
        var w = Graphics.boxWidth - 16 - sx;
        var h = contentBottom() - TOP;
        if (this._dtContext === 'map') {
            this._dtSide = new Window_DTMenuPreview(sx, TOP, w, h);
        } else if (this._dtContext === 'battle') {
            this._dtSide = new Window_DTAllyGrid(sx, TOP, w, h);
        } else {
            return;
        }
        this.addChildAt(this._dtSide, this.getChildIndex(this._windowLayer));
        this._dtBase.sideX = this._dtSide.x;
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Menu.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, UI.accent(0), UI.accent(0.35), true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, UI.accent(0.35), UI.accent(0), true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    Scene_Menu.prototype.layoutDTWindows = function () {
        var cmd = this._commandWindow;
        var status = this._statusWindow;
        var bottom = contentBottom();
        if (this._turnWindow) {
            // O turno agora aparece no selo "TURNO" do cabecalho; a janelinha
            // do SRPG_BattleUI (que o reexibe ao voltar da selecao) fica oculta.
            this._turnWindow.hide();
            this._turnWindow.show = function () {
            };
        }
        if (this._dtContext === 'prepare') {
            // Na preparacao a lista de personagens fica escondida
            // (SRPG_BattlePrepare_Equipe): comandos + requisito centralizados.
            var rq = this._SrpgMemberRequirementWindow;
            var cx = Math.floor((Graphics.boxWidth - cmd.width) / 2);
            var reqH = rq ? rq.height + 8 : 0;
            // Linhas um pouco mais baixas quando nem todos os comandos cabem.
            var fitRow = Math.floor((bottom - TOP - reqH - cmd.padding * 2) / Math.max(1, cmd.maxItems()));
            cmd._dtRowH = Math.max(MIN_ROW_H, Math.min(ROW_H, fitRow));
            var cmdH = Math.min(cmd.windowHeight(), bottom - TOP - reqH);
            var cy = TOP + Math.max(0, Math.floor((bottom - TOP - cmdH - reqH) / 2));
            cmd.move(cx, cy, cmd.width, cmdH);
            cmd.refresh();
            if (rq) {
                rq.move(cx, cy + cmdH + 8, cmd.width, rq.height);
                rq.createContents();
                rq.refresh();
            }
            status.move(16, TOP, Graphics.boxWidth - 32, bottom - TOP);
        } else {
            // Mapa e batalha: comandos a esquerda; painel/grade a direita (os
            // cartoes de personagem, quando aparecem, ocupam esse espaco).
            cmd.move(16, TOP, cmd.width, Math.min(cmd.windowHeight(), bottom - TOP));
            cmd.refresh();
            var sx = 16 + cmd.width + 8;
            status.move(sx, TOP, Graphics.boxWidth - 16 - sx, bottom - TOP);
        }
        status.createContents();
        status.refresh();
        if (this._goldWindow) this._goldWindow.hide();
        [cmd, status, this._goldWindow, this._SrpgMemberRequirementWindow,
            this._winLoseConditionWindow].forEach(function (win) {
            if (win) UI.skinWindow(win);
        });
        [cmd, status, this._SrpgMemberRequirementWindow].forEach(attachCorners);
        this._dtBase = {
            cmdX: cmd.x,
            statusX: status.x,
            sideX: this._dtSide ? this._dtSide.x : 0
        };
    };

    var _Scene_Menu_update = Scene_Menu.prototype.update;
    Scene_Menu.prototype.update = function () {
        _Scene_Menu_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        this.updateDTSidePanel();
        if (Graphics.frameCount % 60 === 0) {
            this._dtHeader.refresh();
            if (this._dtSide && this._dtSide.visible) this._dtSide.refresh();
        }
        if (this._dtFooterDot) this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
        if (this._statusWindow && this._statusWindow.active) {
            this.setDTHint('Cima / Baixo: escolher personagem      Confirmar: selecionar      Cancelar: voltar');
        } else {
            this.setDTHint('Cima / Baixo: navegar      Confirmar: abrir      Cancelar: fechar menu');
        }
    };

    // Entrada: cabecalho em fade, comandos da esquerda e painel da direita,
    // um depois do outro, com a varredura descendo pela tela.
    Scene_Menu.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base || f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 4) / 18);
        var e2 = ease((f - 8) / 18);
        this._dtHeader.alpha = e0;
        this._commandWindow.x = base.cmdX - Math.round((1 - e1) * 40);
        this._commandWindow.alpha = e1;
        this._statusWindow.x = base.statusX + Math.round((1 - e2) * 40);
        this._statusWindow.alpha = e2;
        if (this._dtSide) {
            this._dtSide.x = base.sideX + Math.round((1 - e2) * 40);
            this._dtSide.alpha = e2;
        }
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar o menu
    // (ou de abrir um submenu).
    var _Scene_Menu_stop = Scene_Menu.prototype.stop;
    Scene_Menu.prototype.stop = function () {
        _Scene_Menu_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Menu_isBusy = Scene_Menu.prototype.isBusy;
    Scene_Menu.prototype.isBusy = function () {
        return (this._dtOutro !== null && this._dtOutro < OUTRO_FRAMES) || _Scene_Menu_isBusy.call(this);
    };

    Scene_Menu.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        // Parte do estado atual, caso o menu feche no meio da entrada.
        var from = { header: this._dtHeader.alpha, windows: [], side: null };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha });
        });
        if (this._dtSide) from.side = { x: this._dtSide.x, alpha: this._dtSide.alpha };
        this._dtOutroFrom = from;
    };

    // Painel da direita sai primeiro, depois os comandos e por fim o
    // cabecalho, o rodape e o fundo, com a varredura subindo pela tela.
    Scene_Menu.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kCmd = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var cmd = this._commandWindow;
        var status = this._statusWindow;
        from.windows.forEach(function (e) {
            if (e.win === cmd) {
                e.win.x = e.x - Math.round((1 - kCmd) * 40);
                e.win.alpha = e.alpha * kCmd;
            } else if (e.win === status) {
                e.win.x = e.x + Math.round((1 - kSide) * 40);
                e.win.alpha = e.alpha * kSide;
            } else {
                e.win.alpha = e.alpha * kCmd;
            }
        });
        if (from.side) {
            this._dtSide.x = from.side.x + Math.round((1 - kSide) * 40);
            this._dtSide.alpha = from.side.alpha * kSide;
        }
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // O lado direito so aparece quando a janela de personagens esta escondida
    // (S13 / fora da selecao de personagem). No mapa, o painel acompanha o
    // comando selecionado.
    Scene_Menu.prototype.updateDTSidePanel = function () {
        var side = this._dtSide;
        if (!side) return;
        side.visible = !this._statusWindow.visible;
        if (!side.visible || !(side instanceof Window_DTMenuPreview)) return;
        var preview = side;
        var cmd = this._commandWindow;
        var index = cmd.index();
        var command = cmd._list[index] || null;
        var key = index + ':' + (command ? command.symbol + '/' + command.ext : '');
        if (key === this._dtLastCommand) return;
        this._dtLastCommand = key;
        preview.setCommand(command, index, cmd.maxItems(), command ? command.enabled : true);
    };

    // Reaproveitados pelas outras telas do menu (DT_ItemMenu.js,
    // DT_AgentSelectLayout.js).
    UI.Window_DTMenuHeader = Window_DTMenuHeader;
    UI.drawCorners = drawCorners;
    UI.createDotSprite = createDotSprite;
    UI.createMenuBackdrop = createMenuBackdrop;
    UI.drawActorPortrait = drawActorPortrait;
    UI.drawValueGauge = drawValueGauge;
    UI.hpGauge = hpGauge;
    UI.mpGauge = mpGauge;
})();
