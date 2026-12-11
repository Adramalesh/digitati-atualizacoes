//=============================================================================
// DT_BattlePrepareUI.js
//=============================================================================
/*:
 * @plugindesc v1.0 Preparo da batalha SRPG no Visual DigiTati: faixa de
 * implantacao, menu Trocar Posicao/Remover e tela "Equipe".
 * @author Walter
 *
 * @param Unit Action Icons
 * @text Icones do menu da unidade
 * @desc simbolo=icone separados por ";" (move = Trocar Posicao,
 * remove = Remover).
 * @default move=75; remove=95
 *
 * @help
 * ============================================================================
 * Preparo da batalha
 * ============================================================================
 *
 * So muda o visual; as regras continuam no SRPG_BattlePrepare,
 * SRPG_BattlePrepare_DeployWidget e SRPG_BattlePrepare_Equipe.
 *
 *   Faixa de implantacao  Cartoes com rosto, nome e nivel de quem ainda
 *                         pode entrar no espaco vazio (o agente em
 *                         destaque continua aparecendo na barra do topo).
 *   Aviso da faixa        Selo com a instrucao, acima da faixa.
 *   Trocar Posicao /      Mesmo visual do menu de acoes da unidade
 *   Remover               (DT_ActorMenus).
 *   Equipe                A tela de Agentes (DT_AgentSelectLayout) com o
 *                         elenco do preparo; quem ja esta posicionado no
 *                         mapa ganha a faixa "EM CAMPO" no rosto. As opcoes
 *                         (Equipamentos, Habilidades, Estado, Vinculo) sao
 *                         as mesmas.
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, DT_AgentSelectLayout,
 * DT_ActorMenus e dos plugins SRPG_BattlePrepare*.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawActorPortrait || !UI.Window_DTMenuHeader) {
        console.error('DT_BattlePrepareUI: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    function parsePairs(text) {
        var map = {};
        String(text || '').split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var key = pair.slice(0, cut).trim();
            if (key) map[key] = pair.slice(cut + 1).trim();
        });
        return map;
    }

    var params = PluginManager.parameters('DT_BattlePrepareUI');
    var _unitActionIcons = parsePairs(params['Unit Action Icons'] !== undefined ? params['Unit Action Icons'] : 'move=75; remove=95');
    var _menuIcons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');
    var _equipeIcon = Number(_menuIcons.equipe || 1655);
    var _currencyIcon = Number(PluginManager.parameters('DT_DTerminal')['Currency Icon'] || 464);

    var PANEL_BG = 'rgba(8, 16, 34, 0.96)';
    var STRIP_H = 156;
    var STRIP_MARGIN = 12;
    var PROMPT_H = 40;
    var HEADER_H = 84;

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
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

    // Agente escolhido no mapa (menu Trocar Posicao / Remover).
    function activeUnitActor() {
        var event = $gameTemp.activeEvent ? $gameTemp.activeEvent() : null;
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        return unit && unit[0] === 'actor' ? unit[1] : null;
    }

    // Brilho pulsando em volta do item selecionado (no lugar do cursor).
    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    // color: cor do brilho (padrao: a do tema da janela).
    function updateGlow(win, ix, iy, color) {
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
        color = color || UI.windowTheme(win).color;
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

    // Rosto ainda carregando: redesenha o item quando chegar.
    function watchFace(win, actor, index) {
        if (!actor.faceName()) return;
        var bitmap = ImageManager.loadFace(actor.faceName());
        if (bitmap.isReady()) return;
        bitmap.addLoadListener(function () {
            if (win.contents && index < win.maxItems()) win.redrawItem(index);
        });
    }

    //=========================================================================
    // Faixa de implantacao (Window_SrpgDeployStrip)
    //=========================================================================

    var Strip = window.Window_SrpgDeployStrip;
    if (Strip) {
        var SP = Strip.prototype;

        var _SP_initialize = SP.initialize;
        SP.initialize = function () {
            _SP_initialize.apply(this, arguments);
            UI.skinWindow(this, PANEL_BG);
            attachGlow(this);
        };

        SP.standardPadding = function () {
            return 10;
        };

        SP.spacing = function () {
            return 6;
        };

        SP.updateCursor = function () {
            this.setCursorRect(0, 0, 0, 0);
        };

        SP.dtActorAt = function (index) {
            var actorId = $gameParty.getRemainingActorList()[index];
            return actorId ? $gameActors.actor(actorId) : null;
        };

        // Brilho na cor do agente selecionado; a faixa continua neutra.
        var _SP_update = SP.update;
        SP.update = function () {
            _SP_update.call(this);
            var actor = this.dtActorAt(this.index());
            updateGlow(this, 2, 2, actor ? UI.themeFor(actor).color : null);
        };

        // O DeployWidget e o SRPG_UX_TopActorStatus tambem mexem no select
        // (barra do topo com o agente em destaque).
        var _SP_select = SP.select;
        SP.select = function (index) {
            var last = this.index();
            _SP_select.call(this, index);
            if (last === index || !this.contents) return;
            if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
            if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
        };

        // Cada cartao na cor do agente (DT_CharacterColors).
        SP.drawItem = function (index) {
            var actor = this.dtActorAt(index);
            if (!actor) return;
            UI.withTheme(UI.themeFor(actor), function () {
                this.dtDrawActorCard(index, actor);
            }, this);
        };

        SP.dtDrawActorCard = function (index, actor) {
            var rect = this.itemRect(index);
            var c = this.contents;
            var selected = index === this.index();
            var x = rect.x + 2;
            var y = rect.y + 2;
            var w = rect.width - 4;
            var h = rect.height - 4;
            UI.fillRoundRect(c, x, y, w, h, 10,
                selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
                selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
            var fs = Math.max(32, Math.min(64, h - 62, w - 24));
            var fx = x + Math.floor((w - fs) / 2);
            var fy = y + 8;
            UI.fillRoundRect(c, fx - 2, fy - 2, fs + 4, fs + 4, 9, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
            UI.drawActorPortrait(this, actor, fx, fy, fs);
            watchFace(this, actor, index);
            var ny = fy + fs + 4;
            fitFont(c, actor.name(), w - 12, 15, 11);
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
            c.drawText(actor.name(), x + 6, ny, w - 12, 24, 'center');
            var pill = 'Nv. ' + actor.level;
            c.fontSize = 11;
            var pw = c.measureTextWidth(pill) + 20;
            UI.drawPill(c, pill, x + Math.floor((w - pw) / 2), y + h - 26, 20, UI.accent(0.22), UI.ACCENT, '#ffffff', 11, false);
            this.resetFontSettings();
        };
    }

    //=========================================================================
    // Aviso acima da faixa (Window_SrpgDeployPrompt)
    //=========================================================================

    function drawPrompt() {
        var c = this.contents;
        c.clear();
        if (!this._text) return;
        var tag = 'POSICIONAR AGENTE';
        c.fontSize = 12;
        var tagW = c.measureTextWidth(tag) + 20;
        c.fontSize = 15;
        var textW = c.measureTextWidth(this._text);
        var w = Math.min(c.width - 4, Math.ceil(30 + tagW + 12 + textW + 18));
        var x = Math.floor((c.width - w) / 2);
        var h = PROMPT_H - 4;
        UI.fillRoundRect(c, x, 2, w, h, h / 2, PANEL_BG, UI.ACCENT_SOFT, 1.5);
        drawDot(c, x + 16, 2 + h / 2, 4, UI.ACCENT);
        UI.drawPill(c, tag, x + 28, 2 + (h - 20) / 2, 20, UI.accent(0.22), UI.ACCENT, '#ffffff', 12, false);
        var tx = x + 28 + tagW + 12;
        fitFont(c, this._text, x + w - 18 - tx, 15, 11);
        c.textColor = '#ffffff';
        c.drawText(this._text, tx, 2, x + w - 18 - tx, h);
        this.resetFontSettings();
    }

    function stylePrompt(win, y) {
        win.standardPadding = function () {
            return 0;
        };
        win.updatePadding();
        win.move(0, y, Graphics.boxWidth, PROMPT_H);
        win.createContents();
        win.opacity = 0;
        win.refresh = drawPrompt;
        win.refresh();
    }

    //=========================================================================
    // Menu Trocar Posicao / Remover (Window_SrpgUnitActions)
    //=========================================================================

    function styleUnitActions(win) {
        if (!UI.styleBattleCommandWindow) return;
        var makeCommandList = win.makeCommandList;
        win.makeCommandList = function () {
            makeCommandList.call(this);
            this._list.forEach(function (command) {
                var icon = Number(_unitActionIcons[command.symbol] || 0);
                if (icon > 0) command.icon = icon;
            });
        };
        UI.styleBattleCommandWindow(win, Window_Command.prototype);
        // Na cor do agente escolhido.
        win.dtColorSubject = activeUnitActor;
        win.refresh();
        win.x = Math.max(0, Math.floor((Graphics.boxWidth - win.width) / 2));
        win.y = Math.max(0, Math.floor(Graphics.boxHeight / 2 - win.height - 48));
        attachCorners(win);
    }

    var _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function () {
        _Scene_Map_createAllWindows.call(this);
        var strip = this._srpgDeployStripWindow;
        if (strip) {
            strip.move(STRIP_MARGIN, Graphics.boxHeight - STRIP_H - STRIP_MARGIN, Graphics.boxWidth - STRIP_MARGIN * 2, STRIP_H);
            strip.createContents();
            strip.refresh();
            attachCorners(strip);
            if (this._srpgDeployPromptWindow) stylePrompt(this._srpgDeployPromptWindow, strip.y - PROMPT_H - 6);
        }
        if (this._srpgUnitActionsWindow) styleUnitActions(this._srpgUnitActionsWindow);
    };

    //=========================================================================
    // Equipe — a tela de Agentes com o elenco do preparo
    //=========================================================================

    var AgentSelect = window.Scene_DT_AgentSelect;
    if (!AgentSelect) return;

    // Mesma lista da tela antiga (SRPG_BattlePrepare_Equipe): elenco do
    // preparo, sem quem esta morto.
    function equipeRoster() {
        return $gameParty.allMembers().filter(function (actor) {
            return actor && actor.isAlive();
        });
    }

    // Agentes que estao num espaco do mapa (posicionados ou fixos).
    function deployedActorIds() {
        var ids = [];
        $gameMap.events().forEach(function (event) {
            if (event.isType() !== 'actor' || event.isErased()) return;
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (unit && unit[1] && unit[1].actorId) ids.push(unit[1].actorId());
        });
        return ids;
    }

    // Faixa "EM CAMPO" na parte de baixo do rosto (mesmas medidas do cartao
    // do DT_AgentSelectLayout).
    function drawDeployedRibbon(win, index) {
        var actor = win.actor(index);
        if (!actor || deployedActorIds().indexOf(actor.actorId()) < 0) return;
        UI.withTheme(UI.themeFor(actor), function () {
            drawRibbon(win, index);
        });
    }

    function drawRibbon(win, index) {
        var rect = win.itemRect(index);
        var c = win.contents;
        var h = rect.height - 6;
        var fs = h - 10;
        var fx = rect.x + 2 + 7;
        var fy = rect.y + 3 + 5;
        var bh = Math.min(16, Math.floor(fs / 3));
        UI.fillRoundRect(c, fx, fy + fs - bh, fs, bh, 4, UI.ACCENT, null);
        fitFont(c, 'EM CAMPO', fs - 6, 10, 7);
        c.textColor = UI.DARK_TEXT;
        var outlineWidth = c.outlineWidth;
        c.outlineWidth = 0;
        c.drawText('EM CAMPO', fx, fy + fs - bh, fs, bh, 'center');
        c.outlineWidth = outlineWidth;
        win.resetFontSettings();
    }

    function Scene_DTEquipe() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTEquipe.prototype = Object.create(AgentSelect.prototype);
    Scene_DTEquipe.prototype.constructor = Scene_DTEquipe;

    Scene_DTEquipe.prototype.create = function () {
        AgentSelect.prototype.create.call(this);
        // Digimons no preparo nao fazem desta tela o DigiArchive.
        this._dtArchive = false;
    };

    Scene_DTEquipe.prototype.createDTHeader = function () {
        var scene = this;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: _equipeIcon,
            tag: 'D-TERMINAL · PREPARAÇÃO',
            title: 'Equipe',
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return [{ text: UI.formatNumber($gameParty.gold()), icon: _currencyIcon }];
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_DTEquipe.prototype.dtHeaderSubtitle = function () {
        if (this._commandWindow && this._commandWindow.active && this._selectedActor) {
            return this._selectedActor.name() + '  ·  escolha uma opção';
        }
        var roster = equipeRoster();
        var deployed = deployedActorIds();
        var inField = roster.filter(function (actor) {
            return deployed.indexOf(actor.actorId()) >= 0;
        }).length;
        return (roster.length === 1 ? '1 agente disponível' : roster.length + ' agentes disponíveis') +
            '  ·  ' + inField + ' em campo';
    };

    Scene_DTEquipe.prototype.createGridWindow = function () {
        AgentSelect.prototype.createGridWindow.call(this);
        var grid = this._gridWindow;
        var drawItem = grid.drawItem;
        grid.maxItems = function () {
            return equipeRoster().length;
        };
        grid.actor = function (index) {
            return equipeRoster()[index] || null;
        };
        grid.selectLast = function () {
            var actor = $gameParty.menuActor();
            var index = actor ? equipeRoster().indexOf(actor) : -1;
            this.select(Math.max(0, index));
        };
        grid.drawItem = function (index) {
            drawItem.call(this, index);
            drawDeployedRibbon(this, index);
        };
        grid.refresh();
    };

    // Como o start do Agentes, com o elenco do preparo: voltando de
    // Equipamentos/Habilidades/Estado, as opcoes reabrem no mesmo agente.
    Scene_DTEquipe.prototype.start = function () {
        Scene_MenuBase.prototype.start.call(this);
        var grid = this._gridWindow;
        grid.refresh();
        var back = $gameTemp._dtAgentReturn;
        $gameTemp._dtAgentReturn = null;
        var actor = back ? $gameActors.actor(back.actorId) : null;
        var index = actor ? equipeRoster().indexOf(actor) : -1;
        if (index >= 0) {
            grid.select(index);
        } else {
            grid.selectLast();
        }
        grid.activate();
        grid.updateHelp();
        if (index >= 0) this.openCommand(actor, back.symbol);
        this._dtHeader.refresh();
    };

    // O Agentes grava o agente escolhido na variavel do OpenActorSelect
    // (CE 16); a Equipe nao tem essa variavel.
    Scene_DTEquipe.prototype.openCommand = function (actor, symbol) {
        var storage = $gameTemp._tempVariableStorageforActorId;
        $gameTemp._tempVariableStorageforActorId = '';
        try {
            AgentSelect.prototype.openCommand.call(this, actor, symbol);
        } finally {
            $gameTemp._tempVariableStorageforActorId = storage;
        }
    };

    Scene_Menu.prototype.commandEquipe = function () {
        $gameTemp._dtAgentReturn = null;
        SceneManager.push(Scene_DTEquipe);
    };

    window.Scene_DTEquipe = Scene_DTEquipe;
})();
