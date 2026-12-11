//=============================================================================
// DT_SkillInfo.js
//=============================================================================
/*:
 * @plugindesc v1.0 Detalhes da habilidade no Visual DigiTati: bonus de
 * maestria automaticos, grade do alcance e duracao dos efeitos.
 * @author Walter
 *
 * @param Hide Range Text
 * @text Esconder alcance escrito
 * @type boolean
 * @on Esconder
 * @off Manter
 * @desc Tira da descricao o trecho "\i[102]: 3 em linha reta." quando a
 * grade do alcance aparece ao lado.
 * @default true
 *
 * @param Hide Turns Text
 * @text Esconder turnos escritos
 * @type boolean
 * @on Esconder
 * @off Manter
 * @desc Tira da descricao o trecho "\i[220]: 3 turnos." quando a linha de
 * efeitos mostra a duracao.
 * @default true
 *
 * @param Range Icon
 * @text Icone do alcance
 * @type number
 * @desc Icone usado nas descricoes antes do alcance (\i[102]).
 * @default 102
 *
 * @param Turns Icon
 * @text Icone dos turnos
 * @type number
 * @desc Icone usado nas descricoes antes da duracao (\i[220]).
 * @default 220
 *
 * @param Effects Page Seconds
 * @text Troca dos efeitos (segundos)
 * @type number
 * @decimals 1
 * @min 1
 * @desc Quando os estados nao cabem na linha EFEITOS, a linha mostra uma
 * parte de cada vez e troca a cada tantos segundos.
 * @default 3
 *
 * @help
 * ============================================================================
 * Detalhes da habilidade
 * ============================================================================
 *
 * Muda a janela de detalhes das habilidades do DT_ActorMenus (menu e mapa de
 * batalha):
 *
 *   - Grade do alcance ao lado da descricao (mesmo desenho do "Como fica" do
 *     Criador do Banco de Dados), com o alcance de verdade do personagem.
 *   - Linha EFEITOS com os estados que a habilidade aplica ou remove: chance
 *     e duracao ja contando a maestria e os vinculos do personagem.
 *   - Embaixo da barra de MAESTRIA, o que cada bonus vale agora e no proximo
 *     nivel (ex.: Dano +20% > +40%).
 *
 * ----------------------------------------------------------------------------
 * Bonus de maestria (nota da habilidade)
 * ----------------------------------------------------------------------------
 *
 *   <DT Mastery>
 *   Dano: +5%
 *   Custo MP: -5%
 *   Acerto: +5%
 *   Alcance: +1
 *   Chance 3: +5%
 *   Turnos 95: +1
 *   Estado 95: 95, 96, 97
 *   Valor roubo: 15, 20, 25, 30% | Roubo de vida
 *   Texto: Puxa o alvo para mais perto.
 *   </DT Mastery>
 *
 * Cada linha e "Tipo: valores | texto". O texto depois de "|" e opcional e
 * troca o nome mostrado; "{v}" no texto vira o valor do nivel.
 *
 * Valores:
 *   +5        5 por nivel (nivel 0 = 0, nivel 3 = 15)
 *   15 +5     comeca em 15 e soma 5 por nivel
 *   0, 3, 6   um valor para cada nivel (falta nivel = ultimo da lista)
 *   %         em Dano e Custo, porcentagem; sem % e valor fixo
 *
 * Tipos (o plugin aplica sozinho, para cada personagem):
 *   Dano          dano/cura final. Troca a formula do YEP para a habilidade
 *                 (inclusive o padrao de +20% por nivel do plugins.js).
 *   Custo MP/HP/TP  custo da habilidade.
 *   Acerto        pontos de porcentagem na taxa de acerto.
 *   Alcance       casas a mais no alcance (nao vale em alcance -1, o da
 *                 arma).
 *   Chance N      pontos de porcentagem na chance do efeito "Adicionar
 *                 estado N" da habilidade.
 *   Turnos N      turnos a mais quando a habilidade aplica o estado N (por
 *                 efeito ou por codigo, ex.: user.addState(N) no
 *                 <Custom Execution>).
 *   Estado N      troca o estado N por outro conforme o nivel (lista de IDs).
 *
 * Tipos so de informacao:
 *   Valor nome    numero por nivel para codigo/formula ler:
 *                   a.masteryValue(item, 'nome')
 *                 Ex.: <Custom HP Life Steal Rate>
 *                      rate = user.masteryValue(item, 'roubo') / 100;
 *   Texto         linha de texto livre.
 *
 * Com o bloco, a linha "Bonus de Nivel: ..." da descricao some sozinha.
 * Sem o bloco, a lista mostra o que o YEP_SkillMasteryLevels ja muda (dano e
 * custos).
 *
 * ----------------------------------------------------------------------------
 * Estados mostrados
 * ----------------------------------------------------------------------------
 *
 * Por padrao: efeitos "Adicionar/Remover estado" da habilidade, estados de
 * "addState(N)" na nota/formula e as trocas do "Estado N". Para escolher:
 *   <DT States: 95, 98>     so esses
 *   <DT States: none>       nenhum
 * A tag so muda o que a janela mostra; a habilidade continua igual. Quando o
 * codigo da um estado diferente por nivel, escolher qualquer um deles mostra
 * o do nivel atual. Se nao couberem na linha, a linha troca de parte a cada
 * poucos segundos (parametro "Troca dos efeitos").
 *
 * Deve ficar abaixo do YEP_SkillMasteryLevels, SRPG_RangeControl,
 * SRPG_AoEAnimation, DT_ActorMenus e DT_SkillMasteryUp (no fim da lista).
 * O Criador do Banco de Dados le o trecho "DTSI CORE" deste arquivo: mudar
 * as regras aqui muda as do Criador junto.
 */

(function () {
    'use strict';

    // ===== DTSI CORE BEGIN =====
    // Regras puras (sem objetos do jogo): o Criador do Banco de Dados roda
    // este trecho como esta.
    var Core = (function () {
        var BLOCK_RE = /<DT Mastery>([\s\S]*?)<\/DT Mastery>/i;
        var STATES_RE = /<DT States:\s*([^>]*)>/i;

        // type: chave interna; arg: 'state' | 'name' | null
        var TYPES = [
            { id: 'damage', name: 'Dano', keys: ['dano', 'damage', 'cura', 'heal'], arg: null, auto: true, sign: true },
            { id: 'mpCost', name: 'Custo MP', keys: ['customp', 'mpcost'], arg: null, auto: true, sign: true },
            { id: 'hpCost', name: 'Custo HP', keys: ['custohp', 'hpcost'], arg: null, auto: true, sign: true },
            { id: 'tpCost', name: 'Custo TP', keys: ['custotp', 'tpcost'], arg: null, auto: true, sign: true },
            { id: 'hit', name: 'Acerto', keys: ['acerto', 'hit', 'precisao'], arg: null, auto: true, sign: true, percent: true },
            { id: 'range', name: 'Alcance', keys: ['alcance', 'range'], arg: null, auto: true, sign: true },
            { id: 'chance', name: 'Chance', keys: ['chance'], arg: 'state', auto: true, sign: true, percent: true },
            { id: 'turns', name: 'Turnos', keys: ['turnos', 'duracao', 'turns'], arg: 'state', auto: true, sign: true },
            { id: 'state', name: 'Estado', keys: ['estado', 'state'], arg: 'state', auto: true, ids: true },
            { id: 'value', name: 'Valor', keys: ['valor', 'value'], arg: 'name', auto: false },
            { id: 'text', name: 'Texto', keys: ['texto', 'text'], arg: null, auto: false, noValues: true }
        ];

        function typeById(id) {
            for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i];
            return null;
        }

        function plainKey(text) {
            var s = String(text || '').toLowerCase();
            if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
            return s.replace(/[^a-z0-9]/g, '');
        }

        function typeByKey(key) {
            for (var i = 0; i < TYPES.length; i++) if (TYPES[i].keys.indexOf(key) >= 0) return TYPES[i];
            return null;
        }

        function round2(n) {
            return Math.round(n * 100) / 100;
        }

        // "+5" | "15 +5" | "0, 3, 6" (com ou sem %; "por nivel" e ignorado)
        function parseValues(text, ids) {
            var raw = String(text || '');
            var s = raw.replace(/\b(por|per)\s+n[ií]vel\b|\bper\s+level\b|\/\s*n[ií]vel/gi, '').trim();
            var percent = /%/.test(s);
            s = s.replace(/%/g, '').trim();
            if (!s) return { error: 'sem valor' };
            if (ids || s.indexOf(',') >= 0) {
                var parts = s.split(',').map(function (p) { return p.trim(); });
                var list = [];
                for (var i = 0; i < parts.length; i++) {
                    if (!/^[+-]?\d+(\.\d+)?$/.test(parts[i])) return { error: '"' + parts[i] + '" não é número' };
                    list.push(Number(parts[i]));
                }
                return { mode: 'list', list: list, percent: percent, signed: /^\s*[+-]/.test(parts[0]) };
            }
            var m = /^([+-]?\d+(?:\.\d+)?)(?:\s*([+-])\s*(\d+(?:\.\d+)?))?$/.exec(s);
            if (!m) return { error: '"' + raw.trim() + '" não é um valor (ex.: +5, 15 +5, 0, 3, 6)' };
            if (m[2]) {
                return { mode: 'step', base: Number(m[1]), step: Number(m[2] + m[3]), percent: percent, signed: /^[+-]/.test(m[1]) };
            }
            return { mode: 'step', base: 0, step: Number(m[1]), percent: percent, signed: true };
        }

        function parseLine(line, index) {
            var text = String(line || '').trim();
            if (!text || /^(\/\/|#)/.test(text)) return null;
            var colon = text.indexOf(':');
            if (colon < 0) return { line: index, raw: text, error: 'falta ":" (ex.: Dano: +5%)' };
            var head = text.slice(0, colon).trim();
            var rest = text.slice(colon + 1);
            var type = typeByKey(plainKey(head));
            var arg = '';
            if (!type) {
                var m = /^(.*\S)\s+(\S+)$/.exec(head);
                if (m) {
                    type = typeByKey(plainKey(m[1]));
                    arg = m[2];
                }
            }
            if (!type) return { line: index, raw: text, error: 'tipo "' + head + '" não existe' };
            var row = { line: index, raw: text, type: type.id, arg: arg, target: 0, name: '', valuesText: '', label: '' };
            if (type.arg === 'state') {
                if (!/^\d+$/.test(arg)) {
                    row.error = type.name + ' precisa do ID do estado (ex.: ' + type.name + ' 3: ...)';
                    return row;
                }
                row.target = Number(arg);
            } else if (type.arg === 'name') {
                if (!arg) {
                    row.error = 'Valor precisa de um nome (ex.: Valor roubo: 15, 20)';
                    return row;
                }
                row.name = plainKey(arg);
            } else if (arg) {
                row.error = type.name + ' não leva "' + arg + '"';
                return row;
            }
            if (type.noValues) {
                row.label = rest.trim();
                if (!row.label) row.error = 'texto vazio';
                return row;
            }
            var bar = rest.indexOf('|');
            row.valuesText = (bar >= 0 ? rest.slice(0, bar) : rest).trim();
            row.label = bar >= 0 ? rest.slice(bar + 1).trim() : '';
            var values = parseValues(row.valuesText, !!type.ids);
            if (values.error) {
                row.error = values.error;
                return row;
            }
            row.values = values;
            return row;
        }

        // { has, rows, errors }; rows com erro ficam em errors.
        function parseBlock(note) {
            var m = BLOCK_RE.exec(String(note || ''));
            if (!m) return { has: false, rows: [], errors: [] };
            var rows = [];
            var errors = [];
            m[1].split(/\r?\n/).forEach(function (line, i) {
                var row = parseLine(line, i);
                if (!row) return;
                if (row.error) errors.push(row); else rows.push(row);
            });
            return { has: true, rows: rows, errors: errors };
        }

        function valueAt(row, level) {
            var v = row.values;
            if (!v) return 0;
            level = Math.max(0, Math.floor(Number(level) || 0));
            if (v.mode === 'list') return v.list.length ? v.list[Math.min(level, v.list.length - 1)] : 0;
            return round2(v.base + v.step * level);
        }

        function numberText(n) {
            n = round2(Number(n) || 0);
            var s = n % 1 === 0 ? String(n) : String(Math.round(n * 10) / 10).replace('.', ',');
            return s;
        }

        // Valor do nivel como texto (sem o nome).
        function valueText(row, value) {
            var type = typeById(row.type);
            if (type && type.ids) return String(value);
            var percent = (type && type.percent) || (row.values && row.values.percent);
            var signed = type && type.sign ? true : !!(row.values && row.values.signed);
            var s = numberText(value);
            if (signed && value > 0) s = '+' + s;
            if (signed && value < 0) s = s.replace('-', '−');
            return s + (percent ? '%' : '');
        }

        function rowLabel(row, stateName) {
            if (row.label) return row.label;
            var type = typeById(row.type);
            if (row.type === 'chance') return 'Chance: ' + (stateName || 'estado ' + row.target);
            if (row.type === 'turns') return 'Duração: ' + (stateName || 'estado ' + row.target);
            if (row.type === 'state') return 'Estado';
            if (row.type === 'value') return row.name.charAt(0).toUpperCase() + row.name.slice(1);
            return type ? type.name : row.type;
        }

        function rowText(row) {
            var type = typeById(row.type);
            var head = type.name + (row.arg ? ' ' + row.arg : '');
            if (type.noValues) return head + ': ' + row.label;
            return head + ': ' + row.valuesText + (row.label ? ' | ' + row.label : '');
        }

        function blockText(rows) {
            return rows.map(function (r) { return typeof r === 'string' ? r : rowText(r); }).join('\n');
        }

        // <DT States: ...>: null (sem tag) | 'none' | [ids]
        function parseStatesTag(note) {
            var m = STATES_RE.exec(String(note || ''));
            if (!m) return null;
            if (/^\s*(none|nenhum)\s*$/i.test(m[1])) return 'none';
            return m[1].split(',').map(function (s) { return Number(s.trim()); }).filter(function (n) { return n > 0; });
        }

        // addState(N) escrito em codigo (nota/formula).
        function codeStates(text) {
            var out = [];
            var re = /addState\(\s*(\d+)\s*\)/g;
            var m;
            while ((m = re.exec(String(text || '')))) {
                var id = Number(m[1]);
                if (id > 0 && out.indexOf(id) < 0) out.push(id);
            }
            return out;
        }

        // Descricao sem o que a janela ja mostra em grafico.
        function cleanDescription(text, opts) {
            var s = String(text || '');
            opts = opts || {};
            if (opts.bonus) {
                s = s.replace(/(\\c\[\d+\]\s*)?B[ôo]nus\s+(de|por)\s+N[íi]vel\s*:[\s\S]*$/i, '');
            }
            if (opts.rangeIcon) {
                s = s.replace(new RegExp('\\\\i\\[' + opts.rangeIcon + '\\]\\s*:?\\s*[^.<\\n\\\\]*\\.?', 'gi'), '');
            }
            if (opts.turnsIcon) {
                s = s.replace(new RegExp('\\\\i\\[' + opts.turnsIcon + '\\]\\s*:?\\s*\\d+(\\s*[-/]\\s*\\d+)?\\s*turnos?\\.?', 'gi'), '');
            }
            s = s.replace(/[ \t]+(<br>|\n)/gi, '$1').replace(/(<br>|\n)[ \t]+/gi, '$1');
            s = s.replace(/(?:<br>|\n)(?:\s*(?:<br>|\n))+/gi, function (m) { return /<br>/i.test(m) ? '<br>' : '\n'; });
            s = s.replace(/(?:\s*(?:<br>|\n)\s*)+$/gi, '').replace(/^(?:\s*(?:<br>|\n)\s*)+/gi, '');
            return s.replace(/[ \t]{2,}/g, ' ').trim();
        }

        //---------------------------------------------------------------------
        // Formatos de alcance e area (SRPG_core, SRPG_SpecialRangeEx e
        // SRPG_AoE). Formatos de outros plugins: inAreaFn do jogo.
        //---------------------------------------------------------------------
        function inSpecial(special, x, y, range, dir) {
            var ax = Math.abs(x);
            var ay = Math.abs(y);
            switch (special) {
            case 'king': return ax <= range / 2 && ay <= range / 2;
            case 'queen': return x === 0 || y === 0 || ax === ay;
            case 'rook':
            case 'luke':
            case 'forward': return x === 0 || y === 0;
            case 'bishop': return ax === ay;
            case 'knight': return !(x === 0 || y === 0 || ax === ay);
            case 'knightL': return (ax === 2 && ay === 1) || (ax === 1 && ay === 2);
            case 'checker': return (x + y) % 2 === 0;
            case 'cone':
                if (dir === 6) return x > 0 && ay <= x;
                if (dir === 4) return x < 0 && ay <= -x;
                if (dir === 2) return y > 0 && ax <= y;
                return y < 0 && ax <= -y;
            case 'fronthalf':
                if (dir === 6) return x >= 0;
                if (dir === 4) return x <= 0;
                if (dir === 2) return y >= 0;
                return y <= 0;
            default: return true;
            }
        }

        function inArea(x, y, size, minSize, shape, dir) {
            var fx = [0, -1, 0, 1, -1, 0, 1, -1, 0, 1][dir];
            var fy = [0, 1, 1, 1, 0, 0, 0, -1, -1, -1][dir];
            var ry = x * fx + y * fy;
            var rx = x * fy - y * fx;
            shape = shape || 'circle';
            if (x > size || x < -size || y > size || y < -size) return false;
            var ax = Math.abs(x);
            var ay = Math.abs(y);
            switch (shape) {
            case 'line': return rx === 0 && ry <= size && ry >= minSize;
            case 'cone': return ry <= size && ry >= minSize && Math.abs(rx) <= Math.abs(ry);
            case 'split': return ry <= size && ry >= minSize && Math.abs(rx) === Math.abs(ry);
            case 'arc': return ry >= -size && ry <= -minSize && Math.abs(rx) === Math.abs(ry);
            case 'side': return ry === 0 && Math.abs(rx) <= size && Math.abs(rx) >= minSize;
            case 'tee': return ry >= 0 && (x === 0 || y === 0) && !(ax < minSize && ay < minSize);
            case 'plus': return (x === 0 || y === 0) && !(ax < minSize && ay < minSize);
            case 'cross': return ax === ay && ax >= minSize;
            case 'star': return (ax === ay || x === 0 || y === 0) && !(ax < minSize && ay < minSize);
            case 'checker': return (x + y) % 2 === 0 && !(ax < minSize && ay < minSize);
            case 'square': return !(ax < minSize && ay < minSize);
            case 'circle': return ax + ay <= size && ax + ay >= minSize;
            default: return null;
            }
        }

        var ALL_AREAS = ['allopponent', 'allfriend', 'allenemy', 'allactor'];

        function dirBetween(x, y, fallback) {
            if (Math.abs(x) > Math.abs(y)) return x > 0 ? 6 : 4;
            if (y !== 0) return y > 0 ? 2 : 8;
            return fallback;
        }

        // spec: { range, minRange, special, areaType, area, areaMin, self,
        // dir }. Devolve { R, cells: { "x,y": { u, r, hole, a, t } }, all }.
        function rangeCells(spec, inAreaFn) {
            var range = Math.max(0, Number(spec.range) || 0);
            var minRange = Math.max(0, Number(spec.minRange) || 0);
            var area = Math.max(0, Number(spec.area) || 0);
            var areaMin = Math.max(0, Number(spec.areaMin) || 0);
            var dir = spec.dir || 2;
            var areaType = String(spec.areaType || '');
            var all = ALL_AREAS.indexOf(areaType.toLowerCase()) >= 0 && area > 0;
            var R = Math.max(2, Math.min(9, (spec.self ? 0 : range) + (area > 0 && !all ? area : 0) + 1));
            var cells = {};
            function cell(x, y) {
                var key = x + ',' + y;
                if (!cells[key]) cells[key] = {};
                return cells[key];
            }
            cell(0, 0).u = true;
            var forward = { 2: [0, 1], 8: [0, -1], 4: [-1, 0], 6: [1, 0] }[dir] || [0, 1];
            var inRange = {};
            var first = null;
            for (var y = -R; y <= R; y++) {
                for (var x = -R; x <= R; x++) {
                    var d = Math.abs(x) + Math.abs(y);
                    var ok = spec.self ? d === 0 : d <= range && d >= minRange && inSpecial(spec.special || '', x, y, range, dir);
                    if (ok) {
                        inRange[x + ',' + y] = true;
                        if (!spec.self) cell(x, y).r = true;
                        if (!first) first = [x, y];
                    } else if (!spec.self && d > 0 && d < minRange) {
                        cell(x, y).hole = true;
                    }
                }
            }
            var target = null;
            for (var k = range; k >= 0 && !target; k--) {
                if (inRange[forward[0] * k + ',' + forward[1] * k]) target = [forward[0] * k, forward[1] * k];
            }
            if (!target) target = first || [0, 0];
            if (area > 0 && !all) {
                var areaDir = dirBetween(target[0], target[1], dir);
                for (var ay = -area; ay <= area; ay++) {
                    for (var ax = -area; ax <= area; ax++) {
                        var inside = inArea(ax, ay, area, areaMin, areaType, areaDir);
                        if (inside === null && inAreaFn) inside = inAreaFn(ax, ay, area, areaMin, areaType, areaDir);
                        if (inside) cell(target[0] + ax, target[1] + ay).a = true;
                    }
                }
                if (!spec.self) cell(target[0], target[1]).t = true;
            }
            return { R: R, cells: cells, all: all };
        }

        //---------------------------------------------------------------------
        // O que o codigo da habilidade da em cada nivel de maestria. O codigo
        // (formula de dano e tags de codigo do YEP) roda de mentira: quem usa
        // e o alvo so anotam addState/removeState/addStateCounter, e todo o
        // resto ($game*, v[], managers) vira um objeto vazio que vale 0.
        //---------------------------------------------------------------------
        // Na ordem em que o jogo roda; null = a formula de dano.
        var CODE_TAGS = ['Custom Execution', 'Before Eval', 'Pre-Damage Eval', null, 'Post-Damage Eval', 'After Eval'];
        var CODE_GLOBALS = ['SceneManager', 'BattleManager', 'AudioManager', 'SoundManager', 'ImageManager', 'DataManager',
            'ConfigManager', 'PluginManager', 'Graphics', 'Input', 'TouchInput', 'window', 'document', 'console', 'alert',
            'setTimeout', 'setInterval', 'require', 'process', 'Function'];

        function codeSources(note, formula) {
            var list = [];
            CODE_TAGS.forEach(function (tag) {
                if (tag === null) {
                    if (formula) list.push(String(formula));
                    return;
                }
                var re = new RegExp('<' + tag + '>([\\s\\S]*?)<\\/' + tag + '>', 'gi');
                var m;
                while ((m = re.exec(String(note || '')))) list.push(m[1]);
            });
            return list;
        }

        function makeStub() {
            var stub = new Proxy(function () {}, {
                get: function (t, p) {
                    if (p === Symbol.toPrimitive) return function () { return 0; };
                    if (p === 'then') return undefined;
                    return stub;
                },
                set: function () { return true; },
                apply: function () { return stub; },
                construct: function () { return stub; }
            });
            return stub;
        }

        // Uma rodada em um nivel: { states: [ids], counters: { id: n } }.
        function runCode(sources, skillId, level, random) {
            var states = [];
            var counters = {};
            var stub = makeStub();
            var calls = {
                skillMasteryLevel: function (s) {
                    var id = s && (typeof s === 'object' || typeof s === 'function') ? Number(s.id) : Number(s);
                    return id === skillId ? level : 0;
                },
                addState: function (id) {
                    id = Number(id);
                    if (id > 0 && states.indexOf(id) < 0) states.push(id);
                },
                removeState: function (id) {
                    var i = states.indexOf(Number(id));
                    if (i >= 0) states.splice(i, 1);
                },
                isStateAffected: function (id) {
                    return states.indexOf(Number(id)) >= 0;
                },
                addStateCounter: function (id, n) {
                    id = Number(id);
                    if (id > 0) counters[id] = (counters[id] || 0) + (Number(n) || 0);
                }
            };
            var battler = new Proxy(function () {}, {
                get: function (t, p) {
                    return Object.prototype.hasOwnProperty.call(calls, p) ? calls[p] : stub[p];
                },
                set: function () { return true; },
                apply: function () { return stub; }
            });
            var item = new Proxy({}, {
                get: function (t, p) {
                    return p === 'id' ? skillId : stub[p];
                },
                set: function () { return true; }
            });
            var math = Object.create(Math);
            math.random = function () { return random; };
            var names = ['a', 'b', 'user', 'target', 'subject', 'item', 'skill', 's', 'v', 'Math'];
            var values = [battler, battler, battler, battler, battler, item, item, stub, stub, math];
            var text = sources.join('\n');
            var extra = (text.match(/\$[A-Za-z_]\w*/g) || []).concat(CODE_GLOBALS.filter(function (g) {
                return new RegExp('\\b' + g + '\\b').test(text);
            }));
            extra.forEach(function (name) {
                if (names.indexOf(name) < 0) {
                    names.push(name);
                    values.push(stub);
                }
            });
            sources.forEach(function (code) {
                try {
                    /* eslint-disable-next-line no-new-func */
                    new Function(names.join(','), code).apply(stub, values);
                } catch (e) {
                    // codigo que nao roda fora do jogo: fica o que ja anotou
                }
            });
            return { states: states, counters: counters };
        }

        // [{ states, counters }] por nivel (0..maxLevel), ou null quando o
        // codigo nao muda com o nivel. Sorteios contam como os dois lados.
        function codeLevels(sources, skillId, maxLevel) {
            if (typeof Proxy !== 'function' || typeof Symbol !== 'function') return null;
            sources = (sources || []).filter(function (c) { return !/\bwhile\b/.test(c); });
            if (!sources.some(function (c) { return /skillMasteryLevel/.test(c); })) return null;
            var levels = [];
            for (var L = 0; L <= Math.max(0, maxLevel || 0); L++) {
                var lo = runCode(sources, skillId, L, 0);
                var hi = runCode(sources, skillId, L, 0.999);
                var states = lo.states.slice();
                hi.states.forEach(function (id) { if (states.indexOf(id) < 0) states.push(id); });
                var counters = {};
                [lo.counters, hi.counters].forEach(function (c) {
                    Object.keys(c).forEach(function (id) { counters[id] = Math.max(counters[id] || 0, c[id]); });
                });
                levels.push({ states: states, counters: counters });
            }
            var sign = function (l) {
                return JSON.stringify([l.states.slice().sort(function (x, y) { return x - y; }), l.counters]);
            };
            var first = sign(levels[0]);
            return levels.some(function (l) { return sign(l) !== first; }) ? levels : null;
        }

        return {
            TYPES: TYPES,
            typeById: typeById,
            plainKey: plainKey,
            parseValues: parseValues,
            parseLine: parseLine,
            parseBlock: parseBlock,
            valueAt: valueAt,
            numberText: numberText,
            valueText: valueText,
            rowLabel: rowLabel,
            rowText: rowText,
            blockText: blockText,
            parseStatesTag: parseStatesTag,
            codeStates: codeStates,
            codeSources: codeSources,
            codeLevels: codeLevels,
            cleanDescription: cleanDescription,
            inSpecial: inSpecial,
            inArea: inArea,
            rangeCells: rangeCells,
            BLOCK_RE: BLOCK_RE,
            STATES_RE: STATES_RE
        };
    })();
    // ===== DTSI CORE END =====

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_SkillInfo');
    var _hideRange = String(params['Hide Range Text'] || 'true') !== 'false';
    var _hideTurns = String(params['Hide Turns Text'] || 'true') !== 'false';
    var _rangeIcon = Number(params['Range Icon'] || 102);
    var _turnsIcon = Number(params['Turns Icon'] || 220);
    var _chipPageFrames = Math.max(60, Math.round(Number(params['Effects Page Seconds'] || 3) * 60));
    var _defaultRange = Number(PluginManager.parameters('SRPG_RangeControl')['Default Range'] || 1);

    var GOOD = '#9dffb0';

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').trim();
    }

    function firstIcon(text) {
        var m = /\\i\[(\d+)\]/i.exec(String(text || ''));
        return m ? Number(m[1]) : 0;
    }

    function hasMastery() {
        return !!Game_BattlerBase.prototype.skillMasteryLevel;
    }

    //=========================================================================
    // Bloco da nota (com cache) e formulas do YEP trocadas pelo bloco
    //=========================================================================

    var YEP_FIELDS = { damage: 'masteryDamage', mpCost: 'masteryMpCost', hpCost: 'masteryHpCost', tpCost: 'masteryTpCost' };

    function yepFormula(row) {
        var percent = row.values && row.values.percent;
        return function (value, level) {
            var v = Core.valueAt(row, level);
            return percent ? value * (1 + v / 100) : value + v;
        };
    }

    function infoOf(skill) {
        if (!skill || typeof skill.note !== 'string') return { has: false, rows: [], errors: [] };
        if (skill._dtsiNote === skill.note && skill._dtsi && skill.meta && skill.meta._dtsiMeta) return skill._dtsi;
        var info = Core.parseBlock(skill.note);
        if (!skill._dtsiYep) {
            var original = {};
            Object.keys(YEP_FIELDS).forEach(function (type) { original[type] = skill[YEP_FIELDS[type]]; });
            Object.defineProperty(skill, '_dtsiYep', { value: original, configurable: true, enumerable: false, writable: true });
        }
        Object.keys(YEP_FIELDS).forEach(function (type) {
            var row = info.rows.filter(function (r) { return r.type === type; })[0];
            skill[YEP_FIELDS[type]] = row ? yepFormula(row) : skill._dtsiYep[type];
        });
        if (skill.meta) {
            installRangeGetter(skill, info);
            Object.defineProperty(skill.meta, '_dtsiMeta', { value: true, configurable: true, enumerable: false, writable: true });
        }
        Object.defineProperty(skill, '_dtsi', { value: info, configurable: true, enumerable: false, writable: true });
        Object.defineProperty(skill, '_dtsiNote', { value: skill.note, configurable: true, enumerable: false, writable: true });
        return info;
    }

    // O que o codigo da habilidade da por nivel (Core.codeLevels), com cache.
    function codeInfo(skill) {
        if (!skill || typeof skill.note !== 'string' || !hasMastery()) return null;
        var formula = skill.damage ? String(skill.damage.formula || '') : '';
        var max = skill.masteryMaxLevel || 0;
        var key = skill.note + '\u0000' + formula + '\u0000' + max;
        if (skill._dtsiCodeKey !== key) {
            var levels = null;
            try {
                levels = Core.codeLevels(Core.codeSources(skill.note, formula), skill.id, max);
            } catch (e) {
                levels = null;
            }
            Object.defineProperty(skill, '_dtsiCode', { value: levels, configurable: true, enumerable: false, writable: true });
            Object.defineProperty(skill, '_dtsiCodeKey', { value: key, configurable: true, enumerable: false, writable: true });
        }
        return skill._dtsiCode;
    }

    function codeAt(code, level) {
        return code[Math.max(0, Math.min(level, code.length - 1))];
    }

    function rowsOf(skill, type, target) {
        return infoOf(skill).rows.filter(function (r) {
            return r.type === type && (target === undefined || r.target === target);
        });
    }

    function levelOf(battler, skill) {
        if (!battler || !battler.skillMasteryLevel || !skill) return 0;
        try {
            return battler.skillMasteryLevel(skill) || 0;
        } catch (e) {
            return 0;
        }
    }

    function sumRows(rows, level) {
        return rows.reduce(function (sum, row) { return sum + Core.valueAt(row, level); }, 0);
    }

    // Conta com outro nivel de maestria sem mudar o personagem.
    function withLevel(battler, skill, level, fn) {
        if (!battler || !battler.skillMasteryLevel) return fn();
        levelOf(battler, skill);
        var map = battler._skillMasteryLevels;
        if (!map) return fn();
        var had = Object.prototype.hasOwnProperty.call(map, skill.id);
        var old = map[skill.id];
        map[skill.id] = level;
        try {
            return fn();
        } finally {
            if (had) map[skill.id] = old; else delete map[skill.id];
        }
    }

    function isSkill(item) {
        return !!item && DataManager.isSkill(item) && !!$dataSkills[item.id] && $dataSkills[item.id] === item;
    }

    //=========================================================================
    // Alcance: o SRPG_RangeControl le skill.meta.srpgRange dentro do
    // srpgSkillRange (antes do truque do SRPG_AoEAnimation). O bonus entra
    // por um getter que sabe quem esta perguntando.
    //=========================================================================

    var _rangeAsker = null;

    function installRangeGetter(skill, info) {
        var meta = skill.meta;
        var desc = Object.getOwnPropertyDescriptor(meta, 'srpgRange');
        var raw = desc && desc.get ? desc.get._dtsiRaw : meta.srpgRange;
        var hasRow = info.rows.some(function (r) { return r.type === 'range'; });
        if (!hasRow) {
            if (desc && desc.get) {
                delete meta.srpgRange;
                if (raw !== undefined) meta.srpgRange = raw;
            }
            return;
        }
        var getter = function () {
            var bonus = _rangeAsker ? sumRows(rowsOf(skill, 'range'), levelOf(_rangeAsker, skill)) : 0;
            if (!bonus) return getter._dtsiRaw;
            if (getter._dtsiRaw === undefined || getter._dtsiRaw === true) return String(_defaultRange + bonus);
            if (Number(getter._dtsiRaw) === -1) return getter._dtsiRaw;
            return String(Number(getter._dtsiRaw) + bonus);
        };
        getter._dtsiRaw = raw;
        Object.defineProperty(meta, 'srpgRange', {
            configurable: true,
            enumerable: true,
            get: getter,
            set: function (v) { getter._dtsiRaw = v; }
        });
    }

    function wrapSkillRange(klass) {
        var base = klass.prototype.srpgSkillRange;
        if (!base) return;
        klass.prototype.srpgSkillRange = function (skill) {
            var prev = _rangeAsker;
            _rangeAsker = this;
            try {
                if (isSkill(skill)) infoOf(skill);
                return base.call(this, skill);
            } finally {
                _rangeAsker = prev;
            }
        };
    }

    wrapSkillRange(Game_Actor);
    wrapSkillRange(Game_Enemy);

    //=========================================================================
    // Contexto da acao (quem usa qual habilidade): Game_Action.apply e o
    // paySkillCost (onde o YEP roda o <Custom Execution>).
    //=========================================================================

    var _ctx = [];

    function currentCtx() {
        return _ctx.length ? _ctx[_ctx.length - 1] : null;
    }

    function runWith(subject, item, fn) {
        if (!isSkill(item) || !infoOf(item).has) return fn();
        _ctx.push({ subject: subject, item: item, swaps: {} });
        try {
            return fn();
        } finally {
            _ctx.pop();
        }
    }

    function swappedState(ctx, stateId) {
        var rows = rowsOf(ctx.item, 'state', stateId);
        if (!rows.length) return stateId;
        var id = Core.valueAt(rows[0], levelOf(ctx.subject, ctx.item));
        if (id > 0 && $dataStates[id] && id !== stateId) {
            ctx.swaps[id] = stateId;
            return id;
        }
        return stateId;
    }

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        var self = this;
        return runWith(this.subject(), this.item(), function () {
            return _Game_Action_apply.call(self, target);
        });
    };

    var _Game_BattlerBase_paySkillCost = Game_BattlerBase.prototype.paySkillCost;
    Game_BattlerBase.prototype.paySkillCost = function (skill) {
        var self = this;
        return runWith(this, skill, function () {
            return _Game_BattlerBase_paySkillCost.call(self, skill);
        });
    };

    // Chance N e Estado N nos efeitos "Adicionar estado".
    var _Game_Action_itemEffectAddNormalState = Game_Action.prototype.itemEffectAddNormalState;
    Game_Action.prototype.itemEffectAddNormalState = function (target, effect) {
        var ctx = currentCtx();
        if (ctx && ctx.item === this.item() && effect && effect.dataId > 0) {
            var level = levelOf(ctx.subject, ctx.item);
            var bonus = sumRows(rowsOf(ctx.item, 'chance', effect.dataId), level);
            var id = swappedState(ctx, effect.dataId);
            if (bonus || id !== effect.dataId) {
                var copy = { code: effect.code, dataId: id, value1: effect.value1 + bonus / 100, value2: effect.value2 };
                return _Game_Action_itemEffectAddNormalState.call(this, target, copy);
            }
        }
        return _Game_Action_itemEffectAddNormalState.call(this, target, effect);
    };

    // Estado N tambem quando o codigo da habilidade chama addState.
    var _Game_Battler_addState = Game_Battler.prototype.addState;
    Game_Battler.prototype.addState = function (stateId) {
        var ctx = currentCtx();
        if (ctx && stateId > 0) stateId = swappedState(ctx, stateId);
        return _Game_Battler_addState.call(this, stateId);
    };

    // Turnos N: depois do sorteio dos turnos.
    var _Game_BattlerBase_resetStateCounts = Game_BattlerBase.prototype.resetStateCounts;
    Game_BattlerBase.prototype.resetStateCounts = function (stateId) {
        _Game_BattlerBase_resetStateCounts.call(this, stateId);
        var ctx = currentCtx();
        if (!ctx || !this._stateTurns || this._stateTurns[stateId] === undefined) return;
        var level = levelOf(ctx.subject, ctx.item);
        var rows = rowsOf(ctx.item, 'turns', stateId);
        if (!rows.length && ctx.swaps[stateId]) rows = rowsOf(ctx.item, 'turns', ctx.swaps[stateId]);
        var bonus = sumRows(rows, level);
        if (bonus) this._stateTurns[stateId] = Math.max(1, this._stateTurns[stateId] + bonus);
    };

    // Acerto.
    var _Game_Action_itemHit = Game_Action.prototype.itemHit;
    Game_Action.prototype.itemHit = function (target) {
        var hit = _Game_Action_itemHit.call(this, target);
        var item = this.item();
        if (isSkill(item) && infoOf(item).has) {
            var bonus = sumRows(rowsOf(item, 'hit'), levelOf(this.subject(), item));
            if (bonus) hit += bonus / 100;
        }
        return hit;
    };

    // Valor N para formulas e codigo: a.masteryValue(item, 'nome').
    Game_BattlerBase.prototype.masteryValue = function (skill, name) {
        if (typeof skill === 'number') skill = $dataSkills[skill];
        if (!skill) return 0;
        var key = Core.plainKey(name);
        var rows = infoOf(skill).rows.filter(function (r) { return r.type === 'value' && r.name === key; });
        return rows.length ? Core.valueAt(rows[0], levelOf(this, skill)) : 0;
    };

    // Formulas do YEP trocadas assim que o banco termina de carregar.
    var _DataManager_isDatabaseLoaded = DataManager.isDatabaseLoaded;
    DataManager.isDatabaseLoaded = function () {
        if (!_DataManager_isDatabaseLoaded.call(this)) return false;
        if (!DataManager._dtsiLoaded && $dataSkills) {
            DataManager._dtsiLoaded = true;
            $dataSkills.forEach(function (skill) {
                if (skill) infoOf(skill);
            });
        }
        return true;
    };

    //=========================================================================
    // O que mostrar: linhas da maestria, estados e alcance
    //=========================================================================

    function stateName(id) {
        var state = $dataStates[id];
        return state ? stripCodes(state.name) : 'Estado ' + id;
    }

    function stateIcon(id) {
        var state = $dataStates[id];
        return state ? state.iconIndex : 0;
    }

    function bondDurationRate(battler) {
        if (!battler || !battler.tagValue) return 0;
        try {
            return Number(battler.tagValue('bondStateDurationRate')) || 0;
        } catch (e) {
            return 0;
        }
    }

    // Turnos como o jogo sorteia (minimo-maximo) + bonus, com os vinculos.
    function turnsRange(battler, stateId, bonus) {
        var state = $dataStates[stateId];
        if (!state || state.autoRemovalTiming === 0) return null;
        var rate = bondDurationRate(battler);
        var conv = function (n) {
            n = Math.max(1, n + (bonus || 0));
            return rate ? Math.round(n * (1 + rate / 100)) : n;
        };
        return { min: conv(state.minTurns), max: conv(Math.max(state.minTurns, state.maxTurns)), timing: state.autoRemovalTiming };
    }

    function turnsText(t) {
        if (!t) return '';
        var n = t.min === t.max ? String(t.min) : t.min + '-' + t.max;
        var one = t.min === t.max && t.min === 1;
        if (t.timing === 1) return n + (one ? ' ação' : ' ações');
        return n + (one ? ' turno' : ' turnos');
    }

    function percentText(rate) {
        return Core.numberText(Math.round(rate * 1000) / 10) + '%';
    }

    // Porcentagem ou valor fixo: decidido no nivel maximo (no nivel 0 as
    // duas formas devolvem o proprio valor).
    function damageRate(skill, level) {
        var fn = skill.masteryDamage;
        if (typeof fn !== 'function') return null;
        try {
            var top = Math.max(1, skill.masteryMaxLevel || 1);
            var flat = Math.round(Number(fn.call(null, 200, top, skill)) - Number(fn.call(null, 100, top, skill))) === 100;
            var a = Number(fn.call(null, 100, level, skill));
            if (!isFinite(a)) return null;
            return flat ? { flat: Math.round(a - 100) } : { pct: Math.round((a - 100) * 10) / 10 };
        } catch (e) {
            return null;
        }
    }

    function damageText(d) {
        if (!d) return '';
        var n = d.flat !== undefined ? d.flat : d.pct;
        var s = Core.numberText(n);
        return (n < 0 ? s.replace('-', '−') : '+' + s) + (d.flat !== undefined ? '' : '%');
    }

    function costAt(battler, skill, level, type) {
        return withLevel(battler, skill, level, function () {
            if (type === 'mpCost') return battler.skillMpCost(skill);
            if (type === 'tpCost') return battler.skillTpCost(skill);
            return battler.skillHpCost ? battler.skillHpCost(skill) : 0;
        });
    }

    function hitAt(battler, skill, level) {
        return withLevel(battler, skill, level, function () {
            var action = new Game_Action(battler);
            action.setItemObject(skill);
            return action.itemHit(battler);
        });
    }

    function rangeAt(battler, skill, level) {
        return withLevel(battler, skill, level, function () { return skillRange(battler, skill); });
    }

    function skillRange(battler, skill) {
        try {
            var r = battler.srpgSkillRange(skill);
            if (r >= 0 && r < 99) return r;
        } catch (e) {
            // srpgVariableRange le a unidade ativa do mapa
        }
        var meta = skill.meta || {};
        var prev = _rangeAsker;
        _rangeAsker = battler;
        try {
            var raw = meta.srpgRange;
            var range = raw === undefined || raw === true ? _defaultRange : Number(raw);
            if (range === -1) {
                var weapon = battler.weapons ? battler.weapons()[0] : null;
                range = weapon && weapon.meta.weaponRange ? Number(weapon.meta.weaponRange) : _defaultRange;
            }
            return range;
        } finally {
            _rangeAsker = prev;
        }
    }

    function skillMinRange(battler, skill) {
        try {
            var r = battler.srpgSkillMinRange ? battler.srpgSkillMinRange(skill) : 0;
            if (r >= 0 && r < 99) return r;
        } catch (e) {
            // idem
        }
        return Number(skill.meta && skill.meta.srpgMinRange) || 0;
    }

    function baseChance(skill, stateId) {
        var eff = (skill.effects || []).filter(function (e) { return e.code === 21 && e.dataId === stateId; })[0];
        return eff ? eff.value1 : null;
    }

    function cell(text, icon) {
        return { text: text, icon: icon || 0 };
    }

    // Uma linha da maestria nos niveis "level" e "next" (next = null no
    // maximo). { icon, label, now, next, text }
    function describeRow(battler, skill, row, level, next) {
        var at = function (L) { return Core.valueAt(row, L); };
        var out = { icon: 0, label: '', now: null, next: null, type: row.type };
        switch (row.type) {
        case 'damage': {
            var heal = skill.damage && (skill.damage.type === 3 || skill.damage.type === 4);
            out.label = row.label || (heal ? 'Cura' : 'Dano');
            out.now = cell(damageText(damageRate(skill, level)));
            if (next !== null) out.next = cell(damageText(damageRate(skill, next)));
            break;
        }
        case 'mpCost':
        case 'hpCost':
        case 'tpCost': {
            var unit = row.type === 'mpCost' ? TextManager.mpA : row.type === 'tpCost' ? TextManager.tpA : TextManager.hpA;
            out.label = row.label || 'Custo ' + unit;
            out.now = cell(String(costAt(battler, skill, level, row.type)));
            if (next !== null) out.next = cell(String(costAt(battler, skill, next, row.type)));
            break;
        }
        case 'hit':
            out.label = row.label || 'Acerto';
            out.now = cell(percentText(hitAt(battler, skill, level)));
            if (next !== null) out.next = cell(percentText(hitAt(battler, skill, next)));
            break;
        case 'range':
            out.label = row.label || 'Alcance';
            out.now = cell(String(rangeAt(battler, skill, level)));
            if (next !== null) out.next = cell(String(rangeAt(battler, skill, next)));
            break;
        case 'chance': {
            var base = baseChance(skill, row.target);
            out.icon = stateIcon(row.target);
            out.label = row.label || (out.icon ? 'Chance' : Core.rowLabel(row, stateName(row.target)));
            var chanceText = function (L) {
                return base === null ? Core.valueText(row, at(L)) : percentText(Math.max(0, base + at(L) / 100));
            };
            out.now = cell(chanceText(level));
            if (next !== null) out.next = cell(chanceText(next));
            break;
        }
        case 'turns': {
            out.icon = stateIcon(row.target);
            out.label = row.label || (out.icon ? 'Duração' : Core.rowLabel(row, stateName(row.target)));
            // So o numero: o rotulo ja diz "Duracao".
            var tt = function (L) {
                var t = turnsRange(battler, row.target, at(L));
                if (!t) return Core.valueText(row, at(L));
                return t.min === t.max ? String(t.min) : t.min + '-' + t.max;
            };
            out.now = cell(tt(level));
            if (next !== null) out.next = cell(tt(next));
            break;
        }
        case 'state':
            out.label = row.label || 'Estado';
            out.now = cell(stateName(at(level)), stateIcon(at(level)));
            if (next !== null) out.next = cell(stateName(at(next)), stateIcon(at(next)));
            break;
        case 'value': {
            var label = row.label || Core.rowLabel(row);
            out.icon = firstIcon(label);
            if (/\{v\}/.test(label)) {
                out.label = stripCodes(label.replace(/\{v\}/g, Core.valueText(row, at(level))));
                out.inline = true;
                if (next !== null && at(next) !== at(level)) out.next = cell(Core.valueText(row, at(next)));
            } else {
                out.label = stripCodes(label);
                out.now = cell(Core.valueText(row, at(level)));
                if (next !== null) out.next = cell(Core.valueText(row, at(next)));
            }
            break;
        }
        case 'text':
            out.text = row.label;
            break;
        default:
            return null;
        }
        if (out.next && out.now && out.next.text === out.now.text && out.next.icon === out.now.icon) out.next = null;
        return out;
    }

    // Linhas que o YEP ja muda (dano e custos) quando o bloco nao fala delas.
    function yepRows(battler, skill, level, next, defined) {
        var list = [];
        var max = skill.masteryMaxLevel || 0;
        if (!defined.damage && skill.damage && skill.damage.type > 0) {
            var d0 = damageText(damageRate(skill, 0));
            var dMax = damageText(damageRate(skill, max));
            if (d0 && d0 !== dMax) list.push(describeRow(battler, skill, { type: 'damage', label: '' }, level, next));
        }
        ['mpCost', 'hpCost', 'tpCost'].forEach(function (type) {
            if (defined[type]) return;
            if (type === 'hpCost' && !battler.skillHpCost) return;
            var c0 = costAt(battler, skill, 0, type);
            var cMax = costAt(battler, skill, max, type);
            if ((c0 > 0 || cMax > 0) && c0 !== cMax) list.push(describeRow(battler, skill, { type: type, label: '' }, level, next));
        });
        return list;
    }

    function masteryRows(battler, skill, level, next) {
        if (!battler || !skill || !hasMastery()) return [];
        var max = skill.masteryMaxLevel || 0;
        if (level === undefined) {
            level = Math.min(levelOf(battler, skill), max);
            next = level < max ? level + 1 : null;
        }
        var info = infoOf(skill);
        var defined = {};
        var rows = [];
        info.rows.forEach(function (row) {
            defined[row.type] = true;
            // 0 em todos os niveis (ex.: "Dano: 0", que so desliga o bonus do
            // YEP): vale no jogo, mas nao ha o que mostrar.
            if (alwaysZero(row, max)) return;
            var r = describeRow(battler, skill, row, level, next);
            if (r) rows.push(r);
        });
        if (!defined.state) rows = rows.concat(codeRows(skill, level, next));
        return yepRows(battler, skill, level, next, defined).concat(rows);
    }

    //-------------------------------------------------------------------------
    // Linhas do que o codigo da por nivel (sem "Estado N" no bloco)
    //-------------------------------------------------------------------------

    var XPARAM_NAMES = ['Acerto', 'Evasão', 'Crítico', 'Evasão crít.', 'Evasão mág.', 'Reflexão', 'Contra-ataque', 'Regen. HP', 'Regen. MP', 'Regen. TP'];
    var SPARAM_NAMES = ['Chance de alvo', 'Guarda', 'Recuperação', 'Farmácia', 'Custo MP', 'Carga TP', 'Dano físico', 'Dano mágico', 'Dano de terreno', 'EXP'];

    // Caracteristicas de numero do estado: { "codigo:id": { label, value } }.
    function stateTraits(stateId) {
        var out = {};
        var state = $dataStates[stateId];
        (state ? state.traits : []).forEach(function (t) {
            var label = '';
            var value = null;
            if (t.code === 21) {
                label = TextManager.param(t.dataId);
                value = (t.value - 1) * 100;
            } else if (t.code === 22) {
                label = XPARAM_NAMES[t.dataId];
                value = t.value * 100;
            } else if (t.code === 23) {
                label = SPARAM_NAMES[t.dataId];
                value = (t.value - 1) * 100;
            }
            if (label) out[t.code + ':' + t.dataId] = { label: label, value: value };
        });
        return out;
    }

    function signedPercent(n) {
        n = Math.round(n * 10) / 10;
        var s = Core.numberText(Math.abs(n)) + '%';
        return n > 0 ? '+' + s : n < 0 ? '−' + s : s;
    }

    // Um estado por nivel (ou nenhum). Mostra a unica caracteristica que muda
    // ("Acerto +5% ▶ +10%"); senao o fim do nome que muda ("Lv1 ▶ Lv2");
    // senao icone + nome.
    function swapRow(ids, level, next) {
        var used = ids.filter(function (id, i) { return id > 0 && ids.indexOf(id) === i; });
        var icon = stateIcon(used[used.length - 1]);
        var row = { type: 'state', icon: icon, label: 'Estado', now: null, next: null };
        var textAt;
        var traits = used.map(stateTraits);
        var keys = Object.keys(traits[0] || {}).filter(function (k) {
            return traits.every(function (t) { return t[k]; });
        });
        var changing = keys.filter(function (k) {
            return traits.some(function (t) { return t[k].value !== traits[0][k].value; });
        });
        var sameSet = traits.every(function (t) { return Object.keys(t).length === keys.length; });
        if (used.length > 1 && changing.length === 1 && sameSet) {
            var key = changing[0];
            row.label = traits[0][key].label;
            textAt = function (L) {
                var id = ids[Math.min(L, ids.length - 1)];
                return id > 0 ? signedPercent(traits[used.indexOf(id)][key].value) : '—';
            };
        } else {
            var names = used.map(stateName);
            var prefix = names.length > 1 ? names.reduce(function (p, n) {
                var i = 0;
                while (i < p.length && i < n.length && p[i] === n[i]) i++;
                return p.slice(0, i);
            }) : '';
            prefix = prefix.replace(/\S+$/, '');
            var rest = names.map(function (n) { return n.slice(prefix.length).trim(); });
            if (prefix.trim().length >= 3 && rest.every(function (r) { return r; })) {
                row.label = prefix.trim();
                textAt = function (L) {
                    var id = ids[Math.min(L, ids.length - 1)];
                    return id > 0 ? rest[used.indexOf(id)] : '—';
                };
            } else {
                row.icon = 0;
                var cellAt = function (L) {
                    var id = ids[Math.min(L, ids.length - 1)];
                    return id > 0 ? cell(stateName(id), stateIcon(id)) : cell('—');
                };
                row.now = cellAt(level);
                if (next !== null) row.next = cellAt(next);
                return row;
            }
        }
        row.now = cell(textAt(level));
        if (next !== null) row.next = cell(textAt(next));
        return row;
    }

    function codeRows(skill, level, next) {
        var code = codeInfo(skill);
        if (!code) return [];
        var rows = [];
        // Estados que nao vem em todos os niveis.
        var always = code[0].states.filter(function (id) {
            return code.every(function (l) { return l.states.indexOf(id) >= 0; });
        });
        var vary = code.map(function (l) {
            return l.states.filter(function (id) { return always.indexOf(id) < 0 && $dataStates[id]; });
        });
        if (vary.every(function (v) { return v.length <= 1; })) {
            var ids = vary.map(function (v) { return v[0] || 0; });
            if (ids.some(function (id) { return id > 0; })) rows.push(swapRow(ids, level, next));
        } else {
            var all = [];
            vary.forEach(function (v) { v.forEach(function (id) { if (all.indexOf(id) < 0) all.push(id); }); });
            all.forEach(function (id) {
                var has = function (L) { return codeAt(vary, L).indexOf(id) >= 0 ? 'Sim' : '—'; };
                rows.push({ type: 'state', icon: stateIcon(id), label: stateName(id), now: cell(has(level)), next: next !== null ? cell(has(next)) : null });
            });
        }
        // Contadores (addStateCounter) que mudam com o nivel.
        var counterIds = [];
        code.forEach(function (l) { Object.keys(l.counters).forEach(function (id) { if (counterIds.indexOf(id) < 0) counterIds.push(id); }); });
        counterIds.forEach(function (id) {
            var at = function (L) { return codeAt(code, L).counters[id] || 0; };
            if (code.every(function (l, L) { return at(L) === at(0); }) || !$dataStates[id]) return;
            var text = function (L) { return at(L) ? '+' + at(L) : '—'; };
            rows.push({ type: 'value', icon: stateIcon(Number(id)), label: stateName(Number(id)), now: cell(text(level)), next: next !== null ? cell(text(next)) : null });
        });
        rows.forEach(function (r) {
            if (r.next && r.now && r.next.text === r.now.text && r.next.icon === r.now.icon) r.next = null;
        });
        return rows;
    }

    function alwaysZero(row, max) {
        if (row.type === 'state' || row.type === 'text') return false;
        for (var L = 0; L <= Math.max(0, max); L++) {
            if (Core.valueAt(row, L) !== 0) return false;
        }
        return true;
    }

    // Para o cartao do DT_SkillMasteryUp: [{ label, from, to }]
    function levelChanges(battler, skill, from, to) {
        return masteryRows(battler, skill, from, to).filter(function (r) {
            return r.next && (r.inline || r.now);
        }).map(function (r) {
            return { label: r.label, from: r.inline ? '' : r.now.text, to: r.next.text };
        });
    }

    // Estados que a habilidade aplica/remove: [{ id, icon, name, chance,
    // turns, remove }]
    function stateChips(battler, skill) {
        var override = Core.parseStatesTag(skill.note);
        if (override === 'none') return [];
        var level = levelOf(battler, skill);
        var chips = [];
        var seen = {};
        var swapTo = function (id) {
            var rows = rowsOf(skill, 'state', id);
            var to = rows.length ? Core.valueAt(rows[0], level) : id;
            return to > 0 && $dataStates[to] ? to : id;
        };
        var add = function (id, chance, remove) {
            var source = id;
            if (!remove) id = swapTo(id);
            var state = $dataStates[id];
            var key = (remove ? '-' : '+') + id;
            if (!state || seen[key] || !stripCodes(state.name)) return;
            seen[key] = true;
            var bonus = sumRows(rowsOf(skill, 'turns', source), level) + (source !== id ? sumRows(rowsOf(skill, 'turns', id), level) : 0);
            if (chance !== null && chance !== undefined) chance += sumRows(rowsOf(skill, 'chance', source), level) / 100;
            chips.push({
                id: id,
                icon: state.iconIndex,
                name: stripCodes(state.name),
                chance: chance,
                turns: remove ? '' : turnsText(turnsRange(battler, id, bonus)),
                remove: !!remove
            });
        };
        // Codigo que da estados diferentes por nivel: so o do nivel atual
        // (os outros niveis ficam na MAESTRIA).
        var code = codeInfo(skill);
        var now = code ? codeAt(code, level) : { states: [], counters: {} };
        var anyLevel = {};
        if (code) code.forEach(function (l) { l.states.forEach(function (id) { anyLevel[id] = true; }); });
        var addCounter = function (id) {
            var state = $dataStates[id];
            var key = 'c' + id;
            if (!state || !now.counters[id] || seen[key] || !stripCodes(state.name)) return;
            seen[key] = true;
            chips.push({ id: Number(id), icon: state.iconIndex, name: stripCodes(state.name), chance: null, turns: '+' + now.counters[id], remove: false });
        };
        if (Array.isArray(override)) {
            // So muda o que aparece. Escolher um estado que o codigo troca por
            // nivel mostra o do nivel atual.
            var vary = code ? code.map(function (l) {
                return l.states.filter(function (id) {
                    return !code.every(function (o) { return o.states.indexOf(id) >= 0; });
                });
            }) : [];
            var single = vary.every(function (v) { return v.length <= 1; });
            var mine = code ? codeAt(vary, level) : [];
            override.forEach(function (id) {
                if (now.counters[id]) {
                    addCounter(id);
                } else if (!code || !vary.some(function (v) { return v.indexOf(id) >= 0; })) {
                    add(id, baseChance(skill, id));
                } else if (single) {
                    if (mine.length) add(mine[0], null);
                } else if (mine.indexOf(id) >= 0) {
                    add(id, null);
                }
            });
            return chips;
        }
        (skill.effects || []).forEach(function (e) {
            if (e.code === 21 && e.dataId > 0) add(e.dataId, e.value1);
        });
        var formula = skill.damage ? skill.damage.formula : '';
        var codeIds = Core.codeStates(skill.note + '\n' + formula);
        if (code) codeIds = now.states.concat(codeIds.filter(function (id) { return !anyLevel[id]; }));
        codeIds.forEach(function (id) { add(id, null); });
        Object.keys(now.counters).forEach(addCounter);
        rowsOf(skill, 'state').forEach(function (row) { add(row.target, baseChance(skill, row.target)); });
        (skill.effects || []).forEach(function (e) {
            if (e.code === 22 && e.dataId > 0) add(e.dataId, null, true);
        });
        return chips;
    }

    function activeDirection() {
        try {
            if ($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode() && $gameTemp.activeEvent && $gameTemp.activeEvent()) {
                return $gameTemp.activeEvent().direction();
            }
        } catch (e) {
            // sem unidade ativa
        }
        return 2;
    }

    function rangeSpec(battler, skill) {
        var meta = skill.meta || {};
        var self = skill.scope === 11;
        var area = Number(meta.srpgAreaRange) || 0;
        if (self && area <= 0) return null;
        var range = skillRange(battler, skill);
        if (!(range >= 0)) return null;
        return {
            range: range,
            minRange: skillMinRange(battler, skill),
            special: String(meta.specialRange || ''),
            areaType: String(meta.srpgAreaType || ''),
            area: area,
            areaMin: Number(meta.srpgAreaMinRange) || 0,
            self: self,
            dir: activeDirection()
        };
    }

    function gameInArea(x, y, size, minSize, shape, dir) {
        try {
            if ($gameMap && $gameMap.inArea) return !!$gameMap.inArea(x, y, size, minSize, shape, dir);
        } catch (e) {
            // formato desconhecido
        }
        return false;
    }

    //=========================================================================
    // Desenho
    //=========================================================================

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function drawIcon(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var ctx = bitmap._context;
        var smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        UI.drawIconScaled(bitmap, iconIndex, x, y, size);
        ctx.imageSmoothingEnabled = smooth;
    }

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

    function drawSectionTitle(bitmap, text, x, y, w, right) {
        bitmap.fontSize = 13;
        bitmap.textColor = UI.ACCENT;
        bitmap.drawText(text, x, y, w, 18);
        if (right) {
            bitmap.textColor = UI.MUTED;
            bitmap.drawText(right, x, y, w, 18, 'right');
        }
    }

    // Grade do alcance (mesmas cores do Criador: usuario, alcance, area,
    // alvo). size = lado em pixels; devolve o lado usado.
    function drawRangeGrid(bitmap, x, y, size, spec) {
        var grid = Core.rangeCells(spec, gameInArea);
        var n = grid.R * 2 + 1;
        var cs = Math.max(3, Math.floor(size / n));
        var side = cs * n;
        var gap = cs >= 7 ? 1 : 0;
        var r = cs >= 9 ? 2 : 1;
        var ox = x + Math.floor((size - side) / 2);
        var oy = y;
        UI.fillRoundRect(bitmap, ox - 4, oy - 4, side + 8, side + 8, 8, 'rgba(255, 255, 255, 0.03)', 'rgba(255, 255, 255, 0.10)', 1);
        for (var gy = -grid.R; gy <= grid.R; gy++) {
            for (var gx = -grid.R; gx <= grid.R; gx++) {
                var c = grid.cells[gx + ',' + gy] || {};
                var px = ox + (gx + grid.R) * cs;
                var py = oy + (gy + grid.R) * cs;
                var fill = 'rgba(255, 255, 255, 0.05)';
                if (c.hole) fill = 'rgba(0, 0, 0, 0.25)';
                if (c.r) fill = UI.accent(0.42);
                if (c.a || grid.all) fill = c.r ? 'rgba(255, 196, 64, 0.85)' : 'rgba(255, 196, 64, 0.60)';
                if (c.u) fill = '#ffffff';
                UI.fillRoundRect(bitmap, px + gap, py + gap, cs - gap * 2, cs - gap * 2, r, fill, null, 0);
                if (c.t) UI.fillRoundRect(bitmap, px, py, cs, cs, r + 1, null, '#ffffff', 1.5);
                if (c.u && cs >= 7) UI.fillRoundRect(bitmap, px + gap, py + gap, cs - gap * 2, cs - gap * 2, r, null, UI.ACCENT, 1.5);
            }
        }
        return side + 8;
    }

    function chipWidth(bitmap, chip) {
        bitmap.fontSize = 12;
        return 6 + (chip.icon ? 20 : 0) + bitmap.measureTextWidth(chipLabel(chip)) + 10;
    }

    function chipLabel(chip) {
        var parts = [(chip.remove ? 'Remove ' : '') + chip.name];
        if (chip.chance !== null && chip.chance !== undefined && chip.chance < 1) parts.push(percentText(Math.max(0, chip.chance)));
        if (chip.turns) parts.push(chip.turns);
        return parts.join(' · ');
    }

    function drawChip(bitmap, chip, x, y, w) {
        var h = 22;
        var stroke = chip.remove ? 'rgba(255, 255, 255, 0.22)' : UI.ACCENT_SOFT;
        UI.fillRoundRect(bitmap, x, y, w, h, 11, chip.remove ? 'rgba(255, 255, 255, 0.05)' : UI.accent(0.10), stroke, 1.2);
        var tx = x + 6;
        if (chip.icon) {
            drawIcon(bitmap, chip.icon, tx, y + 2, 18);
            tx += 20;
        }
        bitmap.fontSize = 12;
        bitmap.textColor = chip.remove ? UI.MUTED : '#ffffff';
        bitmap.drawText(chipLabel(chip), tx, y, x + w - tx - 6, h);
    }

    // Quantas linhas os selos ocupam em width (no maximo maxRows).
    function layoutChips(bitmap, chips, width, maxRows) {
        var rows = [[]];
        var used = 0;
        chips.forEach(function (chip) {
            var w = Math.min(width, chipWidth(bitmap, chip));
            if (used > 0 && used + w > width) {
                rows.push([]);
                used = 0;
            }
            rows[rows.length - 1].push({ chip: chip, w: w });
            used += w + 6;
        });
        var hidden = 0;
        if (rows.length > maxRows) {
            rows.slice(maxRows).forEach(function (r) { hidden += r.length; });
            rows = rows.slice(0, maxRows);
        }
        return { rows: rows, hidden: hidden };
    }

    var ROW_H = 22;
    var ROW_GAP = 4;

    function masteryColumns(width) {
        return width >= 300 ? 2 : 1;
    }

    function drawMasteryRow(win, row, x, y, w, maxed) {
        var c = win.contents;
        UI.fillRoundRect(c, x, y, w, ROW_H, 7, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
        if (row.type === 'text') {
            win.drawRichText(row.text, x + 8, y + 1, x + w - 6, y + ROW_H, [12, 11]);
            return;
        }
        var lx = x + 7;
        if (row.icon) {
            drawIcon(c, row.icon, lx, y + 3, 16);
            lx += 19;
        }
        // Valores com no maximo ~65% da celula: celula com icone (troca de
        // estado) perde o nome; depois a fonte diminui.
        var room = Math.floor((x + w - 7 - lx) * 0.65);
        var nowText = row.now ? row.now.text : '';
        var nextText = row.next ? row.next.text : '';
        var size = 12;
        var nowW = 0;
        var nextW = 0;
        var valueW = 0;
        var measure = function () {
            c.fontSize = size;
            nowW = row.now ? (nowText ? c.measureTextWidth(nowText) : 0) + (row.now.icon ? 18 : 0) : 0;
            nextW = row.next ? (nextText ? c.measureTextWidth(nextText) : 0) + (row.next.icon ? 18 : 0) : 0;
            valueW = nowW + (nextW ? nextW + 14 : 0);
        };
        measure();
        if (valueW > room && ((row.now && row.now.icon) || (row.next && row.next.icon))) {
            if (row.now && row.now.icon) nowText = '';
            if (row.next && row.next.icon) nextText = '';
            measure();
        }
        while (valueW > room && size > 9) {
            size--;
            measure();
        }
        var labelW = Math.max(24, x + w - 7 - lx - valueW - 6);
        fitFont(c, row.label, labelW, 12, 9);
        c.textColor = row.inline ? '#ffffff' : UI.MUTED;
        c.drawText(row.label, lx, y, labelW, ROW_H);
        c.fontSize = size;
        var rx = x + w - 7;
        if (nextW) {
            var nx = rx - nextW;
            if (row.next.icon) drawIcon(c, row.next.icon, nx, y + 3, 16);
            c.textColor = GOOD;
            c.drawText(nextText, nx + (row.next.icon ? 18 : 0), y, nextW, ROW_H);
            rx = nx - 4;
            drawCaret(c, rx - 6, y + ROW_H / 2, UI.MUTED, 4);
            rx -= 10;
        }
        if (nowW) {
            var px = rx - nowW;
            if (row.now.icon) drawIcon(c, row.now.icon, px, y + 3, 16);
            c.textColor = maxed ? UI.GOLD : '#ffffff';
            c.drawText(nowText, px + (row.now.icon ? 18 : 0), y, nowW, ROW_H);
        }
    }

    //=========================================================================
    // Window_DTSkillDetail (DT_ActorMenus)
    //=========================================================================

    var Detail = window.Window_DTSkillDetail;
    if (!UI || !Detail) {
        console.warn('DT_SkillInfo: DT_ActorMenus precisa estar acima deste plugin (so as regras da maestria ficam ativas).');
    } else {
        var proto = Detail.prototype;
        var _drawSkill = proto.drawSkill;
        var _drawRichText = proto.drawRichText;
        var _checkRedraw = proto.checkRedraw;

        proto.dtsiData = function (actor, skill) {
            var key = actor.actorId ? actor.actorId() : 0;
            key += ':' + skill.id + ':' + levelOf(actor, skill) + ':' + skill.note.length;
            if (this._dtsiKey === key && this._dtsiCache) return this._dtsiCache;
            var passive = skill.occasion === 3;
            var max = skill.masteryMaxLevel || 0;
            var data = {
                chips: passive ? [] : stateChips(actor, skill),
                rows: max > 0 ? masteryRows(actor, skill) : [],
                spec: passive ? null : rangeSpec(actor, skill),
                mastery: masteryState(actor, skill)
            };
            this._dtsiKey = key;
            this._dtsiCache = data;
            return data;
        };

        // A posicao da unidade (direcao do cone) tambem conta.
        proto.checkRedraw = function () {
            var dir = this._battle ? activeDirection() : 2;
            if (dir !== this._dtsiDir) {
                this._dtsiDir = dir;
                this._key = null;
                this._dtsiKey = null;
            }
            _checkRedraw.call(this);
        };

        proto.drawSkill = function (actor, skill) {
            this._dtsiSkill = { actor: actor, skill: skill };
            try {
                _drawSkill.call(this, actor, skill);
            } finally {
                this._dtsiSkill = null;
            }
        };

        // A descricao da habilidade: sem o que vira grafico, com a grade do
        // alcance a direita.
        proto.drawRichText = function (text, x, y, right, bottom, sizes) {
            var ctx = this._dtsiSkill;
            if (!ctx) return _drawRichText.call(this, text, x, y, right, bottom, sizes);
            this._dtsiSkill = null;
            var data = this.dtsiData(ctx.actor, ctx.skill);
            var space = bottom - y;
            var gridSize = data.spec ? Math.min(118, Math.floor((right - x) * 0.36), space - 8) : 0;
            var showGrid = gridSize >= 44;
            var hasTurns = data.chips.some(function (c) { return !!c.turns; });
            text = Core.cleanDescription(text, {
                bonus: infoOf(ctx.skill).has,
                rangeIcon: showGrid && _hideRange ? _rangeIcon : 0,
                turnsIcon: hasTurns && _hideTurns ? _turnsIcon : 0
            });
            var textRight = right;
            if (showGrid) {
                drawRangeGrid(this.contents, right - gridSize, y + 4, gridSize, data.spec);
                textRight = right - gridSize - 12;
            }
            return _drawRichText.call(this, text, x, y, textRight, bottom, sizes);
        };

        // Parte de baixo (no lugar do COMBATE 2x2 e da MAESTRIA do
        // DT_ActorMenus): EFEITOS em uma linha, COMBATE em quatro celulas e
        // MAESTRIA com a barra na linha do titulo e os bonus embaixo.
        var CHIPS_H = 30;
        var COMBAT_H = 46;
        var MASTERY_HEAD_H = 24;

        proto.dtsiRowsHeight = function (data) {
            if (!data.rows.length) return 0;
            var cols = masteryColumns(this.contents.width - 36);
            return Math.ceil(data.rows.length / cols) * (ROW_H + ROW_GAP);
        };

        proto.statsHeight = function (actor, skill) {
            var data = this.dtsiData(actor, skill);
            var passive = skill.occasion === 3;
            var h = 0;
            if (data.chips.length) h += CHIPS_H;
            if (!passive) h += COMBAT_H;
            if (data.mastery) h += MASTERY_HEAD_H + this.dtsiRowsHeight(data);
            return h;
        };

        proto.drawStats = function (actor, skill, top) {
            var c = this.contents;
            var L = 18;
            var W = c.width - L * 2;
            var data = this.dtsiData(actor, skill);
            var y = top;
            if (data.chips.length) {
                this.dtsiDrawChips(data, L, y, W);
                y += CHIPS_H;
            }
            if (skill.occasion !== 3) {
                this.dtsiDrawCombat(actor, skill, data, L, y, W);
                y += COMBAT_H;
            }
            if (!data.mastery) return;
            var m = data.mastery;
            c.fontSize = 13;
            c.textColor = UI.ACCENT;
            c.drawText('MAESTRIA', L, y, W, 18);
            var titleW = c.measureTextWidth('MAESTRIA') + 10;
            var right = m.maxed ? 'NÍVEL MÁXIMO' : 'Nv ' + m.level + ' / ' + m.max;
            c.textColor = m.maxed ? UI.GOLD : UI.MUTED;
            c.drawText(right, L, y, W, 18, 'right');
            var rightW = c.measureTextWidth(right) + 10;
            // "Faltam N pontos" entre a barra e o nivel (encurta se nao couber).
            if (m.need !== null && m.need !== undefined) {
                var minBar = 60;
                var free = W - titleW - rightW - minBar;
                var needText = 'Faltam ' + m.need + (m.need === 1 ? ' ponto' : ' pontos');
                if (c.measureTextWidth(needText) + 10 > free) needText = 'Faltam ' + m.need;
                if (c.measureTextWidth(needText) + 10 > free) needText = '−' + m.need;
                var needW = c.measureTextWidth(needText) + 10;
                if (needW <= free) {
                    c.textColor = '#ffffff';
                    c.drawText(needText, L, y, W - rightW, 18, 'right');
                    rightW += needW;
                }
            }
            UI.drawBar(c, L + titleW, y + 7, Math.max(20, W - titleW - rightW), 5, m.rate);
            var ry = y + MASTERY_HEAD_H;
            var cols = masteryColumns(W);
            var colW = cols > 1 ? Math.floor((W - 6) / 2) : W;
            var self = this;
            data.rows.forEach(function (row, i) {
                var col = cols > 1 ? i % 2 : 0;
                var line = cols > 1 ? Math.floor(i / 2) : i;
                drawMasteryRow(self, row, L + col * (colW + 6), ry + line * (ROW_H + ROW_GAP), colW, m.maxed);
            });
        };

        proto.dtsiDrawChips = function (data, L, top, W) {
            var c = this.contents;
            c.fontSize = 13;
            c.textColor = UI.ACCENT;
            c.drawText('EFEITOS', L, top + 2, 70, 18);
            var x0 = L + c.measureTextWidth('EFEITOS') + 10;
            // O que nao cabe em uma linha vira outra pagina; a janela troca
            // de pagina sozinha (dtsiUpdateChipPage).
            var pages = layoutChips(c, data.chips, L + W - x0, 99).rows;
            if (pages.length > 1) pages = layoutChips(c, data.chips, L + W - x0 - 34, 99).rows;
            if (this._dtsiChipData !== data) {
                this._dtsiChipData = data;
                this._dtsiChipPage = 0;
                this._dtsiChipTimer = 0;
            }
            this._dtsiChipPages = pages.length;
            var page = pages.length ? this._dtsiChipPage % pages.length : 0;
            var x = x0;
            (pages[page] || []).forEach(function (item) {
                drawChip(c, item.chip, x, top, item.w);
                x += item.w + 6;
            });
            if (pages.length > 1) {
                c.fontSize = 12;
                c.textColor = UI.MUTED;
                c.drawText((page + 1) + '/' + pages.length, L, top, W, 22, 'right');
            }
        };

        // Troca a pagina dos EFEITOS a cada "Troca dos efeitos" segundos.
        proto.dtsiUpdateChipPage = function () {
            if (!this.visible || !(this._dtsiChipPages > 1)) return;
            this._dtsiChipTimer = (this._dtsiChipTimer || 0) + 1;
            if (this._dtsiChipTimer < _chipPageFrames) return;
            this._dtsiChipTimer = 0;
            this._dtsiChipPage = (this._dtsiChipPage + 1) % this._dtsiChipPages;
            this._key = null;
        };

        // Sem habilidade (resumo do personagem) nao ha paginas.
        var _redraw = proto.redraw;
        proto.redraw = function () {
            this._dtsiChipPages = 0;
            return _redraw.apply(this, arguments);
        };

        var _update = proto.update;
        proto.update = function () {
            this.dtsiUpdateChipPage();
            _update.call(this);
        };

        // Custo, alcance, acerto e critico (as mesmas contas do
        // SRPG_SkillStatusPanel que o DT_ActorMenus mostrava).
        proto.dtsiDrawCombat = function (actor, skill, data, L, top, W) {
            var c = this.contents;
            var cells = combatCells(actor, skill, data);
            var gap = 6;
            var cw = Math.floor((W - gap * (cells.length - 1)) / cells.length);
            cells.forEach(function (cellData, i) {
                var x = L + i * (cw + gap);
                UI.fillRoundRect(c, x, top, cw, 38, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
                c.fontSize = 11;
                c.textColor = UI.MUTED;
                c.drawText(cellData.label, x + 8, top + 2, cw - 16, 16);
                fitFont(c, cellData.value, cw - 16, 15, 10);
                c.textColor = cellData.color || '#ffffff';
                c.drawText(cellData.value, x + 8, top + 16, cw - 16, 20);
            });
        };
    }

    var MP_COLOR = '#c49bff';
    var BAD = '#ff9a9a';

    function combatCells(actor, skill, data) {
        var parts = [];
        var mp = actor.skillMpCost(skill);
        var tp = actor.skillTpCost(skill);
        var hp = actor.skillHpCost ? actor.skillHpCost(skill) : 0;
        if (mp > 0) parts.push({ text: mp + ' ' + TextManager.mpA, color: MP_COLOR });
        if (tp > 0) parts.push({ text: tp + ' ' + TextManager.tpA, color: GOOD });
        if (hp > 0) parts.push({ text: hp + ' ' + TextManager.hpA, color: '#ffb0b0' });
        var canPay = actor.canPaySkillCost(skill);
        var cost = {
            label: 'Custo',
            value: parts.length ? parts.map(function (p) { return p.text; }).join(' · ') : 'Grátis',
            color: parts.length ? (canPay ? parts[0].color : BAD) : '#ffffff'
        };
        var rangeText = '—';
        if (data.spec) {
            var min = data.spec.minRange;
            rangeText = min > 0 && min <= data.spec.range ? min + '-' + data.spec.range : String(data.spec.range);
            if (data.spec.area > 0) rangeText += ' · Área ' + data.spec.area;
        } else if (skill.scope === 11) {
            rangeText = 'Si mesmo';
        }
        var hasDamage = !!(skill.damage && skill.damage.type > 0);
        var hit = null;
        if (hasDamage || skill.successRate > 0) {
            try {
                var action = new Game_Action(actor);
                action.setItemObject(skill);
                hit = action.itemHit(actor);
            } catch (e) {
                hit = skill.successRate / 100;
            }
        }
        var critical = hasDamage && !!skill.damage.critical;
        return [
            cost,
            { label: 'Alcance', value: rangeText },
            { label: 'Acerto', value: hit === null ? '—' : Math.floor(hit * 100) + '%' },
            { label: 'Crítico', value: critical ? 'Sim' : 'Não', color: critical ? GOOD : '#ffffff' }
        ];
    }

    function masteryState(actor, skill) {
        if (!actor || !actor.skillMasteryLevel || !(skill.masteryMaxLevel > 0)) return null;
        var maxed = actor.isMaxedSkillMasteryLevel(skill);
        // Pontos (usos) que faltam para o proximo nivel.
        var need = null;
        if (!maxed && actor.skillMasteryUsageMax && actor.skillMasteryUses) {
            need = Math.max(0, Math.ceil(actor.skillMasteryUsageMax(skill) - actor.skillMasteryUses(skill)));
            if (!isFinite(need)) need = null;
        }
        return {
            level: actor.skillMasteryLevel(skill),
            max: skill.masteryMaxLevel,
            maxed: maxed,
            need: need,
            rate: maxed ? 1 : Math.max(0, Math.min(1, actor.skillMasteryRate(skill)))
        };
    }

    //=========================================================================
    // Prevista do Criador do Banco de Dados: a janela de detalhes desenhada
    // fora da tela, como imagem.
    //=========================================================================

    function renderCard(battler, skill, opts) {
        opts = opts || {};
        if (!Detail) return { error: 'DT_ActorMenus não está carregado' };
        var w = opts.width || 380;
        var h = opts.height || 420;
        var win = new Detail(0, 0, w, h, !!opts.battle);
        var probe = {
            _actor: battler,
            index: function () { return 0; },
            maxItems: function () { return 1; }
        };
        win._list = probe;
        win._item = skill;
        var bitmap = win.contents;
        var pages = [];
        // Uma imagem por pagina dos EFEITOS.
        var run = function () {
            win._key = null;
            win._dtsiKey = null;
            win.redraw(battler, skill);
            pages.push(bitmap._canvas.toDataURL('image/png'));
            for (var p = 1; p < Math.min(win._dtsiChipPages || 1, 20); p++) {
                win._dtsiChipPage = p;
                win.redraw(battler, skill);
                pages.push(bitmap._canvas.toDataURL('image/png'));
            }
        };
        if (opts.level !== undefined && opts.level !== null) withLevel(battler, skill, opts.level, run); else run();
        var result = { image: pages[0], pages: pages, width: bitmap.width, height: bitmap.height };
        if (bitmap.destroy) bitmap.destroy();
        return result;
    }

    window.DTSkillInfo = {
        Core: Core,
        infoOf: infoOf,
        masteryRows: masteryRows,
        levelChanges: levelChanges,
        stateChips: stateChips,
        rangeSpec: rangeSpec,
        drawRangeGrid: drawRangeGrid,
        renderCard: renderCard,
        withLevel: withLevel
    };
})();
