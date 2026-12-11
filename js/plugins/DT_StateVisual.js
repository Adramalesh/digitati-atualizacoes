//=============================================================================
// DT_StateVisual.js
//=============================================================================
/*:
 * @plugindesc v1.3 Visual que fica na unidade enquanto ela esta sob um
 * estado: animacao em loop, cor, brilho, piscar, flutuar, particulas,
 * eletricidade e aura de chamas.
 * @author Walter
 *
 * @param Option Name
 * @text Nome da opcao
 * @desc Nome da opcao na tela de Opcoes que liga/desliga os visuais de estado
 * no mapa (curto: nomes longos sao cortados). Vazio = sem opcao.
 * @default Efeitos de estados
 *
 * @help
 * ============================================================================
 * Como usar
 * ============================================================================
 *
 * Na nota do estado (o Criador de Habilidades e Itens, tipo Estados, aba
 * Visual, monta o bloco com campos e mostra a previa):
 *
 *   <DT State Visual>
 *   animation: 272
 *   tint: -40, 80, -40, 0
 *   tint pulse: 60, 30
 *   </DT State Visual>
 *
 * Uma linha por efeito, "chave: valor". Tudo e opcional. Tempos em quadros
 * (60 = 1 segundo).
 *
 * Animacao do banco em loop
 *   animation: id          animacao do banco (repete enquanto durar)
 *   animation layer: front front = na frente da unidade, behind = atras
 *   animation wait: 0      quadros parados entre uma volta e outra
 *   animation size: 100    tamanho em % (alem do DT_AnimScale)
 *   animation y: 0         sobe (+) ou desce (-) em pixels
 *   animation sound: off   on = toca os sons da animacao a cada volta
 *   (o clarao de tela da animacao nunca toca no loop)
 *
 * Cor (tom, igual ao "Tingir")
 *   tint: r, g, b, cinza   -255 a 255 por cor; cinza 0 a 255
 *   tint pulse: q, min     vai e volta a cada q quadros, ate min %
 *
 * Brilho (contorno)
 *   glow: r, g, b, forca   cor 0 a 255, forca 1 a 10
 *   glow pulse: q, min
 *
 * Transparencia e piscar
 *   opacity: 60            % de opacidade
 *   blink: q, min          some ate min % a cada q quadros
 *
 * Movimento (so visual: a casa nao muda)
 *   float: px, q           sobe e desce px pixels a cada q quadros
 *   shake: px              treme px pixels
 *
 * Particulas
 *   particles: r, g, b     cor
 *   particles rate: 6      quantas por segundo
 *   particles motion: up   up (sobem), down (caem), around (em volta),
 *                          out (saem do corpo)
 *   particles size: 3      tamanho em pixels
 *   particles layer: front front ou behind
 *
 * Eletricidade (raios correndo pelo corpo, seguem o contorno do sprite)
 *   electric: r, g, b      cor dos raios
 *   electric rate: 5       raios por segundo (0 a 30)
 *   electric size: 100     alcance em %
 *   electric flash: on     a unidade clareia quando um raio estala
 *   electric layer: front  front ou behind
 *
 * Aura de chamas (fogo crepitando em volta do contorno do sprite)
 *   flames: r, g, b        cor do fogo
 *   flames rate: 30        labaredas por segundo (0 a 80; 40+ = aura cheia)
 *   flames size: 100       altura das labaredas em %
 *   flames sparks: 5       fagulhas (estalos) por segundo (0 a 30)
 *   flames layer: both     both (atras e um pouco na frente), behind, front
 *
 * ============================================================================
 * Regras
 * ============================================================================
 *
 * - Vale nas unidades do mapa durante a batalha SRPG.
 * - Se a unidade tiver dois estados com o mesmo tipo de efeito (duas cores,
 *   duas animacoes...), vale o do estado de maior prioridade.
 * - Tirar o estado tira o visual na hora. Tudo e so visual: nada muda dano,
 *   posicao, estados ou o save.
 * - O brilho usa os filtros do FilterController e respeita a opcao do
 *   jogador que desliga os filtros.
 * - Opcao "Efeitos de estados" (Opcoes > Batalha): desligada, some todo o
 *   visual deste plugin e as animacoes em loop do SRPG_StateLoopAnim. Os
 *   estados continuam valendo. O palco do Criador ignora a opcao.
 * - A pose enquanto durar o estado continua sendo a tag <idleMotion:X> do
 *   SRPG_MapviewBattler (o Criador tambem mexe nela).
 */

(function () {
    'use strict';

    var DTSV = window.DTSV = window.DTSV || {};
    DTSV.version = 1.3;
    // Palco do Criador: mostra fora do modo SRPG.
    DTSV.anyMode = DTSV.anyMode || false;
    DTSV._version = 0;

    var BLOCK = /<DT State Visual>([\s\S]*?)<\/DT State Visual>/i;
    var REFRESH = 6;
    var MAX_PARTICLES = 40;
    var GROUPS = ['anim', 'tint', 'glow', 'opacity', 'blink', 'float', 'shake', 'particles', 'electric', 'flames'];
    var MAX_FLAMES = 70;
    var MAX_SPARKS = 24;

    //=========================================================================
    // Opcao "Efeitos de estados", gravada no config
    //=========================================================================
    var OPTION_SYMBOL = 'dtStateVisuals';
    var params = PluginManager.parameters('DT_StateVisual');
    var _optionName = params['Option Name'] === undefined ?
        'Efeitos de estados' : String(params['Option Name']).trim();

    ConfigManager[OPTION_SYMBOL] = true;

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[OPTION_SYMBOL] = this[OPTION_SYMBOL];
        return config;
    };

    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        this[OPTION_SYMBOL] = config[OPTION_SYMBOL] !== false;
    };

    // Tambem lido pelo SRPG_StateLoopAnim.
    DTSV.enabled = function () {
        return DTSV.anyMode || !_optionName || ConfigManager[OPTION_SYMBOL] !== false;
    };

    if (_optionName) {
        var _Window_Options_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
        Window_Options.prototype.addGeneralOptions = function () {
            _Window_Options_addGeneralOptions.call(this);
            this.addCommand(_optionName, OPTION_SYMBOL);
        };
    }

    //=========================================================================
    // Leitura da nota
    //=========================================================================
    function num(value, fallback) {
        var n = Number(value);
        return isFinite(n) ? n : fallback;
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function numbers(text) {
        return String(text || '').split(/[\s,;]+/).filter(function (s) { return s !== ''; }).map(Number).filter(isFinite);
    }

    function pick(list, i, fallback) {
        return list.length > i ? list[i] : fallback;
    }

    function on(text) {
        return /^(on|true|yes|sim|1)$/i.test(String(text || '').trim());
    }

    function parse(note) {
        var m = BLOCK.exec(String(note || ''));
        if (!m) return null;
        var raw = {};
        m[1].split(/\r?\n/).forEach(function (line) {
            var kv = /^\s*([A-Za-z][A-Za-z ]*?)\s*:\s*(.*?)\s*$/.exec(line);
            if (kv) raw[kv[1].toLowerCase().replace(/\s+/g, ' ')] = kv[2];
        });
        var cfg = {};
        if (raw.animation !== undefined && num(raw.animation, 0) > 0) {
            cfg.anim = {
                id: num(raw.animation, 0),
                layer: /^behind$/i.test(String(raw['animation layer'] || '').trim()) ? 'behind' : 'front',
                wait: Math.max(0, num(raw['animation wait'], 0)),
                size: clamp(num(raw['animation size'], 100), 5, 500),
                y: num(raw['animation y'], 0),
                sound: on(raw['animation sound'])
            };
        }
        if (raw.tint !== undefined) {
            var t = numbers(raw.tint);
            var tp = numbers(raw['tint pulse']);
            cfg.tint = {
                tone: [clamp(pick(t, 0, 0), -255, 255), clamp(pick(t, 1, 0), -255, 255), clamp(pick(t, 2, 0), -255, 255), clamp(pick(t, 3, 0), 0, 255)],
                pulse: Math.max(0, pick(tp, 0, 0)),
                min: clamp(pick(tp, 1, 0), 0, 100) / 100
            };
        }
        if (raw.glow !== undefined) {
            var g = numbers(raw.glow);
            var gp = numbers(raw['glow pulse']);
            cfg.glow = {
                color: [clamp(pick(g, 0, 255), 0, 255), clamp(pick(g, 1, 255), 0, 255), clamp(pick(g, 2, 160), 0, 255)],
                strength: clamp(pick(g, 3, 4), 0, 20),
                pulse: Math.max(0, pick(gp, 0, 0)),
                min: clamp(pick(gp, 1, 0), 0, 100) / 100
            };
        }
        if (raw.opacity !== undefined) cfg.opacity = clamp(num(raw.opacity, 100), 0, 100) / 100;
        if (raw.blink !== undefined) {
            var b = numbers(raw.blink);
            cfg.blink = { period: Math.max(2, pick(b, 0, 40)), min: clamp(pick(b, 1, 30), 0, 100) / 100 };
        }
        if (raw.float !== undefined) {
            var f = numbers(raw.float);
            cfg.float = { px: pick(f, 0, 4), period: Math.max(2, pick(f, 1, 120)) };
        }
        if (raw.shake !== undefined) cfg.shake = Math.max(0, num(raw.shake, 2));
        if (raw.particles !== undefined) {
            var p = numbers(raw.particles);
            var motion = String(raw['particles motion'] || 'up').trim().toLowerCase();
            cfg.particles = {
                color: [clamp(pick(p, 0, 255), 0, 255), clamp(pick(p, 1, 255), 0, 255), clamp(pick(p, 2, 255), 0, 255)],
                rate: clamp(num(raw['particles rate'], 6), 0, 60),
                motion: /^(up|down|around|out)$/.test(motion) ? motion : 'up',
                size: clamp(num(raw['particles size'], 3), 1, 16),
                layer: /^behind$/i.test(String(raw['particles layer'] || '').trim()) ? 'behind' : 'front'
            };
        }
        if (raw.electric !== undefined) {
            var e = numbers(raw.electric);
            cfg.electric = {
                color: [clamp(pick(e, 0, 120), 0, 255), clamp(pick(e, 1, 200), 0, 255), clamp(pick(e, 2, 255), 0, 255)],
                rate: clamp(num(raw['electric rate'], 5), 0, 30),
                size: clamp(num(raw['electric size'], 100), 20, 300),
                flash: raw['electric flash'] === undefined ? true : on(raw['electric flash']),
                layer: /^behind$/i.test(String(raw['electric layer'] || '').trim()) ? 'behind' : 'front'
            };
        }
        if (raw.flames !== undefined) {
            var fl = numbers(raw.flames);
            var flayer = String(raw['flames layer'] || 'both').trim().toLowerCase();
            cfg.flames = {
                color: [clamp(pick(fl, 0, 255), 0, 255), clamp(pick(fl, 1, 120), 0, 255), clamp(pick(fl, 2, 40), 0, 255)],
                rate: clamp(num(raw['flames rate'], 30), 0, 80),
                size: clamp(num(raw['flames size'], 100), 20, 300),
                sparks: clamp(num(raw['flames sparks'], 5), 0, 30),
                layer: /^(both|behind|front)$/.test(flayer) ? flayer : 'both'
            };
        }
        return Object.keys(cfg).length ? cfg : null;
    }

    // Guardado no proprio $dataStates[id] (refeito se a nota mudar).
    function configOf(state) {
        if (!state) return null;
        if (state._dtsvNote !== state.note) {
            state._dtsvNote = state.note;
            state._dtsv = parse(state.note);
        }
        return state._dtsv;
    }

    // Cada tipo de efeito vem do estado de maior prioridade que o tem
    // (states() ja vem ordenado pela prioridade).
    function combined(battler) {
        var out = { key: '' };
        var keys = [];
        battler.states().forEach(function (state) {
            var cfg = configOf(state);
            if (!cfg) return;
            GROUPS.forEach(function (group) {
                if (out[group] !== undefined || cfg[group] === undefined) return;
                out[group] = cfg[group];
                keys.push(group + state.id + ':' + JSON.stringify(cfg[group]));
            });
        });
        out.key = keys.join('|');
        return out;
    }

    //=========================================================================
    // Unidade de cada sprite
    //=========================================================================
    function battlerOf(character) {
        if (!(character instanceof Game_Event) || character._dtsvOff) return null;
        if (!$gameSystem || typeof $gameSystem.EventToUnit !== 'function') return null;
        if (!DTSV.anyMode && !($gameSystem.isSRPGMode && $gameSystem.isSRPGMode())) return null;
        if (!DTSV.enabled()) return null;
        var unit = $gameSystem.EventToUnit(character.eventId());
        var battler = unit && unit[1];
        return battler && typeof battler.states === 'function' ? battler : null;
    }

    function isShown(sprite) {
        var ch = sprite._character;
        if (!ch || ch._erased || ch.isTransparent() || ch.opacity() <= 0) return false;
        if (!sprite.bitmap || !sprite.bitmap.isReady()) return false;
        return !!(ch.characterName() || ch.tileId() > 0);
    }

    function wave(t, period, min) {
        if (!(period > 0)) return 1;
        return min + (1 - min) * (0.5 - 0.5 * Math.cos(t / period * Math.PI * 2));
    }

    function addFilter(sprite, filter) {
        var arr = sprite.filters || [];
        if (arr.indexOf(filter) >= 0) return;
        arr.push(filter);
        sprite.filters = arr;
    }

    function removeFilter(sprite, filter) {
        var arr = sprite.filters || [];
        var at = arr.indexOf(filter);
        if (at < 0) return;
        arr.splice(at, 1);
        sprite.filters = arr.length ? arr : null;
    }

    function filtersAllowed() {
        if (!PIXI.filters || !PIXI.filters.GlowFilter) return false;
        return !(typeof Filter_Controller !== 'undefined' && Filter_Controller.enabledAll === false);
    }

    //=========================================================================
    // Partes (uma por tipo de efeito)
    //=========================================================================
    var PARTS = {};

    // Animacao do banco: uma Sprite_Animation propria por volta (fora da
    // lista do sprite: nao segura a batalha esperando animacao acabar).
    PARTS.anim = {
        start: function () {
            return { anim: null, wait: 0 };
        },
        update: function (sprite, part, cfg, shown) {
            if (part.anim && !part.anim.isPlaying()) {
                part.anim.remove();
                part.anim = null;
                part.wait = cfg.wait;
            }
            if (!part.anim && shown && sprite.parent) {
                if (part.wait > 0) {
                    part.wait--;
                } else {
                    var data = $dataAnimations[cfg.id];
                    if (!data) return;
                    var anim = new Sprite_Animation();
                    anim._dtsvLoop = cfg;
                    anim.setup(sprite._effectTarget || sprite, data, false, 0);
                    anim.z = cfg.layer === 'behind' ? 2 : 8;
                    anim.scale.x = anim.scale.y = cfg.size / 100;
                    sprite.parent.addChild(anim);
                    part.anim = anim;
                }
            }
            if (part.anim) part.anim.visible = shown;
        },
        end: function (sprite, part) {
            if (part.anim) part.anim.remove();
            part.anim = null;
        }
    };

    PARTS.tint = {
        start: function (sprite) {
            var filter = new ToneFilter();
            addFilter(sprite, filter);
            return { filter: filter };
        },
        update: function (sprite, part, cfg, shown, t) {
            var k = wave(t, cfg.pulse, cfg.min);
            var f = part.filter;
            if (sprite._dtsvT % 30 === 0) addFilter(sprite, f);
            f.reset();
            f.adjustTone(cfg.tone[0] * k, cfg.tone[1] * k, cfg.tone[2] * k);
            if (cfg.tone[3]) f.adjustSaturation(-cfg.tone[3] * k);
        },
        end: function (sprite, part) {
            removeFilter(sprite, part.filter);
        }
    };

    PARTS.glow = {
        start: function (sprite, cfg) {
            if (!filtersAllowed()) return { filter: null };
            var hex = (cfg.color[0] << 16) + (cfg.color[1] << 8) + cfg.color[2];
            var filter = new PIXI.filters.GlowFilter(8, 0, 0, hex, 0.2);
            addFilter(sprite, filter);
            return { filter: filter };
        },
        update: function (sprite, part, cfg, shown, t) {
            if (!part.filter) return;
            if (!filtersAllowed()) {
                removeFilter(sprite, part.filter);
                part.filter = null;
                return;
            }
            if (sprite._dtsvT % 30 === 0) addFilter(sprite, part.filter);
            part.filter.outerStrength = cfg.strength * wave(t, cfg.pulse, cfg.min);
        },
        end: function (sprite, part) {
            if (part.filter) removeFilter(sprite, part.filter);
        }
    };

    // Opacidade e posicao: o MV poe de novo a cada quadro (updateOther e
    // updatePosition); aqui so muda por cima, depois do update.
    PARTS.opacity = {
        update: function (sprite, part, cfg) {
            sprite.opacity = Math.round(sprite.opacity * cfg);
        }
    };

    PARTS.blink = {
        update: function (sprite, part, cfg, shown, t) {
            sprite.opacity = Math.round(sprite.opacity * wave(t + cfg.period / 2, cfg.period, cfg.min));
        }
    };

    PARTS.float = {
        update: function (sprite, part, cfg, shown, t) {
            sprite.y -= Math.round(cfg.px * (0.5 - 0.5 * Math.cos(t / cfg.period * Math.PI * 2)));
        }
    };

    PARTS.shake = {
        start: function () {
            return { dx: 0, dy: 0 };
        },
        update: function (sprite, part, cfg, shown, t) {
            if (t % 2 === 0) {
                part.dx = Math.round((Math.random() * 2 - 1) * cfg);
                part.dy = Math.round((Math.random() * 2 - 1) * cfg / 2);
            }
            sprite.x += part.dx;
            sprite.y += part.dy;
        }
    };

    var _dots = {};
    function dotBitmap(color, size) {
        var key = color.join(',') + ':' + size;
        if (_dots[key]) return _dots[key];
        var d = Math.max(4, Math.round(size * 4));
        var bitmap = new Bitmap(d, d);
        var ctx = bitmap.context;
        var c = d / 2;
        var grad = ctx.createRadialGradient(c, c, 0, c, c, c);
        var rgb = color.map(function (v) { return Math.round(v); }).join(',');
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.3, 'rgba(' + rgb + ',0.9)');
        grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, d, d);
        if (bitmap._setDirty) bitmap._setDirty(); else if (bitmap._baseTexture) bitmap._baseTexture.update();
        _dots[key] = bitmap;
        return bitmap;
    }

    PARTS.particles = {
        start: function (sprite, cfg) {
            var box = new Sprite();
            box.z = cfg.layer === 'behind' ? 2 : 8;
            if (sprite.parent) sprite.parent.addChild(box);
            return { box: box, acc: 0, list: [] };
        },
        update: function (sprite, part, cfg, shown) {
            var box = part.box;
            if (!box.parent && sprite.parent) sprite.parent.addChild(box);
            box.x = sprite.x;
            box.y = sprite.y;
            box.visible = shown;
            var w = Math.max(16, (typeof sprite.patternWidth === 'function' ? sprite.patternWidth() : 48) * 0.7);
            var h = Math.max(16, typeof sprite.patternHeight === 'function' ? sprite.patternHeight() : 48);
            if (shown) part.acc += cfg.rate / 60;
            while (part.acc >= 1) {
                part.acc--;
                if (part.list.length >= MAX_PARTICLES) continue;
                var p = new Sprite(dotBitmap(cfg.color, cfg.size));
                p.anchor.x = p.anchor.y = 0.5;
                p.blendMode = 1;
                p.opacity = 0;
                var life = 40 + Math.floor(Math.random() * 40);
                var q = { sprite: p, age: 0, life: life, x: 0, y: 0, vx: 0, vy: 0, a: 0, r: 0 };
                switch (cfg.motion) {
                case 'down':
                    q.x = (Math.random() - 0.5) * w;
                    q.y = -h - 4 + Math.random() * 6;
                    q.vx = (Math.random() - 0.5) * 0.3;
                    q.vy = 0.3 + Math.random() * 0.4;
                    break;
                case 'around':
                    q.a = Math.random() * Math.PI * 2;
                    q.r = w * (0.55 + Math.random() * 0.2);
                    q.vx = 0.04 + Math.random() * 0.03;
                    q.y = -h * (0.25 + Math.random() * 0.5);
                    break;
                case 'out':
                    var ang = Math.random() * Math.PI * 2;
                    var speed = 0.4 + Math.random() * 0.5;
                    q.y = -h / 2;
                    q.vx = Math.cos(ang) * speed;
                    q.vy = Math.sin(ang) * speed * 0.7;
                    break;
                default:
                    q.x = (Math.random() - 0.5) * w;
                    q.y = -Math.random() * h * 0.3;
                    q.vx = (Math.random() - 0.5) * 0.25;
                    q.vy = -(0.4 + Math.random() * 0.5);
                }
                box.addChild(p);
                part.list.push(q);
            }
            for (var i = part.list.length - 1; i >= 0; i--) {
                var o = part.list[i];
                o.age++;
                if (cfg.motion === 'around') {
                    o.a += o.vx;
                    o.sprite.x = Math.cos(o.a) * o.r;
                    o.sprite.y = o.y + Math.sin(o.a) * o.r * 0.3;
                } else {
                    o.x += o.vx;
                    o.y += o.vy;
                    o.sprite.x = o.x;
                    o.sprite.y = o.y;
                }
                var k = o.age / o.life;
                o.sprite.opacity = Math.round(255 * Math.min(1, k * 5, (1 - k) * 3));
                if (o.age >= o.life) {
                    box.removeChild(o.sprite);
                    part.list.splice(i, 1);
                }
            }
        },
        end: function (sprite, part) {
            if (part.box.parent) part.box.parent.removeChild(part.box);
        }
    };

    //=========================================================================
    // Contorno do quadro atual do sprite (raios e chamas seguem o corpo):
    // a imagem do quadro e reduzida numa tela propria e a borda do que nao e
    // transparente vira uma lista de pontos com a direcao para fora. Fica
    // guardado por imagem + quadro.
    //=========================================================================
    var _outlines = {};
    var _outlineCount = 0;
    var _scratch = null;

    function buildOutline(bitmap, fr) {
        var source = bitmap._image || bitmap.__canvas;
        if (!source) return null;
        var step = Math.max(2, Math.round(Math.max(fr.width, fr.height) / 40));
        var gw = Math.max(2, Math.ceil(fr.width / step));
        var gh = Math.max(2, Math.ceil(fr.height / step));
        if (!_scratch) _scratch = document.createElement('canvas');
        _scratch.width = gw;
        _scratch.height = gh;
        var ctx = _scratch.getContext('2d');
        ctx.clearRect(0, 0, gw, gh);
        ctx.drawImage(source, fr.x, fr.y, fr.width, fr.height, 0, 0, gw, gh);
        var data = ctx.getImageData(0, 0, gw, gh).data;
        var sx = fr.width / gw;
        var sy = fr.height / gh;
        function solid(x, y) {
            return x >= 0 && y >= 0 && x < gw && y < gh && data[(y * gw + x) * 4 + 3] > 60;
        }
        var edges = [];
        var top = gh;
        var bottom = 0;
        for (var y = 0; y < gh; y++) {
            for (var x = 0; x < gw; x++) {
                if (!solid(x, y)) continue;
                top = Math.min(top, y);
                bottom = Math.max(bottom, y);
                var l = !solid(x - 1, y);
                var r = !solid(x + 1, y);
                var u = !solid(x, y - 1);
                var d = !solid(x, y + 1);
                if (l || r || u || d) edges.push({ x: (x + 0.5) * sx, y: (y + 0.5) * sy, nx: (r ? 1 : 0) - (l ? 1 : 0), ny: (d ? 1 : 0) - (u ? 1 : 0) });
            }
        }
        if (edges.length < 4) return null;
        return { edges: edges, w: fr.width, h: fr.height, top: top * sy, bottom: (bottom + 1) * sy };
    }

    function outlineOf(sprite) {
        var bitmap = sprite.bitmap;
        var fr = sprite._frame;
        if (!bitmap || !bitmap.isReady() || !fr || fr.width < 4 || fr.height < 4) return null;
        var key = (bitmap._url || '') + '|' + fr.x + ',' + fr.y + ',' + fr.width + ',' + fr.height;
        if (_outlines[key] !== undefined) return _outlines[key];
        if (_outlineCount > 400) {
            _outlines = {};
            _outlineCount = 0;
        }
        var result = null;
        try {
            result = buildOutline(bitmap, fr);
        } catch (e) {
            result = null;
        }
        _outlines[key] = result;
        _outlineCount++;
        return result;
    }

    // Sem contorno (imagem nao lida): borda de um retangulo do tamanho do
    // padrao.
    function boxOutline(sprite) {
        var w = Math.max(16, (typeof sprite.patternWidth === 'function' ? sprite.patternWidth() : 48) * 0.6);
        var h = Math.max(16, (typeof sprite.patternHeight === 'function' ? sprite.patternHeight() : 48) * 0.8);
        var key = w + 'x' + h;
        if (_outlines[key]) return _outlines[key];
        var edges = [];
        for (var i = 0; i <= 10; i++) {
            var k = i / 10;
            edges.push({ x: w * k, y: 0, nx: 0, ny: -1 });
            edges.push({ x: 0, y: h * k, nx: -1, ny: 0 });
            edges.push({ x: w, y: h * k, nx: 1, ny: 0 });
        }
        _outlines[key] = { edges: edges, w: w, h: h, top: 0, bottom: h, box: true };
        return _outlines[key];
    }

    // Ponto da borda -> coordenada no container que acompanha o sprite.
    function localPoint(sprite, o, e, out) {
        var ax = o.box ? 0.5 : sprite.anchor.x;
        var ay = o.box ? 1 : sprite.anchor.y;
        out.x = (e.x - o.w * ax) * sprite.scale.x;
        out.y = (e.y - o.h * ay) * sprite.scale.y;
        return out;
    }

    function followBox(sprite, box, shown) {
        if (!box.parent && sprite.parent) sprite.parent.addChild(box);
        box.x = sprite.x;
        box.y = sprite.y;
        box.visible = shown;
    }

    function rgbHex(c) {
        return (Math.round(c[0]) << 16) + (Math.round(c[1]) << 8) + Math.round(c[2]);
    }

    function mix(c, d, k) {
        return [0, 1, 2].map(function (i) { return Math.round(c[i] + (d[i] - c[i]) * k); });
    }

    function rand(a, b) {
        return a + Math.random() * (b - a);
    }

    function edgeAt(o, test) {
        var list = o.edges;
        for (var tries = 0; tries < 6; tries++) {
            var e = list[Math.floor(Math.random() * list.length)];
            if (!test || test(e)) return e;
        }
        return list[Math.floor(Math.random() * list.length)];
    }

    function spark(box, list, bitmap, x, y, vx, vy, life, max) {
        if (list.length >= max) return;
        var s = new Sprite(bitmap);
        s.anchor.x = s.anchor.y = 0.5;
        s.blendMode = 1;
        s.x = x;
        s.y = y;
        box.addChild(s);
        list.push({ sprite: s, x: x, y: y, vx: vx, vy: vy, age: 0, life: life });
    }

    // Fagulhas: andam, tremem um pouco (estalo) e somem.
    function updateSparks(box, list, gravity, jitter) {
        for (var i = list.length - 1; i >= 0; i--) {
            var p = list[i];
            p.age++;
            p.vy += gravity;
            p.x += p.vx + (jitter ? (Math.random() - 0.5) * jitter : 0);
            p.y += p.vy;
            p.sprite.x = p.x;
            p.sprite.y = p.y;
            var k = p.age / p.life;
            p.sprite.opacity = Math.round(255 * Math.min(1, (1 - k) * 2) * (Math.random() < 0.15 ? 0.4 : 1));
            if (p.age >= p.life) {
                box.removeChild(p.sprite);
                list.splice(i, 1);
            }
        }
    }

    //-------------------------------------------------------------------------
    // Eletricidade: raios em zigue-zague entre pontos do contorno (e alguns
    // saindo para fora), redesenhados a cada 2 quadros para estalar.
    //-------------------------------------------------------------------------
    function boltPath(a, b, rough, depth, out) {
        if (depth <= 0) {
            out.push(b);
            return;
        }
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var off = (Math.random() - 0.5) * len * rough;
        var m = { x: (a.x + b.x) / 2 - dy / len * off, y: (a.y + b.y) / 2 + dx / len * off };
        boltPath(a, m, rough, depth - 1, out);
        boltPath(m, b, rough, depth - 1, out);
    }

    function newBolt(sprite, o, cfg) {
        var reach = cfg.size / 100;
        var a = localPoint(sprite, o, edgeAt(o), {});
        var b;
        var body = Math.max(16, (o.bottom - o.top) * Math.abs(sprite.scale.y));
        if (Math.random() < 0.35) {
            // para fora do corpo
            var e = edgeAt(o, function (x) { return (x.nx || x.ny < 0) && x.ny <= 0; });
            var p = localPoint(sprite, o, e, {});
            var nx = e.nx || (Math.random() - 0.5);
            var ny = e.ny || (Math.random() - 0.5);
            var nl = Math.sqrt(nx * nx + ny * ny) || 1;
            var len = rand(0.15, 0.32) * body * reach;
            a = p;
            b = { x: p.x + nx / nl * len, y: p.y + ny / nl * len };
        } else {
            for (var tries = 0; tries < 8; tries++) {
                b = localPoint(sprite, o, edgeAt(o), {});
                var d = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
                if (d > body * 0.2 * reach && d < body * 0.75 * reach) break;
            }
        }
        return { a: a, b: b, age: 0, life: Math.floor(rand(6, 13)), branch: Math.random() < 0.55, pts: null };
    }

    function drawBolt(g, bolt, color, alpha, width) {
        var pts = bolt.pts;
        var layers = [[width * 5, color, 0.22], [width * 2.4, color, 0.62], [width, 0xffffff, 1]];
        layers.forEach(function (l) {
            g.lineStyle(l[0], l[1], l[2] * alpha);
            g.moveTo(bolt.a.x, bolt.a.y);
            for (var i = 0; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
            if (bolt.sub) {
                g.moveTo(bolt.sub[0].x, bolt.sub[0].y);
                for (var j = 1; j < bolt.sub.length; j++) g.lineTo(bolt.sub[j].x, bolt.sub[j].y);
            }
        });
    }

    PARTS.electric = {
        start: function (sprite, cfg) {
            var box = new Sprite();
            box.z = cfg.layer === 'behind' ? 2 : 8;
            var g = new PIXI.Graphics();
            g.blendMode = PIXI.BLEND_MODES.ADD;
            box.addChild(g);
            if (sprite.parent) sprite.parent.addChild(box);
            return { box: box, g: g, bolts: [], sparks: [], acc: Math.random(), flash: 0, blend: null };
        },
        update: function (sprite, part, cfg, shown, t) {
            followBox(sprite, part.box, shown);
            var o = outlineOf(sprite) || boxOutline(sprite);
            var hex = rgbHex(cfg.color);
            var dot = dotBitmap(mix(cfg.color, [255, 255, 255], 0.4), 1.5);
            if (shown) part.acc += cfg.rate / 60;
            while (part.acc >= 1) {
                part.acc--;
                // um estalo = 1 a 3 raios juntos
                var many = 1 + (Math.random() < 0.6 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0);
                for (var nb = 0; nb < many && part.bolts.length < 8; nb++) {
                    var bolt = newBolt(sprite, o, cfg);
                    part.bolts.push(bolt);
                    for (var s = 0; s < 2; s++) {
                        var ang = Math.random() * Math.PI * 2;
                        spark(part.box, part.sparks, dot, bolt.b.x, bolt.b.y, Math.cos(ang) * rand(0.6, 1.6), Math.sin(ang) * rand(0.6, 1.6) - 0.4, Math.floor(rand(6, 14)), MAX_SPARKS);
                    }
                }
                if (cfg.flash && Math.random() < 0.35) part.flash = 3;
            }
            var redraw = t % 2 === 0;
            for (var i = part.bolts.length - 1; i >= 0; i--) {
                var b = part.bolts[i];
                b.age++;
                if (b.age > b.life) {
                    part.bolts.splice(i, 1);
                    redraw = true;
                    continue;
                }
                if (!b.pts || redraw) {
                    b.pts = [];
                    boltPath(b.a, b.b, 0.45, 4, b.pts);
                    b.sub = null;
                    if (b.branch && b.pts.length > 6) {
                        var from = b.pts[Math.floor(rand(3, b.pts.length - 3))];
                        var to = { x: from.x + rand(-14, 14) * cfg.size / 100, y: from.y + rand(-14, 10) * cfg.size / 100 };
                        b.sub = [from];
                        boltPath(from, to, 0.5, 2, b.sub);
                    }
                    redraw = true;
                }
            }
            if (redraw) {
                var g = part.g;
                g.clear();
                part.bolts.forEach(function (bb) {
                    drawBolt(g, bb, hex, Math.min(1, (1 - bb.age / (bb.life + 1)) * 1.6) * (Math.random() < 0.2 ? 0.5 : 1), 1.6);
                });
            }
            updateSparks(part.box, part.sparks, 0.06, 0);
            // clarao na unidade (so mexe na cor de mistura se ninguem estiver usando)
            var cur = sprite.getBlendColor();
            var ours = part.blend && cur[0] === part.blend[0] && cur[1] === part.blend[1] && cur[2] === part.blend[2] && cur[3] === part.blend[3];
            var free = ours || (!cur[0] && !cur[1] && !cur[2] && !cur[3]);
            if (part.flash > 0 && shown && free) {
                part.blend = [cfg.color[0], cfg.color[1], cfg.color[2], Math.round(26 * part.flash)];
                sprite.setBlendColor(part.blend);
            } else if (ours) {
                sprite.setBlendColor([0, 0, 0, 0]);
                part.blend = null;
            }
            if (part.flash > 0) part.flash--;
        },
        end: function (sprite, part) {
            if (part.box.parent) part.box.parent.removeChild(part.box);
            var cur = sprite.getBlendColor();
            if (part.blend && cur[3] === part.blend[3] && cur[0] === part.blend[0]) sprite.setBlendColor([0, 0, 0, 0]);
        }
    };

    //-------------------------------------------------------------------------
    // Aura de chamas: labaredas nascendo na borda do corpo e subindo (atras,
    // e algumas na frente), fagulhas que estalam e um tremor na luz.
    //-------------------------------------------------------------------------
    var _flameBitmaps = {};

    function flameBitmap(color, kind) {
        var key = color.join(',') + ':' + kind;
        if (_flameBitmaps[key]) return _flameBitmaps[key];
        var w = 16;
        var h = 34;
        var bitmap = new Bitmap(w, h);
        var ctx = bitmap.context;
        var inner;
        var mid;
        var outer;
        if (kind === 'core') {
            inner = [255, 250, 225];
            mid = mix(color, [255, 230, 140], 0.55);
            outer = color;
        } else if (kind === 'tip') {
            inner = mix(color, [170, 30, 0], 0.45);
            mid = mix(color, [120, 10, 0], 0.6);
            outer = [70, 5, 0];
        } else {
            inner = mix(color, [255, 225, 120], 0.45);
            mid = color;
            outer = mix(color, [130, 15, 0], 0.55);
        }
        var grad = ctx.createRadialGradient(w / 2, h * 0.8, 0.5, w / 2, h * 0.72, h * 0.72);
        grad.addColorStop(0, 'rgba(' + inner.join(',') + ',1)');
        grad.addColorStop(0.35, 'rgba(' + mid.join(',') + ',0.9)');
        grad.addColorStop(0.75, 'rgba(' + outer.join(',') + ',0.45)');
        grad.addColorStop(1, 'rgba(' + outer.join(',') + ',0)');
        ctx.fillStyle = grad;
        // lingua de fogo: base redonda, ponta fina e torta para cima
        ctx.beginPath();
        ctx.moveTo(w * 0.56, 0);
        ctx.bezierCurveTo(w * 0.6, h * 0.28, w * 1.0, h * 0.5, w * 0.94, h * 0.76);
        ctx.bezierCurveTo(w * 0.88, h * 1.0, w * 0.12, h * 1.0, w * 0.06, h * 0.76);
        ctx.bezierCurveTo(0, h * 0.52, w * 0.42, h * 0.38, w * 0.56, 0);
        ctx.fill();
        if (bitmap._setDirty) bitmap._setDirty(); else if (bitmap._baseTexture) bitmap._baseTexture.update();
        _flameBitmaps[key] = bitmap;
        return bitmap;
    }

    function newFlame(sprite, part, cfg, o, front, burstAt) {
        if (part.flames.length >= MAX_FLAMES) return;
        // de preferencia na borda de cima e dos lados (fogo sobe)
        var e = burstAt || edgeAt(o, function (x) { return x.ny <= 0 && (front ? x.y > o.top + (o.bottom - o.top) * 0.35 : true); });
        var p = localPoint(sprite, o, e, {});
        var body = Math.max(24, (o.bottom - o.top) * Math.abs(sprite.scale.y));
        var k = cfg.size / 100;
        var core = Math.random() < 0.3;
        var scale = rand(0.7, 1.15) * k * Math.max(0.7, Math.min(1.8, body / 72)) * (front ? 0.75 : 1) * (core ? 0.6 : 1);
        var s = new Sprite(flameBitmap(cfg.color, core ? 'core' : 'body'));
        s.anchor.x = 0.5;
        s.anchor.y = 0.85;
        s.blendMode = core ? 1 : 0;
        s.opacity = 0;
        var box = front ? part.front : part.back;
        box.addChild(s);
        part.flames.push({
            sprite: s, box: box, age: 0, life: Math.floor(rand(16, 30)), scale: scale, core: core,
            x: p.x + (e.nx || 0) * 1.5 + rand(-1.5, 1.5), y: p.y + rand(-1, 2),
            vx: (e.nx || 0) * 0.1 + rand(-0.1, 0.1), vy: -rand(0.35, 0.8) * k, phase: Math.random() * 6.28, tip: core
        });
    }

    PARTS.flames = {
        start: function (sprite, cfg) {
            var back = new Sprite();
            back.z = 2;
            var front = new Sprite();
            front.z = 8;
            if (sprite.parent) {
                sprite.parent.addChild(back);
                sprite.parent.addChild(front);
            }
            return { back: back, front: front, flames: [], sparks: [], acc: Math.random(), sparkAcc: 0, flicker: 1 };
        },
        update: function (sprite, part, cfg, shown) {
            followBox(sprite, part.back, shown);
            followBox(sprite, part.front, shown);
            var o = outlineOf(sprite) || boxOutline(sprite);
            if (shown) {
                part.acc += cfg.rate / 60;
                part.sparkAcc += cfg.sparks / 60;
            }
            while (part.acc >= 1) {
                part.acc--;
                var front = cfg.layer === 'front' || (cfg.layer === 'both' && Math.random() < 0.28);
                newFlame(sprite, part, cfg, o, front);
            }
            // estalo: um punhado de labaredas e fagulhas no mesmo ponto
            if (shown && cfg.rate > 0 && Math.random() < cfg.rate / 900) {
                var at = edgeAt(o, function (x) { return x.ny <= 0; });
                for (var n = 0; n < 4; n++) newFlame(sprite, part, cfg, o, cfg.layer === 'front', at);
                part.sparkAcc += 3;
            }
            var dot = dotBitmap(mix(cfg.color, [255, 240, 180], 0.6), 1.2);
            while (part.sparkAcc >= 1) {
                part.sparkAcc--;
                var se = localPoint(sprite, o, edgeAt(o, function (x) { return x.ny <= 0; }), {});
                spark(cfg.layer === 'behind' ? part.back : part.front, part.sparks, dot, se.x, se.y, rand(-0.8, 0.8), -rand(1.0, 2.2), Math.floor(rand(16, 32)), MAX_SPARKS);
            }
            // luz tremendo
            part.flicker += (rand(0.8, 1) - part.flicker) * 0.35;
            part.back.alpha = part.front.alpha = part.flicker;
            for (var i = part.flames.length - 1; i >= 0; i--) {
                var f = part.flames[i];
                f.age++;
                var k = f.age / f.life;
                f.x += f.vx + Math.sin(f.phase + f.age * 0.3) * 0.3;
                f.y += f.vy;
                f.vy *= 0.985;
                if (!f.tip && k > 0.55) {
                    f.tip = true;
                    f.sprite.bitmap = flameBitmap(cfg.color, 'tip');
                }
                f.sprite.x = f.x;
                f.sprite.y = f.y;
                f.sprite.scale.x = f.scale * (1 - k * 0.55);
                f.sprite.scale.y = f.scale * (1 + k * 0.5) * (1 - k * 0.25);
                f.sprite.opacity = Math.round((f.core ? 255 : 225) * Math.min(1, k * 7, (1 - k) * 1.7));
                if (f.age >= f.life) {
                    f.box.removeChild(f.sprite);
                    part.flames.splice(i, 1);
                }
            }
            updateSparks(cfg.layer === 'behind' ? part.back : part.front, part.sparks, 0.02, 1.4);
        },
        end: function (sprite, part) {
            if (part.back.parent) part.back.parent.removeChild(part.back);
            if (part.front.parent) part.front.parent.removeChild(part.front);
        }
    };

    //=========================================================================
    // Laco por sprite
    //=========================================================================
    function endPart(sprite, v, group) {
        var part = v.parts[group];
        if (!part) return;
        if (PARTS[group].end) PARTS[group].end(sprite, part.data);
        delete v.parts[group];
    }

    function refresh(sprite, v) {
        var battler = battlerOf(sprite._character);
        var cfg = battler ? combined(battler) : null;
        var key = cfg ? cfg.key : '';
        if (key === v.key) return;
        v.key = key;
        GROUPS.forEach(function (group) {
            var next = cfg ? cfg[group] : undefined;
            var part = v.parts[group];
            var partKey = next === undefined ? '' : JSON.stringify(next);
            if (part && part.key === partKey) return;
            endPart(sprite, v, group);
            if (next === undefined) return;
            v.parts[group] = { key: partKey, cfg: next, data: PARTS[group].start ? PARTS[group].start(sprite, next) : {} };
        });
    }

    function updateVisual(sprite) {
        var v = sprite._dtsvState;
        if (!v) {
            v = sprite._dtsvState = { key: '', parts: {}, version: -1 };
            sprite._dtsvT = 0;
        }
        sprite._dtsvT++;
        if (sprite._dtsvT % REFRESH === 1 || v.version !== DTSV._version) {
            v.version = DTSV._version;
            refresh(sprite, v);
        }
        if (!v.key) return;
        var shown = isShown(sprite);
        var t = sprite._dtsvT;
        GROUPS.forEach(function (group) {
            var part = v.parts[group];
            if (part) PARTS[group].update(sprite, part.data, part.cfg, shown, t);
        });
    }

    var _Sprite_Character_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function () {
        // Durante um movimento, o NRP_DynamicMotionMap copia sprite.opacity
        // para o evento no updatePosition, antes do updateOther. Sem devolver
        // o valor real aqui, piscar/opacidade acumulam a cada quadro e o
        // evento fica invisivel de vez.
        if (this._dtsvRealOpacity !== undefined) {
            this.opacity = this._dtsvRealOpacity;
            this._dtsvRealOpacity = undefined;
        }
        _Sprite_Character_update.apply(this, arguments);
        var realOpacity = this.opacity;
        try {
            updateVisual(this);
            if (this.opacity !== realOpacity) this._dtsvRealOpacity = realOpacity;
        } catch (e) {
            // Um erro aqui nao pode parar o mapa (o SRPG trava o laco).
            if (!this._dtsvError) {
                this._dtsvError = true;
                DTSV.lastError = e && e.message ? e.message : String(e);
                console.error(e);
            }
        }
    };

    //=========================================================================
    // Animacao em loop: sem clarao de tela, som so se pedir, tamanho e
    // altura por cima da posicao do core.
    //=========================================================================
    var _Sprite_Animation_processTimingData = Sprite_Animation.prototype.processTimingData;
    Sprite_Animation.prototype.processTimingData = function (timing) {
        var loop = this._dtsvLoop;
        if (loop) {
            timing = {
                frame: timing.frame,
                flashScope: timing.flashScope === 2 ? 0 : timing.flashScope,
                flashColor: timing.flashColor,
                flashDuration: timing.flashDuration,
                se: loop.sound ? timing.se : null
            };
        }
        _Sprite_Animation_processTimingData.call(this, timing);
    };

    var _Sprite_Animation_updatePosition = Sprite_Animation.prototype.updatePosition;
    Sprite_Animation.prototype.updatePosition = function () {
        _Sprite_Animation_updatePosition.apply(this, arguments);
        if (this._dtsvLoop && this._dtsvLoop.y) this.y -= this._dtsvLoop.y;
    };

    //=========================================================================
    // API
    //=========================================================================
    DTSV.parse = parse;
    DTSV.outlineOf = outlineOf;
    DTSV.configOf = configOf;
    DTSV.combined = function (battler) {
        return battler ? combined(battler) : null;
    };
    // Refaz o visual de todas as unidades no proximo quadro.
    DTSV.refresh = function () {
        DTSV._version++;
    };
})();
