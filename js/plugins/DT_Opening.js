//=============================================================================
// DT_Opening.js
//=============================================================================
/*:
 * @plugindesc v2.0 Abertura estilo anime antes da tela de titulo, no Visual
 * DigiTati, sincronizada com a musica. Requer DT_TitleScreen acima.
 * @author Walter
 *
 * @param Enabled
 * @text Ativada
 * @type boolean
 * @default true
 *
 * @param Music
 * @text Musica
 * @desc Musica da abertura (audio/bgm). As cenas foram sincronizadas com a
 * "Abertura"; outra musica desalinha os cortes.
 * @type file
 * @dir audio/bgm/
 * @require 1
 * @default Abertura
 *
 * @param Volume
 * @text Volume
 * @type number
 * @min 0
 * @max 100
 * @default 90
 *
 * @param Play In Playtest
 * @text Tocar no teste
 * @desc false = a abertura nao toca no teste de jogo (F5 / Ctrl+R).
 * @type boolean
 * @default true
 *
 * @param Skip Hint
 * @text Aviso de pular
 * @desc Texto do selo no canto da tela nos primeiros segundos. Vazio = sem selo.
 * @default Confirmar: pular
 *
 * @help
 * ============================================================================
 * Abertura
 * ============================================================================
 *
 * Toca ao abrir o jogo, entre o carregamento e a tela de titulo. Confirmar,
 * Cancelar ou clique pulam para o titulo. Nao toca no teste de batalha nem
 * no teste de evento.
 *
 * O relogio da abertura e a propria musica: os cortes caem no tempo certo
 * mesmo com o jogo limitado a 30 FPS.
 *
 * Cenas, tempos, personagens e efeitos ficam em data/DT_Opening.json, que
 * se edita no Criador do Banco de Dados (botao "Abertura"). Sem o arquivo,
 * vale o roteiro padrao abaixo (segundos da musica):
 *
 *     0  "Projeto Type C" carregando ate "COMPLETO!"
 *     1  Cenas do Senji (mapas 64, 492 e 141)
 *    12  Duplas: Senji, Shimazu, Licht, Nimo e Kawashima com os parceiros
 *        (o segundo parceiro so aparece quando ja entrou na equipe)
 *    24  Cenas da Shimazu (mapas 545, 192 e 308)
 *    34  Batalhas de verdade
 *    50  Seven Demons, com a silhueta de cada um
 *    58  Cenas do Licht (575, 294, 441) e da Nimo (367, 171, 541)
 *    70  Nagisa, Nagamasa, Ichibara e D.; as santas em sombra cercando o Seraphimon
 *    76  Evolucoes: forma inicial e "?" para as proximas e para o Mega
 *    82  Todos reunidos
 *    84  Os simbolos se fundem e o nome vira o logo da tela de titulo
 *    88  Tela de titulo (sem subir para o branco quando a ultima cena e o
 *        nome: o titulo abre com o logo ja pronto)
 *
 * Os trechos de jogo sao videos em movies/ (DT_Op_*.webm). Ao publicar o
 * jogo com "Excluir arquivos nao usados", confira se eles e o
 * data/DT_Opening.json foram junto.
 *
 * Personagens lidos do Banco de Dados (nome, rosto e sprite). Parceiros e
 * evolucoes: os pares do SRPG_BondSystem (o primeiro par de cada humano e o
 * parceiro principal; o segundo aparece como sombra). Ator sem rosto nem
 * sprite (ex.: Penmon e Muchomon) aparece como silhueta com "?".
 *
 * Humano com "switch de revelacao" (Kawashima: 272): ate o switch ser
 * ligado em algum save, fica em sombra (sem nome) nas duplas e no final, e
 * aparece com rosto e nome junto dos outros personagens. Depois disso
 * aparece normal na dupla dele. O aviso fica gravado no config.rpgsave
 * (vale para todos os saves).
 *
 * Teste por script (sem reiniciar o jogo):
 *   DTOpening.play()      do comeco
 *   DTOpening.play(58)    a partir do segundo 58 da musica
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTUI.drawCorners || !window.DT_TitleScreen) {
        console.error('DT_Opening: DT_DTerminal, DT_MainMenu e DT_TitleScreen precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var TITLE = window.DT_TitleScreen;
    var params = PluginManager.parameters('DT_Opening');

    var _enabled = String(params['Enabled'] || 'true') !== 'false';
    var _musicName = params['Music'] === undefined ? 'Abertura' : String(params['Music']);
    var _volume = params['Volume'] === undefined || params['Volume'] === '' ? 90 : Number(params['Volume']);
    var _playInTest = String(params['Play In Playtest'] || 'true') !== 'false';
    var _skipHint = params['Skip Hint'] === undefined ? 'Confirmar: pular' : String(params['Skip Hint']);

    var AUDIO_TIMEOUT = 240;    // frames esperando a musica antes de seguir sem ela
    var VIDEO_TIMEOUT = 300;    // frames esperando os videos carregarem
    var END_FADE = 0.8;         // subida para o branco antes do fim

    // Atores sem sprite no Banco de Dados.
    var CHARACTER_FALLBACK = { 11: '$Hyokomon', 57: '$Alraumon' };
    // No centro da cena das santas.
    var SAINTS_LORD = '$Seraphimon';

    //=========================================================================
    // Roteiro (data/DT_Opening.json; editado no Criador do Banco de Dados).
    // Tempos em segundos da musica. A "Abertura" tem ~161,5 BPM: a entrada
    // forte vem em 12,38 s e o ultimo acorde some em 87,6 s.
    //
    // cast: humanos. color = reserva sem DT_CharacterColors; partners so
    //   vale para quem nao tem par no SRPG_BondSystem; revealSwitch > 0 =
    //   em sombra ate o switch ser ligado em algum save. Humanos e parceiros
    //   que ainda nao estao na equipe do save mais recente (resumo do
    //   DT_SaveMenu) tambem ficam em sombra; sem save, so a equipe inicial.
    // saints: sempre em silhueta; switchId > 0 ligado no save mais recente
    //   = o rosto aparece.
    // scenes: em ordem; cada uma vai ate a seguinte (a ultima, ate "leave").
    //   type: boot, clip (video movies/<clip>.webm; cast = cor, -1 = ciano;
    //   fx = efeitos, ver FX_IDS),
    //   pair (cast, mirror), demons, people, saints, evolutions (line 0 =
    //   parceiro principal, 1 = segundo), finale.
    //=========================================================================

    var FILE = 'DT_Opening.json';

    function clip(at, name, castIndex) {
        return { at: at, type: 'clip', clip: 'DT_Op_' + name, cast: castIndex };
    }

    var DEFAULT_DATA = {
        bpm: 161.5,
        end: 87.6,
        leave: 88.3,            // espera o ultimo acorde sumir no branco
        background: 'BG_F',
        cast: [
            { tamer: 1, tag: 'Aspirante a Agente', color: '#ffa95c', partners: null, revealSwitch: 0 },
            { tamer: 3, tag: "Tenente da God's Army", color: '#b38aff', partners: null, revealSwitch: 0 },
            { tamer: 8, tag: 'Agente de Dynasmon', color: '#e6edf6', partners: null, revealSwitch: 0 },
            { tamer: 10, tag: 'Caçadora de recompensas', color: '#ff6482', partners: null, revealSwitch: 0 },
            { tamer: 13, tag: '', color: '#6e9bff', partners: [[14], [15]], revealSwitch: 272 }
        ],
        // Outros personagens importantes (rosto revelado, nome uma vez).
        people: [
            { name: 'NAGISA', face: 'Nagisa', index: 0, color: '#7dd3ff' },
            { name: 'NAGAMASA', face: 'Nagamasa', index: 0, color: '#ffc440' },
            { name: 'ICHIBARA', face: 'Ichibara', index: 0, color: '#7dff9e' },
            { name: 'D.', face: 'D', index: 0, color: '#ff7a7a' }
        ],
        // Santas de Seraphimon, so em silhueta. face vazio = silhueta generica.
        saints: [
            { face: 'Elizabeth', index: 0 }, { face: 'Kassandra', index: 0 }, { face: 'Chitanda', index: 0 },
            { face: 'Yueying', index: 0 }, { face: 'Roxane', index: 0 }, { face: 'Sabrina', index: 0 },
            { face: '', index: 0 }, { face: 'Brigitte', index: 0 }, { face: 'Shimazu', index: 5 }
        ],
        // Seven Demons, so em silhueta.
        demons: [
            { face: 'Demon Lords', index: 0 }, { face: 'Demon Lords', index: 1 }, { face: 'Demon Lords', index: 2 },
            { face: 'Demon Lords', index: 3 }, { face: 'Demon Lords', index: 4 }, { face: 'Demon Lords', index: 5 },
            { face: 'Beelzebumon', index: 0 }
        ],
        scenes: [
            { at: 0, type: 'boot' },
            clip(1.04, 'Senji1', 0), clip(4.82, 'Senji2', 0), clip(8.60, 'Senji3', 0),
            { at: 12.38, type: 'pair', cast: 0, mirror: false },
            { at: 18.32, type: 'pair', cast: 1, mirror: true },
            { at: 19.81, type: 'pair', cast: 2, mirror: false },
            { at: 21.30, type: 'pair', cast: 3, mirror: true },
            { at: 22.78, type: 'pair', cast: 4, mirror: false },
            clip(24.27, 'Shimazu1', 1), clip(27.56, 'Shimazu2', 1), clip(30.85, 'Shimazu3', 1),
            clip(34.14, 'Battle1', -1), clip(37.11, 'Battle2', -1), clip(40.08, 'Battle3', -1),
            clip(42.52, 'Battle4', -1), clip(45.49, 'Battle5', -1), clip(47.70, 'Battle6', -1),
            { at: 49.90, type: 'demons' },
            clip(58.10, 'Licht1', 2), clip(60.07, 'Licht2', 2), clip(62.03, 'Licht3', 2),
            clip(64.00, 'Nimo1', 3), clip(65.97, 'Nimo2', 3), clip(67.93, 'Nimo3', 3),
            { at: 69.90, type: 'people' },
            { at: 72.87, type: 'saints' },
            { at: 75.90, type: 'evolutions', line: 0 },
            { at: 78.85, type: 'evolutions', line: 1 },
            { at: 81.80, type: 'finale' },
            { at: 84.03, type: 'title' }
        ],
        // Claroes: forca 0-1, duracao em segundos; red = clarao vermelho.
        flashes: [
            [1.04, 0.5, 0.4], [4.82, 0.3, 0.3], [8.60, 0.3, 0.3], [12.38, 1, 0.8],
            [18.32, 0.5, 0.3], [19.81, 0.5, 0.3], [21.30, 0.5, 0.3], [22.78, 0.5, 0.3],
            [24.27, 0.4, 0.4], [27.56, 0.3, 0.3], [30.85, 0.3, 0.3],
            [34.14, 0.5, 0.4], [37.11, 0.4, 0.3], [40.08, 0.4, 0.3], [42.52, 0.8, 0.5], [45.49, 0.5, 0.3], [47.70, 0.5, 0.3],
            [49.90, 0.7, 0.5, true], [58.10, 0.9, 0.6], [60.07, 0.4, 0.3], [62.03, 0.4, 0.3],
            [64.00, 0.5, 0.4], [65.97, 0.4, 0.3], [67.93, 0.4, 0.3],
            [69.90, 0.6, 0.4], [70.64, 0.3, 0.2], [71.39, 0.3, 0.2], [72.13, 0.3, 0.2],
            [72.87, 0.7, 0.5], [75.90, 0.6, 0.4], [78.85, 0.5, 0.4], [81.80, 0.8, 0.6]
        ].map(function (f) {
            return { at: f[0], power: f[1], dur: f[2], red: !!f[3] };
        }),
        // Subidas para o branco (a do fim e automatica).
        ramps: [{ from: 11.8, to: 12.38, power: 0.85 }],
        // Tremores: amplitude em pixels.
        shakes: [[12.38, 12, 0.5], [42.52, 8, 0.4], [58.10, 8, 0.4], [81.80, 10, 0.5]].map(function (s) {
            return { at: s[0], power: s[1], dur: s[2] };
        })
    };

    // Efeitos das cenas de video (videoEffects).
    var FX_IDS = ['grayscale', 'sepia', 'funeral', 'vignette', 'letterbox', 'rain', 'embers', 'glitch', 'redalert', 'slow', 'zoom'];
    var SCENE_TYPES = ['boot', 'clip', 'pair', 'demons', 'people', 'saints', 'evolutions', 'finale', 'title'];

    function num(v, def) {
        var n = Number(v);
        return isFinite(n) && v !== null && v !== '' ? n : def;
    }

    function list(v, def) {
        return Array.isArray(v) ? v : def;
    }

    // Arquivo incompleto ou de outra versao: o que faltar vem do padrao.
    function normalize(raw) {
        var d = raw && typeof raw === 'object' ? raw : {};
        var out = {
            bpm: Math.max(1, num(d.bpm, DEFAULT_DATA.bpm)),
            end: Math.max(1, num(d.end, DEFAULT_DATA.end)),
            leave: 0,
            background: typeof d.background === 'string' ? d.background : DEFAULT_DATA.background,
            cast: list(d.cast, DEFAULT_DATA.cast).filter(Boolean).map(function (c) {
                return {
                    tamer: num(c.tamer, 0),
                    tag: String(c.tag || ''),
                    color: String(c.color || '#4fd8ff'),
                    partners: Array.isArray(c.partners) && c.partners.length ? c.partners.map(function (ids) {
                        return list(ids, []).map(Number).filter(Boolean);
                    }) : null,
                    revealSwitch: num(c.revealSwitch, 0)
                };
            }),
            people: list(d.people, DEFAULT_DATA.people).filter(Boolean).map(function (p) {
                return { name: String(p.name || ''), face: String(p.face || ''), index: num(p.index, 0), color: String(p.color || '#4fd8ff') };
            }),
            saints: list(d.saints, DEFAULT_DATA.saints).filter(Boolean).map(function (p) {
                return { face: String(p.face || ''), index: num(p.index, 0), switchId: num(p.switchId, 0) };
            }),
            demons: list(d.demons, DEFAULT_DATA.demons).filter(Boolean).map(function (p) {
                return { face: String(p.face || ''), index: num(p.index, 0) };
            }),
            scenes: list(d.scenes, DEFAULT_DATA.scenes).filter(function (s) {
                return s && SCENE_TYPES.indexOf(s.type) >= 0;
            }).map(function (s) {
                return {
                    at: Math.max(0, num(s.at, 0)),
                    type: s.type,
                    clip: String(s.clip || ''),
                    cast: num(s.cast, -1),
                    mirror: !!s.mirror,
                    line: num(s.line, 0),
                    fx: list(s.fx, []).filter(function (id) {
                        return FX_IDS.indexOf(id) >= 0;
                    })
                };
            }).sort(function (a, b) {
                return a.at - b.at;
            }),
            flashes: list(d.flashes, DEFAULT_DATA.flashes).filter(Boolean).map(function (f) {
                return { at: num(f.at, 0), power: num(f.power, 0.5), dur: Math.max(0.01, num(f.dur, 0.3)), red: !!f.red };
            }),
            ramps: list(d.ramps, DEFAULT_DATA.ramps).filter(Boolean).map(function (r) {
                return { from: num(r.from, 0), to: num(r.to, 0), power: num(r.power, 1) };
            }),
            shakes: list(d.shakes, DEFAULT_DATA.shakes).filter(Boolean).map(function (s) {
                return { at: num(s.at, 0), power: num(s.power, 8), dur: Math.max(0.01, num(s.dur, 0.4)) };
            })
        };
        out.leave = Math.max(out.end, num(d.leave, out.end + (DEFAULT_DATA.leave - DEFAULT_DATA.end)));
        return out;
    }

    var D = normalize(DEFAULT_DATA);
    var SHOTS = [];
    var _dataLoaded = false;

    function beat() {
        return 60 / D.bpm;
    }

    // Videos usados pelas cenas (sem repetir).
    function clipNames() {
        var seen = {};
        return D.scenes.filter(function (s) {
            if (s.type !== 'clip' || !s.clip || seen[s.clip]) return false;
            seen[s.clip] = true;
            return true;
        }).map(function (s) {
            return s.clip;
        });
    }

    var W = 816;
    var H = 624;

    //=========================================================================
    // Utilitarios
    //=========================================================================

    function clamp01(x) {
        return x < 0 ? 0 : x > 1 ? 1 : x;
    }

    function lerp(a, b, p) {
        return a + (b - a) * p;
    }

    function easeOut(p) {
        p = clamp01(p);
        return 1 - Math.pow(1 - p, 3);
    }

    function easeIn(p) {
        p = clamp01(p);
        return p * p * p;
    }

    // Pseudoaleatorio estavel (o mesmo instante sempre desenha igual).
    function hash(n) {
        var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
    }

    // Pulso que decai a cada batida.
    function beatPulse(lt) {
        var k = (lt % beat()) / beat();
        return Math.pow(1 - k, 3);
    }

    function walkFrame(lt, rate) {
        return [0, 1, 2, 1][Math.floor(lt * rate) % 4];
    }

    function rgbOf(hex) {
        var h = String(hex).replace('#', '');
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        var n = parseInt(h, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function rgba(hex, a) {
        var c = rgbOf(hex);
        return 'rgba(' + c[0] + ', ' + c[1] + ', ' + c[2] + ', ' + a + ')';
    }

    //=========================================================================
    // Elenco (lido do Banco de Dados e do SRPG_BondSystem na hora)
    //=========================================================================

    var _cast = null;

    function member(actorId) {
        var a = $dataActors[actorId] || { name: '', faceName: '', faceIndex: 0, characterName: '', characterIndex: 0 };
        var chr = a.characterName || CHARACTER_FALLBACK[actorId] || '';
        return {
            id: actorId,
            name: a.name,
            face: a.faceName,
            faceIndex: a.faceIndex,
            chr: chr,
            chrIndex: a.characterName ? a.characterIndex : 0,
            hasArt: !!(a.faceName || chr)
        };
    }

    // Pares do SRPG_BondSystem: [[parceiro, evolucao, ...], ...] por humano.
    function bondLines(tamerId) {
        var lines = [];
        try {
            var list = JSON.parse(PluginManager.parameters('SRPG_BondSystem')['Bond Pairs'] || '[]');
            list.forEach(function (raw) {
                var pair = JSON.parse(raw);
                if (Number(pair.tamerId) !== tamerId) return;
                lines.push(JSON.parse(pair.digimonIds || '[]').map(Number));
            });
        } catch (e) {
            console.warn('DT_Opening: pares do SRPG_BondSystem ilegiveis.', e);
        }
        return lines;
    }

    // Cor do roteiro; vazia = a do DT_CharacterColors (ou o ciano).
    function castColor(def) {
        if (def.color) return def.color;
        var theme = UI.characterTheme ? UI.characterTheme(def.tamer) : null;
        return theme && theme.color ? theme.color : UI.ACCENT;
    }

    function cast(i) {
        if (!_cast) {
            _cast = D.cast.map(function (def) {
                var lines = def.partners || bondLines(def.tamer);
                return {
                    tamer: member(def.tamer),
                    lines: lines.map(function (ids) {
                        return ids.map(member);
                    }),
                    tag: def.tag,
                    color: castColor(def),
                    revealSwitch: def.revealSwitch
                };
            });
        }
        return _cast[i] || null;
    }

    // Humano ainda nao revelado no jogo: fora da equipe do save mais recente
    // ou com o switch de revelacao desligado (Kawashima antes do 272).
    function isHidden(c) {
        if (!actorKnown(c.tamer.id)) return true;
        return c.revealSwitch > 0 && !isRevealed(c.revealSwitch) && !storySwitch(c.revealSwitch);
    }

    // Parceiro k ainda nao revelado: nenhuma forma da linha na equipe.
    function partnerHidden(c, k) {
        var line = c.lines[k] || [];
        return !line.some(function (m) {
            return actorKnown(m.id);
        });
    }

    // Parceiro principal (k = 0) ou secundario (k = 1).
    function partnerOf(c, k) {
        return c.lines[k] ? c.lines[k][0] : null;
    }

    //=========================================================================
    // Bitmaps desenhados uma vez
    //=========================================================================

    var _cache = {};

    function cached(key, make) {
        if (!_cache[key]) _cache[key] = make();
        return _cache[key];
    }

    function solidBitmap(w, h, color) {
        return cached('solid:' + w + 'x' + h + color, function () {
            var b = new Bitmap(w, h);
            b.fillAll(color);
            return b;
        });
    }

    function rectSprite(w, h, color) {
        return new Sprite(solidBitmap(w, h, color));
    }

    // Fundo escuro com brilho da cor, grade e linhas de varredura.
    function backdropBitmap(color) {
        return cached('backdrop:' + color, function () {
            var b = new Bitmap(W, H);
            var ctx = b._context;
            b.fillAll('rgb(4, 9, 20)');
            var glow = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, Math.max(W, H) * 0.7);
            glow.addColorStop(0, rgba(color, 0.22));
            glow.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);
            var x;
            var y;
            for (x = 0; x < W; x += 48) b.fillRect(x, 0, 1, H, rgba(color, 0.06));
            for (y = 0; y < H; y += 48) b.fillRect(0, y, W, 1, rgba(color, 0.06));
            b.gradientFillRect(0, 0, W, 100, 'rgba(0, 0, 0, 0.5)', 'rgba(0, 0, 0, 0)', true);
            b.gradientFillRect(0, H - 100, W, 100, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.5)', true);
            return b;
        });
    }

    function backdrop(color) {
        return new Sprite(backdropBitmap(color));
    }

    // Faixa diagonal colorida atras dos rostos.
    function bandBitmap(color) {
        return cached('band:' + color, function () {
            var w = Math.round(W * 1.6);
            var b = new Bitmap(w, 240);
            b.gradientFillRect(0, 0, w, 120, rgba(color, 0), rgba(color, 0.30), true);
            b.gradientFillRect(0, 120, w, 120, rgba(color, 0.30), rgba(color, 0), true);
            b.fillRect(0, 118, w, 4, rgba(color, 0.55));
            return b;
        });
    }

    function overlayBitmap() {
        return cached('overlay', function () {
            var b = new Bitmap(W, H);
            var ctx = b._context;
            var vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
            vignette.addColorStop(0, 'rgba(2, 6, 16, 0)');
            vignette.addColorStop(1, 'rgba(2, 6, 16, 0.6)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, W, H);
            var y;
            for (y = 0; y < H; y += 4) b.fillRect(0, y, W, 1, 'rgba(79, 216, 255, 0.025)');
            for (y = 2; y < H; y += 4) b.fillRect(0, y, W, 1, 'rgba(0, 0, 0, 0.07)');
            return b;
        });
    }

    function ringBitmap(r, color, width) {
        return cached('ring:' + r + color + width, function () {
            var size = r * 2 + width * 2 + 4;
            var b = new Bitmap(size, size);
            var ctx = b._context;
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
            ctx.stroke();
            b._setDirty();
            return b;
        });
    }

    // Estrela de 'points' pontas ligando uma a cada 'jump' (heptagrama 7/3).
    function starBitmap(points, jump, r, color) {
        return cached('star:' + points + '/' + jump + r + color, function () {
            var size = r * 2 + 10;
            var b = new Bitmap(size, size);
            var ctx = b._context;
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (var k = 0; k <= points; k++) {
                var a = -Math.PI / 2 + (k * jump % points) * Math.PI * 2 / points;
                var x = size / 2 + Math.cos(a) * r;
                var y = size / 2 + Math.sin(a) * r;
                if (k === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
            b._setDirty();
            return b;
        });
    }

    function cornersBitmap(w, h, len, color) {
        return cached('corners:' + w + 'x' + h + len + color, function () {
            var b = new Bitmap(w, h);
            UI.drawCorners(b, 0, 0, w, h, len, color);
            return b;
        });
    }

    // Feixe vertical de quando um personagem se materializa.
    function beamBitmap(color) {
        return cached('beam:' + color, function () {
            var b = new Bitmap(48, H);
            b.gradientFillRect(0, 0, 24, H, rgba(color, 0), rgba(color, 0.7), false);
            b.gradientFillRect(24, 0, 24, H, rgba(color, 0.7), rgba(color, 0), false);
            return b;
        });
    }

    // Mascara suave (centro opaco, bordas somem) para as silhuetas.
    function softMaskBitmap(size) {
        return cached('softmask:' + size, function () {
            var b = new Bitmap(size, size);
            var ctx = b._context;
            var g = ctx.createRadialGradient(size / 2, size * 0.45, size * 0.34, size / 2, size * 0.5, size * 0.62);
            g.addColorStop(0, 'rgba(255, 255, 255, 1)');
            g.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            b._setDirty();
            return b;
        });
    }

    // Luz por tras das silhuetas (contraluz).
    function backlightBitmap(color) {
        return cached('backlight:' + color, function () {
            var b = new Bitmap(256, 256);
            var ctx = b._context;
            var g = ctx.createRadialGradient(128, 118, 0, 128, 128, 128);
            g.addColorStop(0, rgba(color, 0.75));
            g.addColorStop(0.55, rgba(color, 0.3));
            g.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 256, 256);
            b._setDirty();
            return b;
        });
    }

    // Busto generico (quem nao tem rosto), no tamanho de um rosto.
    function genericBustBitmap() {
        return cached('bust', function () {
            var s = Window_Base._faceWidth;
            var b = new Bitmap(s, s);
            var ctx = b._context;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(s / 2, s * 0.40, s * 0.20, s * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(s * 0.08, s);
            ctx.quadraticCurveTo(s * 0.12, s * 0.66, s / 2, s * 0.64);
            ctx.quadraticCurveTo(s * 0.88, s * 0.66, s * 0.92, s);
            ctx.closePath();
            ctx.fill();
            b._setDirty();
            return b;
        });
    }

    // Texto simples (desenhado uma vez).
    function textSprite(text, size, color, align) {
        var measure = new Bitmap(4, 4);
        measure.fontSize = size;
        var w = Math.ceil(measure.measureTextWidth(text)) + 12;
        var h = Math.ceil(size * 1.4);
        var b = new Bitmap(Math.max(4, w), h);
        b.fontSize = size;
        b.textColor = color;
        b.outlineColor = 'rgba(0, 0, 0, 0.6)';
        b.outlineWidth = Math.max(2, Math.round(size / 8));
        b.drawText(text, 6, 0, w - 12, h, 'left');
        var s = new Sprite(b);
        s.anchor.x = align === 'right' ? 1 : align === 'center' ? 0.5 : 0;
        s.anchor.y = 0.5;
        return s;
    }

    //=========================================================================
    // Digimojis do DT_TitleScreen
    //=========================================================================

    // Linha clara do atlas pintada numa cor.
    function tintedGlyphs(color) {
        return cached('glyphs:' + color, function () {
            var atlas = TITLE.glyphAtlas();
            if (!atlas || !atlas.count) return null;
            var cw = Math.floor(atlas.bitmap.width / atlas.count);
            var ch = Math.floor(atlas.bitmap.height / 3);
            var b = new Bitmap(atlas.count * cw, ch);
            var ctx = b._context;
            ctx.drawImage(atlas.bitmap._canvas, 0, ch, b.width, ch, 0, 0, b.width, ch);
            ctx.globalCompositeOperation = 'source-in';
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, b.width, ch);
            ctx.globalCompositeOperation = 'source-over';
            b._setDirty();
            return { bitmap: b, count: atlas.count, cw: cw, ch: ch };
        });
    }

    function digimojiField(power, hue) {
        var field = new TITLE.DigimojiField(W, H, power);
        if (hue && Graphics.isWebGL() && PIXI.filters && PIXI.filters.ColorMatrixFilter) {
            var filter = new PIXI.filters.ColorMatrixFilter();
            filter.hue(hue, false);
            filter.blendMode = PIXI.BLEND_MODES.ADD;
            field.filters = [filter];
        }
        field.prewarm(90);
        return field;
    }

    //=========================================================================
    // Sprite_DTDecode — texto que surge como digimoji e vira letra
    //=========================================================================

    function Sprite_DTDecode() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTDecode.prototype = Object.create(Sprite.prototype);
    Sprite_DTDecode.prototype.constructor = Sprite_DTDecode;

    // opts: glyphColor, align, delay, charTime, decode, glitch.
    Sprite_DTDecode.prototype.initialize = function (text, size, color, opts) {
        opts = opts || {};
        var measure = new Bitmap(4, 4);
        measure.fontSize = size;
        var spacing = Math.round(size * 0.06);
        var chars = [];
        var x = 0;
        for (var i = 0; i < text.length; i++) {
            var ch = text.charAt(i);
            var w = ch === ' ' ? size * 0.35 : measure.measureTextWidth(ch);
            chars.push({ ch: ch, x: x, w: w, seed: hash(i * 3.7 + text.length), state: 0 });
            x += w + spacing;
        }
        var pad = Math.ceil(size * 0.25) + 4;
        Sprite.prototype.initialize.call(this, new Bitmap(Math.max(4, Math.ceil(x) + pad * 2), Math.ceil(size * 1.4) + pad));
        this.bitmap.fontSize = size;
        this.bitmap.textColor = color;
        this.bitmap.outlineColor = 'rgba(0, 0, 0, 0.6)';
        this.bitmap.outlineWidth = Math.max(2, Math.round(size / 10));
        this._dtPad = pad;
        this._dtSize = size;
        this._dtChars = chars;
        this._dtGlyphColor = opts.glyphColor || UI.ACCENT;
        this._dtDelay = opts.delay || 0;
        this._dtCharTime = opts.charTime === undefined ? 0.05 : opts.charTime;
        this._dtDecode = opts.decode === undefined ? 0.22 : opts.decode;
        this._dtGlitch = opts.glitch || 0;
        this._dtKey = null;
        this.anchor.x = opts.align === 'left' ? 0 : opts.align === 'right' ? 1 : 0.5;
        this.anchor.y = 0.5;
    };

    // Deslocamento para alinhar a primeira letra (e nao a borda) em x.
    Sprite_DTDecode.prototype.padding = function () {
        return this._dtPad;
    };

    Sprite_DTDecode.prototype.setTime = function (lt) {
        var step = Math.floor(lt * 30);
        var animating = false;
        var key = '';
        for (var i = 0; i < this._dtChars.length; i++) {
            var c = this._dtChars[i];
            var show = this._dtDelay + i * this._dtCharTime * 0.5;
            var real = this._dtDelay + this._dtDecode + i * this._dtCharTime + c.seed * 0.08;
            var state = c.ch === ' ' || lt < show ? 0 : lt < real ? 1 : 2;
            // Falha: uma letra volta a ser digimoji por um instante.
            if (state === 2 && this._dtGlitch > 0 && hash(step * 13.1 + i * 7.7) < this._dtGlitch) state = 1;
            c.state = state;
            if (state === 1) animating = true;
            key += state;
        }
        if (animating) key += ':' + step;
        if (key === this._dtKey) return;
        this._dtKey = key;
        this.redraw(step);
    };

    Sprite_DTDecode.prototype.redraw = function (step) {
        var b = this.bitmap;
        var glyphs = tintedGlyphs(this._dtGlyphColor);
        var pad = this._dtPad;
        var size = this._dtSize;
        b.clear();
        this._dtChars.forEach(function (c, i) {
            var x = pad + c.x;
            if (c.state === 2) {
                b.drawText(c.ch, x - 4, 0, c.w + 8, b.height, 'center');
            } else if (c.state === 1 && glyphs) {
                var g = Math.floor(hash(step * 7.3 + i * 3.1) * glyphs.count);
                var dh = size * 1.0;
                var dw = dh * glyphs.cw / glyphs.ch;
                b.blt(glyphs.bitmap, g * glyphs.cw, 0, glyphs.cw, glyphs.ch,
                    x + (c.w - dw) / 2, (b.height - dh) / 2, dw, dh);
            }
        });
    };

    //=========================================================================
    // Sprite_DTWalker — sprite de personagem do mapa (3 x 4 quadros)
    //=========================================================================

    function Sprite_DTWalker() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTWalker.prototype = Object.create(Sprite.prototype);
    Sprite_DTWalker.prototype.constructor = Sprite_DTWalker;

    Sprite_DTWalker.prototype.initialize = function (name, index) {
        Sprite.prototype.initialize.call(this, ImageManager.loadCharacter(name));
        this._dtBig = ImageManager.isBigCharacter(name);
        this._dtIndex = index || 0;
        this._dtPose = '';
        this.anchor.x = 0.5;
        this.anchor.y = 1;
        this.setPose(2, 1);
    };

    // dir: 2 baixo, 4 esquerda, 6 direita, 8 cima.
    Sprite_DTWalker.prototype.setPose = function (dir, pattern) {
        var key = dir + ':' + pattern;
        if (key === this._dtPose) return;
        this._dtPose = key;
        var b = this.bitmap;
        var pw = Math.floor(b.width / (this._dtBig ? 3 : 12));
        var ph = Math.floor(b.height / (this._dtBig ? 4 : 8));
        var bx = this._dtBig ? 0 : (this._dtIndex % 4) * 3;
        var by = this._dtBig ? 0 : Math.floor(this._dtIndex / 4) * 4;
        this.setFrame((bx + pattern) * pw, (by + dir / 2 - 1) * ph, pw, ph);
    };

    function walker(m, scale) {
        var s = new Sprite_DTWalker(m.chr, m.chrIndex);
        if (scale) s.scale.set(scale, scale);
        return s;
    }

    //=========================================================================
    // Rostos, silhuetas e pecas reaproveitadas
    //=========================================================================

    function faceSprite(name, index) {
        var bmp = ImageManager.loadFace(name);
        bmp.smooth = true;
        var s = new Sprite(bmp);
        var fw = Window_Base._faceWidth;
        var fh = Window_Base._faceHeight;
        s.setFrame(index % 4 * fw, Math.floor(index / 4) * fh, fw, fh);
        s.anchor.set(0.5, 0.5);
        return s;
    }

    function memberFace(m) {
        return faceSprite(m.face, m.faceIndex);
    }

    // Rosto numa moldura do Visual DigiTati (centrado em 0,0). Sem arte:
    // silhueta generica com "?". shade = rosto em sombra.
    function faceCard(m, scale, color, shade) {
        var size = Math.round(Window_Base._faceWidth * scale);
        var pad = Math.max(5, Math.round(6 * scale));
        var box = size + pad * 2;
        var card = new Sprite();
        var frame = new Sprite(cached('card:' + box + color, function () {
            var b = new Bitmap(box, box);
            UI.fillRoundRect(b, 1, 1, box - 2, box - 2, 10, 'rgba(8, 16, 34, 0.92)', rgba(color, 0.55), 2);
            return b;
        }));
        frame.anchor.set(0.5, 0.5);
        card.addChild(frame);
        if (m.face && shade) {
            card.addChild(silhouette(m.face, m.faceIndex, scale, color));
        } else if (m.face) {
            var face = memberFace(m);
            face.scale.set(scale, scale);
            card.addChild(face);
        } else {
            var unknown = silhouette(null, 0, scale, color);
            card.addChild(unknown);
            var q = textSprite('?', Math.round(56 * scale), rgba(color, 0.9), 'center');
            card.addChild(q);
        }
        var corners = new Sprite(cornersBitmap(box + 8, box + 8, Math.max(12, Math.round(box * 0.12)), color));
        corners.anchor.set(0.5, 0.5);
        card.addChild(corners);
        return card;
    }

    // Silhueta de um rosto: borda colorida + corpo escuro, com as bordas da
    // imagem sumindo (rostos com fundo nao ficam um quadrado preto).
    // lit = o rosto de verdade, com a mesma borda e o mesmo contraluz.
    function silhouette(faceName, index, scale, rim, lit) {
        var c = new Sprite();
        var color = rgbOf(rim);
        var make = function () {
            if (!faceName) {
                var s = new Sprite(genericBustBitmap());
                s.anchor.set(0.5, 0.5);
                return s;
            }
            return faceSprite(faceName, index);
        };
        var light = new Sprite(backlightBitmap(rim));
        var ls = Window_Base._faceWidth * scale * 1.35 / 256;
        light.anchor.set(0.5, 0.5);
        light.scale.set(ls, ls);
        light.y = -Window_Base._faceHeight * scale * 0.08;
        light.blendMode = Graphics.BLEND_ADD;
        c.addChild(light);
        var glow = make();
        glow.setBlendColor([color[0], color[1], color[2], 255]);
        glow.scale.set(scale * 1.1, scale * 1.1);
        glow.blendMode = Graphics.BLEND_ADD;
        c.addChild(glow);
        var body = make();
        if (!lit || !faceName) body.setBlendColor([10, 6, 16, 255]);
        body.scale.set(scale, scale);
        c.addChild(body);
        if (Graphics.isWebGL()) {
            var size = Math.ceil(Window_Base._faceWidth * scale * 1.12);
            var mask = new Sprite(softMaskBitmap(256));
            mask.anchor.set(0.5, 0.5);
            mask.scale.set(size / 256, size / 256);
            c.addChild(mask);
            c.mask = mask;
        }
        return c;
    }

    // Sprite de personagem em silhueta, com a borda colorida.
    function walkerSilhouette(m, scale, rim) {
        var c = new Sprite();
        var color = rgbOf(rim);
        var glow = walker(m, scale * 1.08);
        glow.setBlendColor([color[0], color[1], color[2], 255]);
        glow.opacity = 190;
        glow.blendMode = Graphics.BLEND_ADD;
        glow.y = scale * 2;
        c.addChild(glow);
        var body = walker(m, scale);
        body.setBlendColor([6, 4, 12, 255]);
        c.addChild(body);
        c.setPose = function (dir, pattern) {
            glow.setPose(dir, pattern);
            body.setPose(dir, pattern);
        };
        return c;
    }

    function coverSprite(bitmap) {
        var s = new Sprite(bitmap);
        s.anchor.set(0.5, 0.5);
        s.x = W / 2;
        s.y = H / 2;
        s._dtCover = bitmap.width && bitmap.height ? Math.max(W / bitmap.width, H / bitmap.height) : 1;
        s.scale.set(s._dtCover, s._dtCover);
        return s;
    }

    // Linhas de velocidade (2 copias lado a lado, rolando).
    function speedlines(parent, alpha, scaleY, y) {
        var bmp = ImageManager.loadPicture('Speedlines');
        var list = [0, 1].map(function () {
            var s = new Sprite(bmp);
            s.blendMode = Graphics.BLEND_ADD;
            s.opacity = 255 * alpha;
            s.anchor.y = 0.5;
            s.scale.y = scaleY;
            s.y = y;
            parent.addChild(s);
            return s;
        });
        return function (lt, speed) {
            var w = bmp.width || 1280;
            var off = -((lt * speed) % w);
            list[0].x = off;
            list[1].x = off + w;
        };
    }

    // Personagem surgindo num feixe de luz.
    function materialize(fx, unit, lt, t0, color) {
        if (!unit._dtBeam) {
            unit._dtBeam = new Sprite(beamBitmap(color));
            unit._dtBeam.anchor.set(0.5, 1);
            unit._dtBeam.blendMode = Graphics.BLEND_ADD;
            fx.addChild(unit._dtBeam);
            unit._dtBaseScale = unit.scale.y;
        }
        var k = clamp01((lt - t0) / 0.22);
        unit.visible = lt >= t0;
        unit.opacity = 255 * k;
        unit.scale.y = unit._dtBaseScale * easeOut(k);
        var beam = unit._dtBeam;
        beam.x = unit.x;
        beam.y = unit.y + 4;
        var kb = clamp01((lt - t0) / 0.5);
        beam.visible = lt >= t0 && kb < 1;
        beam.opacity = 255 * (1 - kb);
        beam.scale.x = 1.4 - kb;
    }

    //=========================================================================
    // Sprite_DTCells — quadrados escuros que se abrem a partir de um ponto
    //=========================================================================

    function Sprite_DTCells() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTCells.prototype = Object.create(Sprite.prototype);
    Sprite_DTCells.prototype.constructor = Sprite_DTCells;

    Sprite_DTCells.prototype.initialize = function (cell, color) {
        Sprite.prototype.initialize.call(this, new Bitmap(W, H));
        this._dtCell = cell || 48;
        this._dtColor = color || UI.ACCENT;
        this._dtLast = -1;
    };

    // p: 0 = tudo coberto, 1 = tudo aberto.
    Sprite_DTCells.prototype.setProgress = function (p, ox, oy) {
        p = clamp01(p);
        if (p === this._dtLast) return;
        this._dtLast = p;
        this.visible = p < 1;
        if (p >= 1) return;
        var b = this.bitmap;
        var ctx = b._context;
        var cell = this._dtCell;
        var cols = Math.ceil(W / cell);
        var rows = Math.ceil(H / cell);
        var maxD = Math.sqrt(W * W + H * H) * 0.6;
        b.clear();
        ctx.save();
        ctx.lineWidth = 2;
        for (var r = 0; r < rows; r++) {
            for (var q = 0; q < cols; q++) {
                var cx = q * cell + cell / 2;
                var cy = r * cell + cell / 2;
                var d = Math.min(1, Math.sqrt((cx - ox) * (cx - ox) + (cy - oy) * (cy - oy)) / maxD);
                var th = d * 0.75 + hash(r * 57 + q) * 0.25;
                var k = (p * 1.3 - th) / 0.3;
                if (k >= 1) continue;
                var a = 1 - clamp01(k);
                ctx.fillStyle = 'rgba(2, 6, 16, ' + a + ')';
                ctx.fillRect(q * cell, r * cell, cell, cell);
                if (k > 0) {
                    ctx.strokeStyle = rgba(this._dtColor, a * 0.9);
                    ctx.strokeRect(q * cell + 3, r * cell + 3, cell - 6, cell - 6);
                }
            }
        }
        ctx.restore();
        b._setDirty();
    };

    //=========================================================================
    // Videos (trechos gravados do jogo em movies/DT_Op_<nome>.webm)
    //=========================================================================

    var _videos = {};

    // Caminho do video (o Criador troca pelo arquivo lido do disco).
    function videoSrc(name) {
        return 'movies/' + name + '.webm';
    }

    function loadVideos() {
        clipNames().forEach(function (name) {
            if (_videos[name]) return;
            var video = document.createElement('video');
            var entry = { video: video, base: null, failed: false };
            video.muted = true;
            video.preload = 'auto';
            video.setAttribute('playsinline', '');
            video.addEventListener('error', function () {
                entry.failed = true;
                console.warn('DT_Opening: video nao carregou: ' + name);
            });
            video.src = window.DTOpening.videoSrc(name);
            video.load();
            _videos[name] = entry;
        });
    }

    function videosReady() {
        return clipNames().every(function (name) {
            var v = _videos[name];
            return !v || v.failed || v.video.readyState >= 2;
        });
    }

    function videoTexture(name) {
        var v = _videos[name];
        if (!v || v.failed) return null;
        if (!v.base) {
            v.base = new PIXI.VideoBaseTexture(v.video, PIXI.SCALE_MODES.LINEAR);
            v.base.autoPlay = false;
            v.base.autoUpdate = false;
            v.texture = new PIXI.Texture(v.base);
        }
        return v;
    }

    // Leva o video ao instante t do trecho. Com o relogio parado (testes),
    // pausa e busca o quadro exato.
    function syncVideo(v, t, frozen, rate) {
        var video = v.video;
        var dur = isFinite(video.duration) ? video.duration : 0;
        t = dur ? Math.min(t, dur - 0.04) : t;
        rate = rate || 1;
        if (video.playbackRate !== rate) video.playbackRate = rate;
        if (frozen) {
            if (!video.paused) video.pause();
            if (Math.abs(video.currentTime - t) > 0.02) video.currentTime = t;
        } else if (video.paused) {
            video.currentTime = t;
            var p = video.play();
            if (p && p.catch) p.catch(function () {});
        } else if (Math.abs(video.currentTime - t) > 0.25) {
            video.currentTime = t;
        }
        v.base.update();
    }

    //=========================================================================
    // Cenas. Cada uma monta seus sprites na camada L e devolve a funcao que
    // recebe o tempo local (segundos desde o inicio dela).
    //=========================================================================

    // "Projeto Type C" + barra de carregamento com a porcentagem; cheia, vira
    // "COMPLETO!". Os tempos acompanham a duracao da cena (len).
    function shotBoot(L, len) {
        len = Math.max(0.6, len || 1);
        var fillEnd = len * 0.68;
        var label = new Sprite_DTDecode('Projeto Type C', 22, UI.ACCENT, { delay: 0.04, charTime: Math.min(0.035, len * 0.03) });
        label.x = W / 2;
        label.y = H / 2 - 20;
        L.addChild(label);
        var track = rectSprite(240, 3, 'rgba(79, 216, 255, 0.2)');
        track.x = W / 2 - 120;
        track.y = H / 2 + 8;
        L.addChild(track);
        var bar = rectSprite(240, 3, UI.ACCENT);
        bar.x = track.x;
        bar.y = track.y;
        L.addChild(bar);
        var glow = rectSprite(240, 7, UI.ACCENT);
        glow.x = track.x;
        glow.y = track.y - 2;
        glow.opacity = 0;
        L.addChild(glow);
        var pct = new Sprite(new Bitmap(240, 22));
        pct.bitmap.fontSize = 13;
        pct.bitmap.textColor = 'rgba(79, 216, 255, 0.85)';
        pct.bitmap.outlineColor = 'rgba(0, 0, 0, 0.6)';
        pct.bitmap.outlineWidth = 2;
        pct.anchor.set(0.5, 0.5);
        pct.x = W / 2;
        pct.y = H / 2 + 26;
        L.addChild(pct);
        var done = textSprite('COMPLETO!', 18, UI.ACCENT, 'center');
        done.x = W / 2;
        done.y = H / 2 + 28;
        done.opacity = 0;
        L.addChild(done);
        var shown = -1;
        return function (lt) {
            label.setTime(lt);
            var p = clamp01((lt - 0.06) / (fillEnd - 0.06));
            bar.scale.x = easeOut(p);
            var n = Math.floor(easeOut(p) * 100);
            if (p >= 1) n = 100;
            if (n !== shown) {
                shown = n;
                pct.bitmap.clear();
                pct.bitmap.drawText('CARREGANDO… ' + n + '%', 0, 0, 240, 22, 'center');
            }
            var k = lt < fillEnd ? 0 : clamp01((lt - fillEnd) / 0.08);
            pct.opacity = 255 * (1 - k);
            done.opacity = 255 * k;
            var pop = lt < fillEnd ? 1.12 : 1 + 0.12 * Math.max(0, 1 - (lt - fillEnd) / 0.12);
            done.scale.set(pop, pop);
            glow.opacity = lt < fillEnd ? 0 : 150 * Math.max(0, 1 - (lt - fillEnd) / 0.25);
        };
    }

    //=========================================================================
    // Efeitos de video (por cena de video; lista "fx" no roteiro). Tudo e
    // funcao do tempo local: parado num instante, desenha sempre igual.
    //=========================================================================

    function colorFilter(kind) {
        if (!PIXI.filters || !PIXI.filters.ColorMatrixFilter) return null;
        var f = new PIXI.filters.ColorMatrixFilter();
        if (kind === 'sepia') {
            f.sepia();
        } else if (kind === 'funeral') {
            // cinza frio e um pouco escuro
            f.matrix = [
                0.26, 0.50, 0.10, 0, 0,
                0.27, 0.53, 0.10, 0, 0,
                0.30, 0.58, 0.12, 0, 0.02,
                0, 0, 0, 1, 0
            ];
        } else {
            f.desaturate();
        }
        return f;
    }

    function vignetteBitmap(strength) {
        return cached('vignette:' + strength, function () {
            var b = new Bitmap(W, H);
            var ctx = b._context;
            var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
            g.addColorStop(0, 'rgba(0, 0, 0, 0)');
            g.addColorStop(1, 'rgba(0, 0, 0, ' + strength + ')');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            b._setDirty();
            return b;
        });
    }

    function warmBitmap() {
        return cached('warm', function () {
            var b = new Bitmap(W, H);
            b.gradientFillRect(0, H * 0.25, W, H * 0.75, 'rgba(255, 120, 30, 0)', 'rgba(255, 110, 30, 0.5)', true);
            return b;
        });
    }

    function scanlineBitmap() {
        return cached('scanlines', function () {
            var b = new Bitmap(W, H);
            for (var y = 0; y < H; y += 3) b.fillRect(0, y, W, 1, 'rgba(0, 0, 0, 0.22)');
            return b;
        });
    }

    function softDotBitmap(color) {
        return cached('softdot:' + color, function () {
            var b = new Bitmap(16, 16);
            var ctx = b._context;
            var g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
            g.addColorStop(0, rgba(color, 1));
            g.addColorStop(0.45, rgba(color, 0.7));
            g.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 16, 16);
            b._setDirty();
            return b;
        });
    }

    function streakBitmap() {
        return cached('streak', function () {
            var b = new Bitmap(3, 34);
            b.gradientFillRect(0, 0, 3, 34, 'rgba(200, 220, 255, 0)', 'rgba(200, 220, 255, 0.55)', true);
            return b;
        });
    }

    // Particulas: dir 1 = caem, -1 = sobem. speed em px/s.
    function particles(parent, opts) {
        var list = [];
        for (var i = 0; i < opts.count; i++) {
            var s = new Sprite(opts.bitmap);
            s.anchor.set(0.5, 0.5);
            if (opts.add) s.blendMode = Graphics.BLEND_ADD;
            if (opts.rotation) s.rotation = opts.rotation;
            var size = lerp(opts.size[0], opts.size[1], hash(i * 3 + 1));
            s.scale.set(size, opts.stretch ? size * opts.stretch : size);
            s._dtX = hash(i * 7 + 2) * (W + 80) - 40;
            s._dtPhase = hash(i * 11 + 5);
            s._dtSpeed = opts.speed * (0.6 + 0.8 * hash(i * 13 + 3));
            s._dtAlpha = opts.alpha * (0.5 + 0.5 * hash(i * 17 + 9));
            parent.addChild(s);
            list.push(s);
        }
        return function (lt) {
            var span = H + 60;
            list.forEach(function (s, i) {
                var d = (s._dtPhase * span + lt * s._dtSpeed) % span;
                s.y = opts.dir > 0 ? d - 30 : H + 30 - d;
                s.x = s._dtX + Math.sin(lt * 0.9 + i) * opts.drift + (opts.slant || 0) * d;
                var flicker = opts.flicker ? 0.6 + 0.4 * Math.sin(lt * 9 + i * 2.1) : 1;
                s.opacity = 255 * s._dtAlpha * flicker;
            });
        };
    }

    // Monta os efeitos por cima do video; devolve as regras de tempo/escala.
    function videoEffects(L, pic, ghost, fx) {
        var has = function (id) {
            return fx.indexOf(id) >= 0;
        };
        var updates = [];
        var color = has('funeral') ? 'funeral' : has('sepia') ? 'sepia' : has('grayscale') ? 'grayscale' : '';
        if (color && pic) {
            var f = colorFilter(color);
            if (f) pic.filters = [f];
        }
        if (has('glitch') && pic && ghost) {
            ghost.blendMode = Graphics.BLEND_ADD;
            ghost.tint = 0xff3060;
            ghost.alpha = 0;
            var lines = new Sprite(scanlineBitmap());
            L.addChild(lines);
            updates.push(function (lt) {
                var k = Math.floor(lt * 14);
                var on = hash(k * 1.7 + 3) < 0.28;
                var off = on ? (hash(k * 3.1) - 0.5) * 28 : 0;
                pic.x = W / 2 + off * 0.4;
                ghost.x = W / 2 - off;
                ghost.y = pic.y;
                ghost.scale.set(pic.scale.x, pic.scale.y);
                ghost.alpha = on ? 0.45 : 0;
                lines.opacity = on ? 200 : 110;
            });
        }
        if (has('rain')) {
            updates.push(particles(L, { count: 70, bitmap: streakBitmap(), size: [0.8, 1.4], speed: 900, dir: 1, drift: 0, slant: 0.18, rotation: -0.18, alpha: 0.7 }));
        }
        if (has('funeral')) {
            updates.push(particles(L, { count: 34, bitmap: softDotBitmap('#d8dde6'), size: [0.25, 0.6], speed: 34, dir: 1, drift: 22, alpha: 0.75 }));
        }
        if (has('embers')) {
            var warm = new Sprite(warmBitmap());
            warm.blendMode = Graphics.BLEND_ADD;
            L.addChild(warm);
            var glowEmbers = particles(L, { count: 64, bitmap: softDotBitmap('#ffb050'), size: [0.45, 1.1], speed: 85, dir: -1, drift: 16, alpha: 0.95, add: true, flicker: true });
            updates.push(function (lt) {
                warm.opacity = 200 + 55 * Math.sin(lt * 7) * Math.sin(lt * 3.3);
                glowEmbers(lt);
            });
        }
        if (has('vignette') || has('funeral')) {
            L.addChild(new Sprite(vignetteBitmap(has('funeral') ? 0.92 : 0.75)));
        }
        if (has('redalert')) {
            var red = rectSprite(W, H, '#ff2040');
            red.blendMode = Graphics.BLEND_ADD;
            L.addChild(red);
            var redEdge = new Sprite(vignetteBitmap(0.85));
            redEdge.setBlendColor([255, 30, 50, 160]);
            L.addChild(redEdge);
            updates.push(function (lt) {
                var p = beatPulse(lt);
                red.opacity = 70 * p;
                redEdge.opacity = 150 + 105 * p;
            });
        }
        if (has('letterbox') || has('funeral')) {
            var top = rectSprite(W, 64, '#000000');
            var bottom = rectSprite(W, 64, '#000000');
            L.addChild(top);
            L.addChild(bottom);
            updates.push(function (lt) {
                var k = easeOut(lt / 0.5);
                top.y = -64 + 64 * k;
                bottom.y = H - 64 * k;
            });
        }
        return {
            rate: has('slow') ? 0.5 : 1,
            zoom: has('zoom') ? 0.18 : 0.04,
            update: function (lt) {
                updates.forEach(function (fn) {
                    fn(lt);
                });
            }
        };
    }

    // Trecho do jogo: video em tela cheia, leve aproximacao e cantoneiras na
    // cor do personagem, com os efeitos escolhidos.
    function clipShot(name, colorIndex, fx) {
        fx = fx || [];
        var make = function (L, dur, scene) {
            var owner = colorIndex >= 0 ? cast(colorIndex) : null;
            var color = owner ? owner.color : UI.ACCENT;
            L.addChild(rectSprite(W, H, '#000000'));
            var v = videoTexture(name);
            var pic = null;
            var ghost = null;
            if (v) {
                pic = new PIXI.Sprite(v.texture);
                pic.anchor.set(0.5, 0.5);
                pic.x = W / 2;
                pic.y = H / 2;
                L.addChild(pic);
                if (fx.indexOf('glitch') >= 0) {
                    ghost = new PIXI.Sprite(v.texture);
                    ghost.anchor.set(0.5, 0.5);
                    ghost.x = W / 2;
                    ghost.y = H / 2;
                    L.addChild(ghost);
                }
            }
            var effects = videoEffects(L, pic, ghost, fx);
            var corners = new Sprite(cornersBitmap(W - 40, H - 40, 34, color));
            corners.x = 20;
            corners.y = 20;
            L.addChild(corners);
            var bar = rectSprite(W, 4, color);
            bar.y = H - 4;
            L.addChild(bar);
            var cells = new Sprite_DTCells(48, color);
            L.addChild(cells);
            return function (lt) {
                if (v) {
                    syncVideo(v, lt * effects.rate, scene.isClockFrozen(), effects.rate);
                    var vw = v.video.videoWidth || W;
                    var vh = v.video.videoHeight || H;
                    var s = Math.max(W / vw, H / vh) * (1.0 + effects.zoom * lt / dur);
                    pic.scale.set(s, s);
                }
                effects.update(lt);
                cells.setProgress(lt / 0.25, W / 2, H / 2);
                bar.scale.x = easeOut(lt / 0.4);
                corners.opacity = 255 * easeOut((lt - 0.1) / 0.3);
            };
        };
        make._dtClip = name;
        return make;
    }

    // Dupla: rosto grande do humano, rosto do parceiro principal e a sombra
    // do segundo parceiro. Nomes aparecem so aqui.
    function pairShot(index, mirror) {
        return function (L, dur) {
            var c = cast(index);
            if (!c) return function () {};
            var col = c.color;
            var fast = dur < 2;
            var dir = mirror ? -1 : 1;
            var main = partnerOf(c, 0);
            var second = partnerOf(c, 1);
            L.addChild(backdrop(col));
            var lines = speedlines(L, 0.4, 1.1, H * 0.56);
            var band = new Sprite(bandBitmap(col));
            band.anchor.set(0.5, 0.5);
            band.x = W / 2;
            band.y = H * 0.56;
            band.rotation = -0.16 * dir;
            L.addChild(band);
            var px = mirror ? 245 : W - 245;
            // Parceiro que ainda nao entrou na historia: o principal em
            // sombra com "???"; o segundo nao aparece. Na equipe, o segundo
            // aparece com o rosto, grande atras do principal.
            var mainHidden = !!main && partnerHidden(c, 0);
            var shadow = null;
            if (second && !partnerHidden(c, 1)) {
                shadow = silhouette(second.face, second.faceIndex, 2.3, col, true);
                shadow.x = px + dir * 130;
                shadow.y = H / 2 - 60;
                L.addChild(shadow);
            }
            var pCard = main ? faceCard(main, 1.7, col, mainHidden) : null;
            if (pCard) L.addChild(pCard);
            var hidden = isHidden(c);
            var tCard = faceCard(c.tamer, 2.55, col, hidden);
            L.addChild(tCard);
            var tx = mirror ? W - 250 : 250;
            var tName = new Sprite_DTDecode(hidden ? '???' : c.tamer.name.toUpperCase(), 54, '#ffffff',
                { glyphColor: col, align: mirror ? 'right' : 'left', delay: fast ? 0.06 : 0.3, charTime: fast ? 0.025 : 0.05, decode: fast ? 0.12 : 0.22 });
            tName.x = mirror ? W - 40 + tName.padding() : 40 - tName.padding();
            tName.y = c.tag ? H - 98 : H - 74;
            L.addChild(tName);
            var tag = null;
            if (c.tag) {
                tag = textSprite(c.tag, 19, UI.MUTED, mirror ? 'right' : 'left');
                tag.x = mirror ? W - 42 : 42;
                tag.y = H - 54;
                L.addChild(tag);
            }
            var pName = null;
            if (main && main.hasArt) {
                pName = new Sprite_DTDecode(mainHidden ? '???' : main.name.toUpperCase(), 32, '#ffffff',
                    { glyphColor: col, delay: fast ? 0.12 : 0.5, charTime: fast ? 0.025 : 0.05, decode: fast ? 0.12 : 0.22 });
                pName.x = px;
                pName.y = H / 2 + 70 - 156;
                L.addChild(pName);
            }
            // Nome do segundo, menor, em cima do rosto dele (sem sair da tela).
            var sName = null;
            if (shadow && second.name) {
                sName = new Sprite_DTDecode(second.name.toUpperCase(), 24, '#ffffff',
                    { glyphColor: col, delay: fast ? 0.18 : 0.7, charTime: fast ? 0.025 : 0.05, decode: fast ? 0.12 : 0.22 });
                var half = sName.width / 2;
                sName.x = Math.max(half + 8, Math.min(W - half - 8, px + dir * 130));
                sName.y = H / 2 - 60 - 150;
                L.addChild(sName);
            }
            var enter = fast ? 0.2 : 0.35;
            return function (lt) {
                lines(lt, 1400);
                band.scale.x = easeOut(lt / 0.3);
                tCard.x = lerp(tx - dir * 520, tx, easeOut(lt / enter)) + dir * lt * 6;
                tCard.y = H / 2 - 6;
                if (pCard) {
                    pCard.x = lerp(px + dir * 520, px, easeOut((lt - 0.08) / enter)) - dir * lt * 5;
                    pCard.y = H / 2 + 70;
                }
                if (shadow) {
                    var ks = easeOut((lt - 0.18) / 0.4);
                    shadow.opacity = 255 * ks;
                    shadow.x = px + dir * (130 + 30 * (1 - ks)) - dir * lt * 3;
                }
                tName.setTime(lt);
                if (pName) pName.setTime(lt);
                if (sName) sName.setTime(lt);
                if (tag) tag.opacity = 255 * easeOut((lt - (fast ? 0.15 : 0.6)) / 0.3);
            };
        };
    }

    // Seven Demons: a silhueta de cada um atras do seu digimoji, em circulo.
    function shotDemons(L, dur) {
        var RED = '#ff3048';
        L.addChild(backdrop(RED));
        L.addChild(digimojiField(1.6, 160));
        var ring = new Sprite();
        ring.x = W / 2;
        ring.y = H / 2;
        L.addChild(ring);
        var shadows = D.demons.map(function (d, i) {
            var a = -Math.PI / 2 + i * Math.PI * 2 / 7;
            var s = silhouette(d.face, d.index, 1.15, RED);
            s.x = Math.cos(a) * 205;
            s.y = Math.sin(a) * 205;
            s.visible = false;
            ring.addChild(s);
            return s;
        });
        var circle = new Sprite(ringBitmap(175, rgba(RED, 0.6), 2));
        circle.anchor.set(0.5, 0.5);
        circle.blendMode = Graphics.BLEND_ADD;
        ring.addChild(circle);
        var star = new Sprite(starBitmap(7, 3, 175, rgba(RED, 0.7)));
        star.anchor.set(0.5, 0.5);
        star.blendMode = Graphics.BLEND_ADD;
        star.opacity = 0;
        ring.addChild(star);
        var glyphs = tintedGlyphs(RED);
        var sigils = [];
        for (var i = 0; i < 7; i++) {
            var s = new Sprite(glyphs.bitmap);
            s.anchor.set(0.5, 0.5);
            s.blendMode = Graphics.BLEND_ADD;
            var a = -Math.PI / 2 + i * Math.PI * 2 / 7;
            s.x = Math.cos(a) * 175;
            s.y = Math.sin(a) * 175;
            s.visible = false;
            s._dtLock = (i * 5 + 3) % glyphs.count;
            ring.addChild(s);
            sigils.push(s);
        }
        var title = new Sprite_DTDecode('SEVEN DEMONS', 60, '#ffffff', { glyphColor: RED, delay: 5.0, charTime: 0.06, decode: 0.3, glitch: 0.03 });
        title.x = W / 2;
        title.y = H / 2;
        L.addChild(title);
        return function (lt) {
            L.opacity = 255 * easeOut(lt / 0.3) * (1 - clamp01((lt - (dur - 0.2)) / 0.2));
            sigils.forEach(function (s, i) {
                var t0 = 0.4 + i * beat() * 2;
                var k = easeOut((lt - t0) / 0.18);
                s.visible = lt >= t0;
                var sc = lerp(2.6, 1.5, k);
                s.scale.set(sc, sc);
                s.opacity = 255 * k;
                var g = lt < t0 + 0.3 ? Math.floor(hash(Math.floor(lt * 30) + i * 11) * glyphs.count) : s._dtLock;
                s.setFrame(g * glyphs.cw, 0, glyphs.cw, glyphs.ch);
                var sh = shadows[i];
                var ks = easeOut((lt - t0) / 0.5);
                sh.visible = lt >= t0;
                sh.opacity = 235 * ks;
                var ss = 1 + 0.15 * (1 - ks);
                sh.scale.set(ss, ss);
                // As sombras ficam de pe enquanto o circulo gira.
                sh.rotation = -ring.rotation;
            });
            star.opacity = 255 * easeOut((lt - 5.0) / 0.5);
            ring.rotation = lt * 0.12 + easeIn((lt - 6.3) / 1.4) * 4;
            var collapse = 1 - easeIn((lt - 7.3) / 0.6);
            ring.scale.set(collapse, collapse);
            title.setTime(lt);
            var jit = lt > 5.6 && hash(Math.floor(lt * 20)) < 0.2;
            title.x = W / 2 + (jit ? (hash(lt * 3) - 0.5) * 16 : 0);
        };
    }

    // PEOPLE mais quem ainda esta em sombra na equipe (nome so aqui).
    function peopleList() {
        var list = D.people.slice();
        for (var i = 0; i < D.cast.length; i++) {
            var c = cast(i);
            if (!isHidden(c) || !c.tamer.face) continue;
            list.push({ name: c.tamer.name.toUpperCase(), face: c.tamer.face, index: c.tamer.faceIndex, color: c.color });
        }
        return list;
    }

    // Personagens importantes: um rosto por meia barra, com o nome.
    function shotPeople(L, dur) {
        var people = peopleList();
        var cut = dur / people.length;
        var cards = people.map(function (p, i) {
            var s = new Sprite();
            var left = i % 2 === 0;
            s.addChild(backdrop(p.color));
            var band = new Sprite(bandBitmap(p.color));
            band.anchor.set(0.5, 0.5);
            band.x = W / 2;
            band.y = H / 2;
            band.rotation = left ? -0.22 : 0.22;
            s.addChild(band);
            var face = faceSprite(p.face, p.index);
            face.scale.set(3.0, 3.0);
            face.y = H / 2;
            s.addChild(face);
            var name = new Sprite_DTDecode(p.name, 58, '#ffffff',
                { glyphColor: p.color, align: left ? 'right' : 'left', delay: 0.02, charTime: 0.03, decode: 0.1 });
            name.x = left ? W - 30 + name.padding() : 30 - name.padding();
            name.y = left ? H * 0.78 : H * 0.22;
            s.addChild(name);
            s.visible = false;
            L.addChild(s);
            return { s: s, face: face, name: name, left: left };
        });
        return function (lt) {
            var cur = Math.min(cards.length - 1, Math.floor(lt / cut));
            cards.forEach(function (k, i) {
                k.s.visible = i === cur;
                if (i !== cur) return;
                var l = lt - i * cut;
                k.face.x = (k.left ? W * 0.34 : W * 0.66) + (k.left ? 1 : -1) * (30 * (1 - easeOut(l / 0.15)) + l * 20);
                k.name.setTime(l);
            });
        };
    }

    // Santuario: fundo violeta escuro com a luz dourada vindo do centro.
    function sanctumBitmap(color) {
        return cached('sanctum:' + color, function () {
            var b = new Bitmap(W, H);
            var ctx = b._context;
            var sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, 'rgb(40, 30, 60)');
            sky.addColorStop(1, 'rgb(8, 8, 24)');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);
            var glow = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.62);
            glow.addColorStop(0, rgba(color, 0.6));
            glow.addColorStop(0.3, rgba(color, 0.22));
            glow.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);
            var top = ctx.createLinearGradient(0, 0, 0, H * 0.45);
            top.addColorStop(0, 'rgba(255, 250, 230, 0.16)');
            top.addColorStop(1, 'rgba(255, 250, 230, 0)');
            ctx.fillStyle = top;
            ctx.fillRect(0, 0, W, H);
            for (var x = 0; x < W; x += 48) b.fillRect(x, 0, 1, H, rgba(color, 0.04));
            for (var y = 0; y < H; y += 48) b.fillRect(0, y, W, 1, rgba(color, 0.04));
            b._setDirty();
            return b;
        });
    }

    // Raios saindo do centro (gira em volta do Seraphimon).
    function sunburstBitmap(color, count) {
        return cached('sunburst:' + color + count, function () {
            var r = 560;
            var b = new Bitmap(r * 2, r * 2);
            var ctx = b._context;
            ctx.translate(r, r);
            for (var k = 0; k < count; k++) {
                ctx.rotate(Math.PI * 2 / count);
                var g = ctx.createLinearGradient(0, 0, r, 0);
                g.addColorStop(0, rgba(color, 0.3));
                g.addColorStop(1, rgba(color, 0));
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(r, -r * 0.06);
                ctx.lineTo(r, r * 0.06);
                ctx.closePath();
                ctx.fill();
            }
            b._setDirty();
            return b;
        });
    }

    // Feixe vindo do alto que some antes de chegar embaixo.
    function holyBeamBitmap(color) {
        return cached('holybeam:' + color, function () {
            var b = new Bitmap(64, H);
            var ctx = b._context;
            var across = ctx.createLinearGradient(0, 0, 64, 0);
            across.addColorStop(0, rgba(color, 0));
            across.addColorStop(0.5, rgba(color, 0.75));
            across.addColorStop(1, rgba(color, 0));
            ctx.fillStyle = across;
            ctx.fillRect(0, 0, 64, H);
            ctx.globalCompositeOperation = 'destination-in';
            var down = ctx.createLinearGradient(0, 0, 0, H);
            down.addColorStop(0, 'rgba(0, 0, 0, 1)');
            down.addColorStop(0.55, 'rgba(0, 0, 0, 0.8)');
            down.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = down;
            ctx.fillRect(0, 0, 64, H);
            ctx.globalCompositeOperation = 'source-over';
            b._setDirty();
            return b;
        });
    }

    // Aureola atras do Seraphimon: dois aneis com marcas entre eles.
    function haloBitmap(color) {
        return cached('halo:' + color, function () {
            var b = new Bitmap(300, 300);
            var ctx = b._context;
            ctx.strokeStyle = rgba(color, 0.85);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(150, 150, 136, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(150, 150, 122, 0, Math.PI * 2);
            ctx.stroke();
            for (var k = 0; k < 40; k++) {
                var a = k * Math.PI * 2 / 40;
                var r0 = k % 4 === 0 ? 116 : 124;
                ctx.beginPath();
                ctx.moveTo(150 + Math.cos(a) * r0, 150 + Math.sin(a) * r0);
                ctx.lineTo(150 + Math.cos(a) * 134, 150 + Math.sin(a) * 134);
                ctx.stroke();
            }
            b._setDirty();
            return b;
        });
    }

    // Selo de luz: elipse pelas santas e a estrela ligando uma a cada tres.
    function sealBitmap(color, spots, cx, cy, rx, ry) {
        return cached('seal:' + color + spots.length, function () {
            var b = new Bitmap(W, H);
            var ctx = b._context;
            ctx.strokeStyle = rgba(color, 0.6);
            ctx.shadowColor = color;
            ctx.shadowBlur = 8;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();
            var ring = spots.slice().sort(function (a, c) {
                return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(c.y - cy, c.x - cx);
            });
            var n = ring.length;
            if (n >= 5) {
                var jump = n % 3 === 0 ? 2 : 3;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                for (var k = 0; k <= n; k++) {
                    var p = ring[(k * jump) % n];
                    if (k === 0) ctx.moveTo(p.x, p.y);
                    else ctx.lineTo(p.x, p.y);
                }
                ctx.stroke();
            }
            b._setDirty();
            return b;
        });
    }

    function featherBitmap() {
        return cached('feather', function () {
            var b = new Bitmap(32, 12);
            var ctx = b._context;
            ctx.fillStyle = 'rgba(255, 248, 225, 0.95)';
            ctx.beginPath();
            ctx.moveTo(1, 6);
            ctx.quadraticCurveTo(12, -1, 31, 5);
            ctx.quadraticCurveTo(14, 13, 1, 6);
            ctx.fill();
            ctx.strokeStyle = 'rgba(210, 170, 90, 0.9)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, 6);
            ctx.lineTo(29, 5);
            ctx.stroke();
            b._setDirty();
            return b;
        });
    }

    // Santas de Seraphimon: as asas em silhueta, aos pares de cima para
    // baixo, cercando o Seraphimon dentro de um selo de luz. Com o switch
    // ligado, o rosto aparece.
    function shotSaints(L, dur) {
        var GOLD = '#ffe2a0';
        var cx = W / 2;
        var cy = H / 2 + 8;
        var RX = 300;
        var RY = 212;
        var saints = D.saints;
        var n = saints.length;
        var pairs = Math.ceil(n / 2);
        var spots = saints.map(function (p, i) {
            var alone = n % 2 === 1 && i === n - 1;
            var th = alone ? Math.PI : (Math.floor(i / 2) + 0.5) / pairs * Math.PI;
            var side = i % 2 === 0 ? -1 : 1;
            return { x: cx + side * Math.sin(th) * RX, y: cy - Math.cos(th) * RY, pair: Math.floor(i / 2) };
        });
        L.addChild(new Sprite(sanctumBitmap(GOLD)));
        var bursts = [24, 12].map(function (count) {
            var s = new Sprite(sunburstBitmap('#ffcc66', count));
            s.anchor.set(0.5, 0.5);
            s.x = cx;
            s.y = cy;
            s.blendMode = Graphics.BLEND_ADD;
            L.addChild(s);
            return s;
        });
        var beam = new Sprite(holyBeamBitmap(GOLD));
        beam.anchor.set(0.5, 0);
        beam.x = cx;
        beam.scale.x = 3;
        beam.blendMode = Graphics.BLEND_ADD;
        L.addChild(beam);
        var seal = new Sprite(sealBitmap(GOLD, spots, cx, cy, RX, RY));
        seal.blendMode = Graphics.BLEND_ADD;
        L.addChild(seal);
        var halo = new Sprite(haloBitmap(GOLD));
        halo.anchor.set(0.5, 0.5);
        halo.x = cx;
        halo.y = cy;
        halo.blendMode = Graphics.BLEND_ADD;
        L.addChild(halo);
        var lord = new Sprite();
        lord.x = cx;
        L.addChild(lord);
        var light = new Sprite(backlightBitmap('#fff4d0'));
        light.anchor.set(0.5, 0.5);
        light.scale.set(1.5, 1.5);
        light.y = -120;
        light.blendMode = Graphics.BLEND_ADD;
        lord.addChild(light);
        // De frente e parado (os quadros de andar entortam as asas).
        var aura = new Sprite_DTWalker(SAINTS_LORD, 0);
        aura.scale.set(2.65, 2.65);
        aura.y = 6;
        aura.setBlendColor([255, 226, 160, 255]);
        aura.blendMode = Graphics.BLEND_ADD;
        lord.addChild(aura);
        var body = new Sprite_DTWalker(SAINTS_LORD, 0);
        body.scale.set(2.5, 2.5);
        lord.addChild(body);
        var figures = saints.map(function (p, i) {
            var s = silhouette(p.face, p.index, 0.8, GOLD, saintRevealed(p));
            s.x = spots[i].x;
            s.y = spots[i].y;
            s._dtAt = 0.55 + spots[i].pair * 0.14;
            s.visible = false;
            L.addChild(s);
            return s;
        });
        var feathers = [];
        for (var i = 0; i < 26; i++) {
            var f = new Sprite(featherBitmap());
            f.anchor.set(0.5, 0.5);
            var fs = 0.55 + hash(i * 5.3) * 0.7;
            f.scale.set(fs, fs);
            f.opacity = 120 + hash(i * 2.9) * 110;
            L.addChild(f);
            feathers.push(f);
        }
        return function (lt) {
            var open = easeOut(lt / 0.6);
            var pulse = beatPulse(lt);
            bursts[0].opacity = 210 * open;
            bursts[0].rotation = lt * 0.12;
            bursts[1].opacity = 110 * open;
            bursts[1].rotation = -lt * 0.07;
            var down = easeOut((lt - 0.2) / 0.7);
            beam.opacity = 255 * open * (1 - 0.55 * easeOut((lt - 0.9) / 0.6));
            beam.scale.y = down;
            lord.y = cy + 125 - 70 * (1 - down) + Math.sin(lt * 2.2) * 4;
            lord.opacity = 255 * down;
            aura.opacity = 150 + 80 * pulse;
            light.opacity = 200 + 55 * pulse;
            var ks = easeOut((lt - 0.9) / 0.7);
            seal.opacity = 255 * ks * (0.75 + 0.25 * pulse);
            halo.opacity = 255 * easeOut((lt - 0.4) / 0.5);
            var hs = lerp(0.6, 1, easeOut((lt - 0.4) / 0.6)) + 0.02 * pulse;
            halo.scale.set(hs, hs);
            halo.rotation = lt * 0.2;
            figures.forEach(function (s, j) {
                var k = easeOut((lt - s._dtAt) / 0.35);
                s.visible = lt >= s._dtAt;
                s.opacity = 255 * k;
                var sc = lerp(1.3, 1, k) + 0.03 * pulse;
                s.scale.set(sc, sc);
                s.y = spots[j].y + Math.sin(lt * 1.8 + j) * 3;
            });
            feathers.forEach(function (f, j) {
                var speed = 45 + hash(j * 3.3) * 55;
                var y = (hash(j * 1.9) * (H + 60) + lt * speed) % (H + 60) - 30;
                f.x = hash(j * 7.1) * W + Math.sin(lt * 1.4 + j) * 18;
                f.y = y;
                f.rotation = hash(j * 4.7) * Math.PI * 2 + Math.sin(lt * 1.8 + j * 2) * 0.7;
                f.visible = lt > 0.3;
            });
        };
    }

    // "?" no lugar de uma forma ainda nao revelada.
    function mysteryMark(color) {
        var c = new Sprite();
        var glow = textSprite('?', 66, color, 'center');
        glow.scale.set(1.15, 1.15);
        glow.blendMode = Graphics.BLEND_ADD;
        c.addChild(glow);
        c.addChild(textSprite('?', 66, '#ffffff', 'center'));
        return c;
    }

    // Evolucoes: forma inicial revelada (sombra se fora da equipe) e
    // "?" para as proximas formas e para o Mega, uma linha por humano.
    function shotEvolutions(k) {
        return function (L, dur) {
            L.addChild(backdrop(UI.ACCENT));
            L.addChild(digimojiField(0.8));
            var rows = [];
            var slots = 1;
            for (var i = 0; i < D.cast.length; i++) {
                var c = cast(i);
                var line = c.lines[k];
                if (!line || !line.length || !line[0].hasArt || isHidden(c)) continue;
                // Segundo parceiro fora da historia: a linha nao aparece.
                var unknown = partnerHidden(c, k);
                if (k === 1 && unknown) continue;
                // Mais uma casa: o Mega.
                rows.push({ c: c, line: line.concat([null]), unknown: unknown });
                slots = Math.max(slots, line.length + 1);
            }
            var step = Math.min(190, (W - 60 - 270) / Math.max(1, slots - 1));
            var gap = Math.min(128, (H - 80) / Math.max(1, rows.length));
            var top = H / 2 - gap * (rows.length - 1) / 2;
            var items = [];
            rows.forEach(function (row, r) {
                var y = top + r * gap;
                var card = faceCard(row.c.tamer, 0.62, row.c.color);
                card.x = 120;
                card.y = y;
                card._dtAt = r * beat() * 0.5;
                L.addChild(card);
                items.push(card);
                row.line.forEach(function (m, s) {
                    var x = 270 + s * step;
                    var revealed = s === 0 && !row.unknown;
                    var sp;
                    if (s > 0) {
                        sp = mysteryMark(row.c.color);
                        sp.y = y + 14;
                    } else {
                        sp = revealed ? walker(m, 1.7) : walkerSilhouette(m, 1.7, row.c.color);
                        sp.y = y + 52;
                    }
                    sp.x = x;
                    sp._dtAt = card._dtAt + 0.15 + s * 0.22;
                    sp._dtFlash = !revealed;
                    L.addChild(sp);
                    items.push(sp);
                    if (s > 0) {
                        var arrow = textSprite('»', 34, row.c.color, 'center');
                        arrow.x = x - step / 2;
                        arrow.y = y + 10;
                        arrow._dtAt = sp._dtAt - 0.08;
                        L.addChild(arrow);
                        items.push(arrow);
                    }
                    if (sp._dtFlash) {
                        var burst = new Sprite(ringBitmap(40, '#ffffff', 6));
                        burst.anchor.set(0.5, 0.5);
                        burst.blendMode = Graphics.BLEND_ADD;
                        burst.x = x;
                        burst.y = y + 20;
                        burst._dtBurst = sp._dtAt;
                        L.addChild(burst);
                        items.push(burst);
                    }
                });
            });
            return function (lt) {
                items.forEach(function (it) {
                    if (it._dtBurst !== undefined) {
                        var kb = (lt - it._dtBurst) / 0.45;
                        it.visible = kb >= 0 && kb < 1;
                        var bs = 0.3 + 1.8 * easeOut(kb);
                        it.scale.set(bs, bs);
                        it.opacity = 255 * (1 - clamp01(kb));
                        return;
                    }
                    var ki = easeOut((lt - it._dtAt) / 0.25);
                    it.visible = lt >= it._dtAt;
                    it.opacity = 255 * ki;
                    if (it.setPose) it.setPose(2, walkFrame(lt + it.x * 0.01, 3));
                });
            };
        };
    }

    // Final: todos reunidos — humanos com o parceiro principal e o segundo
    // atras (se ja entrou na equipe); rostos dos humanos em cima.
    function shotFinale(L, dur) {
        var bg = coverSprite(D.background ? ImageManager.loadTitle1(D.background) : new Bitmap(W, H));
        L.addChild(bg);
        L.addChild(digimojiField(1.4));
        var back = new Sprite();
        var front = new Sprite();
        var fx = new Sprite();
        L.addChild(back);
        L.addChild(front);
        var groups = [];
        var n = D.cast.length;
        for (var i = 0; i < n; i++) {
            var c = cast(i);
            var hidden = isHidden(c);
            var x = W * (0.1 + i * 0.8 / (n - 1));
            var t = hidden ? walkerSilhouette(c.tamer, 2, c.color) : walker(c.tamer, 2);
            t.x = x - 26;
            t.y = H * 0.9;
            front.addChild(t);
            var main = partnerOf(c, 0);
            var p = null;
            if (main && main.chr) {
                p = partnerHidden(c, 0) ? walkerSilhouette(main, 2, c.color) : walker(main, 2);
                p.x = x + 30;
                p.y = H * 0.9;
                front.addChild(p);
            }
            var second = partnerOf(c, 1);
            var s = null;
            if (second && second.chr && !partnerHidden(c, 1)) {
                s = walker(second, 1.6);
                s.x = x + 4;
                s.y = H * 0.78;
                back.addChild(s);
            }
            var card = faceCard(c.tamer, 0.74, c.color, hidden);
            card.x = x;
            L.addChild(card);
            groups.push({ t: t, p: p, s: s, card: card, at: 0.2 + i * beat(), color: c.color });
        }
        L.addChild(fx);
        return function (lt) {
            var sc = bg._dtCover * (1.04 + 0.06 * lt / dur);
            bg.scale.set(sc, sc);
            groups.forEach(function (g) {
                materialize(fx, g.t, lt, g.at, g.color);
                g.t.setPose(2, 1);
                if (g.p) {
                    materialize(fx, g.p, lt, g.at + 0.06, g.color);
                    g.p.setPose(2, walkFrame(lt, 3));
                }
                if (g.s) {
                    var ks = easeOut((lt - g.at - 0.3) / 0.4);
                    g.s.visible = lt >= g.at + 0.3;
                    g.s.opacity = 220 * ks;
                    g.s.setPose(2, 1);
                }
                var k = easeOut((lt - g.at - 0.12) / 0.3);
                var pulse = lt > 2.5 ? 1 + 0.05 * beatPulse(lt) : 1;
                g.card.y = H * 0.36 - 30 * (1 - k);
                g.card.opacity = 255 * k;
                g.card.scale.set(pulse, pulse);
            });
        };
    }

    // Simbolo que vai girar ate o centro: anel + estrela (ou digimojis).
    function titleSymbol(color, star) {
        var s = new Sprite();
        var ring = new Sprite(ringBitmap(150, rgba(color, 0.7), 2));
        ring.anchor.set(0.5, 0.5);
        ring.blendMode = Graphics.BLEND_ADD;
        s.addChild(ring);
        if (star) {
            var st = new Sprite(star);
            st.anchor.set(0.5, 0.5);
            st.blendMode = Graphics.BLEND_ADD;
            s.addChild(st);
            return s;
        }
        var glyphs = tintedGlyphs(color);
        for (var i = 0; glyphs && i < 12; i++) {
            var g = new Sprite(glyphs.bitmap);
            var a = i * Math.PI * 2 / 12;
            g.anchor.set(0.5, 0.5);
            g.blendMode = Graphics.BLEND_ADD;
            g.setFrame(((i * 7 + 2) % glyphs.count) * glyphs.cw, 0, glyphs.cw, glyphs.ch);
            g.x = Math.cos(a) * 150;
            g.y = Math.sin(a) * 150;
            g.rotation = a + Math.PI / 2;
            s.addChild(g);
        }
        return s;
    }

    // Nome do jogo: o selo das santas, o heptagrama dos demonios e o anel de
    // digimojis giram ate o centro; no choque o fundo vira o da tela de
    // titulo e o nome decodifica no lugar e no tamanho do logo de la.
    function shotTitle(L, dur) {
        var GOLD = '#ffe2a0';
        var RED = '#ff3048';
        var cx = W / 2;
        var cy = H / 2;
        var c = Math.min(3, Math.max(1.2, dur * 0.4));
        c = Math.max(beat(), Math.round(c / beat()) * beat());
        var smooth = function (p) {
            p = clamp01(p);
            return p * p * (3 - 2 * p);
        };
        // Fundo da tela de titulo, por baixo de tudo.
        var bg = new Sprite(ImageManager.loadTitle1(TITLE.background ? TITLE.background() : D.background));
        bg.anchor.set(0.5, 0.5);
        bg.x = cx;
        bg.y = cy;
        L.addChild(bg);
        L.addChild(digimojiField(1.0));
        var dark = new Sprite();
        dark.addChild(backdrop(UI.ACCENT));
        dark.addChild(digimojiField(0.8));
        L.addChild(dark);
        var core = new Sprite(backlightBitmap('#ffffff'));
        core.anchor.set(0.5, 0.5);
        core.x = cx;
        core.y = cy;
        core.blendMode = Graphics.BLEND_ADD;
        L.addChild(core);
        var symbols = [
            { s: titleSymbol(GOLD, starBitmap(10, 3, 150, rgba(GOLD, 0.75))), a: -2.6, spin: 1 },
            { s: titleSymbol(RED, starBitmap(7, 3, 150, rgba(RED, 0.7))), a: -0.5, spin: -1 },
            { s: titleSymbol(UI.ACCENT, null), a: 1.57, spin: 1 }
        ];
        symbols.forEach(function (o) {
            L.addChild(o.s);
        });
        var waves = [['#ffffff', 0], [UI.ACCENT, 0.12], [GOLD, 0.24]].map(function (w) {
            var s = new Sprite(ringBitmap(300, rgba(w[0], 0.9), 5));
            s.anchor.set(0.5, 0.5);
            s.x = cx;
            s.y = cy;
            s.blendMode = Graphics.BLEND_ADD;
            s._dtAt = c + w[1];
            L.addChild(s);
            return s;
        });
        var colors = [GOLD, RED, UI.ACCENT];
        var sparks = [];
        for (var i = 0; i < 36; i++) {
            var sp = new Sprite(solidBitmap(3, 14, colors[i % 3]));
            sp.anchor.set(0.5, 0.5);
            sp.blendMode = Graphics.BLEND_ADD;
            sp._dtA = i * Math.PI * 2 / 36 + hash(i * 3.1) * 0.15;
            sp._dtR = 220 + hash(i * 5.7) * 380;
            sp.rotation = sp._dtA + Math.PI / 2;
            L.addChild(sp);
            sparks.push(sp);
        }
        var logo = null;
        var lines = null;
        if (TITLE.TitleLogo) {
            logo = new TITLE.TitleLogo(TITLE.titleText());
            logo.x = cx;
            logo.y = TITLE.logoY();
            logo.drawAt(0);
            L.addChild(logo);
        } else {
            // DT_TitleScreen antigo: o nome com o texto que decodifica.
            lines = [
                new Sprite_DTDecode('DIGIMON', 72, '#ffffff', { glyphColor: UI.ACCENT, delay: c + 0.1, charTime: 0.05 }),
                new Sprite_DTDecode('TACTICS', 28, UI.ACCENT, { glyphColor: UI.ACCENT, delay: c + 0.4, charTime: 0.05 })
            ];
            lines[0].x = lines[1].x = cx;
            lines[0].y = H * 0.3 - 18;
            lines[1].y = H * 0.3 + 38;
            lines.forEach(function (s) {
                L.addChild(s);
            });
        }
        var flash = rectSprite(W, H, '#ffffff');
        L.addChild(flash);
        return function (lt) {
            var bw = bg.bitmap.width;
            var bh = bg.bitmap.height;
            var cover = bw && bh ? Math.max(W / bw, H / bh) : 1;
            bg.scale.set(cover, cover);
            var after = lt - c;
            dark.opacity = 255 * (1 - easeOut(after / 0.4));
            var k = clamp01(lt / c);
            symbols.forEach(function (o) {
                var m = smooth(k);
                var dist = 520 * (1 - m);
                var a = o.a + m * 2.2 * o.spin;
                o.s.visible = lt < c;
                o.s.x = cx + Math.cos(a) * dist;
                o.s.y = cy + Math.sin(a) * dist;
                var sc = lerp(1, 0.2, easeIn(k));
                o.s.scale.set(sc, sc);
                o.s.rotation = o.spin * (lt * 0.6 + easeIn(k) * 6);
                o.s.opacity = 255 * easeOut(lt / 0.4);
            });
            var cs = after < 0 ? lerp(0.2, 2.4, easeIn(k)) : 2.4 + after * 3;
            core.scale.set(cs, cs);
            core.opacity = after < 0 ? 255 * easeIn(k) : 255 * (1 - easeOut(after / 0.8));
            waves.forEach(function (s) {
                var p = (lt - s._dtAt) / 0.7;
                s.visible = p >= 0 && p < 1;
                var ws = lerp(0.1, 1.8, easeOut(p));
                s.scale.set(ws, ws);
                s.opacity = 255 * (1 - clamp01(p));
            });
            sparks.forEach(function (sp) {
                var p = after / 1.2;
                sp.visible = p >= 0 && p < 1;
                var r = sp._dtR * easeOut(p);
                sp.x = cx + Math.cos(sp._dtA) * r;
                sp.y = cy + Math.sin(sp._dtA) * r;
                sp.opacity = 255 * (1 - clamp01(p));
            });
            if (logo) {
                logo.visible = after >= 0;
                logo.drawAt(Math.max(0, after) * 60);
            } else {
                lines.forEach(function (s) {
                    s.setTime(lt);
                });
            }
            var f = after < 0 ? easeIn((lt - (c - 0.15)) / 0.15) : Math.pow(1 - clamp01(after / 0.5), 2);
            flash.opacity = 255 * f;
        };
    }

    //=========================================================================
    // Cenas do roteiro -> funcoes de montagem
    //=========================================================================

    var MAKERS = {
        boot: function (s, len) { return function (L) { return shotBoot(L, len); }; },
        clip: function (s) { return clipShot(s.clip, s.cast, s.fx); },
        pair: function (s) { return pairShot(s.cast, s.mirror); },
        demons: function () { return shotDemons; },
        people: function () { return shotPeople; },
        saints: function () { return shotSaints; },
        evolutions: function (s) { return shotEvolutions(s.line === 1 ? 1 : 0); },
        finale: function () { return shotFinale; },
        title: function () { return shotTitle; }
    };

    // Ultima cena = nome do jogo: sem subida para o branco no fim.
    function endsOnTitle() {
        var last = D.scenes[D.scenes.length - 1];
        return !!last && last.type === 'title';
    }

    function buildShots() {
        SHOTS = D.scenes.map(function (s, i) {
            var next = D.scenes[i + 1];
            var to = next ? next.at : D.leave + 1;
            return { at: s.at, to: to, make: MAKERS[s.type](s, to - s.at) };
        }).filter(function (shot) {
            return shot.to > shot.at;
        });
    }

    function flashAt(t, red) {
        var v = 0;
        D.flashes.forEach(function (f) {
            if (f.red !== red) return;
            var d = t - f.at;
            if (d >= 0 && d < f.dur) v = Math.max(v, f.power * Math.pow(1 - d / f.dur, 2));
        });
        if (!red) {
            var ramps = endsOnTitle() ? D.ramps : D.ramps.concat([{ from: D.end - END_FADE, to: D.end, power: 1 }]);
            ramps.forEach(function (r) {
                if (r.to <= r.from) return;
                if (t >= r.from && t < r.to) v = Math.max(v, r.power * easeIn((t - r.from) / (r.to - r.from)));
                else if (t >= r.to && t < r.to + 0.35) v = Math.max(v, r.power * (1 - (t - r.to) / 0.35));
            });
        }
        return Math.min(1, v);
    }

    function shakeAt(t) {
        var v = 0;
        D.shakes.forEach(function (s) {
            var d = t - s.at;
            if (d >= 0 && d < s.dur) v = Math.max(v, s.power * (1 - d / s.dur));
        });
        return v;
    }

    //=========================================================================
    // Scene_DTOpening
    //=========================================================================

    function Scene_DTOpening() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTOpening.prototype = Object.create(Scene_Base.prototype);
    Scene_DTOpening.prototype.constructor = Scene_DTOpening;

    var _startAt = 0;
    var _startOpts = {};
    var _whiteIn = false;
    var _logoIn = false;        // terminou no nome: o titulo abre com o logo pronto

    Scene_DTOpening.prototype.initialize = function () {
        Scene_Base.prototype.initialize.call(this);
        this._dtStartAt = _startAt;
        // hold: relogio parado em _dtStartAt, sem musica (previa do Criador);
        // exitTo: cena depois da abertura; noSkip: clique nao pula.
        this._dtOpts = _startOpts;
        _startAt = 0;
        _startOpts = {};
        this._dtTime = this._dtStartAt;
        this._dtFrames = 0;
        this._dtLoadFrames = 0;
        this._dtMovedAt = 0;
        this._dtStarted = false;
        this._dtUseAudio = false;
        this._dtLive = [];
        this._dtDone = [];
        this._dtExit = null;
    };

    Scene_DTOpening.prototype.create = function () {
        Scene_Base.prototype.create.call(this);
        W = Graphics.boxWidth;
        H = Graphics.boxHeight;
        _cache = {};
        _cast = null;
        resolveStory();
        buildShots();
        this.preload();
        this._dtRoot = new Sprite();
        this.addChild(this._dtRoot);
        this._dtShots = new Sprite();
        this._dtRoot.addChild(this._dtShots);
        this.addChild(new Sprite(overlayBitmap()));
        this._dtRed = rectSprite(W, H, '#ff2040');
        this._dtRed.blendMode = Graphics.BLEND_ADD;
        this._dtRed.opacity = 0;
        this.addChild(this._dtRed);
        this._dtFlash = rectSprite(W, H, '#ffffff');
        this._dtFlash.opacity = 0;
        this.addChild(this._dtFlash);
        this._dtBlack = rectSprite(W, H, '#000000');
        this._dtBlack.opacity = 0;
        this.addChild(this._dtBlack);
        this.createHint();
    };

    Scene_DTOpening.prototype.preload = function () {
        if (D.background) ImageManager.loadTitle1(D.background);
        ImageManager.loadPicture('Speedlines');
        var faces = {};
        var chars = {};
        D.cast.forEach(function (def, i) {
            var c = cast(i);
            faces[c.tamer.face] = true;
            chars[c.tamer.chr] = true;
            c.lines.forEach(function (line) {
                line.forEach(function (m) {
                    if (m.face) faces[m.face] = true;
                    if (m.chr) chars[m.chr] = true;
                });
            });
        });
        D.people.concat(D.saints, D.demons).forEach(function (p) {
            if (p.face) faces[p.face] = true;
        });
        chars[SAINTS_LORD] = true;
        if (TITLE.background) ImageManager.loadTitle1(TITLE.background());
        Object.keys(faces).forEach(function (name) {
            if (name) ImageManager.loadFace(name);
        });
        Object.keys(chars).forEach(function (name) {
            if (name) ImageManager.loadCharacter(name);
        });
        TITLE.glyphAtlas();
        loadVideos();
    };

    // Imagens, digimojis (folha opcional) e videos (com limite de espera).
    Scene_DTOpening.prototype.isReady = function () {
        if (!Scene_Base.prototype.isReady.call(this) || !TITLE.glyphAtlas()) return false;
        this._dtLoadFrames++;
        return videosReady() || this._dtLoadFrames > VIDEO_TIMEOUT;
    };

    Scene_DTOpening.prototype.createHint = function () {
        if (!_skipHint) return;
        var measure = new Bitmap(4, 4);
        measure.fontSize = 14;
        var w = Math.ceil(measure.measureTextWidth(_skipHint)) + 44;
        var b = new Bitmap(w, 28);
        UI.fillRoundRect(b, 1, 1, w - 2, 26, 13, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        b.fontSize = 14;
        b.textColor = UI.MUTED;
        b.outlineWidth = 0;
        b.drawText(_skipHint, 28, 0, w - 36, 28, 'left');
        this._dtHint = new Sprite(b);
        this._dtHint.x = W - w - 16;
        this._dtHint.y = H - 28 - 16;
        this._dtHint.opacity = 0;
        this.addChild(this._dtHint);
        this._dtHintDot = UI.createDotSprite(UI.ACCENT);
        this._dtHintDot.anchor.set(0.5, 0.5);
        this._dtHintDot.x = this._dtHint.x + 15;
        this._dtHintDot.y = this._dtHint.y + 14;
        this._dtHintDot.opacity = 0;
        this.addChild(this._dtHintDot);
    };

    Scene_DTOpening.prototype.start = function () {
        Scene_Base.prototype.start.call(this);
        // Com a mesma musica tocando, o playBgm ignoraria a posicao.
        AudioManager.stopBgm();
        AudioManager.stopBgs();
        AudioManager.stopMe();
        if (this._dtOpts.hold) return;
        AudioManager.playBgm({ name: _musicName, volume: _volume, pitch: 100, pan: 0 }, this._dtStartAt);
    };

    Scene_DTOpening.prototype.update = function () {
        Scene_Base.prototype.update.call(this);
        if (this._dtExit) {
            this.updateExit();
            return;
        }
        if (!this.updateClock()) return;
        if (this.isSkipTriggered()) {
            this.startExit(true);
            return;
        }
        var t = this._dtTime;
        this.updateShots(t);
        this.updateEffects(t);
        if (t >= D.end && !this._dtOpts.hold) this.startExit(false);
    };

    // O relogio e a posicao da musica; sem ela (sem audio ou demorou
    // demais), conta frames.
    Scene_DTOpening.prototype.updateClock = function () {
        var buffer = AudioManager._bgmBuffer;
        this._dtFrames++;
        if (this._dtOpts.hold) {
            this.setClock(this._dtStartAt);
            return true;
        }
        if (!this._dtStarted) {
            var playing = buffer && buffer.isPlaying && buffer.isPlaying();
            if (!playing && this._dtFrames < AUDIO_TIMEOUT) return false;
            this._dtStarted = true;
            this._dtUseAudio = !!playing;
            this._dtBuffer = buffer;
        }
        var t = this._dtTime + 1 / 60;
        if (this._dtUseAudio && buffer === this._dtBuffer && buffer.isPlaying() && typeof buffer.seek === 'function') {
            t = buffer.seek();
        }
        this.setClock(Math.max(this._dtTime, t));
        return true;
    };

    Scene_DTOpening.prototype.setClock = function (t) {
        if (t !== this._dtTime || !this._dtMovedAt) this._dtMovedAt = performance.now();
        this._dtTime = t;
    };

    // Relogio parado ha mais de 1/4 de segundo (so acontece em teste).
    Scene_DTOpening.prototype.isClockFrozen = function () {
        if (this._dtOpts.hold) return true;
        return performance.now() - this._dtMovedAt > 250;
    };

    Scene_DTOpening.prototype.isSkipTriggered = function () {
        if (this._dtOpts.noSkip) return false;
        return Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered();
    };

    Scene_DTOpening.prototype.updateShots = function (t) {
        var live = 0;
        for (var i = 0; i < SHOTS.length; i++) {
            var shot = SHOTS[i];
            var state = this._dtLive[i];
            if (!state && !this._dtDone[i] && t >= shot.at && t < shot.to) {
                var layer = new Sprite();
                this._dtShots.addChildAt(layer, live);
                state = this._dtLive[i] = { layer: layer, update: shot.make(layer, shot.to - shot.at, this) };
            }
            if (!state) continue;
            if (t >= shot.to) {
                this._dtShots.removeChild(state.layer);
                this._dtLive[i] = null;
                this._dtDone[i] = true;
                continue;
            }
            state.update(t - shot.at);
            live++;
        }
        this.pauseIdleVideos();
    };

    // Video de cena que ja acabou nao continua tocando por baixo.
    Scene_DTOpening.prototype.pauseIdleVideos = function () {
        var t = this._dtTime;
        SHOTS.forEach(function (shot) {
            var name = shot.make._dtClip;
            if (!name || (t >= shot.at && t < shot.to)) return;
            var v = _videos[name];
            if (v && !v.video.paused) v.video.pause();
        });
    };

    Scene_DTOpening.prototype.updateEffects = function (t) {
        this._dtFlash.opacity = 255 * flashAt(t, false);
        this._dtRed.opacity = 200 * flashAt(t, true);
        var amp = shakeAt(t);
        this._dtRoot.x = amp ? (hash(t * 61) - 0.5) * 2 * amp : 0;
        this._dtRoot.y = amp ? (hash(t * 47 + 5) - 0.5) * 2 * amp : 0;
        if (this._dtHint) {
            var k = clamp01((t - 1.5) / 0.4) * (1 - clamp01((t - 7) / 0.6));
            this._dtHint.opacity = 255 * k;
            this._dtHintDot.opacity = (110 + (Math.sin(this._dtFrames / 10) + 1) / 2 * 145) * k;
        }
    };

    // Pulando: escurece e baixa a musica. No fim natural: fica no branco
    // ate o ultimo acorde sumir.
    Scene_DTOpening.prototype.startExit = function (skipped) {
        this._dtExit = { skipped: skipped, frames: 0 };
        if (skipped) AudioManager.fadeOutBgm(0.5);
    };

    Scene_DTOpening.prototype.updateExit = function () {
        var e = this._dtExit;
        e.frames++;
        if (e.skipped) {
            this._dtBlack.opacity = 255 * clamp01(e.frames / 24);
            if (e.frames < 32) return;
            _whiteIn = false;
        } else {
            this.updateClock();
            // Terminando no nome, o logo segue vivo ate a troca de cena.
            var logo = endsOnTitle();
            if (logo) this.updateShots(this._dtTime);
            else this._dtFlash.opacity = 255;
            if (this._dtTime < D.leave && e.frames < 60) return;
            AudioManager.stopBgm();
            _whiteIn = !logo;
            _logoIn = logo;
        }
        this.stopVideos();
        SceneManager.goto(this._dtOpts.exitTo || Scene_Title);
    };

    // Vai para o instante t sem remontar a cena (previa do Criador).
    Scene_DTOpening.prototype.seekTo = function (t) {
        var self = this;
        this._dtLive.forEach(function (state) {
            if (state) self._dtShots.removeChild(state.layer);
        });
        this._dtLive = [];
        this._dtDone = [];
        this._dtExit = null;
        this._dtBlack.opacity = 0;
        this._dtStartAt = Math.max(0, Number(t) || 0);
        this._dtTime = this._dtStartAt;
        this._dtMovedAt = 0;
    };

    Scene_DTOpening.prototype.stopVideos = function () {
        Object.keys(_videos).forEach(function (name) {
            _videos[name].video.pause();
        });
    };

    //=========================================================================
    // Entrada: no boot, a primeira ida para o titulo passa pela abertura.
    //=========================================================================

    var _pending = false;

    function shouldPlay() {
        if (!_enabled || !_musicName) return false;
        if (DataManager.isBattleTest() || DataManager.isEventTest()) return false;
        return _playInTest || !Utils.isOptionValid('test');
    }

    var _Scene_Boot_start = Scene_Boot.prototype.start;
    Scene_Boot.prototype.start = function () {
        _pending = shouldPlay();
        _Scene_Boot_start.call(this);
    };

    var _SceneManager_goto = SceneManager.goto;
    SceneManager.goto = function (sceneClass) {
        if (sceneClass === Scene_Title && _pending) {
            _pending = false;
            sceneClass = Scene_DTOpening;
        }
        _SceneManager_goto.call(this, sceneClass);
    };

    // Saindo da abertura pelo branco, o titulo clareia a partir do branco.
    var _Scene_Title_startFadeIn = Scene_Title.prototype.startFadeIn;
    Scene_Title.prototype.startFadeIn = function (duration, white) {
        // Mesma imagem do ultimo quadro da abertura: corte seco.
        if (_logoIn) {
            _Scene_Title_startFadeIn.call(this, 1, false);
            return;
        }
        if (_whiteIn) {
            _whiteIn = false;
            _Scene_Title_startFadeIn.call(this, 40, true);
            return;
        }
        _Scene_Title_startFadeIn.call(this, duration, white);
    };

    // Vindo do nome: o logo do DT_TitleScreen ja nasce pronto, sem a
    // varredura, e os comandos sobem logo depois.
    var _Scene_Title_start = Scene_Title.prototype.start;
    Scene_Title.prototype.start = function () {
        var logo = _logoIn;
        _Scene_Title_start.call(this);
        _logoIn = false;
        if (!logo || !this._dtLogo) return;
        this._dtLogo.skipIntro();
        this._dtQuick = true;
        this._dtMenuAt = 20;
        if (this._commandWindow) this._commandWindow._dtHold = true;
    };

    //=========================================================================
    // Humano em sombra (Kawashima): revelado quando o switch dele e ligado
    // em qualquer save. Os switches ja ligados ficam no config.rpgsave.
    //=========================================================================

    var REVEAL_KEY = 'dtOpeningRevealed';
    var LEGACY_REVEAL_KEY = 'dtOpeningKawashima';   // v2.1: so a Kawashima (272)

    ConfigManager[REVEAL_KEY] = [];

    function isRevealed(switchId) {
        return (ConfigManager[REVEAL_KEY] || []).indexOf(switchId) >= 0;
    }

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[REVEAL_KEY] = (this[REVEAL_KEY] || []).slice();
        return config;
    };

    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        var ids = Array.isArray(config[REVEAL_KEY]) ? config[REVEAL_KEY].map(Number).filter(Boolean) : [];
        if (config[LEGACY_REVEAL_KEY] === true && ids.indexOf(272) < 0) ids.push(272);
        this[REVEAL_KEY] = ids;
    };

    function revealSwitches() {
        return D.cast.map(function (c) {
            return c.revealSwitch;
        }).filter(function (id) {
            return id > 0;
        });
    }

    function checkReveal() {
        if (!$gameSwitches) return;
        var added = revealSwitches().filter(function (id) {
            return !isRevealed(id) && $gameSwitches.value(id);
        });
        if (!added.length) return;
        ConfigManager[REVEAL_KEY] = (ConfigManager[REVEAL_KEY] || []).concat(added);
        ConfigManager.save();
    }

    var _Game_Switches_setValue = Game_Switches.prototype.setValue;
    Game_Switches.prototype.setValue = function (switchId, value) {
        _Game_Switches_setValue.call(this, switchId, value);
        if (value && revealSwitches().indexOf(switchId) >= 0) checkReveal();
    };

    // Saves antigos em que o switch ja esta ligado.
    var _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function (contents) {
        _DataManager_extractSaveContents.call(this, contents);
        checkReveal();
    };

    //=========================================================================
    // Quem ja apareceu na historia: a equipe do save mais recente, a mesma
    // da tela de salvar/carregar (DT_SaveMenu). Sem save, so a equipe
    // inicial do Banco de Dados.
    //=========================================================================

    // null = ler o save mais recente; 'all' = tudo revelado; 'none' = sem
    // save; objeto = conteudo de um save (previa do Criador).
    var _storySource = null;
    var _story = null;      // { all, known: { actorId: true }, switches }

    function storyFromContents(contents) {
        var known = {};
        var mark = function (id) {
            if (id) known[id] = true;
        };
        (contents.party && contents.party._actors ? contents.party._actors : []).forEach(mark);
        var SAVE = window.DTSaveMenu;
        if (SAVE && SAVE.contentsRoster) {
            var roster = SAVE.contentsRoster(contents);
            // 'ok' = na equipe; 'away' = ja entrou na historia, fora agora.
            var slot = function (s) {
                if (s && s.status !== 'locked') mark(s.id);
            };
            roster.columns.forEach(function (column) {
                slot(column.tamer);
                column.lines.forEach(slot);
            });
            roster.guests.forEach(slot);
        }
        var switches = contents.switches && contents.switches._data ? contents.switches._data : [];
        return { all: false, known: known, switches: switches };
    }

    function starterStory() {
        var known = {};
        ($dataSystem.partyMembers || []).forEach(function (id) {
            known[id] = true;
        });
        return { all: false, known: known, switches: [] };
    }

    function latestContents() {
        if (!DataManager.isAnySavefileExists()) return null;
        var id = DataManager.latestSavefileId();
        if (!DataManager.isThisGameFile(id)) return null;
        var json = StorageManager.load(id);
        return json ? JsonEx.parse(json) : null;
    }

    function resolveStory() {
        var src = _storySource;
        if (src === 'all') {
            _story = { all: true, known: {}, switches: [] };
            return;
        }
        try {
            var contents = src === 'none' ? null : src && typeof src === 'object' ? src : latestContents();
            _story = contents ? storyFromContents(contents) : starterStory();
        } catch (e) {
            console.warn('DT_Opening: save mais recente ilegivel; so a equipe inicial aparece.', e);
            _story = starterStory();
        }
    }

    function actorKnown(id) {
        if (!_story) resolveStory();
        return _story.all || !!_story.known[id];
    }

    function storySwitch(id) {
        if (!_story) resolveStory();
        return _story.all || !!_story.switches[id];
    }

    // Santa com o switch ligado: rosto revelado (sem switch, sempre sombra).
    function saintRevealed(p) {
        return p.switchId > 0 && storySwitch(p.switchId);
    }

    //=========================================================================
    // data/DT_Opening.json (sem o arquivo ou ilegivel = roteiro padrao)
    //=========================================================================

    function setData(raw) {
        D = normalize(raw);
        _cast = null;
    }

    function loadData() {
        _dataLoaded = false;
        var done = function (raw) {
            setData(raw);
            _dataLoaded = true;
        };
        var xhr = new XMLHttpRequest();
        try {
            xhr.open('GET', 'data/' + FILE);
            xhr.overrideMimeType('application/json');
            xhr.onload = function () {
                var raw = null;
                if (xhr.status < 400 && xhr.responseText) {
                    try {
                        raw = JSON.parse(xhr.responseText);
                    } catch (e) {
                        console.warn('DT_Opening: ' + FILE + ' ilegivel (' + e.message + '); usando o roteiro padrao.');
                    }
                }
                done(raw || DEFAULT_DATA);
            };
            xhr.onerror = function () {
                done(DEFAULT_DATA);
            };
            xhr.send();
        } catch (e) {
            done(DEFAULT_DATA);
        }
    }

    var _DataManager_loadDatabase = DataManager.loadDatabase;
    DataManager.loadDatabase = function () {
        _DataManager_loadDatabase.call(this);
        loadData();
    };

    var _DataManager_isDatabaseLoaded = DataManager.isDatabaseLoaded;
    DataManager.isDatabaseLoaded = function () {
        return _DataManager_isDatabaseLoaded.call(this) && _dataLoaded;
    };

    window.Scene_DTOpening = Scene_DTOpening;
    window.DTOpening = {
        // opts (previa do Criador): hold = parado em startAt, sem musica;
        // exitTo = cena depois do fim; noSkip = Confirmar/clique nao pulam.
        play: function (startAt, opts) {
            _startAt = Math.max(0, Number(startAt) || 0);
            _startOpts = opts || {};
            SceneManager.goto(Scene_DTOpening);
        },
        // Troca o roteiro (objeto no formato do data/DT_Opening.json).
        setData: setData,
        data: function () {
            return JSON.parse(JSON.stringify(D));
        },
        defaults: function () {
            return normalize(DEFAULT_DATA);
        },
        normalize: normalize,
        clipNames: clipNames,
        videoSrc: videoSrc,
        // De onde vem quem ja apareceu: undefined/null = save mais recente;
        // 'all' = tudo revelado; 'none' = sem save; objeto = save lido.
        setStory: function (src) {
            _storySource = src === undefined ? null : src;
            _story = null;
            _cast = null;
        },
        // Esquece os videos carregados (o Criador troca o arquivo).
        forgetVideos: function () {
            Object.keys(_videos).forEach(function (name) {
                _videos[name].video.pause();
                _videos[name].video.removeAttribute('src');
                delete _videos[name];
            });
        }
    };
})();
