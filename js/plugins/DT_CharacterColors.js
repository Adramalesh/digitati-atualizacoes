//=============================================================================
// DT_CharacterColors.js
//=============================================================================
/*:
 * @plugindesc v1.0 Cor propria de cada humano e dos parceiros dele no Visual
 * DigiTati (janelas, HUDs e cartoes ligados ao personagem).
 * @author Walter
 *
 * @param Groups
 * @text Grupos
 * @type struct<DTColorGroup>[]
 * @desc Um grupo por humano: cor, humanos e parceiros.
 * @default ["{\"Name\":\"Senji\",\"Color\":\"#ffa95c\",\"Humans\":\"[\\\"1\\\"]\",\"Partners\":\"[]\",\"Bond Pairs\":\"true\"}","{\"Name\":\"Shimazu\",\"Color\":\"#b38aff\",\"Humans\":\"[\\\"3\\\",\\\"46\\\"]\",\"Partners\":\"[]\",\"Bond Pairs\":\"true\"}","{\"Name\":\"Licht\",\"Color\":\"#e6edf6\",\"Humans\":\"[\\\"8\\\"]\",\"Partners\":\"[]\",\"Bond Pairs\":\"true\"}","{\"Name\":\"Nimo\",\"Color\":\"#ff6482\",\"Humans\":\"[\\\"10\\\",\\\"44\\\",\\\"45\\\"]\",\"Partners\":\"[]\",\"Bond Pairs\":\"true\"}","{\"Name\":\"Kawashima\",\"Color\":\"#6e9bff\",\"Humans\":\"[]\",\"Partners\":\"[]\",\"Bond Pairs\":\"true\"}"]
 *
 * @help
 * ============================================================================
 * Cores dos personagens
 * ============================================================================
 *
 * O ciano (#4fd8ff) continua sendo a cor do D-Terminal. O que e de um
 * personagem usa a cor do grupo dele:
 *
 *   - Habilidades, Equipamentos e Estado: a tela inteira.
 *   - Mapa de batalha: barra da unidade, passivas, menu de acoes, lista de
 *     habilidades e de itens (cabecalho e detalhes), Lutar/Cancelar,
 *     paineis da previsao de combate (aliado), barra e numero de HP sobre a
 *     unidade e cartao de maestria.
 *   - Cartoes de personagem: menu principal, grupo e aliados do menu,
 *     Agentes (cartao, ficha e opcoes), preparo da batalha (faixa,
 *     Trocar Posicao/Remover e "EM CAMPO") e cartoes de EXP.
 *   - Digievolucao (DT_Digivolve) sem cor no comando.
 *
 * HP e MP mantem as cores de sempre (ciano e roxo); dourado (subida de
 * nivel, maestria maxima), vermelho dos oponentes e os selos KO/AGIU tambem.
 *
 * Grupos: humanos + parceiros. Com "Pares do vinculo", entram tambem os
 * Digimons dos pares do SRPG_BondSystem cujo humano esta no grupo (ex.:
 * Senji = Koemon, Hanumon, Grappu Leomon, Thunderballmon, Metal Mamemon).
 * Ator fora de todos os grupos = ciano.
 *
 * Use cores claras, no brilho do ciano padrao, para manter o mesmo tom do
 * HUD. Requer DT_DTerminal (tema de cor do DTUI).
 *
 * Teste pelo console (F8):
 *   DTUI.themeFor($gameActors.actor(2)).color
 */
/*~struct~DTColorGroup:
 * @param Name
 * @text Nome
 * @desc So para organizar.
 *
 * @param Color
 * @text Cor
 * @desc Cor em hexadecimal (#rrggbb).
 * @default #4fd8ff
 *
 * @param Humans
 * @text Humanos
 * @type actor[]
 * @default []
 *
 * @param Partners
 * @text Parceiros
 * @type actor[]
 * @desc Digimons do grupo alem dos pares do SRPG_BondSystem.
 * @default []
 *
 * @param Bond Pairs
 * @text Pares do vinculo
 * @type boolean
 * @on Incluir
 * @off Ignorar
 * @desc Inclui os Digimons dos pares do SRPG_BondSystem cujo humano esta
 * neste grupo.
 * @default true
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.makeTheme) {
        console.error('DT_CharacterColors: DT_DTerminal (com tema de cor) precisa estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_CharacterColors');

    function parseJson(text, fallback) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    function idList(text) {
        var list = parseJson(text || '[]', []);
        return (Array.isArray(list) ? list : []).map(Number).filter(function (id) {
            return id > 0;
        });
    }

    var _groups = (parseJson(params['Groups'] || '[]', []) || []).map(function (raw) {
        var g = parseJson(raw, null);
        if (!g) return null;
        var color = String(g.Color || '').trim();
        if (!/^#[0-9a-f]{6}$/i.test(color)) {
            console.warn('DT_CharacterColors: cor invalida no grupo', g.Name, color);
            return null;
        }
        var name = String(g.Name || '').trim();
        return {
            name: name,
            theme: UI.makeTheme(color, { key: name.toLowerCase(), name: name }),
            humans: idList(g.Humans),
            partners: idList(g.Partners),
            bond: String(g['Bond Pairs'] === undefined ? 'true' : g['Bond Pairs']) === 'true'
        };
    }).filter(Boolean);

    // Pares do SRPG_BondSystem: { tamerId, digimonIds }.
    function bondPairs() {
        var raw = PluginManager.parameters('SRPG_BondSystem')['Bond Pairs'];
        return (parseJson(raw || '[]', []) || []).map(function (text) {
            var pair = parseJson(text, {}) || {};
            return { tamerId: Number(pair.tamerId) || 0, digimonIds: idList(pair.digimonIds) };
        });
    }

    // actorId -> tema. Humanos e parceiros listados primeiro; os pares do
    // vinculo so completam.
    var _map = null;

    function actorMap() {
        if (_map) return _map;
        _map = {};
        _groups.forEach(function (g) {
            g.humans.concat(g.partners).forEach(function (id) {
                _map[id] = g.theme;
            });
        });
        var pairs = bondPairs();
        _groups.forEach(function (g) {
            if (!g.bond) return;
            pairs.forEach(function (pair) {
                if (g.humans.indexOf(pair.tamerId) < 0) return;
                pair.digimonIds.forEach(function (id) {
                    if (!_map[id]) _map[id] = g.theme;
                });
            });
        });
        return _map;
    }

    function actorIdOf(subject) {
        if (!subject) return 0;
        if (typeof subject === 'number') return subject;
        if (typeof Game_Enemy !== 'undefined' && subject instanceof Game_Enemy) return 0;
        if (typeof subject.actorId === 'function') return subject.actorId();
        return 0;
    }

    // Tema do grupo do personagem; null sem grupo.
    function characterTheme(subject) {
        var id = actorIdOf(subject);
        return id ? actorMap()[id] || null : null;
    }

    UI.characterTheme = characterTheme;
    UI.themeFor = function (subject) {
        return characterTheme(subject) || UI.baseTheme;
    };

    // Telas de um personagem so: tudo o que for desenhado nelas usa a cor
    // dele (ver currentTheme no DT_DTerminal).
    UI.sceneThemeResolver = function () {
        var scene = SceneManager._scene;
        if (!scene || !scene.dtColorSubject) return null;
        return characterTheme(scene.dtColorSubject());
    };

    function sceneActor() {
        return this._actor || null;
    }

    [window.Scene_Skill, window.Scene_Equip, window.Scene_Status].forEach(function (SceneClass) {
        if (SceneClass && !SceneClass.prototype.dtColorSubject) SceneClass.prototype.dtColorSubject = sceneActor;
    });

    window.DTCharacterColors = {
        groups: function () {
            return _groups.map(function (g) {
                return { name: g.name, color: g.theme.color, humans: g.humans.slice(), partners: g.partners.slice() };
            });
        },
        actorIds: function (groupName) {
            var map = actorMap();
            var key = String(groupName || '').toLowerCase();
            return Object.keys(map).filter(function (id) {
                return map[id].key === key;
            }).map(Number);
        }
    };
})();
