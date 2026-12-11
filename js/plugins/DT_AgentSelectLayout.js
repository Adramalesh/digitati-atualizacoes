//=============================================================================
// DT_AgentSelectLayout.js
//=============================================================================
/*:
 * @plugindesc v2.2 Telas "Agentes" e "DigiArchive" (OpenActorSelect) no
 * visual Digivice/D-Terminal. Requer DT_DTerminal e DT_MainMenu acima.
 * @author Digimon Tactics
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Command Icons
 * @text Icones das opcoes
 * @desc opcao=icone separados por ";" (equip, skill, status, bond).
 * @default equip=135; skill=79; status=84; bond=87
 *
 * @param DigiArchive Common Event
 * @text Evento comum do DigiArchive
 * @type common_event
 * @desc CE que monta o grupo do DigiArchive. Um vinculo so aparece depois
 * que o Digimon do par entraria no DigiArchive (switches desse CE).
 * @default 15
 *
 * @param Bond Alert Icon
 * @text Icone do aviso de vinculo
 * @type number
 * @desc Pisca no comando DigiArchive do menu e no cartao do Digimon
 * quando o vinculo dele tem uma escolha pendente.
 * @default 2624
 *
 * @help
 * ============================================================================
 * Agentes / DigiArchive
 * ============================================================================
 *
 * O plugin command "OpenActorSelect <variavel>" (SRD_ActorSelect) abre esta
 * tela no lugar da original. Os Eventos Comuns 16 (Agentes) e 15
 * (DigiArchive) montam o grupo antes de chamar o comando; a tela mostra
 * quem estiver no grupo. Se houver algum Digimon da lista do DigicoreSystem
 * no grupo, a tela vira o DigiArchive. Os icones do cabecalho sao os mesmos
 * dos comandos no menu principal (DT_MainMenu, "Command Icons": ce16 e
 * ce15).
 *
 *   Lista    Cartoes com rosto, nome, nivel e HP/MP (os mesmos do menu
 *            principal).
 *   Ficha    Sprite "_selecionado" animado em destaque, classe, nivel,
 *            HP/MP, experiencia, atributos, equipamentos e vinculos
 *            (SRPG_BondSystem; ponto dourado = escolha pendente). Vinculo
 *            com um Digimon que ainda nao entrou na historia fica oculto
 *            (mesmas switches que o colocam no DigiArchive, CE 15).
 *   Opcoes   Equipamentos / Habilidades / Estado e Vinculo (lado Digimon de
 *            um par) ou Voltar. Ao voltar de uma delas, as opcoes reabrem
 *            no mesmo agente.
 *
 * Aviso de vinculo: quando um vinculo visivel tem escolha pendente (nivel
 * liberado sem opcao escolhida), o icone "Bond Alert Icon" pisca ao lado
 * do DigiArchive no menu principal (DT_MainMenu, igual ao aviso de e-mail
 * e da Desapega) e no cartao do Digimon dentro do DigiArchive. O comando
 * "Vinculo" ganha o ponto dourado. Para outros plugins: window.DTBondAlert.
 *
 * Ao sair, Agentes volta ao menu principal pelo proprio CE 16. O CE 15 nao
 * faz isso; entao, se o DigiArchive foi aberto pelo menu, o plugin reabre o
 * menu assim que o CE 15 termina (grupo ja restaurado).
 *
 * SRD_ActorSelect.js declara as proprias classes dentro de uma IIFE, por
 * isso este plugin tem cena e janelas proprias. Nao precisa alterar o
 * SRD_ActorSelect, o YEP_MainMenuManager nem os Eventos Comuns.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.drawValueGauge) {
        console.error('DT_AgentSelectLayout: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_AgentSelectLayout');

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

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    // Icones do cabecalho = icones dos comandos Agentes (CE 16) e
    // DigiArchive (CE 15) no menu principal, para ficarem sempre iguais.
    var _menuIcons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');
    var _agentsIcon = Number(_menuIcons.ce16 || 886);
    var _archiveIcon = Number(_menuIcons.ce15 || 948);
    var _currencyIcon = paramNumber('Currency Icon', 464);
    var _commandIcons = parsePairs(params['Command Icons'] !== undefined ? params['Command Icons'] : 'equip=135; skill=79; status=84; bond=87');
    var _archiveEventId = paramNumber('DigiArchive Common Event', 15);
    var _bondAlertIcon = paramNumber('Bond Alert Icon', 2624);

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var ROSTER_ROWS = 8;
    var ROSTER_MIN_ROWS = 5;
    var ACTION_ROW_H = 40;
    var ACTION_W = 236;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var MARGIN = 18;        // margem interna da ficha
    var SHOWCASE = { x: MARGIN, y: 16, w: 120, h: 136 };
    var SHOWCASE_MAX = 112;
    var SELECTED_PATTERNS = [0, 1, 2, 1];
    var SELECTED_ANIM_WAIT = 12;
    // Ataque, Defesa, Movimento / Agilidade, Sorte (Defesa M. nao e usada
    // no jogo).
    var ATTRIBUTE_ROWS = [[2, 3, 4], [6, 7]];

    //=========================================================================
    // Layout — retangulos visiveis dos paineis. Janelas com skinWindow
    // desenham o painel 3 px para dentro; as Window_DTPanel, 9 px.
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) / 2);
        var profileX = EDGE + listW + GAP;
        return {
            roster: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            profile: { x: profileX, y: bodyY, w: w - EDGE - profileX, h: bodyH },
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

    // "X" desenhado (a fonte do jogo pode nao ter o caractere).
    function drawCross(bitmap, cx, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 6);
        ctx.lineTo(cx + 6, cy + 6);
        ctx.moveTo(cx + 6, cy - 6);
        ctx.lineTo(cx - 6, cy + 6);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Base luminosa (holograma) embaixo do sprite em destaque.
    function drawPedestal(bitmap, cx, cy, radius) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.3);
        var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        glow.addColorStop(0, UI.accent(0.60));
        glow.addColorStop(0.6, UI.accent(0.18));
        glow.addColorStop(1, UI.accent(0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = UI.accent(0.55);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Cantoneiras como sprite filho de uma janela (acompanham a janela).
    function attachCorners(win) {
        var sprite = new Sprite(new Bitmap(Math.max(1, win.width), Math.max(1, win.height)));
        UI.drawCorners(sprite.bitmap, 4, 4, win.width - 8, win.height - 8, 12, UI.ACCENT);
        win.addChild(sprite);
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

    // Redesenha o item que perdeu e o que ganhou a selecao.
    function redrawSelection(win, last, index) {
        if (last === index || !win.contents) return;
        if (last >= 0 && last < win.maxItems()) win.redrawItem(last);
        if (index >= 0 && index < win.maxItems()) win.redrawItem(index);
    }

    //=========================================================================
    // Dados
    //=========================================================================

    // Lista de Digimons do DigicoreSystem (a mesma do
    // YEP_ItemSynthesis_DigimonEquip e do DT_ItemMenu).
    var _digimonIds = null;

    function digimonActorIds() {
        if (!_digimonIds) {
            try {
                _digimonIds = JSON.parse(PluginManager.parameters('DigicoreSystem')['Digimon Actors'] || '[]').map(Number);
            } catch (e) {
                _digimonIds = [];
            }
        }
        return _digimonIds;
    }

    // O CE 15 (DigiArchive) troca os humanos do grupo pelos Digimons; o
    // CE 16 (Agentes) tira todos os Digimons.
    function isArchiveParty() {
        var ids = digimonActorIds();
        return $gameParty.members().some(function (actor) {
            return ids.indexOf(actor.actorId()) >= 0;
        });
    }

    // "<sprite>_selecionado" (animacao de andar) quando o arquivo existe;
    // senao, o sprite normal. A checagem evita erro de imagem faltando.
    var _sheetCache = {};

    function showcaseSheet(actor) {
        var name = actor.characterName();
        if (!name) return '';
        if (_sheetCache[name] === undefined) {
            var alt = name + '_selecionado';
            _sheetCache[name] = alt;
            if (Utils.isNwjs()) {
                try {
                    var fs = require('fs');
                    var path = require('path');
                    var file = path.join(path.dirname(process.mainModule.filename), 'img', 'characters', alt);
                    if (!fs.existsSync(file + '.png') && !fs.existsSync(file + '.rpgmvp')) _sheetCache[name] = name;
                } catch (e) {
                    _sheetCache[name] = alt;
                }
            }
        }
        return _sheetCache[name];
    }

    // Pares do SRPG_BondSystem em que o ator aparece. Para o Tamer, mostra o
    // Digimon do par; para o Digimon, o Tamer ("Senji & Koemon").
    function bondPending(pairIndex) {
        var sys = $gameSystem;
        if (!sys.bondNodesForLevel || !sys.bondChosenNodeIndex) return false;
        var level = sys.bondLevel(pairIndex);
        for (var lv = 1; lv <= level; lv++) {
            if (sys.bondNodesForLevel(pairIndex, lv).length > 0 && sys.bondChosenNodeIndex(pairIndex, lv) < 0) return true;
        }
        return false;
    }

    // Switches que colocam cada Digimon no grupo do DigiArchive: para cada
    // "Mudar Membros do Grupo: adicionar" antes do OpenActorSelect, as
    // condicoes "Switch X ligada" em volta dele. As condicoes "desligada"
    // (ausencias temporarias da historia) nao contam.
    var _archiveSwitches = null;

    function archiveSwitches() {
        if (_archiveSwitches) return _archiveSwitches;
        _archiveSwitches = {};
        var event = $dataCommonEvents ? $dataCommonEvents[_archiveEventId] : null;
        var list = event && event.list ? event.list : [];
        var stack = [];
        for (var i = 0; i < list.length; i++) {
            var cmd = list[i];
            var p = cmd.parameters;
            if (cmd.code === 356 && /^OpenActorSelect\b/i.test(String(p[0]))) break;
            stack.length = cmd.indent;
            if (cmd.code === 111) {
                stack[cmd.indent] = p[0] === 0 && p[2] === 0 ? p[1] : 0;
            } else if (cmd.code === 411) {
                stack[cmd.indent] = 0;
            } else if (cmd.code === 129 && p[1] === 0) {
                var needs = stack.filter(Boolean);
                (_archiveSwitches[p[0]] = _archiveSwitches[p[0]] || []).push(needs);
            }
        }
        return _archiveSwitches;
    }

    // O Digimon ja entrou na historia? Sem regra no CE, conta como sim.
    function digimonRecruited(actorId) {
        if ($gameParty.allMembers().some(function (member) {
            return member.actorId() === actorId;
        })) {
            return true;
        }
        var ways = archiveSwitches()[actorId];
        if (!ways) return true;
        return ways.some(function (needs) {
            return needs.every(function (switchId) {
                return $gameSwitches.value(switchId);
            });
        });
    }

    // Vinculo com um Digimon que ainda nao entrou seria spoiler.
    function bondVisible(pairIndex) {
        var pair = $gameSystem.bondPair(pairIndex);
        if (!pair || !pair.digimonIds || pair.digimonIds.length === 0) return true;
        var known = pair.digimonIds.filter(function (id) {
            return !!archiveSwitches()[id];
        });
        if (known.length === 0) return true;
        return known.some(digimonRecruited);
    }

    function bondEntries(actor) {
        var sys = $gameSystem;
        if (!actor || !sys.bondPairKeysForActor || !sys.bondPair) return [];
        return sys.bondPairKeysForActor(actor.actorId()).filter(function (key) {
            return bondVisible(key.pairIndex);
        }).map(function (key) {
            var pair = sys.bondPair(key.pairIndex) || {};
            var parts = String(pair.name || '').split('&');
            var other = key.role === 'tamer' ? parts[parts.length - 1] : parts[0];
            var progress = sys.bondLevelProgress ? sys.bondLevelProgress(key.pairIndex) : null;
            return {
                label: String(other || pair.name || '').trim(),
                level: sys.bondLevel(key.pairIndex),
                rate: progress ? progress.rate : 0,
                pending: bondPending(key.pairIndex)
            };
        });
    }

    // Aviso de vinculo: pares visiveis com escolha pendente.
    function bondSystemReady() {
        var sys = $gameSystem;
        return !!(sys && sys.bondPairs && sys.bondPair && sys.bondLevel && sys.bondPairKeysForActor);
    }

    function pendingBondPairs() {
        if (!bondSystemReady()) return [];
        var result = [];
        $gameSystem.bondPairs().forEach(function (pair, pairIndex) {
            if (bondVisible(pairIndex) && bondPending(pairIndex)) result.push(pairIndex);
        });
        return result;
    }

    // Lado Digimon: o aviso so aparece no cartao do Digimon do par.
    function actorBondAlert(actor) {
        if (!actor || !bondSystemReady()) return false;
        return $gameSystem.bondPairKeysForActor(actor.actorId()).some(function (key) {
            return key.role === 'digimon' && bondVisible(key.pairIndex) && bondPending(key.pairIndex);
        });
    }

    // Forma do Digimon que o DigiArchive mostraria agora (ultima forma do
    // par ja liberada pelas switches do CE 15).
    function bondDigimonName(pairIndex) {
        var pair = $gameSystem.bondPair(pairIndex);
        if (!pair) return '';
        var id = 0;
        (pair.digimonIds || []).forEach(function (digimonId) {
            if (archiveSwitches()[digimonId] && digimonRecruited(digimonId)) id = digimonId;
        });
        if (!id && $gameSystem.bondCurrentDigimonId) id = $gameSystem.bondCurrentDigimonId(pairIndex);
        var actor = id ? $gameActors.actor(id) : null;
        if (actor) return actor.name();
        var parts = String(pair.name || '').split('&');
        return parts[parts.length - 1].trim();
    }

    function bondAlertStatus() {
        var pairs = pendingBondPairs();
        if (pairs.length === 0) return [];
        if (pairs.length > 2) return [pairs.length + ' vínculos com nova escolha'];
        var names = pairs.map(bondDigimonName).filter(Boolean).join(' e ');
        return [(pairs.length > 1 ? 'Novas escolhas de vínculo: ' : 'Nova escolha de vínculo: ') + names];
    }

    window.DTBondAlert = {
        icon: function () {
            return _bondAlertIcon;
        },
        commonEventId: function () {
            return _archiveEventId;
        },
        pendingPairs: pendingBondPairs,
        hasPending: function () {
            return pendingBondPairs().length > 0;
        },
        actorHasPending: actorBondAlert,
        statusLines: bondAlertStatus
    };

    function expRate(actor) {
        if (actor.isMaxLevel()) return 1;
        var base = actor.expForLevel(actor.level);
        var span = actor.nextLevelExp() - base;
        if (!(span > 0)) return 0;
        return Math.max(0, Math.min(1, (actor.currentExp() - base) / span));
    }

    //=========================================================================
    // Sprite_DT_AgentShowcase — sprite "_selecionado" do agente em destaque
    // na ficha, tocando a animacao de andar.
    //=========================================================================

    function Sprite_DT_AgentShowcase() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DT_AgentShowcase.prototype = Object.create(Sprite.prototype);
    Sprite_DT_AgentShowcase.prototype.constructor = Sprite_DT_AgentShowcase;

    Sprite_DT_AgentShowcase.prototype.initialize = function () {
        Sprite.prototype.initialize.call(this);
        this._sheet = '';
        this._characterIndex = 0;
        this._animCount = 0;
        this._patternIndex = 0;
        this.anchor.x = 0.5;
        this.anchor.y = 1;
        this.visible = false;
    };

    Sprite_DT_AgentShowcase.prototype.setActor = function (actor) {
        var sheet = actor ? showcaseSheet(actor) : '';
        if (!sheet) {
            this.visible = false;
            this._sheet = '';
            return;
        }
        this.visible = true;
        var index = actor.characterIndex();
        if (this._sheet === sheet && this._characterIndex === index) return;
        this._sheet = sheet;
        this._characterIndex = index;
        this._animCount = 0;
        this._patternIndex = 0;
        var bitmap = ImageManager.loadCharacter(sheet);
        this.bitmap = bitmap;
        this.setFrame(0, 0, 0, 0);
        bitmap.addLoadListener(this.onSheetLoaded.bind(this, bitmap));
    };

    Sprite_DT_AgentShowcase.prototype.frameSize = function () {
        var big = ImageManager.isBigCharacter(this._sheet);
        return {
            w: this.bitmap.width / (big ? 3 : 12),
            h: this.bitmap.height / (big ? 4 : 8)
        };
    };

    // Escala inteira (pixel art nitida): 2x nos sprites pequenos dos
    // humanos, 1x nos Digimons; so reduz o que nao cabe na vitrine.
    Sprite_DT_AgentShowcase.prototype.onSheetLoaded = function (bitmap) {
        if (bitmap !== this.bitmap) return;
        var size = this.frameSize();
        var fit = Math.min(SHOWCASE_MAX / size.w, SHOWCASE_MAX / size.h);
        var scale = fit >= 2 ? 2 : (fit >= 1 ? 1 : fit);
        this.scale.x = scale;
        this.scale.y = scale;
        this.updateFrame();
    };

    Sprite_DT_AgentShowcase.prototype.updateFrame = function () {
        if (!this.bitmap || !this.bitmap.isReady()) return;
        var size = this.frameSize();
        var big = ImageManager.isBigCharacter(this._sheet);
        var n = big ? 0 : this._characterIndex;
        var pattern = SELECTED_PATTERNS[this._patternIndex];
        var sx = (n % 4 * 3 + pattern) * size.w;
        var sy = Math.floor(n / 4) * 4 * size.h;
        this.setFrame(sx, sy, size.w, size.h);
    };

    Sprite_DT_AgentShowcase.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (!this.visible) return;
        this._animCount++;
        if (this._animCount >= SELECTED_ANIM_WAIT) {
            this._animCount = 0;
            this._patternIndex = (this._patternIndex + 1) % SELECTED_PATTERNS.length;
            this.updateFrame();
        }
    };

    //=========================================================================
    // Window_DT_AgentGrid — lista de agentes em cartoes (rosto, nome, nivel,
    // HP/MP), com brilho no selecionado
    //=========================================================================

    function Window_DT_AgentGrid() {
        this.initialize.apply(this, arguments);
    }

    Window_DT_AgentGrid.prototype = Object.create(Window_Selectable.prototype);
    Window_DT_AgentGrid.prototype.constructor = Window_DT_AgentGrid;

    Window_DT_AgentGrid.prototype.initialize = function (x, y, width, height) {
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        this._dtBondSlots = {};
        this._dtBondMarks = new Sprite();
        this.addChild(this._dtBondMarks);
        this.refresh();
    };

    Window_DT_AgentGrid.prototype.refresh = function () {
        this._dtBondSlots = {};
        Window_Selectable.prototype.refresh.call(this);
    };

    // Icone piscando no cartao do Digimon com escolha de vinculo pendente
    // (mesmo ritmo do aviso de e-mail/Desapega no menu principal).
    var BOND_MARK_SIZE = 22;

    Window_DT_AgentGrid.prototype.updateBondMarks = function () {
        var layer = this._dtBondMarks;
        if (!layer) return;
        var slots = this._dtBondSlots || {};
        var used = 0;
        var iconSet = ImageManager.loadSystem('IconSet');
        if (this.isOpen() && this.visible && iconSet.isReady()) {
            var opacity = 60 + (Math.sin(Graphics.frameCount / 7) + 1) / 2 * 195;
            Object.keys(slots).forEach(function (key) {
                var index = Number(key);
                if (index >= this.maxItems()) return;
                var rect = this.itemRect(index);
                if (rect.y < 0 || rect.y + rect.height > this.contentsHeight()) return;
                var sprite = layer.children[used];
                if (!sprite) {
                    sprite = new Sprite();
                    layer.addChild(sprite);
                }
                if (sprite._dtIcon !== _bondAlertIcon) {
                    var bitmap = new Bitmap(BOND_MARK_SIZE, BOND_MARK_SIZE);
                    UI.drawIconScaled(bitmap, _bondAlertIcon, 0, 0, BOND_MARK_SIZE);
                    sprite.bitmap = bitmap;
                    sprite._dtIcon = _bondAlertIcon;
                }
                sprite.visible = true;
                sprite.x = this.padding + rect.x + slots[key].dx;
                sprite.y = this.padding + rect.y + slots[key].dy;
                sprite.opacity = opacity;
                used++;
            }, this);
        }
        for (var i = used; i < layer.children.length; i++) layer.children[i].visible = false;
    };

    Window_DT_AgentGrid.prototype.standardPadding = function () {
        return 10;
    };

    Window_DT_AgentGrid.prototype.maxCols = function () {
        return 1;
    };

    Window_DT_AgentGrid.prototype.maxItems = function () {
        return $gameParty.size();
    };

    // Poucos membros: cartoes maiores (com a classe); muitos: ate
    // ROSTER_ROWS por tela, com rolagem.
    Window_DT_AgentGrid.prototype.visibleRows = function () {
        return Math.max(ROSTER_MIN_ROWS, Math.min(ROSTER_ROWS, this.maxItems()));
    };

    Window_DT_AgentGrid.prototype.itemHeight = function () {
        return Math.floor((this.height - this.padding * 2) / this.visibleRows());
    };

    Window_DT_AgentGrid.prototype.actor = function (index) {
        return $gameParty.members()[index] || null;
    };

    Window_DT_AgentGrid.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    // Brilho na cor do agente selecionado; a lista continua neutra.
    Window_DT_AgentGrid.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        var actor = this.actor(this.index());
        updateGlow(this, 2, 3, actor ? UI.themeFor(actor).color : null);
        this.updateBondMarks();
    };

    Window_DT_AgentGrid.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // A "janela de ajuda" e a ficha do agente.
    Window_DT_AgentGrid.prototype.updateHelp = function () {
        if (this._helpWindow) this._helpWindow.setActor(this.actor(this.index()));
    };

    Window_DT_AgentGrid.prototype.selectLast = function () {
        var actor = $gameParty.menuActor();
        var index = actor ? $gameParty.members().indexOf(actor) : -1;
        this.select(Math.max(0, index));
    };

    // Cada cartao na cor do agente (DT_CharacterColors).
    Window_DT_AgentGrid.prototype.drawItem = function (index) {
        var actor = this.actor(index);
        if (!actor) return;
        UI.withTheme(UI.themeFor(actor), function () {
            this.dtDrawAgentCard(index, actor);
        }, this);
    };

    Window_DT_AgentGrid.prototype.dtDrawAgentCard = function (index, actor) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);

        var fs = h - 10;
        var fx = x + 7;
        var fy = y + 5;
        c.paintOpacity = actor.isDead() ? 110 : 255;
        UI.fillRoundRect(c, fx - 2, fy - 2, fs + 4, fs + 4, 9, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
        UI.drawActorPortrait(this, actor, fx, fy, fs);
        c.paintOpacity = 255;

        var tall = h >= 70;
        var tx = fx + fs + 12;
        var tw = x + w - 10 - tx;
        var ty = y + (tall ? 6 : 2);
        var pillW = UI.drawPill(c, 'Nv. ' + actor.level, x + w - 10, ty + 3, 20, UI.accent(0.22), UI.ACCENT, '#ffffff', 11, true);
        var nameW = tw - pillW - 8;
        if (!this._dtBondSlots) this._dtBondSlots = {};
        if (actorBondAlert(actor)) {
            // O icone em si e um sprite (pisca), ver updateBondMarks.
            this._dtBondSlots[index] = {
                dx: x + w - 10 - pillW - 6 - BOND_MARK_SIZE - rect.x,
                dy: ty + 2 - rect.y
            };
            nameW -= BOND_MARK_SIZE + 6;
        } else {
            delete this._dtBondSlots[index];
        }
        fitFont(c, actor.name(), nameW, tall ? 19 : 17, 13);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(actor.name(), tx, ty, nameW, 26);
        if (tall && actor.currentClass()) {
            fitFont(c, actor.currentClass().name, tw, 13, 10);
            c.textColor = UI.MUTED;
            c.drawText(actor.currentClass().name, tx, ty + 26, tw, 20);
        }

        var colW = Math.floor((tw - 8) / 2);
        var gh = tall ? 18 : 15;
        var gy = y + h - gh - (tall ? 8 : 6);
        UI.drawValueGauge(c, tx, gy, colW, gh, UI.hpGauge(actor));
        UI.drawValueGauge(c, tx + colW + 8, gy, colW, gh, UI.mpGauge(actor));
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DT_AgentProfile — ficha do agente selecionado
    //=========================================================================

    function Window_DT_AgentProfile() {
        this.initialize.apply(this, arguments);
    }

    Window_DT_AgentProfile.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DT_AgentProfile.prototype.constructor = Window_DT_AgentProfile;

    Window_DT_AgentProfile.prototype.initialize = function (x, y, width, height) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._actor = null;
        this._showcase = new Sprite_DT_AgentShowcase();
        this._showcase.x = this.padding + SHOWCASE.x + SHOWCASE.w / 2;
        this._showcase.y = this.padding + SHOWCASE.y + SHOWCASE.h - 18;
        this.addChild(this._showcase);
        this.refresh();
    };

    Window_DT_AgentProfile.prototype.setActor = function (actor) {
        if (this._actor === actor) return;
        this._actor = actor;
        this.refresh();
    };

    // Ficha na cor do agente.
    Window_DT_AgentProfile.prototype.dtColorSubject = function () {
        return this._actor;
    };

    Window_DT_AgentProfile.prototype.refresh = function () {
        UI.withTheme(UI.windowTheme(this), this.dtDrawProfile, this);
    };

    Window_DT_AgentProfile.prototype.dtDrawProfile = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var actor = this._actor;
        this._showcase.setActor(actor);
        if (!actor) {
            c.fontSize = 18;
            c.textColor = UI.MUTED;
            c.drawText('Ninguém disponível.', 0, c.height / 2 - 14, c.width, 28, 'center');
            this.resetFontSettings();
            return;
        }
        this.drawShowcaseBox();
        this.drawIdentity(actor);
        c.fillRect(MARGIN, 172, c.width - MARGIN * 2, 1, 'rgba(255, 255, 255, 0.14)');
        this.drawAttributes(actor, 180);
        var y = this.drawEquips(actor, 270);
        this.drawBonds(actor, y + 8);
        this.resetFontSettings();
    };

    Window_DT_AgentProfile.prototype.drawShowcaseBox = function () {
        var c = this.contents;
        var b = SHOWCASE;
        UI.fillRoundRect(c, b.x, b.y, b.w, b.h, 16, UI.accent(0.06), UI.ACCENT_SOFT, 2);
        // Linhas finas e um feixe suave, como uma projecao.
        for (var ly = b.y + 8; ly < b.y + b.h - 6; ly += 6) {
            c.fillRect(b.x + 6, ly, b.w - 12, 1, UI.accent(0.05));
        }
        c.gradientFillRect(b.x + 22, b.y + 10, b.w - 44, b.h - 28, UI.accent(0), UI.accent(0.10), true);
        drawPedestal(c, b.x + b.w / 2, b.y + b.h - 18, 44);
    };

    Window_DT_AgentProfile.prototype.drawIdentity = function (actor) {
        var c = this.contents;
        var x = SHOWCASE.x + SHOWCASE.w + 14;
        var w = c.width - MARGIN - x;
        var className = actor.currentClass() ? actor.currentClass().name : '';
        fitFont(c, className.toUpperCase(), w, 12, 10);
        c.textColor = UI.ACCENT;
        c.drawText(className.toUpperCase(), x, 16, w, 18);
        fitFont(c, actor.name(), w, 24, 16);
        c.textColor = '#ffffff';
        c.drawText(actor.name(), x, 32, w, 34);

        var pillW = UI.drawPill(c, 'Nv. ' + actor.level, x, 68, 22, UI.accent(0.22), UI.ACCENT, '#ffffff', 13, false);
        var ix = x + pillW + 8;
        actor.allIcons().forEach(function (icon) {
            if (ix + 20 > x + w) return;
            UI.drawIconScaled(c, icon, ix, 69, 20);
            ix += 22;
        });

        UI.drawValueGauge(c, x, 98, w, 18, UI.hpGauge(actor));
        UI.drawValueGauge(c, x, 120, w, 18, UI.mpGauge(actor));
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        if (actor.isMaxLevel()) {
            c.drawText('NÍVEL MÁXIMO', x, 142, w, 14);
        } else {
            c.drawText('PRÓX. NÍVEL', x, 142, w, 14);
            c.textColor = '#c9d6e3';
            c.drawText(UI.formatNumber(actor.nextRequiredExp()) + ' EXP', x, 142, w, 14, 'right');
        }
        UI.drawBar(c, x, 159, w, 5, expRate(actor));
    };

    Window_DT_AgentProfile.prototype.drawSectionTitle = function (text, y) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, MARGIN, y, c.width - MARGIN * 2, 18);
    };

    // Cada linha divide a largura entre os atributos dela.
    Window_DT_AgentProfile.prototype.drawAttributes = function (actor, y) {
        var c = this.contents;
        var full = c.width - MARGIN * 2;
        this.drawSectionTitle('ATRIBUTOS', y);
        ATTRIBUTE_ROWS.forEach(function (row, r) {
            var chipW = Math.floor((full - 6 * (row.length - 1)) / row.length);
            var cy = y + 22 + r * 34;
            row.forEach(function (paramId, i) {
                var x = MARGIN + i * (chipW + 6);
                UI.fillRoundRect(c, x, cy, chipW, 28, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
                var value = String(actor.param(paramId));
                c.fontSize = 15;
                var valueW = c.measureTextWidth(value);
                c.textColor = '#ffffff';
                c.drawText(value, x + 8, cy, chipW - 16, 28, 'right');
                var label = TextManager.param(paramId);
                fitFont(c, label, chipW - 22 - valueW, 12, 9);
                c.textColor = UI.MUTED;
                c.drawText(label, x + 8, cy, chipW - 22 - valueW, 28);
            });
        });
    };

    // Devolve onde a secao terminou.
    Window_DT_AgentProfile.prototype.drawEquips = function (actor, y) {
        var c = this.contents;
        var slots = actor.equipSlots();
        var equips = actor.equips();
        if (slots.length === 0) return y;
        this.drawSectionTitle('EQUIPAMENTOS', y);
        var colW = Math.floor((c.width - MARGIN * 2 - 8) / 2);
        var maxShown = 8;
        var shown = Math.min(slots.length, maxShown);
        for (var i = 0; i < shown; i++) {
            var x = MARGIN + (i % 2) * (colW + 8);
            var cy = y + 22 + Math.floor(i / 2) * 28;
            UI.fillRoundRect(c, x, cy, colW, 24, 7, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
            if (i === maxShown - 1 && slots.length > maxShown) {
                c.fontSize = 13;
                c.textColor = UI.MUTED;
                c.drawText('+' + (slots.length - maxShown + 1), x, cy, colW, 24, 'center');
                continue;
            }
            var item = equips[i];
            var text = item ? item.name : ($dataSystem.equipTypes[slots[i]] || '') + ': —';
            if (item) UI.drawIconScaled(c, item.iconIndex, x + 4, cy + 2, 20);
            var tx = x + (item ? 28 : 8);
            fitFont(c, text, x + colW - 6 - tx, 13, 10);
            c.textColor = item ? '#d8e4f0' : UI.MUTED;
            c.drawText(text, tx, cy, x + colW - 6 - tx, 24);
        }
        return y + 22 + Math.ceil(shown / 2) * 28;
    };

    Window_DT_AgentProfile.prototype.drawBonds = function (actor, y) {
        var bonds = bondEntries(actor);
        if (bonds.length === 0) return;
        var c = this.contents;
        if (y + 22 + 30 > c.height - 6) return;
        this.drawSectionTitle(bonds.length > 1 ? 'VÍNCULOS' : 'VÍNCULO', y);
        var perRow = bonds.length > 1 ? 2 : 1;
        var chipW = Math.floor((c.width - MARGIN * 2 - 8 * (perRow - 1)) / perRow);
        bonds.forEach(function (bond, i) {
            var x = MARGIN + (i % perRow) * (chipW + 8);
            var cy = y + 22 + Math.floor(i / perRow) * 36;
            if (cy + 30 > c.height - 6) return;
            UI.fillRoundRect(c, x, cy, chipW, 30, 8, 'rgba(255, 255, 255, 0.06)',
                bond.pending ? UI.GOLD : 'rgba(255, 255, 255, 0.14)', 1.5);
            var tx = x + 10;
            var level = 'Nv ' + bond.level;
            c.fontSize = 13;
            var levelW = c.measureTextWidth(level);
            c.textColor = UI.ACCENT;
            c.drawText(level, x + 8, cy, chipW - 16 - (bond.pending ? 12 : 0), 26, 'right');
            fitFont(c, bond.label, x + chipW - 16 - levelW - tx, 14, 10);
            c.textColor = '#ffffff';
            c.drawText(bond.label, tx, cy, x + chipW - 16 - levelW - tx, 26);
            UI.drawBar(c, x + 8, cy + 24, chipW - 16, 3, bond.rate);
            // Escolha de vinculo pendente.
            if (bond.pending) drawDot(c, x + chipW - 10, cy + 12, 4, UI.GOLD);
        });
    };

    //=========================================================================
    // Window_DT_AgentCommand — opcoes do agente (popup na ficha)
    //=========================================================================

    function Window_DT_AgentCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DT_AgentCommand.prototype = Object.create(Window_Command.prototype);
    Window_DT_AgentCommand.prototype.constructor = Window_DT_AgentCommand;

    Window_DT_AgentCommand.prototype.initialize = function () {
        this._actor = null;
        Window_Command.prototype.initialize.call(this, 0, 0);
        this.openness = 0;
        this.deactivate();
        UI.skinWindow(this, UI.PANEL_BG, UI.ACCENT);
        attachGlow(this);
    };

    Window_DT_AgentCommand.prototype.windowWidth = function () {
        return ACTION_W;
    };

    Window_DT_AgentCommand.prototype.windowHeight = function () {
        return this.fittingHeight(Math.max(1, this.maxItems()));
    };

    Window_DT_AgentCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_DT_AgentCommand.prototype.lineHeight = function () {
        return ACTION_ROW_H;
    };

    Window_DT_AgentCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DT_AgentCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DT_AgentCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    // Opcoes na cor do agente (borda, selecao e brilho).
    Window_DT_AgentCommand.prototype.dtColorSubject = function () {
        return this._actor;
    };

    Window_DT_AgentCommand.prototype.refresh = function () {
        UI.withTheme(UI.windowTheme(this), Window_Command.prototype.refresh, this);
    };

    Window_DT_AgentCommand.prototype.setActor = function (actor) {
        this._actor = actor;
        this._dtSkinStroke = UI.windowTheme(this).color;
        this.clearCommandList();
        this.makeCommandList();
        this.height = this.windowHeight();
        this.refresh();
    };

    Window_DT_AgentCommand.prototype.bondKey = function () {
        var actor = this._actor;
        return actor && $gameSystem.bondKeyForActor ? $gameSystem.bondKeyForActor(actor.actorId()) : null;
    };

    Window_DT_AgentCommand.prototype.makeCommandList = function () {
        this.addCommand('Equipamentos', 'equip');
        this.addCommand('Habilidades', 'skill');
        this.addCommand('Estado', 'status');
        // SRPG_BondSystem.js: se o agente selecionado e o lado Digimon de um
        // par de bond, "Vinculo" substitui "Voltar" (Esc/B ainda cancela
        // normalmente, mesmo sem o item "Voltar" na lista).
        var bondKey = this.bondKey();
        if (bondKey && bondKey.role === 'digimon') {
            this.addCommand('Vínculo', 'bond');
        } else {
            this.addCommand('Voltar', 'cancel');
        }
    };

    Window_DT_AgentCommand.prototype.commandIcon = function (symbol) {
        return Number(_commandIcons[symbol] || 0);
    };

    Window_DT_AgentCommand.prototype.drawItem = function (index) {
        UI.withTheme(UI.windowTheme(this), function () {
            this.dtDrawCommand(index);
        }, this);
    };

    Window_DT_AgentCommand.prototype.dtDrawCommand = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var cy = y + h / 2;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        var symbol = this.commandSymbol(index);
        if (symbol === 'cancel') {
            drawCross(c, x + 21, cy, UI.MUTED);
        } else {
            UI.drawIconScaled(c, this.commandIcon(symbol), x + 8, cy - 13, 26);
        }
        c.fontSize = 18;
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(this.commandName(index), x + 42, y, w - 52, h);
        if (symbol === 'bond' && actorBondAlert(this._actor)) drawDot(c, x + w - 14, cy, 4, UI.GOLD);
        this.resetFontSettings();
    };

    //=========================================================================
    // Scene_DT_AgentSelect
    //=========================================================================

    function Scene_DT_AgentSelect() {
        this.initialize.apply(this, arguments);
    }

    Scene_DT_AgentSelect.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DT_AgentSelect.prototype.constructor = Scene_DT_AgentSelect;

    Scene_DT_AgentSelect.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        this._dtLayout = makeLayout();
        this._dtArchive = isArchiveParty();
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHeaderKey = null;
        this._dtHintText = null;
        this._selectedActor = null;
        this.reserveImages();
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createProfileWindow();
        this.createGridWindow();
        this.createCommandWindow();
        this.createDTScanline();
        this._dtBase = { gridX: this._gridWindow.x, profileX: this._profileWindow.x };
    };

    // Rostos dos cartoes e sprites da vitrine prontos antes do start.
    Scene_DT_AgentSelect.prototype.reserveImages = function () {
        $gameParty.members().forEach(function (actor) {
            if (actor.faceName()) ImageManager.reserveFace(actor.faceName());
            var sheet = showcaseSheet(actor);
            if (sheet) ImageManager.reserveCharacter(sheet);
        });
    };

    Scene_DT_AgentSelect.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_DT_AgentSelect.prototype.createDTHeader = function () {
        var scene = this;
        var archive = this._dtArchive;
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: archive ? _archiveIcon : _agentsIcon,
            tag: archive ? 'D-TERMINAL · DIGIARCHIVE' : 'D-TERMINAL · AGENTES',
            title: archive ? 'DigiArchive' : 'Agentes',
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return [{ text: UI.formatNumber($gameParty.gold()), icon: _currencyIcon }];
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_DT_AgentSelect.prototype.dtHeaderSubtitle = function () {
        if (this._commandWindow && this._commandWindow.active && this._selectedActor) {
            return this._selectedActor.name() + '  ·  escolha uma opção';
        }
        var n = $gameParty.size();
        if (this._dtArchive) return n === 1 ? '1 Digimon parceiro' : n + ' Digimons parceiros';
        return n === 1 ? '1 agente na equipe' : n + ' agentes na equipe';
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_DT_AgentSelect.prototype.createDTFooter = function () {
        var f = this._dtLayout.footer;
        this._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        this._dtFooter.x = f.x;
        this._dtFooter.y = f.y;
        this.addChildAt(this._dtFooter, this.getChildIndex(this._windowLayer));
        this._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = f.x + 18;
        this._dtFooterDot.y = f.y + f.h / 2;
        this.addChildAt(this._dtFooterDot, this.getChildIndex(this._windowLayer));
    };

    Scene_DT_AgentSelect.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    Scene_DT_AgentSelect.prototype.dtHintText = function () {
        if (this._commandWindow.active) {
            return 'Cima / Baixo: escolher      Confirmar: abrir      Cancelar: fechar';
        }
        return 'Cima / Baixo: escolher      Confirmar: opções      Cancelar: voltar';
    };

    Scene_DT_AgentSelect.prototype.createProfileWindow = function () {
        var r = panelRect(this._dtLayout.profile);
        this._profileWindow = new Window_DT_AgentProfile(r.x, r.y, r.w, r.h);
        this.addWindow(this._profileWindow);
    };

    Scene_DT_AgentSelect.prototype.createGridWindow = function () {
        var r = skinRect(this._dtLayout.roster);
        this._gridWindow = new Window_DT_AgentGrid(r.x, r.y, r.w, r.h);
        this._gridWindow.setHelpWindow(this._profileWindow);
        this._gridWindow.setHandler('ok', this.onPersonalOk.bind(this));
        this._gridWindow.setHandler('cancel', this.onPersonalCancel.bind(this));
        this.addWindow(this._gridWindow);
    };

    Scene_DT_AgentSelect.prototype.createCommandWindow = function () {
        this._commandWindow = new Window_DT_AgentCommand();
        this._commandWindow.setHandler('equip', this.onCommandEquip.bind(this));
        this._commandWindow.setHandler('skill', this.onCommandSkill.bind(this));
        this._commandWindow.setHandler('status', this.onCommandStatus.bind(this));
        this._commandWindow.setHandler('bond', this.onCommandBond.bind(this));
        this._commandWindow.setHandler('cancel', this.onCommandCancel.bind(this));
        this.addWindow(this._commandWindow);
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_DT_AgentSelect.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, UI.accent(0), UI.accent(0.35), true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, UI.accent(0.35), UI.accent(0), true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    // Voltando de Equipamentos/Habilidades/Estado/Vinculo, as opcoes
    // reabrem no mesmo agente.
    Scene_DT_AgentSelect.prototype.start = function () {
        Scene_MenuBase.prototype.start.call(this);
        var grid = this._gridWindow;
        grid.refresh();
        var back = $gameTemp._dtAgentReturn;
        $gameTemp._dtAgentReturn = null;
        var actor = back ? $gameActors.actor(back.actorId) : null;
        var index = actor ? $gameParty.members().indexOf(actor) : -1;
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

    Scene_DT_AgentSelect.prototype.onPersonalOk = function () {
        var actor = this._gridWindow.actor(this._gridWindow.index());
        if (!actor) {
            this._gridWindow.activate();
            return;
        }
        this.openCommand(actor, null);
    };

    Scene_DT_AgentSelect.prototype.openCommand = function (actor, symbol) {
        this._selectedActor = actor;
        var varId = $gameTemp.getTempVariableStorageforActorId ? String($gameTemp.getTempVariableStorageforActorId() || '') : '';
        if (varId.match(/\d+/)) $gameVariables.setValue(Number(varId), actor.actorId());
        var cmd = this._commandWindow;
        this._gridWindow.deactivate();
        cmd.setActor(actor);
        cmd.select(0);
        if (symbol) cmd.selectSymbol(symbol);
        var p = this._dtLayout.profile;
        cmd.x = p.x + p.w - cmd.width - 6;
        cmd.y = p.y + p.h - cmd.height - 6;
        cmd.openness = 0;
        cmd.open();
        cmd.activate();
    };

    // O CE 16 (Agentes) volta sozinho ao menu principal; o CE 15
    // (DigiArchive) termina no mapa. Aberto pelo menu, o DigiArchive pede
    // para reabrir o menu quando o CE terminar (com o grupo ja restaurado).
    Scene_DT_AgentSelect.prototype.onPersonalCancel = function () {
        if (this._dtArchive && $gameTemp._dtMenuCommonEvent) $gameTemp._dtReopenMenu = true;
        this.popScene();
    };

    Scene_DT_AgentSelect.prototype.goToActorScene = function (sceneClass, symbol) {
        $gameParty.setMenuActor(this._selectedActor);
        $gameTemp._dtAgentReturn = { actorId: this._selectedActor.actorId(), symbol: symbol };
        // O cabecalho da tela aberta usa o icone desta opcao (DT_ActorMenus).
        $gameTemp._dtAccessIcon = { symbol: symbol, icon: this._commandWindow.commandIcon(symbol) };
        SceneManager.push(sceneClass);
    };

    Scene_DT_AgentSelect.prototype.onCommandEquip = function () {
        this.goToActorScene(Scene_Equip, 'equip');
    };

    Scene_DT_AgentSelect.prototype.onCommandSkill = function () {
        this.goToActorScene(Scene_Skill, 'skill');
    };

    Scene_DT_AgentSelect.prototype.onCommandStatus = function () {
        this.goToActorScene(Scene_Status, 'status');
    };

    // SRPG_BondSystem.js precisa estar carregado (define $gameSystem.bondKeyForActor
    // e Scene_BondDetail); este comando so aparece quando isso e verdade (ver
    // Window_DT_AgentCommand.makeCommandList).
    Scene_DT_AgentSelect.prototype.onCommandBond = function () {
        var bondKey = $gameSystem.bondKeyForActor(this._selectedActor.actorId());
        if (!bondKey) {
            this._commandWindow.activate();
            return;
        }
        Scene_BondDetail.setPairIndex(bondKey.pairIndex);
        this.goToActorScene(Scene_BondDetail, 'bond');
    };

    Scene_DT_AgentSelect.prototype.onCommandCancel = function () {
        this._commandWindow.close();
        this._commandWindow.deactivate();
        this._gridWindow.activate();
        this._gridWindow.updateHelp();
    };

    Scene_DT_AgentSelect.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        var key = this.dtHeaderSubtitle() + '|' + $gameParty.gold();
        if (key !== this._dtHeaderKey) {
            this._dtHeaderKey = key;
            this._dtHeader.refresh();
        }
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Entrada: cabecalho em fade, lista pela esquerda e ficha pela direita,
    // com a varredura descendo pela tela.
    Scene_DT_AgentSelect.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 4) / 18);
        var e2 = ease((f - 8) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._gridWindow.x = base.gridX - Math.round((1 - e1) * 40);
        this._gridWindow.alpha = e1;
        this._profileWindow.x = base.profileX + Math.round((1 - e2) * 40);
        this._profileWindow.alpha = e2;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar (ou de
    // abrir Equipamentos/Habilidades/Estado/Vinculo).
    Scene_DT_AgentSelect.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        this.startDTOutro();
    };

    Scene_DT_AgentSelect.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro < OUTRO_FRAMES;
        return outro || Scene_MenuBase.prototype.isBusy.call(this);
    };

    Scene_DT_AgentSelect.prototype.startDTOutro = function () {
        if (this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Ficha e opcoes saem primeiro, depois a lista e por fim cabecalho,
    // rodape e fundo, com a varredura subindo pela tela.
    Scene_DT_AgentSelect.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var grid = this._gridWindow;
        from.windows.forEach(function (e) {
            if (e.win === grid) {
                e.win.x = e.x - Math.round((1 - kList) * 40);
                e.win.alpha = e.alpha * kList;
            } else {
                e.win.x = e.x + Math.round((1 - kSide) * 40);
                e.win.alpha = e.alpha * kSide;
            }
        });
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    //=========================================================================
    // Volta ao menu principal ao sair do DigiArchive
    //=========================================================================

    // O YEP_MainMenuManager fecha o menu e roda o evento comum no mapa; a
    // marca dura ate esse evento terminar.
    var _Scene_Menu_callCommonEvent = Scene_Menu.prototype.callCommonEvent;
    if (_Scene_Menu_callCommonEvent) {
        Scene_Menu.prototype.callCommonEvent = function () {
            $gameTemp._dtMenuCommonEvent = true;
            _Scene_Menu_callCommonEvent.call(this);
        };
    }

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        if (!$gameTemp._dtMenuCommonEvent) return;
        if ($gameMap.isEventRunning() || $gameTemp.isCommonEventReserved()) return;
        if (SceneManager.isSceneChanging() || this.isBusy()) return;
        $gameTemp._dtMenuCommonEvent = false;
        if ($gameTemp._dtReopenMenu) {
            $gameTemp._dtReopenMenu = false;
            SceneManager.push(Scene_Menu);
        }
    };

    //=========================================================================
    // Intercepta o plugin command "OpenActorSelect" para usar a nova cena
    //=========================================================================

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        if (command.trim().toLowerCase() === 'openactorselect') {
            if (args.length === 1) {
                $gameTemp.setTempVariableStorageforActorId(String(args[0]));
                $gameTemp._dtAgentReturn = null;
                SceneManager.push(Scene_DT_AgentSelect);
            }
            return;
        }
        _Game_Interpreter_pluginCommand.apply(this, arguments);
    };

    window.Scene_DT_AgentSelect = Scene_DT_AgentSelect;
})();
