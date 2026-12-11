//=============================================================================
// DT_Digivolve.js
//=============================================================================
/*:
 * @plugindesc v1.3 Digievolucao (efeito shinka) no Visual DigiTati: a
 * unidade vira dados no mapa e renasce num corte de tela cheia.
 * @author Walter
 *
 * @param Default Color
 * @text Cor padrao
 * @type select
 * @option ciano
 * @option dourado
 * @option vermelho
 * @option roxo
 * @desc Cor quando o comando nao informa outra e o personagem nao tem cor
 * propria (DT_CharacterColors).
 * @default ciano
 *
 * @param Tag
 * @text Selo do corte
 * @desc Texto pequeno no canto do corte de tela cheia.
 * @default D-TERMINAL · EFEITO SHINKA
 *
 * @param Shinka Word
 * @text Palavra da evolucao
 * @desc Aparece depois do nome do Digimon antigo (ex.: KOEMON SHINKA).
 * @default SHINKA
 *
 * @param Progress Text
 * @text Texto da barra
 * @desc Rotulo da barra de progresso enquanto os dados sao reescritos.
 * @default REESCREVENDO DADOS DIGITAIS
 *
 * @param Digimoji Intensity
 * @text Intensidade dos digimojis
 * @type number
 * @min 0
 * @desc Chuva de digimojis no fundo do corte, em %. 0 = sem. Usa os
 * digimojis do DT_TitleScreen.
 * @default 90
 *
 * @param Start SE
 * @text Som: inicio
 * @type file
 * @dir audio/se/
 * @require 1
 * @desc Dados se juntando em volta da unidade no mapa.
 * @default Resonance
 *
 * @param Open SE
 * @text Som: abre o corte
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Flash3
 *
 * @param Break SE
 * @text Som: forma antiga se desfaz
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Break
 *
 * @param Evolve SE
 * @text Som: evolucao
 * @type file
 * @dir audio/se/
 * @require 1
 * @desc Toca quando a nova forma comeca a se montar.
 * @default Digimon Tamers Evolution Sound
 *
 * @param Reveal SE
 * @text Som: nova forma revelada
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Crash
 *
 * @param Arrive SE
 * @text Som: chegada no mapa
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Flash3
 *
 * @param Dark Shinka
 * @text Dark shinka
 *
 * @param Dark Color
 * @parent Dark Shinka
 * @text Cor
 * @type select
 * @option roxo
 * @option vermelho
 * @option ciano
 * @option dourado
 * @desc Cor da evolucao corrompida (a do personagem nao e usada).
 * @default roxo
 *
 * @param Dark Tag
 * @parent Dark Shinka
 * @text Selo do corte
 * @default D-TERMINAL · ALERTA: DADOS CORROMPIDOS
 *
 * @param Dark Word
 * @parent Dark Shinka
 * @text Palavra da evolucao
 * @default DARK SHINKA
 *
 * @param Dark Progress Text
 * @parent Dark Shinka
 * @text Texto da barra
 * @default CORROMPENDO DADOS DIGITAIS
 *
 * @param Dark Start SE
 * @parent Dark Shinka
 * @text Som: inicio
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Darkness3
 *
 * @param Dark Reveal SE
 * @parent Dark Shinka
 * @text Som: nova forma revelada
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Darkness5
 *
 * @param Dark Pitch
 * @parent Dark Shinka
 * @text Tom dos outros sons
 * @type number
 * @min 50
 * @max 150
 * @desc Os demais sons da evolucao normal tocam neste tom (100 = normal).
 * @default 80
 *
 * @param DNA Shinka
 * @text DNA shinka (jogress)
 *
 * @param DNA Color
 * @parent DNA Shinka
 * @text Cor da fusao
 * @type select
 * @option dourado
 * @option ciano
 * @option vermelho
 * @option roxo
 * @desc Cor do corte e da nova forma. Cada Digimon que se funde usa a
 * cor do seu personagem (sem ela: ciano e vermelho).
 * @default dourado
 *
 * @param DNA Tag
 * @parent DNA Shinka
 * @text Selo do corte
 * @default D-TERMINAL · DNA SHINKA
 *
 * @param DNA Word
 * @parent DNA Shinka
 * @text Palavra da evolucao
 * @default JOGRESS SHINKA
 *
 * @param DNA Progress Text
 * @parent DNA Shinka
 * @text Texto da barra
 * @default FUNDINDO DADOS DIGITAIS
 *
 * @help
 * ============================================================================
 * Digievolucao
 * ============================================================================
 *
 * Linha do tempo:
 *
 *   1. No mapa: a tela escurece em volta da unidade, digimojis convergem
 *      para ela, aneis de dados giram, a unidade fica branca e um feixe de
 *      luz sobe ate o topo da tela.
 *   2. O feixe se abre num corte de tela cheia (fundo do D-Terminal com
 *      chuva de digimojis). A arte do Digimon aparece, uma linha de
 *      varredura transforma a arte em holograma, ele brilha e se desfaz em
 *      blocos que espiralam para uma esfera de dados. "KOEMON SHINKA"
 *      decodifica embaixo.
 *   3. A esfera explode, os blocos montam a nova forma, a varredura sobe
 *      revelando as cores e o nome novo decodifica em destaque.
 *   4. O corte se fecha em cima da nova unidade, que surge no mapa com
 *      onda de choque e dados se espalhando.
 *
 * A troca das unidades (tirar o Digimon antigo, colocar o novo) continua
 * no evento, entre os dois comandos, e acontece com a tela coberta:
 *
 *   DTDigivolve Start 2 6
 *   ... comandos que trocam as unidades (sem esperas) ...
 *   DTDigivolve Reveal
 *
 * Start <de> <para> [cor] [evento N]
 *   <de>/<para>: id do ator (2), e<id> para inimigo (e14), m<id> para
 *   evento do mapa fora da batalha (m14; "m" = o proprio evento; "p" =
 *   jogador). m14:Nome define o nome mostrado (_ = espaco).
 *   A unidade no mapa e a do ator <de>: no SRPG, a do ActorToEvent; fora
 *   dele, o jogador/seguidor do ator ou o evento do mapa com o nome do
 *   Digimon (evento "Plotmon" para o ator Plotmon). "evento N" escolhe
 *   outro evento. Cor: ciano, dourado ou vermelho; sem cor, a do
 *   personagem <de> (DT_CharacterColors).
 *   O evento espera ate a tela estar coberta.
 *
 * Dark <de> <para> [cor] [evento N]
 *   Dark shinka (evolucao corrompida): igual ao Start, em roxo e preto, com
 *   interferencia na tela, pilar de escuridao no lugar do feixe e a unidade
 *   escurecendo. Termina com o mesmo Reveal.
 *     DTDigivolve Dark 4 e77
 *
 * DNA <de1> <de2> <para> [cor] [evento N] [evento2 N]
 *   DNA shinka (jogress): as duas unidades viram dados ligadas por um raio,
 *   as duas artes aparecem lado a lado e se desfazem numa esfera so, onde
 *   a nova forma se monta. "evento N" e "evento2 N" escolhem as unidades
 *   do primeiro e do segundo Digimon. Termina com o mesmo Reveal; antes
 *   dele, o evento some com as duas unidades e mostra a nova.
 *     DTDigivolve DNA m8:Bancho_Leomon m10:Darkdramon m9:Chaosmon
 *     ... sumir com os eventos 8 e 10, mostrar o 9 ...
 *     DTDigivolve Reveal
 *   Alias: DTDigivolve Jogress ...
 *
 * Fora da batalha (eventos comuns do mapa):
 *   DTDigivolve Start m:Koemon m:Greymon dourado
 *   ... Set Move Route > Change Image do evento ...
 *   DTDigivolve Reveal
 *   Se <de> e <para> forem o mesmo evento, informe o nome depois do ":",
 *   senao os dois usam o nome do evento e o texto nao muda.
 *
 * Reveal [evento]
 *   Revela a nova forma. A nova unidade e a do <para> (achada como acima;
 *   sem ela, a mesma do inicio); informe o evento se for outro: 14, m14,
 *   evento 14 ou p (jogador). O evento espera a animacao terminar.
 *
 * Imagem: img/sv_enemies/<Nome>.png (ou img/enemies/). Sem ela, o sprite
 * de combate da unidade, de frente e ampliado sem suavizar (a nova forma
 * usa o sprite da nova unidade depois da troca). Para usar outra imagem
 * (pasta dentro de img/), no ator/inimigo (ou na nota do evento do mapa):
 *   <DT Digivolve Art: pictures/Arquivo>
 *
 * Confirmar adianta (depois do inicio de cada parte).
 *
 * Teste pelo console (F8), sem mexer nas unidades:
 *   DTDigivolve.preview(2, 6)          unidade do ator 2 (ou o jogador)
 *   DTDigivolve.preview(2, 6, 13)      no evento 13
 *   DTDigivolve.preview(2, 6, 0, 'dourado')
 *   DTDigivolve.preview('m14:Koemon', 'm14:Greymon')
 *   DTDigivolve.previewDark(4, 'e77')
 *   DTDigivolve.previewDna('m8:Bancho_Leomon', 'm10:Darkdramon', 'm9:Chaosmon')
 *   DTDigivolve.previewDna(a, b, para, eventoA, eventoB, cor)
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu e DT_TitleScreen.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawCorners) {
        console.error('DT_Digivolve: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_Digivolve');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _defaultColor = paramText('Default Color', 'ciano').toLowerCase();
    var _tag = paramText('Tag', 'D-TERMINAL · EFEITO SHINKA');
    var _word = paramText('Shinka Word', 'SHINKA');
    var _progressText = paramText('Progress Text', 'REESCREVENDO DADOS DIGITAIS');
    var _digimojiPower = Math.max(0, paramNumber('Digimoji Intensity', 90)) / 100;
    var _darkColor = paramText('Dark Color', 'roxo').toLowerCase();
    var _dnaColor = paramText('DNA Color', 'dourado').toLowerCase();
    var _darkPitch = paramNumber('Dark Pitch', 80);

    // Textos de cada modo (normal, dark shinka, DNA shinka).
    var MODES = {
        normal: { tag: _tag, word: _word, progress: _progressText },
        dark: {
            tag: paramText('Dark Tag', 'D-TERMINAL · ALERTA: DADOS CORROMPIDOS'),
            word: paramText('Dark Word', 'DARK SHINKA'),
            progress: paramText('Dark Progress Text', 'CORROMPENDO DADOS DIGITAIS')
        },
        dna: {
            tag: paramText('DNA Tag', 'D-TERMINAL · DNA SHINKA'),
            word: paramText('DNA Word', 'JOGRESS SHINKA'),
            progress: paramText('DNA Progress Text', 'FUNDINDO DADOS DIGITAIS')
        }
    };

    var SOUNDS = {
        start: { name: paramText('Start SE', 'Resonance'), volume: 85 },
        open: { name: paramText('Open SE', 'Flash3'), volume: 85 },
        shatter: { name: paramText('Break SE', 'Break'), volume: 90 },
        evolve: { name: paramText('Evolve SE', 'Digimon Tamers Evolution Sound'), volume: 100 },
        reveal: { name: paramText('Reveal SE', 'Crash'), volume: 75 },
        arrive: { name: paramText('Arrive SE', 'Flash3'), volume: 70 }
    };

    // Na dark shinka estes trocam; os outros tocam no tom do Dark Pitch.
    var DARK_SOUNDS = {
        start: { name: paramText('Dark Start SE', 'Darkness3'), volume: 90 },
        reveal: { name: paramText('Dark Reveal SE', 'Darkness5'), volume: 85 }
    };

    // hue = giro de matiz dos digimojis (que sao ciano) para a cor do tema.
    var THEMES = {
        ciano: { color: UI.ACCENT, rgb: '79, 216, 255', light: '#d4f6ff', deep: '#2a7fff', hue: 0 },
        dourado: { color: UI.GOLD, rgb: '255, 196, 64', light: '#fff0c4', deep: '#ff8a1e', hue: -150 },
        vermelho: { color: UI.POWER, rgb: '255, 122, 122', light: '#ffe0e0', deep: '#c0304a', hue: 160 },
        roxo: { color: '#b866ff', rgb: '184, 102, 255', light: '#ecd6ff', deep: '#5b1f9e', hue: 79 }
    };

    // Cor da interferencia na dark shinka (copia deslocada, faixas, palavra).
    var GLITCH = { color: '#ff2a4a', rgb: '255, 42, 74', light: '#ffd0d8', deep: '#7a0a1e', hue: 160 };

    var DIM = 215;          // escurecido do mapa em volta da unidade
    var DIM_DARK = 235;
    var SIDE_FIT = 0.84;    // na DNA, cada arte cabe em ART_BOX * SIDE_FIT
    var HELIX_DOTS = 12;
    var PAD = 14;           // margem do brilho em volta do holograma
    var CELL = 16;          // blocos em que a arte se desfaz
    var ART_BOX = 300;      // a arte cabe neste quadrado
    var GLOBE_R = 104;
    var MAP_GLYPHS = 34;
    var BURST_GLYPHS = 28;
    var HEX = '0123456789ABCDEF';

    // Primeira parte (Start), em quadros.
    var T = {
        dimIn: 28,
        whiteFrom: 6,
        whiteTo: 44,
        beamFrom: 12,
        beamTo: 50,
        openAt: 48,
        openLen: 18,
        covered: 70,        // o evento continua daqui (troca das unidades)
        artIn: 60,
        artInLen: 18,
        nameAt: 70,
        scanAt: 84,
        scanLen: 36,
        chargeAt: 120,
        chargeLen: 14,
        breakAt: 134,
        orbAt: 140,
        globeAt: 150,
        holdMin: 184,       // a revelacao nunca comeca antes disto
        holdMax: 780,       // sem Reveal, revela sozinho
        skipAfter: 40
    };

    // Segunda parte (Reveal), em quadros.
    var R = {
        orbLen: 18,
        scanAt: 40,
        scanLen: 26,
        popAt: 66,
        nameAt: 68,
        lineUp: 22,
        closeAt: 140,
        closeLen: 18,
        arriveAt: 158,
        end: 206,
        waitArt: 90,        // espera maxima pela arte da nova forma
        skipAfter: 30
    };

    function clamp01(t) {
        return Math.max(0, Math.min(1, t));
    }

    function ease(t) {
        t = clamp01(t);
        return 1 - Math.pow(1 - t, 3);
    }

    function easeIn(t) {
        t = clamp01(t);
        return t * t;
    }

    function easeInOut(t) {
        t = clamp01(t);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function easeOutBack(t) {
        t = clamp01(t);
        var c = 1.70158;
        return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
    }

    // Pico que decai: 0 fora de [at, at + len].
    function pulse(f, at, len, peak) {
        var k = (f - at) / len;
        return k < 0 || k > 1 ? 0 : peak * (1 - ease(k));
    }

    function randomRange(a, b) {
        return a + Math.random() * (b - a);
    }

    // Cor do comando; sem ela, a do modo (dark/DNA) ou a do personagem que
    // evolui (DT_CharacterColors); sem grupo, a cor padrao.
    function themeOf(name, info, mode) {
        var key = String(name || '').toLowerCase();
        if (THEMES[key]) return THEMES[key];
        if (mode === 'dark') return THEMES[_darkColor] || THEMES.roxo;
        if (mode === 'dna') return THEMES[_dnaColor] || THEMES.dourado;
        return ownTheme(info, THEMES[_defaultColor] || THEMES.ciano);
    }

    function ownTheme(info, fallback) {
        var actor = info && info.actorId ? $gameActors.actor(info.actorId) : null;
        var t = actor && UI.characterTheme ? UI.characterTheme(actor) : null;
        return t ? themeFromUi(t) : fallback;
    }

    // Tema do DTUI -> tema da animacao. Os digimojis sao ciano (matiz ~193):
    // giram para o matiz da cor; cor quase sem saturacao (branco) = cinza.
    function themeFromUi(t) {
        var c = t.rgb.split(',').map(Number);
        var r = c[0] / 255;
        var g = c[1] / 255;
        var b = c[2] / 255;
        var max = Math.max(r, g, b);
        var min = Math.min(r, g, b);
        var l = (max + min) / 2;
        var d = max - min;
        var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        var h = 0;
        if (d > 0) {
            if (max === r) h = 60 * (((g - b) / d) % 6);
            else if (max === g) h = 60 * ((b - r) / d + 2);
            else h = 60 * ((r - g) / d + 4);
        }
        // Croma baixo (branco/cinza) = sem matiz, mesmo com "saturacao" alta.
        var mono = s < 0.25 || d < 0.15;
        return { color: t.color, rgb: t.rgb, light: t.light, deep: t.deep, hue: mono ? 0 : h - 193, mono: mono };
    }

    // Diferenca entre duas cores (soma das diferencas de R, G e B).
    function toneDistance(a, b) {
        var x = a.rgb.split(',').map(Number);
        var y = b.rgb.split(',').map(Number);
        return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
    }

    // DNA com as duas cores iguais: a cor da lista mais diferente da primeira.
    function farthestTheme(theme) {
        var best = THEMES.ciano;
        Object.keys(THEMES).forEach(function (key) {
            if (toneDistance(THEMES[key], theme) > toneDistance(best, theme)) best = THEMES[key];
        });
        return best;
    }

    function rgba(theme, alpha) {
        return 'rgba(' + theme.rgb + ', ' + alpha + ')';
    }

    function hexRgb(hex) {
        var n = parseInt(String(hex).slice(1), 16);
        return [n >> 16 & 255, n >> 8 & 255, n & 255];
    }

    function makeCanvas(w, h) {
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w));
        canvas.height = Math.max(1, Math.round(h));
        return canvas;
    }

    // O MPP_EncounterEffect define Bitmap#destroy, que quebra se chamado duas
    // vezes no mesmo bitmap; so destroi enquanto o canvas ainda existe.
    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    function plainName(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\./g, '').trim();
    }

    function playSound(key, mode) {
        var dark = mode === 'dark';
        var se = dark && DARK_SOUNDS[key] ? DARK_SOUNDS[key] : SOUNDS[key];
        var pitch = dark && !DARK_SOUNDS[key] ? _darkPitch : 100;
        if (se && se.name) AudioManager.playSe({ name: se.name, volume: se.volume, pitch: pitch, pan: 0 });
    }

    // Texto com algumas letras trocadas por hexadecimal (dark shinka).
    function corruptText(text, count) {
        var chars = String(text).split('');
        for (var i = 0; i < count && chars.length; i++) {
            var k = Math.randomInt(chars.length);
            if (chars[k] !== ' ') chars[k] = HEX.charAt(Math.randomInt(HEX.length));
        }
        return chars.join('');
    }

    function isSrpg() {
        return !!($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    }

    //=========================================================================
    // Digimon (ator, inimigo ou evento do mapa) e sua arte
    //=========================================================================

    function fileExists(relPath) {
        if (!Utils.isNwjs()) return false;
        try {
            var path = require('path');
            var base = path.dirname(process.mainModule.filename);
            return require('fs').existsSync(path.join(base, relPath));
        } catch (e) {
            return false;
        }
    }

    function imageExt() {
        return typeof Decrypter !== 'undefined' && Decrypter.hasEncryptedImages ? '.rpgmvp' : '.png';
    }

    // Caminhos relativos a img/, sem extensao ("sv_enemies/Koemon"). Arquivo
    // inexistente nao e carregado (o MV mostraria a tela de erro).
    function firstArt(noteArt, candidates) {
        if (noteArt) return noteArt;
        for (var i = 0; i < candidates.length; i++) {
            if (candidates[i] && fileExists('img/' + candidates[i] + imageExt())) return candidates[i];
        }
        return '';
    }

    function loadArt(relPath) {
        var cut = relPath.lastIndexOf('/');
        var folder = 'img/' + (cut >= 0 ? relPath.slice(0, cut + 1) : '');
        var file = cut >= 0 ? relPath.slice(cut + 1) : relPath;
        return ImageManager.loadBitmap(folder, file, 0, true);
    }

    // Unidade fora da batalha: "m14" = evento 14 do mapa, "p" = jogador;
    // "m14:Nome_Novo" define o nome mostrado (_ vira espaco).
    function mapUnitOf(kind, id, label) {
        var character = kind === 'p' ? $gamePlayer : ($gameMap ? $gameMap.event(id) : null);
        if (!character) return null;
        var data = kind === 'm' && $dataMap && $dataMap.events ? $dataMap.events[id] : null;
        var info = {
            name: '', art: '', actorId: 0, enemyId: 0,
            charName: character.characterName(), charIndex: character.characterIndex(),
            bitmap: null, mapEvent: true, mapEventId: kind === 'p' ? -1 : id
        };
        var name = label ? String(label).replace(/_/g, ' ') : '';
        if (!name && data && data.name && !/^EV\d+$/i.test(data.name)) name = data.name;
        if (!name && kind === 'p' && $gameParty.leader()) name = $gameParty.leader().name();
        if (!name) name = String(info.charName || '').replace(/^[!$]+/, '');
        info.name = plainName(name);
        var note = data ? /<DT Digivolve Art:\s*([^>]+)>/i.exec(data.note || '') : null;
        info.art = firstArt(note ? note[1].trim() : '',
            ['sv_enemies/' + info.name, 'enemies/' + info.name]);
        return info;
    }

    // spec: 2 / "2" / "a2" = ator 2; "e14" = inimigo 14; "m14" = evento 14 do
    // mapa; "p" = jogador; outro texto = so o nome (procura a arte por ele).
    function digimonOf(spec) {
        if (spec && typeof spec === 'object') return spec;
        var text = String(spec === undefined || spec === null ? '' : spec).trim();
        if (!text) return null;
        var mm = /^([mp])(\d*)(?::(.+))?$/i.exec(text);
        if (mm) return mapUnitOf(mm[1].toLowerCase(), Number(mm[2] || 0), mm[3]);
        var m = /^([ae]?)(\d+)$/i.exec(text);
        var info = { name: '', art: '', actorId: 0, enemyId: 0, charName: '', charIndex: 0, bitmap: null };
        var data = null;
        if (m && m[1].toLowerCase() === 'e') {
            data = $dataEnemies[Number(m[2])];
            if (!data) return null;
            info.enemyId = data.id;
            info.name = data.name;
        } else if (m) {
            data = $dataActors[Number(m[2])];
            if (!data) return null;
            var actor = $gameActors.actor(data.id);
            info.actorId = data.id;
            info.name = actor ? actor.name() : data.name;
            info.charName = actor ? actor.characterName() : data.characterName;
            info.charIndex = actor ? actor.characterIndex() : data.characterIndex;
        } else {
            info.name = text;
        }
        info.name = plainName(info.name);
        var note = data ? /<DT Digivolve Art:\s*([^>]+)>/i.exec(data.note || '') : null;
        var candidates = [];
        if (data && info.enemyId && data.battlerName) {
            candidates.push('sv_enemies/' + data.battlerName, 'enemies/' + data.battlerName);
        }
        candidates.push('sv_enemies/' + info.name, 'enemies/' + info.name);
        info.art = firstArt(note ? note[1].trim() : '', candidates);
        return info;
    }

    // Unidade no mapa do Digimon (evento do mapa, jogador ou, no SRPG, evento
    // do ator).
    function characterOf(info) {
        if (!info || !$gameMap) return null;
        if (info.mapEvent) {
            return info.mapEventId < 0 ? $gamePlayer : ($gameMap.event(info.mapEventId) || null);
        }
        if (info.actorId && isSrpg() && $gameSystem.ActorToEvent) {
            var eventId = $gameSystem.ActorToEvent(info.actorId);
            var event = eventId ? $gameMap.event(eventId) : null;
            if (event && !event.isErased()) return event;
        }
        var leader = $gameParty.leader();
        if (info.actorId && leader && leader.actorId() === info.actorId) return $gamePlayer;
        var follower = info.actorId ? followerOf(info.actorId) : null;
        if (follower) return follower;
        // Fora da batalha: evento do mapa com o nome do Digimon ("Plotmon").
        return isSrpg() ? null : eventNamed(info.name);
    }

    function followerOf(actorId) {
        var list = $gamePlayer.followers().visibleFollowers();
        for (var i = 0; i < list.length; i++) {
            var actor = list[i].actor();
            if (actor && actor.actorId() === actorId) return list[i];
        }
        return null;
    }

    // Prefere o evento com grafico na pagina atual.
    function eventNamed(name) {
        var key = plainName(name).toLowerCase();
        if (!key) return null;
        var matches = $gameMap.events().filter(function (event) {
            var data = event.event();
            return data && !event.isErased() && plainName(data.name).toLowerCase() === key;
        });
        var shown = matches.filter(function (event) {
            return !!event.characterName();
        });
        return shown[0] || matches[0] || null;
    }

    // Unidade do Reveal: "14", "m14", "evento 14" ou "p" (jogador).
    function revealCharacter(tokens) {
        var text = tokens.join(' ').trim().toLowerCase().replace(/^(?:evento|event|ev)[\s:=]*/, '');
        if (text === 'p') return $gamePlayer;
        var m = /^m?(\d+)$/.exec(text);
        return m ? $gameMap.event(Number(m[1])) || null : null;
    }

    function characterSprite(character) {
        var scene = SceneManager._scene;
        var set = scene && scene._spriteset;
        if (!character || !set || !set._characterSprites) return null;
        var list = set._characterSprites;
        for (var i = 0; i < list.length; i++) {
            if (list[i]._character === character) return list[i];
        }
        return null;
    }

    //=========================================================================
    // Digimojis (do DT_TitleScreen, se estiver instalado)
    //=========================================================================

    var _glyphCache = {};

    // Linha clara do atlas pintada com a cor do tema.
    function tintedGlyphs(color) {
        if (_glyphCache[color]) return _glyphCache[color];
        var title = window.DT_TitleScreen;
        var atlas = title && title.glyphAtlas ? title.glyphAtlas() : null;
        var bitmap;
        if (atlas && atlas.count) {
            var cw = Math.floor(atlas.bitmap.width / atlas.count);
            var ch = Math.floor(atlas.bitmap.height / 3);
            bitmap = new Bitmap(atlas.count * cw, ch);
            var ctx = bitmap._context;
            ctx.drawImage(atlas.bitmap._canvas, 0, ch, bitmap.width, ch, 0, 0, bitmap.width, ch);
            ctx.globalCompositeOperation = 'source-in';
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, bitmap.width, ch);
            ctx.globalCompositeOperation = 'source-over';
            bitmap._setDirty();
            _glyphCache[color] = { bitmap: bitmap, count: atlas.count, cw: cw, ch: ch };
        } else {
            // Sem o titulo: "0" e "1".
            bitmap = new Bitmap(64, 40);
            bitmap.fontSize = 30;
            bitmap.outlineWidth = 0;
            bitmap.textColor = color;
            bitmap.drawText('0', 0, 0, 32, 40, 'center');
            bitmap.drawText('1', 32, 0, 32, 40, 'center');
            _glyphCache[color] = { bitmap: bitmap, count: 2, cw: 32, ch: 40 };
        }
        return _glyphCache[color];
    }

    function setGlyph(sprite, glyphs) {
        var i = Math.randomInt(glyphs.count);
        sprite.setFrame(i * glyphs.cw, 0, glyphs.cw, glyphs.ch);
    }

    //=========================================================================
    // Desenhos
    //=========================================================================

    function strokeCircle(ctx, cx, cy, r, color, width, glow, blur) {
        ctx.save();
        ctx.shadowColor = glow || color;
        ctx.shadowBlur = blur || 0;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    function drawBackdrop(bitmap, theme, dark) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        bitmap.fillAll(dark ? 'rgb(7, 2, 11)' : 'rgb(4, 9, 20)');
        var glow = ctx.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, Math.max(w, h) * 0.62);
        glow.addColorStop(0, rgba(theme, dark ? 0.2 : 0.24));
        glow.addColorStop(0.5, rgba(theme, dark ? 0.05 : 0.07));
        glow.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        var x;
        var y;
        if (dark) {
            // Brilho vermelho vindo de baixo e grade com falhas.
            var under = ctx.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, h * 0.75);
            under.addColorStop(0, rgba(GLITCH, 0.16));
            under.addColorStop(1, rgba(GLITCH, 0));
            ctx.fillStyle = under;
            ctx.fillRect(0, 0, w, h);
            for (x = 0; x < w; x += 48) {
                for (y = 0; y < h; y += 48) {
                    if (Math.random() < 0.8) bitmap.fillRect(x, y, 1, 48, rgba(theme, 0.05));
                    if (Math.random() < 0.8) bitmap.fillRect(x, y, 48, 1, rgba(theme, 0.05));
                }
            }
        } else {
            for (x = 0; x < w; x += 48) bitmap.fillRect(x, 0, 1, h, rgba(theme, 0.06));
            for (y = 0; y < h; y += 48) bitmap.fillRect(0, y, w, 1, rgba(theme, 0.06));
        }
        for (y = 0; y < h; y += 4) bitmap.fillRect(0, y, w, 1, rgba(theme, 0.025));
        if (dark) {
            // Blocos de dados corrompidos espalhados.
            for (var i = 0; i < 46; i++) {
                var bw = Math.round(randomRange(8, 70));
                var bh = Math.round(randomRange(3, 12));
                var tone = Math.random() < 0.35 ? GLITCH : theme;
                bitmap.fillRect(Math.randomInt(w), Math.randomInt(h), bw, bh, rgba(tone, randomRange(0.04, 0.14)));
            }
        }
        bitmap.gradientFillRect(0, 0, w, 110, 'rgba(0, 0, 0, 0.5)', 'rgba(0, 0, 0, 0)', true);
        bitmap.gradientFillRect(0, h - 110, w, 110, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.5)', true);
        UI.drawCorners(bitmap, 14, 14, w - 28, h - 28, 26, rgba(theme, 0.6));
    }

    // Escurecido com um furo redondo no centro; feito em meia resolucao e
    // esticado 2x (cobre a tela de qualquer ponto dela).
    function drawDim(bitmap, rgb) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        var g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 118);
        g.addColorStop(0, 'rgba(' + rgb + ', 0)');
        g.addColorStop(0.3, 'rgba(' + rgb + ', 0)');
        g.addColorStop(1, 'rgba(' + rgb + ', 1)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        bitmap._setDirty();
    }

    // Circulo digital no chao: aneis, hexagono e marcas.
    function drawSigil(bitmap, theme) {
        var ctx = bitmap._context;
        var c = bitmap.width / 2;
        strokeCircle(ctx, c, c, 92, theme.color, 3, theme.color, 10);
        strokeCircle(ctx, c, c, 70, rgba(theme, 0.6), 1.5);
        ctx.save();
        ctx.strokeStyle = rgba(theme, 0.85);
        ctx.lineWidth = 2;
        ctx.beginPath();
        var i;
        for (i = 0; i <= 6; i++) {
            var a = i / 6 * Math.PI * 2 - Math.PI / 2;
            var px = c + Math.cos(a) * 82;
            var py = c + Math.sin(a) * 82;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = theme.light;
        for (i = 0; i < 6; i++) {
            var b = i / 6 * Math.PI * 2 - Math.PI / 2;
            ctx.fillRect(c + Math.cos(b) * 82 - 3, c + Math.sin(b) * 82 - 3, 6, 6);
        }
        ctx.strokeStyle = rgba(theme, 0.7);
        ctx.lineWidth = 1.5;
        for (i = 0; i < 36; i++) {
            var t = i / 36 * Math.PI * 2;
            var r0 = i % 3 === 0 ? 58 : 63;
            ctx.beginPath();
            ctx.moveTo(c + Math.cos(t) * r0, c + Math.sin(t) * r0);
            ctx.lineTo(c + Math.cos(t) * 68, c + Math.sin(t) * 68);
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
    }

    // Anel tracejado (o tracejado deixa ver o giro).
    function drawGyro(bitmap, theme) {
        var ctx = bitmap._context;
        var c = bitmap.width / 2;
        ctx.save();
        ctx.shadowColor = theme.color;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = 3;
        ctx.setLineDash([22, 10, 6, 10]);
        ctx.beginPath();
        ctx.arc(c, c, 62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = theme.light;
        for (var i = 0; i < 4; i++) {
            var a = i / 4 * Math.PI * 2;
            ctx.fillRect(c + Math.cos(a) * 62 - 4, c + Math.sin(a) * 62 - 4, 8, 8);
        }
        ctx.restore();
        bitmap._setDirty();
    }

    // Feixe vertical: forte embaixo, some em cima e nas laterais, com miolo
    // branco.
    function drawBeam(bitmap, theme) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        ctx.save();
        var v = ctx.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, rgba(theme, 0.15));
        v.addColorStop(0.7, rgba(theme, 0.55));
        v.addColorStop(1, rgba(theme, 0.9));
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(w / 2 - 4, 0, 8, h);
        ctx.globalCompositeOperation = 'destination-in';
        var side = ctx.createLinearGradient(0, 0, w, 0);
        side.addColorStop(0, 'rgba(0, 0, 0, 0)');
        side.addColorStop(0.5, 'rgba(0, 0, 0, 1)');
        side.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = side;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        bitmap._setDirty();
    }

    // Pilar de escuridao (dark shinka, mistura normal): escuro embaixo, com
    // fio da cor do tema no meio.
    function drawDarkBeam(bitmap, theme) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        ctx.save();
        var v = ctx.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, 'rgba(40, 6, 70, 0.3)');
        v.addColorStop(0.7, 'rgba(34, 4, 58, 0.85)');
        v.addColorStop(1, 'rgba(20, 0, 34, 1)');
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = rgba(theme, 0.35);
        ctx.fillRect(w / 2 - 16, 0, 3, h);
        ctx.fillRect(w / 2 + 13, 0, 3, h);
        ctx.fillStyle = rgba(theme, 0.6);
        ctx.fillRect(w / 2 - 7, 0, 2, h);
        ctx.fillRect(w / 2 + 5, 0, 2, h);
        ctx.fillStyle = rgba(GLITCH, 0.9);
        ctx.fillRect(w / 2 - 1, 0, 2, h);
        ctx.globalCompositeOperation = 'destination-in';
        var side = ctx.createLinearGradient(0, 0, w, 0);
        side.addColorStop(0, 'rgba(0, 0, 0, 0)');
        side.addColorStop(0.5, 'rgba(0, 0, 0, 1)');
        side.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = side;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        bitmap._setDirty();
    }

    // Ponto da dupla helice (DNA shinka).
    function drawDot(bitmap, theme) {
        var ctx = bitmap._context;
        var c = bitmap.width / 2;
        var g = ctx.createRadialGradient(c, c, 0, c, c, c);
        g.addColorStop(0, 'rgba(255, 255, 255, 1)');
        g.addColorStop(0.35, rgba(theme, 0.95));
        g.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        bitmap._setDirty();
    }

    // Borda vertical do corte (gradiente horizontal com centro branco).
    function drawEdge(bitmap, theme) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        var g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, rgba(theme, 0));
        g.addColorStop(0.42, rgba(theme, 0.75));
        g.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
        g.addColorStop(0.58, rgba(theme, 0.75));
        g.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        bitmap._setDirty();
    }

    function drawRays(bitmap, theme) {
        var ctx = bitmap._context;
        var c = bitmap.width / 2;
        var g = ctx.createRadialGradient(c, c, 0, c, c, c);
        g.addColorStop(0, rgba(theme, 0.75));
        g.addColorStop(0.35, rgba(theme, 0.28));
        g.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = g;
        var count = 18;
        for (var i = 0; i < count; i++) {
            var a = i / count * Math.PI * 2;
            var half = (i % 2 === 0 ? 0.07 : 0.035);
            ctx.beginPath();
            ctx.moveTo(c, c);
            ctx.arc(c, c, c, a - half, a + half);
            ctx.closePath();
            ctx.fill();
        }
        bitmap._setDirty();
    }

    // Esfera de luz; na dark shinka, nucleo negro com borda do tema
    // (mistura normal).
    function drawOrb(bitmap, theme, dark) {
        var ctx = bitmap._context;
        var c = bitmap.width / 2;
        var g = ctx.createRadialGradient(c, c, 0, c, c, c);
        if (dark) {
            g.addColorStop(0, 'rgba(0, 0, 0, 1)');
            g.addColorStop(0.2, 'rgba(6, 0, 10, 1)');
            g.addColorStop(0.3, rgba(GLITCH, 0.9));
            g.addColorStop(0.38, rgba(theme, 0.75));
            g.addColorStop(0.62, rgba(theme, 0.2));
            g.addColorStop(1, rgba(theme, 0));
        } else {
            g.addColorStop(0, 'rgba(255, 255, 255, 1)');
            g.addColorStop(0.16, 'rgba(255, 255, 255, 0.95)');
            g.addColorStop(0.3, rgba(theme, 0.8));
            g.addColorStop(0.62, rgba(theme, 0.22));
            g.addColorStop(1, rgba(theme, 0));
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        bitmap._setDirty();
    }

    function drawRing(bitmap, theme, r, width, blur) {
        var c = bitmap.width / 2;
        strokeCircle(bitmap._context, c, c, r, theme.light, width, theme.color, blur);
        bitmap._setDirty();
    }

    // Linha de varredura: traco branco com brilho, some nas pontas.
    function drawScan(bitmap, theme) {
        var w = bitmap.width;
        var h = bitmap.height;
        var ctx = bitmap._context;
        ctx.save();
        var v = ctx.createLinearGradient(0, 0, 0, h);
        v.addColorStop(0, rgba(theme, 0));
        v.addColorStop(0.45, rgba(theme, 0.7));
        v.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
        v.addColorStop(0.55, rgba(theme, 0.7));
        v.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-in';
        var side = ctx.createLinearGradient(0, 0, w, 0);
        side.addColorStop(0, 'rgba(0, 0, 0, 0)');
        side.addColorStop(0.15, 'rgba(0, 0, 0, 1)');
        side.addColorStop(0.85, 'rgba(0, 0, 0, 1)');
        side.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = side;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        bitmap._setDirty();
    }

    // Moldura da arte: cantoneiras e marcas no meio de cada lado.
    function drawArtFrame(bitmap, theme) {
        var w = bitmap.width;
        var h = bitmap.height;
        UI.drawCorners(bitmap, 2, 2, w - 4, h - 4, 30, theme.color);
        var c = rgba(theme, 0.55);
        bitmap.fillRect(w / 2 - 10, 2, 20, 2, c);
        bitmap.fillRect(w / 2 - 10, h - 4, 20, 2, c);
        bitmap.fillRect(2, h / 2 - 10, 2, 20, c);
        bitmap.fillRect(w - 4, h / 2 - 10, 2, 20, c);
    }

    function drawTag(bitmap, theme, text) {
        var ctx = bitmap._context;
        bitmap.fontSize = 14;
        bitmap.outlineWidth = 0;
        var tw = Math.ceil(bitmap.measureTextWidth(text));
        ctx.save();
        ctx.fillStyle = theme.color;
        ctx.beginPath();
        ctx.moveTo(6, 11);
        ctx.lineTo(11, 6);
        ctx.lineTo(16, 11);
        ctx.lineTo(11, 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap.textColor = theme.color;
        bitmap.drawText(text, 24, 0, tw + 4, 22);
        var lx = 24 + tw + 12;
        if (lx < bitmap.width) {
            bitmap.gradientFillRect(lx, 10, bitmap.width - lx, 2, rgba(theme, 0.6), rgba(theme, 0), false);
        }
    }

    function alphaBounds(canvas) {
        var w = canvas.width;
        var h = canvas.height;
        var data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
        var minX = w;
        var minY = h;
        var maxX = -1;
        var maxY = -1;
        for (var y = 0; y < h; y++) {
            for (var x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] > 20) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX < 0) return null;
        minX = Math.max(0, minX - 1);
        minY = Math.max(0, minY - 1);
        return { x: minX, y: minY, w: Math.min(w, maxX + 2) - minX, h: Math.min(h, maxY + 2) - minY };
    }

    // Blocos com conteudo suficiente para valer um pedaco.
    function alphaCells(canvas) {
        var w = canvas.width;
        var h = canvas.height;
        var data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
        var cells = [];
        for (var cy = 0; cy < h; cy += CELL) {
            for (var cx = 0; cx < w; cx += CELL) {
                var hit = 0;
                var total = 0;
                for (var y = cy; y < Math.min(h, cy + CELL); y += 2) {
                    for (var x = cx; x < Math.min(w, cx + CELL); x += 2) {
                        total++;
                        if (data[(y * w + x) * 4 + 3] > 40) hit++;
                    }
                }
                if (total > 0 && hit / total > 0.12) cells.push({ x: cx, y: cy });
            }
        }
        return cells;
    }

    function silhouette(base, color) {
        var canvas = makeCanvas(base.width, base.height);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(base, 0, 0);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return canvas;
    }

    // Holograma: a arte pintada na cor do tema (mantendo luz e sombra), com
    // linhas de varredura e contorno claro com brilho.
    function drawHolo(bitmap, base, theme, pixel) {
        var w = base.width;
        var h = base.height;
        var tint = makeCanvas(w, h);
        var t = tint.getContext('2d');
        t.drawImage(base, 0, 0);
        t.globalCompositeOperation = 'color';
        t.fillStyle = theme.color;
        t.fillRect(0, 0, w, h);
        t.globalCompositeOperation = 'screen';
        t.fillStyle = rgba(theme, 0.25);
        t.fillRect(0, 0, w, h);
        t.globalCompositeOperation = 'destination-in';
        t.drawImage(base, 0, 0);
        t.globalCompositeOperation = 'destination-out';
        t.fillStyle = 'rgba(0, 0, 0, 0.5)';
        var step = pixel ? 4 : 3;
        for (var y = 0; y < h; y += step) t.fillRect(0, y, w, 1);

        var edge = silhouette(base, theme.light);
        var ctx = bitmap._context;
        ctx.save();
        ctx.shadowColor = theme.color;
        ctx.shadowBlur = 12;
        [[-2, 0], [2, 0], [0, -2], [0, 2]].forEach(function (o) {
            ctx.drawImage(edge, PAD + o[0], PAD + o[1]);
        });
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(edge, PAD, PAD);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.drawImage(tint, PAD, PAD);
        ctx.restore();
        bitmap._setDirty();
    }

    // Silhueta branca; na dark shinka, negra com brilho do tema.
    function drawWhite(bitmap, base, theme, dark) {
        var sil = silhouette(base, dark ? '#0a0010' : '#ffffff');
        var ctx = bitmap._context;
        ctx.save();
        ctx.shadowColor = dark ? theme.color : theme.light;
        ctx.shadowBlur = 16;
        ctx.drawImage(sil, PAD, PAD);
        ctx.drawImage(sil, PAD, PAD);
        ctx.restore();
        bitmap._setDirty();
    }

    //=========================================================================
    // Sprite_DTDecodeLine — texto que aparece como digimoji e trava na letra
    //=========================================================================

    function Sprite_DTDecodeLine() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDecodeLine.prototype = Object.create(Sprite.prototype);
    Sprite_DTDecodeLine.prototype.constructor = Sprite_DTDecodeLine;

    Sprite_DTDecodeLine.prototype.initialize = function (bitmap, theme) {
        Sprite.prototype.initialize.call(this, bitmap);
        this.anchor.x = 0.5;
        this.anchor.y = 0.5;
        this._theme = theme;
        this._chars = [];
        this._doneAt = 0;
        this._final = false;
        this._glitch = false;
    };

    // Dark shinka: depois de decodificar, letras voltam a ser digimoji por
    // alguns quadros.
    Sprite_DTDecodeLine.prototype.setGlitch = function (on) {
        this._glitch = !!on;
    };

    // Avanca as falhas; true se alguma letra mudou (redesenha so entao).
    Sprite_DTDecodeLine.prototype.rollGlitch = function () {
        var changed = false;
        this._chars.forEach(function (c) {
            if (c.ch === ' ') return;
            if (c.glitchFor > 0) {
                c.glitchFor--;
                if (c.glitchFor === 0) changed = true;
            } else if (Math.random() < 0.012) {
                c.glitchFor = 2 + Math.randomInt(5);
                c.glyph = -1;
                changed = true;
            }
        });
        return changed;
    };

    // parts = [{ text, color }]; step = quadros entre uma letra e a proxima.
    Sprite_DTDecodeLine.prototype.setup = function (parts, size, startAt, step) {
        var b = this.bitmap;
        var chars = [];
        parts.forEach(function (p) {
            String(p.text).split('').forEach(function (ch) {
                chars.push({ ch: ch, color: p.color });
            });
        });
        var spacing = 0;
        var total = function () {
            var sum = 0;
            chars.forEach(function (c) {
                sum += b.measureTextWidth(c.ch);
            });
            return sum + spacing * Math.max(0, chars.length - 1);
        };
        b.fontSize = size;
        spacing = Math.round(size * 0.08);
        while (size > 20 && total() > b.width - 32) {
            size -= 2;
            b.fontSize = size;
            spacing = Math.round(size * 0.08);
        }
        var x = (b.width - total()) / 2;
        var k = 0;
        var end = startAt;
        chars.forEach(function (c) {
            c.w = b.measureTextWidth(c.ch);
            c.x = x;
            c.glyph = -1;
            x += c.w + spacing;
            if (c.ch !== ' ') {
                c.startAt = startAt + k * step;
                c.lockAt = c.startAt + 5 + Math.randomInt(6);
                end = Math.max(end, c.lockAt);
                k++;
            }
        });
        this._chars = chars;
        this._size = size;
        this._startAt = startAt;
        this._doneAt = end + 4;
        this._final = false;
    };

    Sprite_DTDecodeLine.prototype.refresh = function (t) {
        if (this._chars.length === 0 || t < this._startAt) return;
        if (this._final && !(this._glitch && this.rollGlitch())) return;
        if (t > this._doneAt) this._final = true;
        var theme = this._theme;
        var glyphs = tintedGlyphs(theme.color);
        var broken = this._glitch ? tintedGlyphs(GLITCH.color) : null;
        var b = this.bitmap;
        var ctx = b._context;
        var h = b.height;
        var size = this._size;
        b.clear();
        b.fontSize = size;
        b.outlineColor = 'rgba(2, 8, 20, 0.92)';
        b.outlineWidth = 6;
        this._chars.forEach(function (c) {
            if (c.ch === ' ' || t < c.startAt) return;
            var set = c.glitchFor > 0 ? broken : glyphs;
            if (t >= c.lockAt && !(c.glitchFor > 0)) {
                b.textColor = t < c.lockAt + 3 ? theme.light : c.color;
                ctx.save();
                ctx.shadowColor = rgba(theme, 0.9);
                ctx.shadowBlur = 16;
                b.drawText(c.ch, c.x - 8, 0, c.w + 16, h, 'center');
                ctx.restore();
            } else if (set && set.count > 2) {
                if (c.glyph < 0 || t % 2 === 0) c.glyph = Math.randomInt(set.count);
                var dh = size * 1.05;
                var dw = dh * set.cw / set.ch;
                b.blt(set.bitmap, c.glyph * set.cw, 0, set.cw, set.ch,
                    c.x + (c.w - dw) / 2, (h - dh) / 2, dw, dh);
            } else {
                b.textColor = theme.color;
                b.drawText(HEX.charAt(Math.randomInt(HEX.length)), c.x - 8, 0, c.w + 16, h, 'center');
            }
        });
    };

    //=========================================================================
    // Sprite_DTDigivolve — a animacao inteira (mapa + corte)
    //=========================================================================

    function Sprite_DTDigivolve() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDigivolve.prototype = Object.create(Sprite.prototype);
    Sprite_DTDigivolve.prototype.constructor = Sprite_DTDigivolve;

    Sprite_DTDigivolve.prototype.initialize = function (opts) {
        Sprite.prototype.initialize.call(this);
        this._gw = Graphics.boxWidth;
        this._gh = Graphics.boxHeight;
        this._artX = Math.round(this._gw / 2);
        this._artY = Math.round(this._gh * 0.39);
        this._mode = MODES[opts.mode] ? opts.mode : 'normal';
        this._dark = this._mode === 'dark';
        this._dna = this._mode === 'dna' && !!opts.partner;
        if (this._mode === 'dna' && !this._dna) this._mode = 'normal';
        this._texts = MODES[this._mode];
        this._theme = themeOf(opts.color, opts.from, this._mode);
        // Cor que cobre a unidade no mapa (branca; escura na dark shinka).
        this._unitTint = this._dark ? [24, 0, 36] : hexRgb(this._theme.light);
        this._glitchNow = 0;
        this._from = opts.from;
        this._to = opts.to;
        this._fromChar = opts.character || null;
        this._toChar = null;
        this._toTarget = null;
        this._preview = null;
        // Uma arte por Digimon que evolui (dois na DNA, lado a lado).
        this._slots = [{ info: this._from, character: this._fromChar, parts: null }];
        if (this._dna) {
            this._slots.push({ info: opts.partner, character: opts.partnerCharacter || null, parts: null });
            this._slots[0].theme = ownTheme(this._from, THEMES.ciano);
            this._slots[1].theme = ownTheme(opts.partner, THEMES.vermelho);
            if (toneDistance(this._slots[0].theme, this._slots[1].theme) < 160) {
                this._slots[1].theme = farthestTheme(this._slots[0].theme);
            }
        } else {
            this._slots[0].theme = this._theme;
        }
        this._slots.forEach(function (slot, i) {
            slot.x = this._dna ? Math.round(this._gw * (i === 0 ? 0.27 : 0.73)) : this._artX;
            slot.fit = this._dna ? SIDE_FIT : 1;
            slot.spinDir = i === 0 ? 1 : -1;
            if (slot.info.art) slot.info.bitmap = loadArt(slot.info.art);
        }, this);
        if (opts.preview && this._fromChar) {
            this._preview = {
                character: this._fromChar,
                name: this._fromChar.characterName(),
                index: this._fromChar.characterIndex(),
                swapped: false,
                other: null
            };
            var other = this._dna ? this._slots[1].character : null;
            if (other && other !== this._fromChar) {
                this._preview.other = other;
                this._preview.otherTransparent = other.isTransparent();
            }
        }
        this._t = 0;
        this._r = -1;
        this._revealWanted = false;
        this._revealWait = 0;
        this._finished = false;
        this._disposed = false;
        this._bitmaps = [];
        this._blends = [];
        this._played = {};
        this._toParts = null;
        this._slitX = this._gw / 2;
        if (this._to.art) this._to.bitmap = loadArt(this._to.art);
        this._glyphs = tintedGlyphs(this._theme.color);
        this.createMapLayer();
        this.createCut();
        this.createOverlay();
    };

    Sprite_DTDigivolve.prototype.ownBitmap = function (w, h) {
        var bitmap = new Bitmap(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
        this._bitmaps.push(bitmap);
        return bitmap;
    };

    function centered(sprite) {
        sprite.anchor.x = 0.5;
        sprite.anchor.y = 0.5;
        return sprite;
    }

    function additive(sprite) {
        sprite.blendMode = Graphics.BLEND_ADD;
        return sprite;
    }

    //-------------------------------------------------------------------------
    // Camada do mapa
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.createMapLayer = function () {
        var layer = new Sprite();
        this._mapLayer = layer;
        this.addChild(layer);

        var dimBitmap = this.ownBitmap(this._gw, this._gh);
        drawDim(dimBitmap, this._dark ? '6, 0, 10' : '2, 6, 16');
        this._dim = centered(new Sprite(dimBitmap));
        this._dim.scale.x = this._dim.scale.y = 2;
        this._dim.opacity = 0;
        layer.addChild(this._dim);

        // DNA: raio de dados ligando as duas unidades.
        this._link = null;
        if (this._dna) {
            var linkBitmap = this.ownBitmap(256, 28);
            drawScan(linkBitmap, this._theme);
            this._link = additive(new Sprite(linkBitmap));
            this._link.anchor.y = 0.5;
            this._link.opacity = 0;
            layer.addChild(this._link);
        }

        this._slots.forEach(function (slot) {
            slot.rig = this.createRig(layer, slot.theme);
        }, this);
        // A chegada usa a cor principal (na DNA, um conjunto proprio).
        this._arriveRig = this._dna ? this.createRig(layer, this._theme) : this._slots[0].rig;
    };

    // Efeitos do mapa em volta de uma unidade: circulo no chao, ondas de
    // choque, feixe, aneis e digimojis.
    Sprite_DTDigivolve.prototype.createRig = function (layer, theme) {
        var rig = {};
        // Chao: o pai achata, o filho gira (o desenho gira "deitado").
        rig.ground = new Sprite();
        rig.ground.scale.y = 0.38;
        layer.addChild(rig.ground);
        var sigilBitmap = this.ownBitmap(200, 200);
        drawSigil(sigilBitmap, theme);
        rig.sigil = additive(centered(new Sprite(sigilBitmap)));
        rig.sigil.opacity = 0;
        rig.ground.addChild(rig.sigil);
        var shockBitmap = this.ownBitmap(200, 200);
        drawRing(shockBitmap, theme, 90, 5, 14);
        rig.shocks = [0, 10].map(function (delay) {
            var ring = additive(centered(new Sprite(shockBitmap)));
            ring.opacity = 0;
            ring._dtDelay = delay;
            rig.ground.addChild(ring);
            return ring;
        });

        var beamBitmap = this.ownBitmap(72, 256);
        if (this._dark) {
            drawDarkBeam(beamBitmap, theme);
            rig.beam = new Sprite(beamBitmap);
        } else {
            drawBeam(beamBitmap, theme);
            rig.beam = additive(new Sprite(beamBitmap));
        }
        rig.beam.anchor.x = 0.5;
        rig.beam.anchor.y = 1;
        rig.beam.opacity = 0;
        layer.addChild(rig.beam);

        // Aneis em volta do corpo: inclinacao > achatamento > giro.
        var gyroBitmap = this.ownBitmap(150, 150);
        drawGyro(gyroBitmap, theme);
        rig.gyros = [{ tilt: 0.55, speed: 0.09 }, { tilt: -0.6, speed: -0.07 }].map(function (def) {
            var tilt = new Sprite();
            tilt.rotation = def.tilt;
            var squash = new Sprite();
            squash.scale.y = 0.3;
            var ring = additive(centered(new Sprite(gyroBitmap)));
            squash.addChild(ring);
            tilt.addChild(squash);
            tilt.opacity = 0;
            layer.addChild(tilt);
            return { tilt: tilt, ring: ring, speed: def.speed };
        });

        var glyphs = tintedGlyphs(theme.color);
        rig.glyphTex = glyphs;
        var scale = 30 / glyphs.ch;
        rig.glyphs = [];
        var i;
        for (i = 0; i < MAP_GLYPHS; i++) {
            var g = additive(centered(new Sprite(glyphs.bitmap)));
            setGlyph(g, glyphs);
            g.opacity = 0;
            g._dt = {
                a: Math.random() * Math.PI * 2,
                r0: randomRange(110, 230),
                delay: Math.random() * 34,
                life: randomRange(20, 28),
                spin: randomRange(-1.2, 1.2),
                scale: scale * randomRange(0.6, 1.1)
            };
            layer.addChild(g);
            rig.glyphs.push(g);
        }
        rig.bursts = [];
        for (i = 0; i < BURST_GLYPHS; i++) {
            var p = additive(centered(new Sprite(glyphs.bitmap)));
            setGlyph(p, glyphs);
            p.opacity = 0;
            p._dt = {
                a: Math.random() * Math.PI * 2,
                dist: randomRange(70, 170),
                delay: Math.random() * 10,
                life: randomRange(26, 40),
                rise: randomRange(10, 40),
                scale: scale * randomRange(0.55, 1)
            };
            layer.addChild(p);
            rig.bursts.push(p);
        }
        return rig;
    };

    //-------------------------------------------------------------------------
    // Corte de tela cheia
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.createCut = function () {
        var theme = this._theme;
        var gw = this._gw;
        var gh = this._gh;
        var cut = new Sprite();
        cut.visible = false;
        this._cut = cut;
        this.addChild(cut);

        var bg = this.ownBitmap(gw, gh);
        drawBackdrop(bg, theme, this._dark);
        cut.addChild(new Sprite(bg));
        this._field = null;

        var title = window.DT_TitleScreen;
        if (_digimojiPower > 0 && title && title.DigimojiField) {
            var field = new title.DigimojiField(gw, gh, _digimojiPower);
            if ((theme.hue || theme.mono) && Graphics.isWebGL() && PIXI.filters && PIXI.filters.ColorMatrixFilter) {
                var filter = new PIXI.filters.ColorMatrixFilter();
                if (theme.mono) {
                    filter.desaturate();
                } else {
                    filter.hue(theme.hue, false);
                }
                filter.blendMode = PIXI.BLEND_MODES.ADD;
                field.filters = [filter];
            }
            field.prewarm(40);
            field.alpha = 0.7;
            cut.addChild(field);
            this._field = field;
        }

        var raysBitmap = this.ownBitmap(512, 512);
        drawRays(raysBitmap, theme);
        this._rays = additive(centered(new Sprite(raysBitmap)));
        this._rays.x = this._artX;
        this._rays.y = this._artY;
        this._rays.scale.x = this._rays.scale.y = 1.5;
        this._rays.opacity = 0;
        cut.addChild(this._rays);

        var frameBitmap = this.ownBitmap(ART_BOX + 60, ART_BOX + 60);
        drawArtFrame(frameBitmap, theme);
        this._artFrame = centered(new Sprite(frameBitmap));
        this._artFrame.x = this._artX;
        this._artFrame.y = this._artY;
        this._artFrame.opacity = 0;
        cut.addChild(this._artFrame);

        // Na DNA cada arte tem moldura propria; a do centro e da nova forma.
        this._slots.forEach(function (slot) {
            if (!this._dna) {
                slot.frame = this._artFrame;
                return;
            }
            var side = this.ownBitmap(ART_BOX + 60, ART_BOX + 60);
            drawArtFrame(side, slot.theme);
            slot.frame = centered(new Sprite(side));
            slot.frame.x = slot.x;
            slot.frame.y = this._artY;
            slot.frame.scale.x = slot.frame.scale.y = slot.fit;
            slot.frame.opacity = 0;
            cut.addChild(slot.frame);
        }, this);

        this._slots.forEach(function (slot) {
            slot.group = new Sprite();
        });
        this._toGroup = new Sprite();
        this._slots.concat([{ group: this._toGroup, x: this._artX }]).forEach(function (slot) {
            slot.group.x = slot.x;
            slot.group.y = this._artY;
            slot.group.visible = false;
            cut.addChild(slot.group);
        }, this);

        // Esfera de dados: globo de arame (meridianos girando) e nucleo.
        var orbGroup = new Sprite();
        orbGroup.x = this._artX;
        orbGroup.y = this._artY;
        orbGroup.visible = false;
        this._orbGroup = orbGroup;
        cut.addChild(orbGroup);
        var globe = new Sprite();
        globe.rotation = 0.35;
        this._globe = globe;
        orbGroup.addChild(globe);
        var circle = this.ownBitmap(GLOBE_R * 2 + 28, GLOBE_R * 2 + 28);
        strokeCircle(circle._context, circle.width / 2, circle.height / 2, GLOBE_R, theme.color, 2, theme.color, 8);
        circle._setDirty();
        globe.addChild(additive(centered(new Sprite(circle))));
        this._meridians = [0, 1, 2].map(function () {
            var m = additive(centered(new Sprite(circle)));
            globe.addChild(m);
            return m;
        });
        [[0, 1], [-0.5, 0.866], [0.5, 0.866]].forEach(function (lat) {
            var l = additive(centered(new Sprite(circle)));
            l.y = lat[0] * GLOBE_R;
            l.scale.x = lat[1];
            l.scale.y = lat[1] * 0.28;
            l.opacity = 170;
            globe.addChild(l);
        });
        var orbBitmap = this.ownBitmap(240, 240);
        drawOrb(orbBitmap, theme, this._dark);
        this._orb = centered(new Sprite(orbBitmap));
        if (!this._dark) additive(this._orb);
        orbGroup.addChild(this._orb);

        // DNA: dupla helice girando dentro da esfera, uma fita de cada cor.
        this._helix = null;
        if (this._dna) {
            this._helix = new Sprite();
            this._helix.alpha = 0;
            orbGroup.addChild(this._helix);
            this._helixDots = [];
            this._slots.forEach(function (slot, s) {
                var dot = this.ownBitmap(18, 18);
                drawDot(dot, slot.theme);
                for (var i = 0; i < HELIX_DOTS; i++) {
                    var d = additive(centered(new Sprite(dot)));
                    d._dt = { strand: s, i: i };
                    this._helix.addChild(d);
                    this._helixDots.push(d);
                }
            }, this);
        }

        var ringBitmap = this.ownBitmap(320, 320);
        drawRing(ringBitmap, theme, 150, 5, 18);
        this._cutRing = additive(centered(new Sprite(ringBitmap)));
        this._cutRing.x = this._artX;
        this._cutRing.y = this._artY;
        this._cutRing.opacity = 0;
        cut.addChild(this._cutRing);

        var scanBitmap = this.ownBitmap(ART_BOX + 120, 28);
        drawScan(scanBitmap, theme);
        this._scan = additive(centered(new Sprite(scanBitmap)));
        this._scan.x = this._artX;
        this._scan.opacity = 0;
        cut.addChild(this._scan);
        this._slots.forEach(function (slot) {
            if (!this._dna) {
                slot.scan = this._scan;
                return;
            }
            var own = this.ownBitmap(ART_BOX + 120, 28);
            drawScan(own, slot.theme);
            slot.scan = additive(centered(new Sprite(own)));
            slot.scan.opacity = 0;
            cut.addChild(slot.scan);
        }, this);

        var tagBitmap = this.ownBitmap(Math.round(gw * 0.62), 22);
        drawTag(tagBitmap, theme, this._texts.tag);
        this._tagSprite = new Sprite(tagBitmap);
        this._tagSprite.x = 30;
        this._tagSprite.y = 28;
        this._tagSprite.opacity = 0;
        cut.addChild(this._tagSprite);

        this._progress = new Sprite(this.ownBitmap(ART_BOX + 60, 34));
        this._progress.anchor.x = 0.5;
        this._progress.x = this._artX;
        this._progress.y = this._artY + (ART_BOX + 60) / 2 + 8;
        this._progress.opacity = 0;
        this._progressValue = -1;
        cut.addChild(this._progress);

        this._nameY1 = gh - 140;
        this._nameY2 = gh - 86;
        var word = this._texts.word;
        this._line1 = new Sprite_DTDecodeLine(this.ownBitmap(gw, 80), theme);
        this._line1.x = this._artX;
        this._line1.y = this._nameY2;
        if (this._dna) {
            // "A x B" aqui; a palavra (JOGRESS SHINKA) vai numa linha propria.
            this._line1.setup([
                { text: this._from.name.toUpperCase(), color: '#ffffff' },
                { text: ' × ', color: theme.color },
                { text: this._slots[1].info.name.toUpperCase(), color: '#ffffff' }
            ], 46, T.nameAt, 1.4);
        } else {
            this._line1.setup([
                { text: this._from.name.toUpperCase(), color: '#ffffff' },
                { text: word ? ' ' + word : '', color: this._dark ? GLITCH.color : theme.color }
            ], 46, T.nameAt, 1.4);
        }
        this._line1.setGlitch(this._dark);
        cut.addChild(this._line1);
        this._lineWord = null;
        if (this._dna && word) {
            this._lineWord = new Sprite_DTDecodeLine(this.ownBitmap(gw, 50), theme);
            this._lineWord.x = this._artX;
            this._lineWord.y = gh - 40;
            this._lineWord.setup([{ text: word, color: theme.color }], 30, T.nameAt + 16, 1.2);
            cut.addChild(this._lineWord);
        }
        this._line2 = new Sprite_DTDecodeLine(this.ownBitmap(gw, 100), theme);
        this._line2.x = this._artX;
        this._line2.y = this._nameY2 + 2;
        this._line2.setup([{ text: this._to.name.toUpperCase(), color: '#ffffff' }], 68, R.nameAt, 2);
        this._line2.setGlitch(this._dark);
        this._line2.visible = false;
        cut.addChild(this._line2);

        // O corte abre e fecha como uma fresta vertical (mascara). Fica fora
        // da arvore: o PIXI volta renderable = true ao tirar a mascara, e o
        // retangulo branco apareceria. Sem pai, desenha em coordenadas de
        // tela. (Nao chamar de _mask nem _frame: sao campos do PIXI/MV.)
        this._slitMask = new PIXI.Graphics();
        var edgeBitmap = this.ownBitmap(80, 8);
        drawEdge(edgeBitmap, theme);
        this._edges = [0, 1].map(function () {
            var edge = additive(new Sprite(edgeBitmap));
            edge.anchor.x = 0.5;
            edge.scale.y = gh / 8;
            edge.visible = false;
            this.addChild(edge);
            return edge;
        }, this);
    };

    Sprite_DTDigivolve.prototype.createOverlay = function () {
        // Dark shinka: faixas de interferencia por cima de tudo e um
        // "apagao" escuro no lugar dos flashes brancos.
        this._glitchBars = [];
        this._shade = null;
        if (this._dark) {
            var kinds = [
                { fill: 'rgba(0, 0, 0, 0.9)', add: false },
                { fill: 'rgba(0, 0, 0, 0.9)', add: false },
                { fill: rgba(this._theme, 0.45), add: true },
                { fill: rgba(GLITCH, 0.4), add: true }
            ];
            var bars = kinds.map(function (kind) {
                var b = this.ownBitmap(8, 8);
                b.fillAll(kind.fill);
                return b;
            }, this);
            for (var i = 0; i < 10; i++) {
                var k = i % kinds.length;
                var bar = new Sprite(bars[k]);
                if (kinds[k].add) additive(bar);
                bar.visible = false;
                this.addChild(bar);
                this._glitchBars.push(bar);
            }
            var shade = this.ownBitmap(8, 8);
            shade.fillAll('rgb(8, 0, 12)');
            this._shade = new Sprite(shade);
            this._shade.scale.x = this._gw / 8;
            this._shade.scale.y = this._gh / 8;
            this._shade.opacity = 0;
            this.addChild(this._shade);
        }
        var bitmap = this.ownBitmap(8, 8);
        bitmap.fillAll(this._dark ? '#ff3a5a' : '#ffffff');
        this._flash = new Sprite(bitmap);
        this._flash.scale.x = this._gw / 8;
        this._flash.scale.y = this._gh / 8;
        this._flash.opacity = 0;
        this.addChild(this._flash);
    };

    //-------------------------------------------------------------------------
    // Arte (holograma, silhueta branca e blocos)
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.buildArtSet = function (src, sx, sy, sw, sh, pixel, theme) {
        var raw = makeCanvas(sw, sh);
        raw.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
        var box = alphaBounds(raw);
        if (!box) return null;
        // Sprite do mapa: amplia em passos inteiros, sem suavizar.
        var k = pixel ? Math.max(1, Math.floor(Math.min(ART_BOX / box.w, ART_BOX / box.h))) : 1;
        var base = makeCanvas(box.w * k, box.h * k);
        var bctx = base.getContext('2d');
        bctx.imageSmoothingEnabled = !pixel;
        bctx.drawImage(raw, box.x, box.y, box.w, box.h, 0, 0, base.width, base.height);
        var w = base.width;
        var h = base.height;
        var color = this.ownBitmap(w, h);
        color._context.drawImage(base, 0, 0);
        color._setDirty();
        var holo = this.ownBitmap(w + PAD * 2, h + PAD * 2);
        drawHolo(holo, base, theme, pixel);
        var white = this.ownBitmap(w + PAD * 2, h + PAD * 2);
        drawWhite(white, base, theme, this._dark);
        // Dark shinka: copia vermelha que treme ao lado do holograma.
        var split = null;
        if (this._dark) {
            split = this.ownBitmap(w + PAD * 2, h + PAD * 2);
            drawHolo(split, base, GLITCH, pixel);
        }
        [color, holo, white, split].forEach(function (b) {
            if (b) b.smooth = !pixel;
        });
        return {
            w: w,
            h: h,
            scale: pixel ? 1 : Math.min(ART_BOX / w, ART_BOX / h, 1.25),
            color: color,
            holo: holo,
            white: white,
            split: split,
            cells: alphaCells(base)
        };
    };

    function sourceOf(bitmap) {
        return bitmap.__canvas || bitmap._image || null;
    }

    // Quadro de frente (direcao 2, passo parado) do sprite da unidade, pelos
    // metodos do proprio Sprite_Character (respeita o More Character Frames,
    // "[4 4 4 4]" no nome). Nulo enquanto o sprite ainda mostra o grafico
    // anterior (troca feita neste quadro) ou carrega o novo.
    function frontFrame(sprite) {
        var ch = sprite._character;
        var bitmap = sprite.bitmap;
        if (!ch || !bitmap || !bitmap.isReady() || sprite._tileId > 0) return null;
        if (sprite._characterName !== ch.characterName() || sprite._characterIndex !== ch.characterIndex()) return null;
        var direction = ch._direction;
        var pattern = ch._pattern;
        try {
            ch._direction = 2;
            ch._pattern = ch.isMultiFrame && ch.isMultiFrame() ? 0 : 1;
            var pw = sprite.patternWidth();
            var ph = sprite.patternHeight();
            var x = (sprite.characterBlockX() + sprite.characterPatternX()) * pw;
            var y = (sprite.characterBlockY() + sprite.characterPatternY()) * ph;
            return pw > 0 && ph > 0 ? { x: x, y: y, width: pw, height: ph } : null;
        } finally {
            ch._direction = direction;
            ch._pattern = pattern;
        }
    }

    // Arte (sv_enemies ou <DT Digivolve Art>); sem ela, o sprite de combate da
    // unidade.
    Sprite_DTDigivolve.prototype.artSetFor = function (info, character, theme) {
        var src;
        if (info.bitmap) {
            if (!info.bitmap.isReady()) return null;
            src = sourceOf(info.bitmap);
            return src ? this.buildArtSet(src, 0, 0, info.bitmap.width, info.bitmap.height, false, theme) : null;
        }
        var sprite = characterSprite(character);
        var f = sprite ? frontFrame(sprite) : null;
        src = f ? sourceOf(sprite.bitmap) : null;
        return src ? this.buildArtSet(src, f.x, f.y, f.width, f.height, true, theme) : null;
    };

    Sprite_DTDigivolve.prototype.buildGroup = function (group, set) {
        var w = set.w;
        var h = set.h;
        var parts = { set: set };
        parts.color = new Sprite(set.color);
        parts.color.x = -w / 2;
        parts.holo = additive(new Sprite(set.holo));
        parts.holo.x = -w / 2 - PAD;
        parts.holo.y = -h / 2 - PAD;
        // A silhueta escura da dark shinka nao some na mistura aditiva.
        parts.white = new Sprite(set.white);
        if (!this._dark) additive(parts.white);
        parts.white.x = parts.holo.x;
        parts.white.y = parts.holo.y;
        parts.white.opacity = 0;
        parts.split = null;
        parts.slices = [];
        if (set.split) {
            parts.split = additive(new Sprite(set.split));
            parts.split.y = parts.holo.y;
            parts.split.visible = false;
            // Fatias horizontais do holograma deslocadas para os lados.
            for (var i = 0; i < 4; i++) {
                var slice = additive(new Sprite(set.holo));
                slice.visible = false;
                parts.slices.push(slice);
            }
        }
        parts.blockLayer = new Sprite();
        parts.blocks = set.cells.map(function (c) {
            var b = additive(centered(new Sprite(set.holo)));
            b.setFrame(PAD + c.x, PAD + c.y, CELL, CELL);
            var hx = -w / 2 + c.x + CELL / 2;
            var hy = -h / 2 + c.y + CELL / 2;
            b._dt = {
                hx: hx,
                hy: hy,
                dist: Math.sqrt(hx * hx + hy * hy),
                ang: Math.atan2(hy, hx),
                // Desfaz de cima para baixo; monta de baixo para cima.
                delayOut: c.y / h * 8 + Math.random() * 5,
                delayIn: (h - c.y) / h * 8 + Math.random() * 5,
                life: randomRange(16, 22),
                spin: (Math.random() < 0.5 ? -1 : 1) * randomRange(0.9, 2.2),
                push: randomRange(10, 46),
                rot: randomRange(-3, 3)
            };
            b.visible = false;
            parts.blockLayer.addChild(b);
            return b;
        });
        group.addChild(parts.color);
        if (parts.split) group.addChild(parts.split);
        group.addChild(parts.holo);
        parts.slices.forEach(function (slice) {
            group.addChild(slice);
        });
        group.addChild(parts.white);
        group.addChild(parts.blockLayer);
        group.scale.x = group.scale.y = set.scale;
        this.setRows(parts, 0);
        return parts;
    };

    // Holograma acima da linha yCut, cores abaixo.
    Sprite_DTDigivolve.prototype.setRows = function (parts, yCut) {
        var s = parts.set;
        var y = Math.max(0, Math.min(s.h, Math.round(yCut)));
        parts.color.setFrame(0, y, s.w, s.h - y);
        parts.color.y = -s.h / 2 + y;
        var holoH = y <= 0 ? 0 : y + PAD + (y >= s.h ? PAD : 0);
        parts.holo.setFrame(0, 0, s.w + PAD * 2, holoH);
        if (parts.split) parts.split.setFrame(0, 0, s.w + PAD * 2, holoH);
    };

    Sprite_DTDigivolve.prototype.prepareArt = function () {
        this._slots.forEach(function (slot) {
            if (slot.parts) return;
            var set = this.artSetFor(slot.info, slot.character, slot.theme);
            if (set) slot.parts = this.buildGroup(slot.group, set);
        }, this);
        // Sem arte, a nova forma sai do sprite da nova unidade, que so existe
        // depois da troca (Reveal).
        if (!this._toParts && (this._to.bitmap || this._revealWanted)) {
            var toSet = this.artSetFor(this._to, this._to.bitmap ? null : this.resolveToChar(), this._theme);
            if (toSet) this._toParts = this.buildGroup(this._toGroup, toSet);
        }
    };

    // Dark shinka: copia vermelha tremendo e fatias deslocadas, mais fortes
    // nos picos de interferencia.
    Sprite_DTDigivolve.prototype.updateGlitchArt = function (parts) {
        if (!parts.split) return;
        var g = this._glitchNow;
        var shown = parts.holo.visible;
        var on = shown && Math.random() < 0.25 + g;
        parts.split.visible = on;
        if (on) {
            parts.split.x = parts.holo.x + (Math.random() < 0.5 ? -1 : 1) * randomRange(3, 4 + 10 * g);
            parts.split.opacity = 120 + 120 * g;
        }
        var set = parts.set;
        parts.slices.forEach(function (slice) {
            if (!shown || Math.random() > g * 0.9) {
                slice.visible = false;
                return;
            }
            var hh = 4 + Math.randomInt(18);
            var y0 = Math.randomInt(Math.max(1, set.h - hh));
            slice.setFrame(PAD, PAD + y0, set.w, hh);
            slice.x = -set.w / 2 + randomRange(-28, 28) * (0.4 + g);
            slice.y = -set.h / 2 + y0;
            slice.visible = true;
        });
    };

    //-------------------------------------------------------------------------
    // Unidades
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.resolveToChar = function () {
        if (this._preview) return this._preview.character;
        if (this._toTarget) return this._toTarget;
        var unit = characterOf(this._to);
        return unit || this._fromChar;
    };

    // Centro e pes da unidade na tela (com zoom); sem unidade, o centro da
    // tela.
    Sprite_DTDigivolve.prototype.unitPoint = function (character) {
        if (!character) return { x: this._gw / 2, y: this._gh / 2, feet: this._gh / 2 + 30, h: 60 };
        var sprite = characterSprite(character);
        var h = sprite && sprite.patternHeight ? sprite.patternHeight() : 48;
        if (!(h > 0)) h = 48;
        var s = $gameScreen.zoomScale();
        var x = character.screenX() * s - $gameScreen.zoomX() * (s - 1);
        var feet = character.screenY() * s - $gameScreen.zoomY() * (s - 1);
        return { x: x, y: feet - h * 0.45 * s, feet: feet, h: h * s };
    };

    Sprite_DTDigivolve.prototype.setUnitBlend = function (character, alpha) {
        var sprite = characterSprite(character);
        if (!sprite) return;
        var known = this._blends.some(function (entry) {
            return entry.sprite === sprite;
        });
        if (!known) this._blends.push({ sprite: sprite, saved: sprite.getBlendColor() });
        var c = this._unitTint;
        sprite.setBlendColor([c[0], c[1], c[2], Math.round(Math.max(0, Math.min(255, alpha)))]);
    };

    //-------------------------------------------------------------------------
    // Controle
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.requestReveal = function (character) {
        this._toTarget = character || null;
        this._revealWanted = true;
    };

    Sprite_DTDigivolve.prototype.isCovered = function () {
        return this._finished || this._r >= 0 || this._t >= T.covered;
    };

    Sprite_DTDigivolve.prototype.isRevealing = function () {
        return this._r >= 0;
    };

    Sprite_DTDigivolve.prototype.isFinished = function () {
        return this._finished;
    };

    Sprite_DTDigivolve.prototype.isSkipTriggered = function () {
        return Input.isTriggered('ok') || Input.isTriggered('cancel') ||
            TouchInput.isTriggered() || TouchInput.isCancelled();
    };

    // Toca cada som uma vez; se o quadro foi pulado, so marca.
    Sprite_DTDigivolve.prototype.cue = function (key, frame, at) {
        if (this._played[key] || frame < at) return;
        this._played[key] = true;
        if (frame - at < 3) playSound(key, this._mode);
    };

    Sprite_DTDigivolve.prototype.update = function () {
        if (this._finished || this._disposed) return;
        try {
            Sprite.prototype.update.call(this);
            this.step();
            this._glitchNow = this.glitchLevel();
            this.prepareArt();
            this.updateMap();
            this.updateCut();
            this.updateSlit();
            this.updateFlash();
            this.updateGlitchBars();
        } catch (e) {
            console.error('DT_Digivolve: animacao interrompida.', e);
            this._finished = true;
        }
    };

    Sprite_DTDigivolve.prototype.step = function () {
        if (this._r < 0) {
            this._t++;
            var t = this._t;
            if (t > T.skipAfter && t < T.holdMin && this.isSkipTriggered()) this._t = t = T.holdMin;
            this.cue('start', t, 1);
            this.cue('open', t, T.openAt);
            this.cue('shatter', t, T.breakAt);
            if (this._preview && !this._preview.swapped && t >= T.covered) this.previewSwap();
            if (t > T.holdMax) this._revealWanted = true;
            if (this._revealWanted && t >= T.holdMin) {
                if (this._toParts || ++this._revealWait > R.waitArt) this.beginReveal();
            }
        } else {
            this._r++;
            var r = this._r;
            if (r > R.skipAfter && r < R.closeAt && this.isSkipTriggered()) this._r = r = R.closeAt;
            this.cue('reveal', r, R.popAt);
            this.cue('arrive', r, R.arriveAt);
            if (r >= R.end) this._finished = true;
        }
    };

    Sprite_DTDigivolve.prototype.beginReveal = function () {
        this._r = 0;
        this._toChar = this.resolveToChar();
        this._played.evolve = true;
        playSound('evolve', this._mode);
        this._slots.forEach(function (slot) {
            slot.group.visible = false;
            if (slot.scan !== this._scan) slot.scan.opacity = 0;
        }, this);
        this._line2.visible = true;
    };

    // Teste: troca o grafico da unidade com a tela coberta (na DNA, a
    // segunda unidade some).
    Sprite_DTDigivolve.prototype.previewSwap = function () {
        var p = this._preview;
        p.swapped = true;
        if (this._to.charName) p.character.setImage(this._to.charName, this._to.charIndex);
        if (p.other) p.other.setTransparent(true);
        this._revealWanted = true;
    };

    // Intensidade da interferencia (0 a 1) na dark shinka: base baixa, picos
    // ao abrir, ao quebrar, na explosao e na chegada, e falhas soltas.
    Sprite_DTDigivolve.prototype.glitchLevel = function () {
        if (!this._dark) return 0;
        var g;
        if (this._r < 0) {
            var t = this._t;
            g = Math.max(0.05 * ease(t / 20), pulse(t, T.openAt, 24, 0.9), pulse(t, T.breakAt, 18, 0.85),
                pulse(t, T.scanAt, T.scanLen, 0.3), t >= T.chargeAt && t < T.breakAt ? 0.35 : 0);
        } else {
            var r = this._r;
            g = Math.max(0.06, pulse(r, 0, 28, 1), pulse(r, R.popAt, 18, 0.75),
                pulse(r, R.closeAt, 18, 0.6), pulse(r, R.arriveAt, 24, 0.7));
            if (r > R.arriveAt + 24) g *= 1 - clamp01((r - R.arriveAt - 24) / 20);
        }
        if (g > 0.02 && Math.random() < 0.025) g = Math.max(g, 0.55);
        return g;
    };

    // Desloca um pouco (dark shinka) quando a interferencia acerta o quadro.
    Sprite_DTDigivolve.prototype.jitter = function (amount) {
        var g = this._glitchNow;
        return g > 0 && Math.random() < g ? randomRange(-amount, amount) * g : 0;
    };

    //-------------------------------------------------------------------------
    // Mapa
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.updateMap = function () {
        var revealing = this._r >= 0;
        if (revealing && this._r < R.closeAt) return;
        var dimMax = this._dark ? DIM_DARK : DIM;
        if (revealing) {
            var p = this.unitPoint(this._toChar);
            this.placeDim(p, p);
            var a = this._r - R.arriveAt;
            this._dim.opacity = a < 0 ? dimMax : dimMax * (1 - ease(a / 40));
            this._slots.forEach(function (slot) {
                if (slot.rig !== this._arriveRig) this.hideRig(slot.rig);
            }, this);
            if (this._link) this._link.opacity = 0;
            this.placeRig(this._arriveRig, p);
            this.updateMapArrive(this._arriveRig, this._r, p, this._toChar);
            return;
        }
        var t = this._t;
        var points = this._slots.map(function (slot) {
            return this.unitPoint(slot.character);
        }, this);
        this.placeDim(points[0], points[points.length - 1]);
        this._dim.opacity = dimMax * ease(t / T.dimIn);
        if (this._arriveRig !== this._slots[0].rig) this.hideRig(this._arriveRig);
        this._slots.forEach(function (slot, i) {
            this.placeRig(slot.rig, points[i]);
            this.updateMapStart(slot.rig, t, points[i], slot.character);
        }, this);
        if (this._link) this.updateLink(points[0], points[1], t);
    };

    // O furo do escurecido cobre as duas unidades na DNA.
    Sprite_DTDigivolve.prototype.placeDim = function (a, b) {
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var half = Math.sqrt(dx * dx + dy * dy) / 2;
        this._dim.x = (a.x + b.x) / 2 + this.jitter(8);
        this._dim.y = (a.y + b.y) / 2;
        this._dim.scale.x = this._dim.scale.y = 2 * Math.max(1, (half + 40) / 70);
    };

    Sprite_DTDigivolve.prototype.placeRig = function (rig, p) {
        var j = this.jitter(6);
        rig.ground.x = p.x + j;
        rig.ground.y = p.feet - 4;
        rig.beam.x = p.x + j;
        rig.beam.y = p.feet + 6;
        rig.gyros.forEach(function (gyro) {
            gyro.tilt.x = p.x;
            gyro.tilt.y = p.y;
        });
    };

    Sprite_DTDigivolve.prototype.hideRig = function (rig) {
        rig.sigil.opacity = 0;
        rig.beam.opacity = 0;
        rig.shocks.concat(rig.glyphs, rig.bursts).forEach(function (s) {
            s.opacity = 0;
        });
        rig.gyros.forEach(function (gyro) {
            gyro.tilt.opacity = 0;
        });
    };

    // DNA: raio entre as duas unidades, pulsando.
    Sprite_DTDigivolve.prototype.updateLink = function (a, b, t) {
        var link = this._link;
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 8) {
            link.opacity = 0;
            return;
        }
        link.x = a.x;
        link.y = a.y;
        link.rotation = Math.atan2(dy, dx);
        link.scale.x = dist / 256;
        link.scale.y = 0.7 + 0.3 * Math.sin(t / 2);
        link.opacity = 240 * ease((t - 18) / 20) * randomRange(0.75, 1);
    };

    Sprite_DTDigivolve.prototype.updateMapStart = function (rig, t, p, character) {
        var sigilIn = ease(t / 16);
        rig.sigil.opacity = 220 * sigilIn;
        rig.sigil.scale.x = rig.sigil.scale.y = 0.55 + 0.45 * sigilIn;
        rig.sigil.rotation = t * (this._dark ? -0.03 : 0.03);
        rig.shocks.forEach(function (ring) {
            ring.opacity = 0;
        });

        var beamK = ease((t - T.beamFrom) / (T.beamTo - T.beamFrom));
        rig.beam.opacity = 255 * beamK;
        rig.beam.scale.x = (0.25 + 1.0 * beamK) * (0.92 + 0.08 * Math.sin(t / 2)) + Math.abs(this.jitter(0.6));
        rig.beam.scale.y = (p.feet + 40) / 256 * ease((t - T.beamFrom) / 26);

        var gyroIn = ease((t - 4) / 18);
        var shrink = 1 - 0.35 * ease((t - 36) / 18);
        rig.gyros.forEach(function (gyro) {
            gyro.ring.rotation = t * gyro.speed;
            gyro.tilt.opacity = 220 * gyroIn;
            gyro.tilt.scale.x = gyro.tilt.scale.y = (0.4 + 0.6 * gyroIn) * shrink * Math.max(0.7, p.h / 70);
        });

        var glyphs = rig.glyphTex;
        rig.glyphs.forEach(function (g) {
            var d = g._dt;
            var k = (t - d.delay) / d.life;
            if (k < 0 || k > 1) {
                g.opacity = 0;
                return;
            }
            if (Math.random() < 0.06) setGlyph(g, glyphs);
            var ang = d.a + k * d.spin;
            var rad = d.r0 * (1 - easeIn(k));
            g.x = p.x + Math.cos(ang) * rad + this.jitter(10);
            g.y = p.y + Math.sin(ang) * rad * 0.75;
            g.opacity = 255 * Math.min(1, k * 4) * (1 - clamp01((k - 0.85) / 0.15));
            g.scale.x = g.scale.y = d.scale * (1 - 0.5 * k);
        }, this);
        rig.bursts.forEach(function (g) {
            g.opacity = 0;
        });

        var white = ease((t - T.whiteFrom) / (T.whiteTo - T.whiteFrom));
        var flicker = this._dark && Math.random() < this._glitchNow ? 0.55 : 1;
        this.setUnitBlend(character, 235 * white * (0.86 + 0.14 * Math.sin(t / 3)) * flicker);
    };

    Sprite_DTDigivolve.prototype.updateMapArrive = function (rig, r, p, character) {
        var a = r - R.arriveAt;
        var out = ease(a / 34);
        rig.sigil.opacity = a < 0 ? 220 : 220 * (1 - out);
        rig.sigil.scale.x = rig.sigil.scale.y = 1 + 0.8 * out;
        rig.sigil.rotation = r * (this._dark ? -0.03 : 0.03);
        rig.shocks.forEach(function (ring) {
            var k = (a - ring._dtDelay) / 30;
            if (k < 0 || k > 1) {
                ring.opacity = 0;
                return;
            }
            ring.scale.x = ring.scale.y = 0.4 + 2.2 * ease(k);
            ring.opacity = 230 * (1 - k);
        });

        rig.beam.scale.y = (p.feet + 40) / 256;
        rig.beam.scale.x = a < 0 ? 1.25 : 1.25 * (1 - ease(a / 30));
        rig.beam.opacity = a < 0 ? 255 : 255 * (1 - clamp01(a / 30));

        rig.gyros.forEach(function (gyro) {
            gyro.tilt.opacity = 0;
        });
        rig.glyphs.forEach(function (g) {
            g.opacity = 0;
        });
        rig.bursts.forEach(function (g) {
            var d = g._dt;
            var k = (a - d.delay) / d.life;
            if (k < 0 || k > 1) {
                g.opacity = 0;
                return;
            }
            var e = ease(k);
            g.x = p.x + Math.cos(d.a) * (16 + d.dist * e);
            g.y = p.y + Math.sin(d.a) * (16 + d.dist * e) * 0.7 - d.rise * e;
            g.opacity = 255 * (1 - k);
            g.scale.x = g.scale.y = d.scale * (1 - 0.4 * k);
        });

        this.setUnitBlend(character, a < 0 ? 255 : 255 * (1 - ease(a / 40)));
    };

    //-------------------------------------------------------------------------
    // Corte
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.updateCut = function () {
        if (this._r < 0) {
            this.updateCutStart(this._t);
        } else {
            this.updateCutReveal(this._r);
        }
        this.updateGlobe();
    };

    Sprite_DTDigivolve.prototype.updateCutStart = function (t) {
        this.updateCutGlitch();
        this._tagSprite.opacity *= ease((t - T.openAt - 6) / 14);
        this._artFrame.opacity = this._dna ? 210 * ease((t - T.globeAt) / 20) : 210 * ease((t - T.artIn) / 20);
        this._rays.opacity = 70 * ease((t - T.chargeAt) / 10) * (1 - ease((t - T.breakAt) / 12));
        this._rays.rotation = t * 0.004;

        this._slots.forEach(function (slot) {
            this.updateSlotStart(slot, t);
        }, this);

        var ring = (t - T.breakAt) / 24;
        this._cutRing.opacity = ring < 0 || ring > 1 ? 0 : 220 * (1 - ring);
        this._cutRing.scale.x = this._cutRing.scale.y = 0.3 + 1.0 * ease(ring);

        var orbK = (t - T.orbAt) / 22;
        this._orbGroup.visible = orbK > 0;
        this._orbGroup.x = this._artX + this.jitter(8);
        var beat = 1 + 0.05 * Math.sin(t / 5);
        this._orb.scale.x = this._orb.scale.y = (0.15 + 0.85 * easeOutBack(orbK)) * beat;
        this._orb.opacity = 255 * ease(orbK * 1.5);
        var globeK = ease((t - T.globeAt) / 24);
        this._globe.alpha = globeK;
        this._globe.scale.x = this._globe.scale.y = 0.6 + 0.4 * globeK;
        if (this._helix) this._helix.alpha = ease((t - T.globeAt + 4) / 24);

        var waiting = t >= T.breakAt - 10;
        this._progress.opacity = waiting ? 255 * ease((t - T.breakAt + 10) / 12) : 0;
        if (waiting) {
            this.drawProgress(Math.floor(99 * clamp01((t - T.breakAt + 10) / (T.holdMin - T.breakAt + 10))));
        }

        this._line1.refresh(t);
        this._line1.opacity = 255;
        this._line1.y = this._nameY2;
        this._line1.scale.x = this._line1.scale.y = 1;
        if (this._lineWord) this._lineWord.refresh(t);
    };

    // Uma arte do inicio: entra, varredura vira holograma, carrega e se
    // desfaz em blocos (na DNA, as duas se aproximam e os blocos vao para a
    // esfera no centro).
    Sprite_DTDigivolve.prototype.updateSlotStart = function (slot, t) {
        if (this._dna) {
            slot.frame.opacity = 210 * ease((t - T.artIn) / 20) * (1 - ease((t - T.breakAt) / 14));
        }
        var parts = slot.parts;
        if (!parts) return;
        var group = slot.group;
        var set = parts.set;
        var inK = ease((t - T.artIn) / T.artInLen);
        group.visible = t >= T.artIn;
        group.alpha = inK;
        var charge = clamp01((t - T.chargeAt) / T.chargeLen);
        var shake = charge > 0 && t < T.breakAt ? 2.5 * charge : 0;
        var baseX = slot.x + (this._artX - slot.x) * 0.12 * easeInOut(charge);
        group.x = baseX + (shake ? randomRange(-shake, shake) : 0) + this.jitter(12);
        group.y = this._artY + 14 * (1 - inK) + Math.sin(t / 22) * 3 + (shake ? randomRange(-shake, shake) : 0);
        group.scale.x = group.scale.y = set.scale * slot.fit * (0.92 + 0.08 * inK + 0.03 * charge);

        var scanK = clamp01((t - T.scanAt) / T.scanLen);
        var yCut = set.h * easeInOut(scanK);
        var broken = t >= T.breakAt;
        this.setRows(parts, yCut);
        parts.color.visible = !broken;
        parts.holo.visible = !broken;
        parts.white.opacity = broken ? 255 * (1 - clamp01((t - T.breakAt) / 8)) : 255 * ease(charge);
        var scan = slot.scan;
        if (scanK > 0 && scanK < 1) {
            scan.opacity = 255;
            scan.x = baseX;
            scan.y = group.y + (-set.h / 2 + yCut) * group.scale.y;
            scan.scale.x = Math.max(0.5, set.w * group.scale.x / (ART_BOX + 60));
        } else {
            scan.opacity = 0;
        }
        this.updateGlitchArt(parts);
        this.updateBlocksOut(parts, t, slot);
    };

    Sprite_DTDigivolve.prototype.updateBlocksOut = function (parts, t, slot) {
        var started = t >= T.breakAt;
        parts.blockLayer.visible = started;
        if (!started) return;
        // Alvo dos blocos no espaco do grupo: o proprio centro, ou o centro
        // do corte na DNA.
        var group = slot.group;
        var tx = this._dna ? (this._artX - group.x) / group.scale.x : 0;
        var ty = this._dna ? (this._artY - group.y) / group.scale.y : 0;
        var dna = this._dna;
        parts.blocks.forEach(function (b) {
            var d = b._dt;
            var k = (t - T.breakAt - d.delayOut) / d.life;
            if (k >= 1) {
                b.visible = false;
                return;
            }
            b.visible = true;
            if (k <= 0) {
                b.x = d.hx;
                b.y = d.hy;
                b.rotation = 0;
                b.scale.x = b.scale.y = 1;
                b.opacity = 255;
                return;
            }
            var dist = d.dist;
            var ang0 = d.ang;
            var spin = d.spin;
            if (dna) {
                // As duas correntes giram em sentidos opostos (dupla helice).
                dist = Math.sqrt((d.hx - tx) * (d.hx - tx) + (d.hy - ty) * (d.hy - ty));
                ang0 = Math.atan2(d.hy - ty, d.hx - tx);
                spin = Math.abs(d.spin) * 0.6 * slot.spinDir;
            }
            var e = easeIn(k);
            var push = Math.sin(Math.min(1, k * 1.6) * Math.PI) * d.push * (1 - k);
            var ang = ang0 + e * spin;
            var rad = dist * (1 - e) + push;
            b.x = tx + Math.cos(ang) * rad;
            b.y = ty + Math.sin(ang) * rad;
            b.rotation = e * d.rot;
            b.scale.x = b.scale.y = 1 - 0.75 * e;
            b.opacity = 255 * (1 - clamp01((k - 0.75) / 0.25));
        });
    };

    // Dark shinka: selo e digimojis piscam com a interferencia.
    Sprite_DTDigivolve.prototype.updateCutGlitch = function () {
        var g = this._glitchNow;
        var hit = g > 0 && Math.random() < g;
        this._tagSprite.opacity = hit ? 90 : 255;
        this._tagSprite.x = 30 + (hit ? randomRange(-10, 10) : 0);
        if (this._field && this._dark) this._field.alpha = hit ? 0.35 : 0.7;
    };

    Sprite_DTDigivolve.prototype.updateBlocksIn = function (parts, r) {
        parts.blockLayer.visible = r < R.scanAt;
        if (r >= R.scanAt) return;
        parts.blocks.forEach(function (b) {
            var d = b._dt;
            var k = (r - 2 - d.delayIn) / d.life;
            if (k <= 0) {
                b.visible = false;
                return;
            }
            b.visible = true;
            var e = ease(k);
            var ang = d.ang - (1 - e) * d.spin;
            var rad = d.dist * e;
            b.x = Math.cos(ang) * rad;
            b.y = Math.sin(ang) * rad;
            b.rotation = (1 - e) * d.rot;
            b.scale.x = b.scale.y = 0.25 + 0.75 * e;
            b.opacity = 255 * Math.min(1, k * 4);
        });
    };

    Sprite_DTDigivolve.prototype.updateCutReveal = function (r) {
        var pop = r - R.popAt;
        this.updateCutGlitch();
        this._artFrame.opacity = 210 + pulse(r, R.popAt, 20, 45);
        this._rays.opacity = 150 * ease(pop / 20);
        this._rays.rotation += 0.004;

        var parts = this._toParts;
        if (parts) {
            var group = this._toGroup;
            var set = parts.set;
            group.visible = true;
            group.alpha = 1;
            var shake = pop >= 0 && pop < 18 ? 7 * (1 - pop / 18) : 0;
            group.x = this._artX + (shake ? Math.sin(r * 2.7) * shake : 0) + this.jitter(12);
            group.y = this._artY + (pop > 0 ? Math.sin(pop / 22) * 3 : 0);
            var popScale = pop >= 0 && pop < 16 ? 1.08 - 0.08 * easeOutBack(pop / 16) : 1;
            group.scale.x = group.scale.y = set.scale * popScale;

            var assembled = r >= R.scanAt;
            var scanK = clamp01((r - R.scanAt) / R.scanLen);
            var yCut = set.h * (1 - easeInOut(scanK));
            this.setRows(parts, assembled ? yCut : 0);
            parts.color.visible = assembled;
            parts.holo.visible = assembled;
            parts.white.opacity = pulse(r, R.popAt, 16, 220);
            if (scanK > 0 && scanK < 1) {
                this._scan.opacity = 255;
                this._scan.y = group.y + (-set.h / 2 + yCut) * group.scale.y;
                this._scan.scale.x = Math.max(0.5, set.w * group.scale.x / (ART_BOX + 60));
            } else {
                this._scan.opacity = 0;
            }
            this.updateBlocksIn(parts, r);
            this.updateGlitchArt(parts);
        } else {
            this._scan.opacity = 0;
        }

        var ring = pop / 30;
        this._cutRing.opacity = ring < 0 || ring > 1 ? 0 : 255 * (1 - ring);
        this._cutRing.scale.x = this._cutRing.scale.y = 0.5 + 2.3 * ease(ring);

        var burst = r / R.orbLen;
        this._orbGroup.visible = burst < 1;
        this._orb.scale.x = this._orb.scale.y = 1 + 2.6 * ease(burst);
        this._orb.opacity = 255 * (1 - ease(burst));
        this._globe.alpha = 1 - ease(r / 14);
        this._globe.scale.x = this._globe.scale.y = 1 + 0.8 * ease(r / 14);
        if (this._helix) this._helix.alpha = 1 - ease(r / 12);

        this._progress.opacity = 255 * (1 - ease(pop / 12));
        this.drawProgress(100);

        var up = easeInOut(r / R.lineUp);
        this._line1.y = this._nameY2 + (this._nameY1 - this._nameY2) * up;
        this._line1.scale.x = this._line1.scale.y = 1 - 0.4 * up;
        this._line1.opacity = 255 - 60 * up;
        this._line1.refresh(T.holdMax);
        this._line2.refresh(r);
        if (this._lineWord) this._lineWord.refresh(T.holdMax);
    };

    // Globo de arame: meridianos girando e leve balanco. Na DNA, a dupla
    // helice gira no eixo vertical (pontos de tras ficam menores e apagados).
    Sprite_DTDigivolve.prototype.updateGlobe = function () {
        var time = this._t + Math.max(0, this._r);
        var phase = time * 0.045;
        this._meridians.forEach(function (m, i) {
            var c = Math.cos(phase + i * Math.PI / 3);
            m.scale.x = c;
            m.opacity = 120 + 135 * Math.abs(c);
        });
        this._globe.rotation = 0.35 + 0.06 * Math.sin(time / 40);
        if (!this._helix || this._helix.alpha <= 0) return;
        var span = GLOBE_R * 1.6;
        this._helixDots.forEach(function (d) {
            var i = d._dt.i;
            var ph = time * 0.09 + i * 0.55 + d._dt.strand * Math.PI;
            var depth = Math.sin(ph);
            d.x = Math.cos(ph) * GLOBE_R * 0.42;
            d.y = (i / (HELIX_DOTS - 1) - 0.5) * span;
            d.scale.x = d.scale.y = 0.75 + 0.35 * depth;
            d.opacity = 150 + 105 * depth;
        });
    };

    Sprite_DTDigivolve.prototype.drawProgress = function (value) {
        // Dark shinka: de vez em quando o numero e a barra falham.
        var glitch = this._dark && value < 100 && Math.random() < 0.06 + this._glitchNow * 0.5;
        var key = glitch ? 'g' + Math.randomInt(4) : value;
        if (key === this._progressValue) return;
        this._progressValue = key;
        var theme = this._theme;
        var b = this._progress.bitmap;
        var label = this._texts.progress;
        var number = value + '%';
        var fill = value;
        if (glitch) {
            label = corruptText(label, 3);
            number = ['ERR', '#?%', '0x' + HEX.charAt(Math.randomInt(16)) + HEX.charAt(Math.randomInt(16)), '--%'][Math.randomInt(4)];
            fill = Math.max(0, value - 10 - Math.randomInt(30));
        }
        b.clear();
        b.outlineWidth = 0;
        b.fontSize = 13;
        b.textColor = UI.MUTED;
        b.drawText(label, 4, 0, b.width - 80, 20);
        b.fontSize = 15;
        b.textColor = glitch ? GLITCH.color : value >= 100 ? theme.light : theme.color;
        b.drawText(number, b.width - 84, 0, 80, 20, 'right');
        UI.fillRoundRect(b, 4, 24, b.width - 8, 5, 2, 'rgba(255, 255, 255, 0.12)', null);
        var w = Math.round((b.width - 8) * fill / 100);
        if (w > 2) b.gradientFillRect(4, 24, w, 5, glitch ? GLITCH.deep : theme.deep, glitch ? GLITCH.color : theme.color);
    };

    //-------------------------------------------------------------------------
    // Fresta (abre na unidade antiga, fecha na nova) e flash
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.updateSlit = function () {
        var k;
        if (this._r < 0) {
            // Na DNA a fresta abre entre as duas unidades.
            if (this._t <= T.openAt) {
                var a = this.unitPoint(this._fromChar).x;
                var b = this._dna ? this.unitPoint(this._slots[1].character).x : a;
                this._slitX = (a + b) / 2;
            }
            k = ease((this._t - T.openAt) / T.openLen);
        } else if (this._r < R.closeAt) {
            k = 1;
        } else {
            if (this._r === R.closeAt) this._slitX = this.unitPoint(this._toChar).x;
            k = 1 - easeIn((this._r - R.closeAt) / R.closeLen);
        }
        var cut = this._cut;
        var mask = this._slitMask;
        this._mapLayer.visible = k < 1;
        if (k <= 0) {
            cut.visible = false;
            cut.mask = null;
            this._edges[0].visible = this._edges[1].visible = false;
            return;
        }
        cut.visible = true;
        if (k >= 1) {
            cut.mask = null;
            this._edges[0].visible = this._edges[1].visible = false;
            return;
        }
        var cx = this._slitX;
        var half = (Math.max(cx, this._gw - cx) + 12) * k;
        var left = Math.max(0, cx - half);
        var right = Math.min(this._gw, cx + half);
        mask.clear();
        mask.beginFill(0xffffff);
        mask.drawRect(left, 0, Math.max(1, right - left), this._gh);
        mask.endFill();
        cut.mask = mask;
        this._edges[0].visible = this._edges[1].visible = true;
        this._edges[0].x = cx - half;
        this._edges[1].x = cx + half;
    };

    Sprite_DTDigivolve.prototype.updateFlash = function () {
        var o;
        if (this._dark) {
            // Apagao escuro onde a normal tem flash branco; flash vermelho
            // fraco na quebra e na revelacao.
            if (this._r < 0) {
                this._shade.opacity = pulse(this._t, T.openAt, 18, 190);
                o = pulse(this._t, T.breakAt, 12, 70);
            } else {
                this._shade.opacity = Math.max(pulse(this._r, 0, 30, 255), pulse(this._r, R.arriveAt, 18, 110));
                o = pulse(this._r, R.popAt, 14, 90);
            }
        } else if (this._r < 0) {
            o = Math.max(pulse(this._t, T.openAt, 16, 170), pulse(this._t, T.breakAt, 12, 110));
        } else {
            o = Math.max(pulse(this._r, 0, 26, 255), pulse(this._r, R.popAt, 14, 120),
                pulse(this._r, R.arriveAt, 18, 110));
        }
        this._flash.opacity = o;
    };

    // Dark shinka: faixas horizontais de interferencia pela tela.
    Sprite_DTDigivolve.prototype.updateGlitchBars = function () {
        var g = this._glitchNow;
        this._glitchBars.forEach(function (bar) {
            if (Math.random() > g * 0.55) {
                bar.visible = false;
                return;
            }
            var h = 2 + Math.randomInt(Math.round(6 + 30 * g));
            var w = this._gw * randomRange(0.3, 1);
            bar.visible = true;
            bar.x = Math.random() < 0.5 ? 0 : this._gw - w;
            bar.y = Math.randomInt(this._gh);
            bar.scale.x = w / 8;
            bar.scale.y = h / 8;
        }, this);
    };

    //-------------------------------------------------------------------------
    // Limpeza
    //-------------------------------------------------------------------------

    Sprite_DTDigivolve.prototype.dispose = function () {
        if (this._disposed) return;
        this._disposed = true;
        this._finished = true;
        this._blends.forEach(function (entry) {
            try {
                entry.sprite.setBlendColor(entry.saved);
            } catch (e) {
                // sprite ja destruido
            }
        });
        this._blends = [];
        var p = this._preview;
        if (p && p.swapped) p.character.setImage(p.name, p.index);
        if (p && p.swapped && p.other) p.other.setTransparent(p.otherTransparent);
        if (this._cut) this._cut.mask = null;
        if (this._slitMask) this._slitMask.destroy();
        this._slitMask = null;
        if (this.parent) this.parent.removeChild(this);
        this._bitmaps.forEach(destroyBitmap);
        this._bitmaps = [];
    };

    //=========================================================================
    // Scene_Map
    //=========================================================================

    Scene_Map.prototype.dtDigivolveClear = function () {
        var fx = this._dtDigivolve;
        this._dtDigivolve = null;
        if (fx) fx.dispose();
    };

    // A animacao terminada sai aqui, fora do updateChildren da cena.
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        if (this._dtDigivolve && this._dtDigivolve.isFinished()) this.dtDigivolveClear();
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        this.dtDigivolveClear();
        _Scene_Map_terminate.call(this);
    };

    function currentEffect() {
        var scene = SceneManager._scene;
        return scene && scene._dtDigivolve && !scene._dtDigivolve.isFinished() ? scene._dtDigivolve : null;
    }

    //=========================================================================
    // Comandos
    //=========================================================================

    function startEffect(fromSpec, toSpec, opts) {
        opts = opts || {};
        var scene = SceneManager._scene;
        if (!(scene instanceof Scene_Map)) return false;
        var from = digimonOf(fromSpec);
        var to = digimonOf(toSpec);
        if (!from || !to) {
            console.warn('DT_Digivolve: Digimon nao encontrado.', fromSpec, toSpec);
            return false;
        }
        var character = opts.character || null;
        if (!character && opts.eventId) character = $gameMap.event(opts.eventId) || null;
        if (!character) character = characterOf(from);
        // DNA: o segundo Digimon e sua unidade.
        var partner = null;
        var partnerChar = null;
        if (opts.mode === 'dna') {
            partner = digimonOf(opts.partner);
            if (!partner) {
                console.warn('DT_Digivolve: segundo Digimon da DNA nao encontrado.', opts.partner);
                return false;
            }
            partnerChar = opts.partnerCharacter || null;
            if (!partnerChar && opts.eventIdB) partnerChar = $gameMap.event(opts.eventIdB) || null;
            if (!partnerChar) partnerChar = characterOf(partner);
        }
        scene.dtDigivolveClear();
        scene._dtDigivolve = new Sprite_DTDigivolve({
            from: from,
            to: to,
            character: character,
            partner: partner,
            partnerCharacter: partnerChar,
            mode: opts.mode,
            color: opts.color,
            preview: !!opts.preview
        });
        scene.addChild(scene._dtDigivolve);
        return true;
    }

    // [cor] [evento N] [evento2 N] (evento2 = unidade do segundo Digimon na
    // DNA).
    function startOptions(tokens) {
        var opts = { color: '', eventId: 0, eventIdB: 0 };
        for (var i = 0; i < tokens.length; i++) {
            var word = String(tokens[i]).toLowerCase();
            var m = /^(?:evento|event|ev)(2?)[:=](\d+)$/.exec(word);
            var bare = /^(?:evento|event|ev)(2?)$/.exec(word);
            if (THEMES[word]) {
                opts.color = word;
            } else if (m) {
                opts[m[1] ? 'eventIdB' : 'eventId'] = Number(m[2]);
            } else if (bare) {
                opts[bare[1] ? 'eventIdB' : 'eventId'] = Number(tokens[++i]) || 0;
            }
        }
        return opts;
    }

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toLowerCase() !== 'dtdigivolve') return;
        var sub = String(args[0] || '').toLowerCase();
        var dna = sub === 'dna' || sub === 'jogress';
        // "m" / "m0" sozinhos (ou "m:Nome") = o proprio evento que executa.
        var selfId = this._eventId;
        var last = dna ? 4 : 3;
        args = args.map(function (a, i) {
            return i > 0 && i < last && /^m0?(:.*)?$/i.test(a) ? 'm' + selfId + (a.indexOf(':') >= 0 ? a.slice(a.indexOf(':')) : '') : a;
        });
        var opts;
        if (sub === 'start' || sub === 'dark') {
            opts = startOptions(args.slice(3));
            opts.mode = sub === 'dark' ? 'dark' : 'normal';
            if (startEffect(args[1], args[2], opts)) this.setWaitMode('dtDigivolveCover');
        } else if (dna) {
            opts = startOptions(args.slice(4));
            opts.mode = 'dna';
            opts.partner = args[2];
            if (startEffect(args[1], args[3], opts)) this.setWaitMode('dtDigivolveCover');
        } else if (sub === 'reveal') {
            if (window.DTDigivolve.reveal(revealCharacter(args.slice(1)))) this.setWaitMode('dtDigivolveEnd');
        } else if (sub === 'preview') {
            var o = startOptions(args.slice(3));
            if (window.DTDigivolve.preview(args[1], args[2], o.eventId, o.color)) this.setWaitMode('dtDigivolveEnd');
        }
    };

    var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        var mode = this._waitMode;
        if (mode === 'dtDigivolveCover' || mode === 'dtDigivolveEnd') {
            var fx = currentEffect();
            var waiting = !!fx && (mode === 'dtDigivolveCover' ? !fx.isCovered() : true);
            if (!waiting) this._waitMode = '';
            return waiting;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    //=========================================================================
    // API / teste pelo console
    //=========================================================================

    // Teste: unidade do evento informado, ou a do Digimon, ou o jogador.
    function previewCharacter(spec, eventId) {
        var character = eventId ? $gameMap.event(eventId) : null;
        return character || characterOf(digimonOf(spec)) || $gamePlayer;
    }

    window.DTDigivolve = {
        // opts: { mode: 'dark' | 'dna', partner (DNA), color, eventId, eventIdB }
        start: function (from, to, opts) {
            return startEffect(from, to, opts);
        },
        dark: function (from, to, opts) {
            opts = Object.assign({}, opts, { mode: 'dark' });
            return startEffect(from, to, opts);
        },
        dna: function (a, b, to, opts) {
            opts = Object.assign({}, opts, { mode: 'dna', partner: b });
            return startEffect(a, to, opts);
        },
        // target: personagem, id do evento, "m14" ou "p".
        reveal: function (target) {
            var fx = currentEffect();
            if (!fx || fx.isRevealing()) return false;
            if (target === undefined || target === null || target === 0) target = null;
            else if (typeof target !== 'object') target = revealCharacter([String(target)]);
            fx.requestReveal(target);
            return true;
        },
        // Mostra tudo sem mexer nas unidades: o grafico do evento troca com a
        // tela coberta e volta ao terminar.
        preview: function (from, to, eventId, color) {
            return startEffect(from, to, { character: previewCharacter(from, eventId), color: color, preview: true });
        },
        previewDark: function (from, to, eventId, color) {
            return startEffect(from, to, {
                character: previewCharacter(from, eventId), color: color, preview: true, mode: 'dark'
            });
        },
        // Sem unidade do segundo Digimon, as duas artes saem da mesma unidade.
        previewDna: function (a, b, to, eventA, eventB, color) {
            var charA = previewCharacter(a, eventA);
            var charB = eventB ? $gameMap.event(eventB) : characterOf(digimonOf(b));
            return startEffect(a, to, {
                character: charA, partner: b, partnerCharacter: charB || charA,
                color: color, preview: true, mode: 'dna'
            });
        },
        isBusy: function () {
            return !!currentEffect();
        },
        isCovered: function () {
            var fx = currentEffect();
            return !!fx && fx.isCovered();
        }
    };
})();
