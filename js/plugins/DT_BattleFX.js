//=============================================================================
// DT_BattleFX.js
//=============================================================================
/*:
 * @plugindesc v1.0 Efeitos visuais e de movimento para as sequencias de
 * animacao das habilidades no mapa (passos do NRP_DynamicMotion).
 * @author Walter
 *
 * @help
 * ============================================================================
 * Como usar
 * ============================================================================
 *
 * Os efeitos sao chamados pelo "script" de um passo de movimento da
 * sequencia da habilidade (o Criador de Habilidades e Itens, aba Animacao,
 * monta esses passos com campos e mostra a previa):
 *
 *   <D-Motion>
 *   script = DTFX.flash(b, [255, 255, 255, 170], 12)
 *   </D-Motion>
 *
 * O script roda quando o passo comeca. Nele valem as variaveis do NRP:
 *   a          = quem usa
 *   b          = o alvo (o primeiro, se forem varios)
 *   bm.targets = todos os alvos
 *
 * "Quem" aceita a, b, bm.targets, uma lista ([a, b]), um evento ou um
 * battler. Tempos em quadros (60 = 1 segundo).
 *
 * ============================================================================
 * Visual
 * ============================================================================
 *
 * DTFX.flash(quem, [r, g, b, forca], quadros)
 *   Clarao colorido na unidade, que some aos poucos. quem = 'screen' faz o
 *   clarao na tela inteira.
 *
 * DTFX.tint(quem, [r, g, b, cinza], quadros)
 *   Tinge a unidade (-255 a 255 por cor): sobe, segura e volta.
 *
 * DTFX.darken(manter, opacidade, entrada, segura, saida, [r, g, b])
 *   Escurece o mapa em volta. As unidades em "manter" (ex.: [a].concat
 *   (bm.targets)) ficam por cima do escuro. Animacoes e numeros de dano
 *   tambem ficam por cima.
 *
 * DTFX.shockwave(onde, amplitude, quadros, comprimento)
 *   Onda de choque na tela, saindo do centro da unidade.
 *
 * DTFX.glow(quem, [r, g, b], forca, quadros)
 *   Contorno brilhante na unidade.
 *
 * DTFX.glitch(forca, quadros)
 *   Tela "falhando" (fatias deslocadas e cores separadas).
 *
 * Onda de choque, brilho e glitch usam os filtros do FilterController e
 * respeitam a opcao do jogador que desliga os filtros.
 *
 * ============================================================================
 * Movimento
 * ============================================================================
 *
 * DTFX.trail(quem, quadros, intervalo, opacidade, [r, g, b, a])
 *   Rastro: copias da unidade que ficam para tras e somem. Junto com um
 *   passo "near"/"back" rapido vira um avanco com rastro.
 *
 * DTFX.knockback(quem, deQuem, distancia, ida, segura, volta)
 *   Empurrao (so visual): a unidade e jogada para longe de "deQuem" e volta
 *   para a casa dela. Nao muda a posicao no mapa.
 *
 * Teleporte: o Criador monta com os modelos do NRP (sumir, ir ate o alvo
 * num quadro, aparecer) + DTFX.flash.
 *
 * DTFX.clear()
 *   Tira todos os efeitos na hora.
 *
 * ============================================================================
 * Observacoes
 * ============================================================================
 *
 * - Tudo e visual: nada muda dano, posicao, estados ou o save.
 * - Os efeitos acabam sozinhos e somem ao trocar de cena.
 * - So no mapa (batalha SRPG de mapa).
 */

(function () {
    'use strict';

    var DTFX = window.DTFX = window.DTFX || {};
    DTFX.version = 1.0;

    var _effects = [];

    //=========================================================================
    // Unidades
    //=========================================================================
    function currentSpriteset() {
        var scene = SceneManager._scene;
        return scene && scene._spriteset instanceof Spriteset_Map ? scene._spriteset : null;
    }

    function spriteOf(item) {
        if (!item) return null;
        if (item instanceof Sprite_Character) return item;
        var character = item;
        if (item instanceof Game_Battler) character = typeof item.event === 'function' ? item.event() : null;
        if (!(character instanceof Game_CharacterBase)) return null;
        var spriteset = currentSpriteset();
        var list = spriteset && spriteset._characterSprites ? spriteset._characterSprites : [];
        for (var i = 0; i < list.length; i++) {
            if (list[i]._character === character) return list[i];
        }
        return null;
    }

    function spritesOf(who) {
        var out = [];
        (function collect(item) {
            if (Array.isArray(item)) {
                item.forEach(collect);
                return;
            }
            var sprite = spriteOf(item);
            if (sprite && out.indexOf(sprite) < 0) out.push(sprite);
        })(who);
        return out;
    }

    // Centro da unidade na tela (com zoom e rolagem).
    function centerOf(sprite) {
        var height = typeof sprite.patternHeight === 'function' ? sprite.patternHeight() : sprite.height;
        var point = sprite.toGlobal(new PIXI.Point(0, -height / 2));
        return { x: point.x, y: point.y };
    }

    //=========================================================================
    // Valores
    //=========================================================================
    function num(value, fallback) {
        var n = Number(value);
        return isFinite(n) ? n : fallback;
    }

    function list(value, fallback) {
        if (!Array.isArray(value)) return fallback.slice();
        return fallback.map(function (def, i) { return num(value[i], def); });
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // Sobe em "inn", segura, desce em "out" (0..1).
    function envelope(t, inn, hold, out) {
        if (t < inn) return inn > 0 ? t / inn : 1;
        if (t < inn + hold) return 1;
        return out > 0 ? clamp(1 - (t - inn - hold) / out, 0, 1) : 0;
    }

    function filtersAllowed() {
        if (!PIXI.filters) return false;
        if (typeof Filter_Controller !== 'undefined' && Filter_Controller.enabledAll === false) return false;
        return true;
    }

    function addFilter(target, filter) {
        var arr = target.filters || [];
        arr.push(filter);
        target.filters = arr;
    }

    function removeFilter(target, filter) {
        var arr = target.filters || [];
        var at = arr.indexOf(filter);
        if (at >= 0) arr.splice(at, 1);
        target.filters = arr.length ? arr : null;
    }

    //=========================================================================
    // Laco dos efeitos (roda depois das unidades, a cada quadro do mapa)
    //=========================================================================
    function start(effect) {
        effect.spriteset = currentSpriteset();
        if (!effect.spriteset) return null;
        effect.t = 0;
        _effects.push(effect);
        return effect;
    }

    function finish(effect) {
        try {
            if (effect.end) effect.end();
        } catch (e) {
            console.error(e);
        }
    }

    function tick(spriteset) {
        for (var i = _effects.length - 1; i >= 0; i--) {
            var effect = _effects[i];
            if (effect.spriteset !== spriteset) {
                if (effect.spriteset !== currentSpriteset()) {
                    finish(effect);
                    _effects.splice(i, 1);
                }
                continue;
            }
            effect.t++;
            var alive = false;
            try {
                alive = effect.update(effect.t) !== false;
            } catch (e) {
                console.error(e);
            }
            if (!alive) {
                finish(effect);
                _effects.splice(i, 1);
            }
        }
    }

    var _Spriteset_Map_update = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function () {
        _Spriteset_Map_update.apply(this, arguments);
        tick(this);
    };

    // Deslocamento (empurrao) e camada (escurecer) por cima da posicao
    // normal, que o MV e o NRP recalculam do zero a cada quadro.
    var _Sprite_Character_updatePosition = Sprite_Character.prototype.updatePosition;
    Sprite_Character.prototype.updatePosition = function () {
        _Sprite_Character_updatePosition.apply(this, arguments);
        if (this._dtfxDx || this._dtfxDy) {
            this.x += this._dtfxDx || 0;
            this.y += this._dtfxDy || 0;
        }
        if (this._dtfxZ !== undefined) this.z = this._dtfxZ;
    };

    //=========================================================================
    // Visual
    //=========================================================================
    DTFX.flash = function (who, color, frames) {
        color = list(color, [255, 255, 255, 170]);
        frames = Math.max(1, num(frames, 12));
        if (who === 'screen') {
            $gameScreen.startFlash(color, frames);
            return;
        }
        spritesOf(who).forEach(function (sprite) {
            start({
                update: function (t) {
                    var k = clamp(1 - t / frames, 0, 1);
                    sprite.setBlendColor([color[0], color[1], color[2], Math.round(color[3] * k)]);
                    return t < frames;
                },
                end: function () {
                    sprite.setBlendColor([0, 0, 0, 0]);
                }
            });
        });
    };

    DTFX.tint = function (who, tone, frames) {
        tone = list(tone, [255, 0, 0, 0]);
        frames = Math.max(1, num(frames, 30));
        var edge = Math.max(1, Math.round(frames * 0.3));
        spritesOf(who).forEach(function (sprite) {
            start({
                update: function (t) {
                    var k = envelope(t, edge, frames - edge * 2, edge);
                    sprite.setColorTone(tone.map(function (v) { return Math.round(v * k); }));
                    return t < frames;
                },
                end: function () {
                    sprite.setColorTone([0, 0, 0, 0]);
                }
            });
        });
    };

    DTFX.darken = function (keep, opacity, fadeIn, hold, fadeOut, color) {
        var spriteset = currentSpriteset();
        var tilemap = spriteset && spriteset._tilemap;
        if (!tilemap) return;
        opacity = clamp(num(opacity, 160), 0, 255);
        fadeIn = Math.max(0, num(fadeIn, 10));
        hold = Math.max(0, num(hold, 40));
        fadeOut = Math.max(0, num(fadeOut, 12));
        color = list(color, [0, 0, 0]);
        var bitmap = new Bitmap(8, 8);
        bitmap.fillAll('rgb(' + color.map(function (v) { return clamp(Math.round(v), 0, 255); }).join(',') + ')');
        var shade = new Sprite(bitmap);
        // cobre a tela mesmo com zoom para fora
        shade.x = -Graphics.width;
        shade.y = -Graphics.height;
        shade.scale.x = Graphics.width * 3 / 8;
        shade.scale.y = Graphics.height * 3 / 8;
        shade.z = 6;
        shade.opacity = 0;
        tilemap.addChild(shade);
        var kept = spritesOf(keep);
        kept.forEach(function (sprite) { sprite._dtfxZ = 7; });
        var total = fadeIn + hold + fadeOut;
        start({
            update: function (t) {
                shade.opacity = Math.round(opacity * envelope(t, fadeIn, hold, fadeOut));
                return t < total;
            },
            end: function () {
                if (shade.parent) shade.parent.removeChild(shade);
                kept.forEach(function (sprite) { sprite._dtfxZ = undefined; });
            }
        });
    };

    DTFX.shockwave = function (where, amplitude, frames, wavelength) {
        var spriteset = currentSpriteset();
        if (!spriteset || !filtersAllowed() || !PIXI.filters.ShockwaveFilter) return;
        amplitude = num(amplitude, 30);
        frames = Math.max(1, num(frames, 40));
        wavelength = num(wavelength, 160);
        var sprite = spritesOf(where)[0];
        var c = sprite ? centerOf(sprite) : { x: Graphics.width / 2, y: Graphics.height / 2 };
        var filter = new PIXI.filters.ShockwaveFilter([c.x, c.y], { amplitude: amplitude, wavelength: wavelength, speed: 500, brightness: 1, radius: -1 }, 0);
        addFilter(spriteset, filter);
        start({
            update: function (t) {
                filter.time = t / 60;
                filter.amplitude = amplitude * clamp(1 - t / frames, 0, 1);
                return t < frames;
            },
            end: function () {
                removeFilter(spriteset, filter);
            }
        });
    };

    DTFX.glow = function (who, color, strength, frames) {
        if (!filtersAllowed() || !PIXI.filters.GlowFilter) return;
        color = list(color, [255, 255, 160]);
        strength = num(strength, 4);
        frames = Math.max(1, num(frames, 30));
        var hex = (clamp(color[0], 0, 255) << 16) + (clamp(color[1], 0, 255) << 8) + clamp(color[2], 0, 255);
        var edge = Math.max(1, Math.round(frames * 0.25));
        spritesOf(who).forEach(function (sprite) {
            var filter = new PIXI.filters.GlowFilter(10, 0, 0, hex, 0.25);
            addFilter(sprite, filter);
            start({
                update: function (t) {
                    filter.outerStrength = strength * envelope(t, edge, frames - edge * 2, edge);
                    return t < frames;
                },
                end: function () {
                    removeFilter(sprite, filter);
                }
            });
        });
    };

    DTFX.glitch = function (strength, frames) {
        var spriteset = currentSpriteset();
        if (!spriteset || !filtersAllowed() || !PIXI.filters.GlitchFilter) return;
        strength = num(strength, 30);
        frames = Math.max(1, num(frames, 20));
        var filter = new PIXI.filters.GlitchFilter({ slices: 8, offset: strength, seed: Math.random() });
        addFilter(spriteset, filter);
        start({
            update: function (t) {
                var k = clamp(1 - t / frames, 0, 1);
                if (t % 3 === 1) {
                    filter.seed = Math.random();
                    filter.offset = strength * k;
                    var split = strength / 4 * k;
                    filter.red = [split, 0];
                    filter.blue = [-split, 0];
                    if (typeof filter.shuffle === 'function') filter.shuffle();
                    if (typeof filter.redraw === 'function') filter.redraw();
                }
                return t < frames;
            },
            end: function () {
                removeFilter(spriteset, filter);
            }
        });
    };

    //=========================================================================
    // Movimento
    //=========================================================================
    DTFX.trail = function (who, frames, interval, opacity, color) {
        frames = Math.max(1, num(frames, 20));
        interval = Math.max(1, num(interval, 2));
        opacity = clamp(num(opacity, 150), 0, 255);
        color = list(color, [79, 216, 255, 120]);
        var fade = 14;
        spritesOf(who).forEach(function (sprite) {
            var ghosts = [];
            start({
                update: function (t) {
                    var parent = sprite.parent;
                    if (t <= frames && t % interval === 0 && parent && sprite.bitmap && sprite._frame) {
                        var f = sprite._frame;
                        var ghost = new Sprite(sprite.bitmap);
                        ghost.setFrame(f.x, f.y, f.width, f.height);
                        ghost.anchor.x = sprite.anchor.x;
                        ghost.anchor.y = sprite.anchor.y;
                        ghost.scale.x = sprite.scale.x;
                        ghost.scale.y = sprite.scale.y;
                        ghost.rotation = sprite.rotation;
                        ghost.x = sprite.x;
                        ghost.y = sprite.y - 0.5;
                        ghost.z = sprite.z;
                        ghost.opacity = opacity;
                        ghost.setBlendColor(color);
                        ghost._dtfxAge = 0;
                        parent.addChild(ghost);
                        ghosts.push(ghost);
                    }
                    for (var i = ghosts.length - 1; i >= 0; i--) {
                        var g = ghosts[i];
                        g._dtfxAge++;
                        g.opacity = Math.round(opacity * clamp(1 - g._dtfxAge / fade, 0, 1));
                        if (g._dtfxAge >= fade) {
                            if (g.parent) g.parent.removeChild(g);
                            ghosts.splice(i, 1);
                        }
                    }
                    return t <= frames || ghosts.length > 0;
                },
                end: function () {
                    ghosts.forEach(function (g) { if (g.parent) g.parent.removeChild(g); });
                }
            });
        });
    };

    DTFX.knockback = function (who, from, distance, out, hold, back) {
        distance = num(distance, 24);
        out = Math.max(1, num(out, 6));
        hold = Math.max(0, num(hold, 6));
        back = Math.max(1, num(back, 10));
        var source = spritesOf(from)[0];
        spritesOf(who).forEach(function (sprite) {
            var dx = 0;
            var dy = 0;
            if (source && source !== sprite) {
                dx = sprite.x - source.x;
                dy = sprite.y - source.y;
            }
            var len = Math.sqrt(dx * dx + dy * dy);
            if (len < 1) {
                // mesma casa: empurra para tras de quem olha
                var d = sprite._character ? sprite._character.direction() : 2;
                dx = d === 4 ? 1 : d === 6 ? -1 : 0;
                dy = d === 8 ? 1 : d === 2 ? -1 : 0;
                len = 1;
            }
            dx /= len;
            dy /= len;
            start({
                update: function (t) {
                    var k;
                    if (t <= out) {
                        k = 1 - Math.pow(1 - t / out, 2);
                    } else if (t <= out + hold) {
                        k = 1;
                    } else {
                        var p = (t - out - hold) / back;
                        k = 1 - p * p * (3 - 2 * p);
                    }
                    sprite._dtfxDx = dx * distance * k;
                    sprite._dtfxDy = dy * distance * k;
                    return t < out + hold + back;
                },
                end: function () {
                    sprite._dtfxDx = 0;
                    sprite._dtfxDy = 0;
                }
            });
        });
    };

    DTFX.clear = function () {
        _effects.splice(0).forEach(finish);
    };

    DTFX.active = function () {
        return _effects.length;
    };
})();
