//=============================================================================
// DT_FieldHud.js
//=============================================================================
/*:
 * @plugindesc v1.3 Avisos de batalha no mapa (efeitos de campo, Ventania,
 * reforcos, Victory Chain, terreno...) no Visual DigiTati. Paineis
 * configuraveis no Gerenciador de Plugins.
 * @author Walter
 *
 * @param Panels
 * @text Paineis
 * @type struct<FieldPanel>[]
 * @desc Cada item e um aviso. Aparece enquanto a condicao for verdadeira;
 * varios ao mesmo tempo ficam empilhados na ordem da lista.
 * @default ["{\"Name\":\"Icemon\",\"Condition\":\"$gameVariables.value(11) == 24 && $gameSwitches.value(3002) && $gameSwitches.value(63)\",\"Battle Only\":\"true\",\"Tag\":\"EFEITO DE CAMPO\",\"Text\":\"Aumento de resistência contra ataques do tipo Data em 10%.\",\"Value\":\"\",\"Value Label\":\"\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameVariables.value(11) == 24 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(63) == true\\\",\\\"$gameVariables.value(11) == 24 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == true && $gameSwitches.value(63) == true\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Paildramon\",\"Condition\":\"$gameSwitches.value(204)\",\"Battle Only\":\"true\",\"Tag\":\"EFEITO DE CAMPO\",\"Text\":\"+25% de ataque para Digimons Vacina e Vírus.\",\"Value\":\"\",\"Value Label\":\"\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameSwitches.value(204)\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Jyureimon\",\"Condition\":\"$gameVariables.value(11) == 78 && $gameSwitches.value(3002) && $gameSwitches.value(209)\",\"Battle Only\":\"true\",\"Tag\":\"EFEITO DE CAMPO\",\"Text\":\"Aumenta para 15% do HP o dano por Veneno e Veneno Especial para todos.\",\"Value\":\"\",\"Value Label\":\"\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameVariables.value(11) == 78 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(209) == true\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Deramon\",\"Condition\":\"$gameVariables.value(11) == 77 && $gameSwitches.value(3002) && $gameSwitches.value(208)\",\"Battle Only\":\"true\",\"Tag\":\"EFEITO DE CAMPO\",\"Text\":\"Deramon irá aplicar um debuff em todos os aliados!\",\"Value\":\"${$gameVariables.value(134)}\",\"Value Label\":\"TURNOS\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameVariables.value(11) == 77 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(208) == true\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Ventania\",\"Condition\":\"$gameVariables.value(11) == 30 && $gameSwitches.value(792)\",\"Battle Only\":\"true\",\"Tag\":\"VENTANIA\",\"Text\":\"Recarga até a próxima Ventania.\",\"Value\":\"${$gameVariables.value(37)}\",\"Value Label\":\"CONTAGEM\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameVariables.value(11) == 30 && $gameSwitches.value(792) == true;\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Reforços (Kernel, cap. 2)\",\"Condition\":\"$gameVariables.value(11) == 48 && $gameSwitches.value(3002) && $gameSwitches.value(898)\",\"Battle Only\":\"true\",\"Tag\":\"REFORÇOS\",\"Text\":\"Novas unidades entram na batalha em breve.\",\"Value\":\"${$gameVariables.value(275)}\",\"Value Label\":\"TURNOS\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameVariables.value(11) == 48 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(898) == true\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Victory Chain\",\"Condition\":\"$gameSwitches.value(79) && !$gameSystem.isSRPGMode()\",\"Battle Only\":\"false\",\"Tag\":\"VICTORY CHAIN\",\"Text\":\"\",\"Value\":\"${$gameVariables.value(276)}\",\"Value Label\":\"\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gameSwitches.value(79)\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Terreno (região 10)\",\"Condition\":\"$gamePlayer.regionId() == 10 && !$gameSwitches.value(3006) && !$gameSwitches.value(3003)\",\"Battle Only\":\"true\",\"Tag\":\"TERRENO\",\"Text\":\"Reduz o movimento em -2 até o fim do próximo turno.\",\"Value\":\"\",\"Value Label\":\"\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[\\\"$gamePlayer.regionId() == 10 && $gameSwitches.value(3006) == false && $gameSwitches.value(3003) == false\\\"]\",\"Hide Pictures\":\"[]\"}","{\"Name\":\"Terreno (região 11)\",\"Condition\":\"$gameScreen.picture($gameScreen.maxPictures()) && $gameScreen.picture($gameScreen.maxPictures()).name() == '11RGinfo'\",\"Battle Only\":\"true\",\"Tag\":\"TERRENO\",\"Text\":\"Reduz o movimento em -2 até o fim do próximo turno.\",\"Value\":\"\",\"Value Label\":\"\",\"Icon\":\"0\",\"Color\":\"ciano\",\"Hide HUD\":\"[]\",\"Hide Pictures\":\"[\\\"11RGinfo\\\"]\"}"]
 *
 * @param HUD X
 * @text Posicao X
 * @type number
 * @desc Distancia da borda esquerda da tela.
 * @default 12
 *
 * @param HUD Y
 * @text Posicao Y
 * @type number
 * @desc Distancia do topo da tela.
 * @default 12
 *
 * @param HUD Width
 * @text Largura
 * @type number
 * @min 160
 * @desc Largura dos paineis.
 * @default 264
 *
 * @help
 * ============================================================================
 * Avisos de batalha no mapa
 * ============================================================================
 *
 * Paineis empilhados (por padrao no canto superior esquerdo) com avisos da
 * batalha. Ja vem com os que substituem as pecas antigas do SRD_HUDMaker:
 * efeitos de campo (Icemon, Paildramon, Jyureimon, Deramon), Ventania,
 * Reforcos, Victory Chain e Terreno (regiao 10), e o da imagem de
 * informacao de regiao do SRPG_RG_Effects (11RGinfo, regiao 11).
 *
 * ----------------------------------------------------------------------------
 * Novo aviso
 * ----------------------------------------------------------------------------
 *
 * Gerenciador de Plugins > DT_FieldHud > Paineis > nova linha:
 *
 *   Nome                So para achar o painel na lista.
 *   Condicao            JavaScript. O painel aparece enquanto for
 *                       verdadeira. Ex.: $gameSwitches.value(500)
 *                            $gameVariables.value(11) == 52 && $gameSwitches.value(3002)
 *   So na batalha       true = so aparece no mapa de batalha (SRPG).
 *   Titulo              Texto pequeno em cima (ex.: EFEITO DE CAMPO).
 *   Texto               Descricao; quebra a linha sozinho.
 *   Numero              Numero em destaque a direita (ou ao lado do
 *                       titulo, se nao houver texto). Vazio = sem numero.
 *   Rotulo do numero    Texto pequeno em cima do numero (ex.: TURNOS).
 *   Icone               Icone antes do titulo. 0 = ponto.
 *   Cor                 ciano, vermelho, dourado, roxo ou verde.
 *   Pecas do HUDMaker   Condicoes (iguais as do MapHUD.json) das pecas
 *   a ocultar           antigas que este painel substitui. Vazio = nenhuma.
 *   Imagens a ocultar   Imagens de img/pictures que este painel substitui
 *                       (ex.: 11RGinfo). Continuam sendo mostradas e
 *                       apagadas por quem as chamou, so nao aparecem.
 *
 * Imagem de informacao de regiao (SRPG_RG_Effects, <RGinfo:N> no mapa):
 * o plugin mostra NRGinfo.png na imagem de numero 100 enquanto o cursor
 * esta na regiao N. Para trocar por painel, use a condicao
 *   $gameScreen.picture($gameScreen.maxPictures()) &&
 *   $gameScreen.picture($gameScreen.maxPictures()).name() == 'NRGinfo'
 * e ponha NRGinfo em "Imagens a ocultar" (veja o painel da regiao 11).
 *
 * Titulo, Texto, Numero e Rotulo aceitam ${...} como no HUDMaker:
 *   Reforcos em ${$gameVariables.value(275)} turnos.
 *
 * A condicao e os textos sao conferidos algumas vezes por segundo; o painel
 * so e redesenhado quando algo muda.
 *
 * Desligar o plugin traz as pecas antigas do HUDMaker e as imagens de volta
 * (o MapHUD.json e as imagens nao foram alterados). Deve ficar abaixo do SRD_HUDMaker,
 * DT_DTerminal e DT_MainMenu.
 */
/*~struct~FieldPanel:
 * @param Name
 * @text Nome
 * @desc So para identificar o painel na lista.
 * @default
 *
 * @param Condition
 * @text Condicao
 * @desc JavaScript: o painel aparece enquanto for verdadeira.
 * Ex.: $gameSwitches.value(500)
 * @default
 *
 * @param Battle Only
 * @text So na batalha
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc Sim = so aparece no mapa de batalha (SRPG).
 * @default true
 *
 * @param Tag
 * @text Titulo
 * @desc Texto pequeno em cima do painel. Aceita ${...}.
 * @default EFEITO DE CAMPO
 *
 * @param Text
 * @text Texto
 * @desc Descricao do aviso (quebra a linha sozinho). Aceita ${...}.
 * @default
 *
 * @param Value
 * @text Numero
 * @desc Numero em destaque. Aceita ${...}, ex.: ${$gameVariables.value(10)}
 * Vazio = sem numero.
 * @default
 *
 * @param Value Label
 * @text Rotulo do numero
 * @desc Texto pequeno em cima do numero (ex.: TURNOS). Aceita ${...}.
 * @default
 *
 * @param Icon
 * @text Icone
 * @type number
 * @desc Icone antes do titulo. 0 = ponto.
 * @default 0
 *
 * @param Color
 * @text Cor
 * @type select
 * @option ciano
 * @option vermelho
 * @option dourado
 * @option roxo
 * @option verde
 * @default ciano
 *
 * @param Hide HUD
 * @text Pecas do HUDMaker a ocultar
 * @type string[]
 * @desc Condicoes exatas (do MapHUD.json) das pecas antigas que este painel
 * substitui. Vazio = nenhuma.
 * @default []
 *
 * @param Hide Pictures
 * @text Imagens a ocultar
 * @type file[]
 * @dir img/pictures/
 * @desc Imagens (img/pictures) que este painel substitui; nunca sao
 * desenhadas. Ex.: 11RGinfo. Vazio = nenhuma.
 * @default []
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawCorners) {
        console.error('DT_FieldHud: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_FieldHud');

    function numberParam(name, fallback) {
        var raw = params[name];
        if (raw === undefined || String(raw).trim() === '') return fallback;
        var n = Number(raw);
        return isNaN(n) ? fallback : n;
    }

    var PANEL_BG = 'rgba(8, 16, 34, 0.94)';
    var HUD_X = numberParam('HUD X', 12);
    var HUD_Y = numberParam('HUD Y', 12);
    var HUD_W = Math.max(160, numberParam('HUD Width', 264));
    var PAD = 12;
    var GAP = 6;
    var TAG_H = 22;
    var LINE_H = 19;
    var VALUE_W = 64;
    var ICON = 18;
    var REFRESH_FRAMES = 6;

    var COLORS = {
        ciano: { main: UI.ACCENT, soft: UI.ACCENT_SOFT, tint: 'rgba(79, 216, 255, 0.10)', pill: 'rgba(79, 216, 255, 0.22)' },
        vermelho: { main: UI.POWER, soft: 'rgba(255, 122, 122, 0.40)', tint: 'rgba(255, 122, 122, 0.10)', pill: 'rgba(255, 122, 122, 0.22)' },
        dourado: { main: UI.GOLD, soft: 'rgba(255, 196, 64, 0.40)', tint: 'rgba(255, 196, 64, 0.10)', pill: 'rgba(255, 196, 64, 0.22)' },
        roxo: { main: '#c49bff', soft: 'rgba(196, 155, 255, 0.40)', tint: 'rgba(196, 155, 255, 0.10)', pill: 'rgba(196, 155, 255, 0.22)' },
        verde: { main: '#9dffb0', soft: 'rgba(157, 255, 176, 0.40)', tint: 'rgba(157, 255, 176, 0.10)', pill: 'rgba(157, 255, 176, 0.22)' }
    };

    // Paineis de fabrica (os mesmos do @default do parametro "Paineis"),
    // usados enquanto o plugins.js nao tiver o parametro salvo.
    // DEFAULT_PANELS_BEGIN
    var DEFAULT_PANELS = [
        {
            Name: 'Icemon',
            Condition: '$gameVariables.value(11) == 24 && $gameSwitches.value(3002) && $gameSwitches.value(63)',
            Tag: 'EFEITO DE CAMPO',
            Text: 'Aumento de resistência contra ataques do tipo Data em 10%.',
            'Hide HUD': [
                '$gameVariables.value(11) == 24 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(63) == true',
                '$gameVariables.value(11) == 24 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == true && $gameSwitches.value(63) == true'
            ]
        },
        {
            Name: 'Paildramon',
            Condition: '$gameSwitches.value(204)',
            Tag: 'EFEITO DE CAMPO',
            Text: '+25% de ataque para Digimons Vacina e Vírus.',
            'Hide HUD': ['$gameSwitches.value(204)']
        },
        {
            Name: 'Jyureimon',
            Condition: '$gameVariables.value(11) == 78 && $gameSwitches.value(3002) && $gameSwitches.value(209)',
            Tag: 'EFEITO DE CAMPO',
            Text: 'Aumenta para 15% do HP o dano por Veneno e Veneno Especial para todos.',
            'Hide HUD': ['$gameVariables.value(11) == 78 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(209) == true']
        },
        {
            Name: 'Deramon',
            Condition: '$gameVariables.value(11) == 77 && $gameSwitches.value(3002) && $gameSwitches.value(208)',
            Tag: 'EFEITO DE CAMPO',
            Text: 'Deramon irá aplicar um debuff em todos os aliados!',
            Value: '${$gameVariables.value(134)}',
            'Value Label': 'TURNOS',
            'Hide HUD': ['$gameVariables.value(11) == 77 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(208) == true']
        },
        {
            Name: 'Ventania',
            Condition: '$gameVariables.value(11) == 30 && $gameSwitches.value(792)',
            Tag: 'VENTANIA',
            Text: 'Recarga até a próxima Ventania.',
            Value: '${$gameVariables.value(37)}',
            'Value Label': 'CONTAGEM',
            'Hide HUD': ['$gameVariables.value(11) == 30 && $gameSwitches.value(792) == true;']
        },
        {
            Name: 'Reforços (Kernel, cap. 2)',
            Condition: '$gameVariables.value(11) == 48 && $gameSwitches.value(3002) && $gameSwitches.value(898)',
            Tag: 'REFORÇOS',
            Text: 'Novas unidades entram na batalha em breve.',
            Value: '${$gameVariables.value(275)}',
            'Value Label': 'TURNOS',
            'Hide HUD': ['$gameVariables.value(11) == 48 && $gameSwitches.value(3002) == true && $gameSwitches.value(70) == false && $gameSwitches.value(898) == true']
        },
        {
            Name: 'Victory Chain',
            Condition: '$gameSwitches.value(79) && !$gameSystem.isSRPGMode()',
            'Battle Only': 'false',
            Tag: 'VICTORY CHAIN',
            Value: '${$gameVariables.value(276)}',
            'Hide HUD': ['$gameSwitches.value(79)']
        },
        {
            Name: 'Terreno (região 10)',
            Condition: '$gamePlayer.regionId() == 10 && !$gameSwitches.value(3006) && !$gameSwitches.value(3003)',
            Tag: 'TERRENO',
            Text: 'Reduz o movimento em -2 até o fim do próximo turno.',
            'Hide HUD': ['$gamePlayer.regionId() == 10 && $gameSwitches.value(3006) == false && $gameSwitches.value(3003) == false']
        },
        {
            Name: 'Terreno (região 11)',
            Condition: "$gameScreen.picture($gameScreen.maxPictures()) && $gameScreen.picture($gameScreen.maxPictures()).name() == '11RGinfo'",
            Tag: 'TERRENO',
            Text: 'Reduz o movimento em -2 até o fim do próximo turno.',
            'Hide Pictures': ['11RGinfo']
        }
    ];
    // DEFAULT_PANELS_END

    //=========================================================================
    // Paineis do parametro (lista de structs do Gerenciador de Plugins)
    //=========================================================================

    function parseJson(raw, fallback) {
        if (raw === undefined || raw === null || raw === '') return fallback;
        if (typeof raw !== 'string') return raw;
        try {
            return JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function text(value) {
        return value === undefined || value === null ? '' : String(value);
    }

    function toPanel(raw) {
        var p = parseJson(raw, null);
        if (!p || typeof p !== 'object') return null;
        var hide = parseJson(p['Hide HUD'], []);
        var pictures = parseJson(p['Hide Pictures'], []);
        var color = text(p.Color).trim().toLowerCase();
        return {
            name: text(p.Name),
            show: text(p.Condition).trim(),
            battleOnly: text(p['Battle Only']) !== 'false',
            tag: text(p.Tag),
            text: text(p.Text),
            value: text(p.Value),
            valueLabel: text(p['Value Label']),
            icon: Number(p.Icon) || 0,
            color: COLORS[color] ? color : 'ciano',
            hide: (Array.isArray(hide) ? hide : []).map(text).filter(function (c) {
                return c.trim();
            }),
            pictures: (Array.isArray(pictures) ? pictures : []).map(function (name) {
                return text(name).trim();
            }).filter(Boolean)
        };
    }

    function loadPanels() {
        var raw = params['Panels'];
        var list = raw === undefined ? DEFAULT_PANELS : parseJson(raw, null);
        if (!Array.isArray(list)) {
            console.error('DT_FieldHud: parametro "Paineis" invalido; usando os paineis de fabrica.');
            list = DEFAULT_PANELS;
        }
        return list.map(toPanel).filter(function (panel) {
            return panel && panel.show;
        });
    }

    var PANELS = loadPanels();

    //=========================================================================
    // Condicoes e textos (${...}) compilados uma vez
    //=========================================================================

    var _compiled = {};

    function compile(source, template) {
        var key = (template ? 't:' : 'c:') + source;
        if (_compiled[key] === undefined) {
            try {
                _compiled[key] = template
                    ? new Function('return `' + String(source).replace(/`/g, '\\`') + '`;')
                    : new Function('return !!(' + source + ');');
            } catch (e) {
                console.error('DT_FieldHud: expressao invalida', source, e);
                _compiled[key] = null;
            }
        }
        return _compiled[key];
    }

    function evaluate(source, template) {
        if (!source) return template ? '' : false;
        // Texto sem ${...} nao precisa ser avaliado.
        if (template && source.indexOf('${') < 0) return source;
        var fn = compile(source, template);
        if (!fn) return template ? '' : false;
        try {
            return template ? String(fn()) : fn();
        } catch (e) {
            return template ? '' : false;
        }
    }

    function normalize(condition) {
        return String(condition || '').trim().replace(/;+$/, '').trim();
    }

    var _hiddenConditions = [];
    var _hiddenPictures = {};
    PANELS.forEach(function (panel) {
        panel.hide.forEach(function (condition) {
            _hiddenConditions.push(normalize(condition));
        });
        panel.pictures.forEach(function (name) {
            _hiddenPictures[name] = true;
        });
    });

    // Quebra o texto em linhas que cabem em maxWidth.
    var _measure = null;

    function wrapLines(value, size, maxWidth) {
        if (!_measure) _measure = new Bitmap(1, 1);
        _measure.fontSize = size;
        var lines = [];
        var current = '';
        String(value || '').split(/\s+/).forEach(function (word) {
            if (!word) return;
            var candidate = current ? current + ' ' + word : word;
            if (current && _measure.measureTextWidth(candidate) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines;
    }

    //=========================================================================
    // Window_DTFieldHud
    //=========================================================================

    function Window_DTFieldHud() {
        this.initialize.apply(this, arguments);
    }

    Window_DTFieldHud.prototype = Object.create(Window_Base.prototype);
    Window_DTFieldHud.prototype.constructor = Window_DTFieldHud;

    Window_DTFieldHud.prototype.initialize = function () {
        Window_Base.prototype.initialize.call(this, HUD_X, HUD_Y, HUD_W, 40);
        this.opacity = 0;
        this._cards = [];
        this._signature = '';
        this._tick = 0;
        this._enter = 0;
        this.visible = false;
    };

    Window_DTFieldHud.prototype.standardPadding = function () {
        return 0;
    };

    Window_DTFieldHud.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        if (this._tick-- <= 0) {
            this._tick = REFRESH_FRAMES;
            this.dtSync();
        }
        this.visible = this._cards.length > 0 && !this.dtCovered();
        if (this._enter < 12) {
            this._enter++;
            this.contentsOpacity = 255 * this._enter / 12;
        }
    };

    // Lista de habilidades ou de itens aberta: o painel apareceria pelas
    // frestas e pelo fundo translucido dela.
    Window_DTFieldHud.prototype.dtCovered = function () {
        var scene = SceneManager._scene;
        if (!scene) return false;
        return [scene._skillWindow, scene._itemWindow].some(function (win) {
            return !!win && win.visible && win.openness > 0;
        });
    };

    Window_DTFieldHud.prototype.dtSync = function () {
        var battle = $gameSystem.isSRPGMode();
        var cards = [];
        PANELS.forEach(function (panel) {
            if (panel.battleOnly && !battle) return;
            if (!evaluate(panel.show, false)) return;
            cards.push({
                tag: evaluate(panel.tag, true),
                text: evaluate(panel.text, true),
                value: evaluate(panel.value, true),
                valueLabel: evaluate(panel.valueLabel, true),
                icon: panel.icon,
                color: panel.color
            });
        });
        var signature = JSON.stringify(cards);
        if (signature === this._signature) return;
        var wasEmpty = this._cards.length === 0;
        this._signature = signature;
        this._cards = cards;
        if (cards.length === 0) return;
        this.dtLayout();
        if (wasEmpty) {
            this._enter = 0;
            this.contentsOpacity = 0;
        }
    };

    // Sem texto: cartao baixo, com o numero num selo na linha do titulo.
    Window_DTFieldHud.prototype.dtCardHeight = function (card) {
        var textW = HUD_W - PAD * 2 - (card.value ? VALUE_W + 8 : 0);
        card.lines = wrapLines(card.text, 14, textW);
        if (card.lines.length === 0) return PAD + TAG_H + PAD - 6;
        var body = Math.max(card.lines.length * LINE_H, card.value ? 34 : 0);
        return PAD + TAG_H + body + PAD - 4;
    };

    Window_DTFieldHud.prototype.dtLayout = function () {
        var total = 0;
        this._cards.forEach(function (card, i) {
            card.h = this.dtCardHeight(card);
            total += card.h + (i > 0 ? GAP : 0);
        }, this);
        this.move(HUD_X, HUD_Y, HUD_W, Math.max(1, total));
        this.createContents();
        this.refresh();
    };

    Window_DTFieldHud.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        var y = 0;
        this._cards.forEach(function (card) {
            this.dtDrawCard(card, y);
            y += card.h + GAP;
        }, this);
        this.resetFontSettings();
    };

    Window_DTFieldHud.prototype.dtDrawCard = function (card, top) {
        var c = this.contents;
        var w = c.width;
        var theme = COLORS[card.color] || COLORS.ciano;
        UI.fillRoundRect(c, 1, top + 1, w - 2, card.h - 2, 12, PANEL_BG, theme.soft, 2);
        UI.drawCorners(c, 5, top + 5, w - 10, card.h - 10, 10, theme.main);
        var tagX = PAD + 14;
        if (card.icon > 0) {
            UI.drawIconScaled(c, card.icon, PAD - 2, top + PAD, ICON);
            tagX = PAD + ICON + 4;
        } else {
            var ctx = c._context;
            ctx.save();
            ctx.fillStyle = theme.main;
            ctx.beginPath();
            ctx.arc(PAD + 4, top + PAD + 9, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            c._setDirty();
        }
        c.fontSize = 13;
        c.textColor = theme.main;
        c.drawText(card.tag, tagX, top + PAD - 2, w - PAD - tagX, 22);
        if (card.lines.length === 0) {
            if (card.value) {
                UI.drawPill(c, card.value, w - PAD, top + PAD - 2, 22, theme.pill, theme.main, '#ffffff', 15, true);
            }
            return;
        }
        var y = top + PAD + TAG_H;
        var textW = w - PAD * 2 - (card.value ? VALUE_W + 8 : 0);
        c.fontSize = 14;
        c.textColor = '#e6eef7';
        card.lines.forEach(function (line, i) {
            c.drawText(line, PAD, y + i * LINE_H, textW, LINE_H);
        });
        if (card.value) {
            var vx = w - PAD - VALUE_W;
            var vh = Math.max(34, card.lines.length * LINE_H);
            UI.fillRoundRect(c, vx, y, VALUE_W, vh, 8, theme.tint, theme.soft, 1.5);
            if (card.valueLabel) {
                c.fontSize = 10;
                c.textColor = UI.MUTED;
                c.drawText(card.valueLabel, vx, y + 1, VALUE_W, 14, 'center');
            }
            c.fontSize = 22;
            c.textColor = '#ffffff';
            c.drawText(card.value, vx, y + (card.valueLabel ? 12 : 4), VALUE_W, vh - (card.valueLabel ? 14 : 8), 'center');
        }
    };

    Window_DTFieldHud.PANELS = PANELS;
    window.Window_DTFieldHud = Window_DTFieldHud;

    var _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function () {
        _Scene_Map_createAllWindows.call(this);
        this._dtFieldHud = new Window_DTFieldHud();
        // Fora da camada de janelas, logo abaixo dela: fica sobre o mapa e as
        // imagens, mas atras de toda janela (habilidades, itens, comandos,
        // mensagens) e dos fundos/cabecalhos que outros plugins poem entre o
        // mapa e a camada de janelas.
        var layer = this._windowLayer;
        var index = layer ? this.children.indexOf(layer) : -1;
        if (index >= 0) {
            this.addChildAt(this._dtFieldHud, index);
        } else {
            this.addWindow(this._dtFieldHud);
        }
    };

    //=========================================================================
    // SRD_HUDMaker — oculta as pecas substituidas (pela condicao exata). As
    // classes ficam na IIFE do HUDMaker; o acesso e por HUDManager.types.
    //=========================================================================

    var hudTypes = typeof HUDManager !== 'undefined' && HUDManager.types ? HUDManager.types : null;
    if (hudTypes && _hiddenConditions.length > 0) {
        Object.keys(hudTypes).forEach(function (name) {
            var type = hudTypes[name];
            if (!type || !type.class || !type.class.prototype.updateActivity) return;
            var proto = type.class.prototype;
            var _updateActivity = proto.updateActivity;
            proto.updateActivity = function () {
                _updateActivity.call(this);
                var condition = normalize(this._condition);
                if (this._dtFieldCondition !== condition) {
                    this._dtFieldCondition = condition;
                    this._dtFieldHidden = _hiddenConditions.indexOf(condition) >= 0;
                }
                if (this._dtFieldHidden) {
                    this._isActive = false;
                    this.visible = !!($gameTemp && $gameTemp.isManipulatingHud);
                }
            };
        });
    }

    //=========================================================================
    // Imagens substituidas (ex.: 11RGinfo do SRPG_RG_Effects). A imagem
    // continua sendo mostrada/apagada pelo plugin dela; so nao e desenhada.
    //=========================================================================

    if (Object.keys(_hiddenPictures).length > 0) {
        var _Sprite_Picture_updateBitmap = Sprite_Picture.prototype.updateBitmap;
        Sprite_Picture.prototype.updateBitmap = function () {
            _Sprite_Picture_updateBitmap.call(this);
            var picture = this.picture();
            if (picture && _hiddenPictures[picture.name()]) this.visible = false;
        };
    }
})();
