//=============================================================================
// DT_MV3D_Bridge.js
//=============================================================================
/*:
 * @plugindesc v0.2 (teste) Ponte MV3D + SRPG: quadrados, pulos e câmera giratória nos mapas 3D.
 * @author DigiTati
 *
 * @param Rotate Time
 * @text Tempo do giro (s)
 * @type number
 * @decimals 2
 * @desc Segundos que a câmera leva para girar 90 graus.
 * @default 0.35
 *
 * @param Decal Resolution
 * @text Resolução dos quadrados
 * @type number
 * @min 8
 * @max 64
 * @desc Pixels por casa na textura dos quadrados desenhados no chão 3D.
 * @default 32
 *
 * @param Facing
 * @text Direção na diagonal
 * @type select
 * @option lateral
 * @option frontal
 * @desc Qual linha da folha usar quando a direção cai na diagonal da câmera. Veja a ajuda.
 * @default lateral
 *
 * @help
 * Só age em mapas com o 3D do MV3D ligado. Mapas 2D não mudam.
 * Coloque abaixo do mv3d.
 *
 * Quadrados no chão
 *   O MV3D esconde o tilemap 2D. Os quadrados do SRPG (movimento, alcance,
 *   caminho, AoE) e o piso/aterrissagem do DT_JumpMarkers continuam sendo
 *   atualizados lá; este plugin copia o que eles mostram para uma textura e a
 *   aplica numa malha que segue a altura de cada casa do mapa 3D. Assim os
 *   quadrados ficam no chão (ou no alto da torre) e árvores e unidades na
 *   frente os cobrem.
 *
 * Marcadores de pulo
 *   O arco do pulo é refeito em 3D, da altura de saída até a de chegada. O
 *   selo e o rótulo ficam presos à casa na tela.
 *
 * Câmera
 *   A / D (teclado) ou L2 / R2 (controle) giram a câmera 90 graus, como no
 *   FFT. As setas continuam relativas à câmera.
 *
 * Direção dos sprites
 *   Com a câmera na diagonal, cada direção do mapa fica entre duas linhas da
 *   folha. "lateral": sul/norte do mapa viram perfil (esquerda/direita).
 *   "frontal": sul/norte continuam frente/costas, como no 2D.
 *
 * Poleiro
 *   <dt3d-perch: x,y,altura> na nota do mapa põe a unidade dessa casa mais
 *   alta só no 3D (ex.: em cima da copa de uma árvore).
 *
 * Regras do SRPG
 *   No modo SRPG, a passagem e o disparo de eventos do jogador usam a mesma
 *   lógica do mapa 2D (os plugins carregados antes do MV3D). O MV3D bloquearia
 *   degraus pela altura visual e trocaria o startMapEvent, que é o que
 *   seleciona a unidade sob o cursor.
 */
(function () {
    'use strict';
    if (!window.mv3d) return;

    var params = PluginManager.parameters('DT_MV3D_Bridge');
    var ROTATE_TIME = Number(params['Rotate Time'] || 0.35);
    var RES = Number(params['Decal Resolution'] || 32);
    var FACING = String(params['Facing'] || 'lateral').toLowerCase();
    var LIFT = 0.03;
    var ARC_PEAK = 1.0;
    var ARC_POINTS = 18;
    var RUNNER_SPEED = 0.014;

    function is3DMap() {
        return !mv3d.isDisabled() && !mv3d.mapDisabled;
    }

    function project(x, y, z) {
        return mv3d.getScreenPosition(new mv3d.Vector3(x, y, z));
    }

    // getWalkHeight é caro (~0,03 ms). O relevo não muda durante o mapa, então
    // a altura de cada casa é lida uma vez e guardada.
    var heightCache = { mapId: 0, data: null, width: 0 };

    function groundZ(x, y) {
        x = Math.round(x);
        y = Math.round(y);
        if (!$gameMap.isValid(x, y)) return 0;
        if (heightCache.mapId !== $gameMap.mapId() || !heightCache.data) {
            heightCache.mapId = $gameMap.mapId();
            heightCache.width = $gameMap.width();
            heightCache.data = new Array($gameMap.width() * $gameMap.height());
        }
        var i = y * heightCache.width + x;
        var z = heightCache.data[i];
        if (z === undefined) {
            z = mv3d.getWalkHeight(x, y);
            z = heightCache.data[i] = isFinite(z) ? z : 0;
        }
        return z;
    }

    function clearHeightCache() {
        heightCache.data = null;
        perchCache.mapId = -1;
    }

    //=========================================================================
    // Poleiros: <dt3d-perch: x,y,altura> na nota do mapa
    //=========================================================================

    // Casas onde a unidade fica em cima de algo que o MV3D desenha como
    // sprite (copa de árvore), sem bloco sólido. A altura soma ao chão da casa
    // só no 3D; a passagem e as regras do SRPG não mudam.
    var perchCache = { mapId: -1, data: {} };

    function perchAt(x, y) {
        if (perchCache.mapId !== $gameMap.mapId()) {
            perchCache.mapId = $gameMap.mapId();
            perchCache.data = {};
            var note = ($dataMap && $dataMap.note) || '';
            var re = /<dt3d-perch:\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*>/gi;
            var m;
            while ((m = re.exec(note))) {
                perchCache.data[m[1] + ',' + m[2]] = Number(m[3]);
            }
        }
        return perchCache.data[x + ',' + y] || 0;
    }

    var _getCollisionHeights = mv3d.getCollisionHeights;
    mv3d.getCollisionHeights = function (x, y, opts) {
        var cs = _getCollisionHeights.apply(this, arguments);
        var h = perchAt(Math.round(x), Math.round(y));
        if (h > 0) {
            var top = cs[cs.length - 1].z2;
            cs.push({ z1: top, z2: top + h, l: 3, isPerch: true });
        }
        return cs;
    };

    //=========================================================================
    // Regras do SRPG: altura do MV3D não bloqueia passagem
    //=========================================================================

    // O MV3D guarda em .oldMethod a cadeia de plugins anterior a ele. No modo
    // SRPG usamos essa cadeia: a passagem fica igual à do mapa 2D (o MV3D
    // também refaz checkPassage por altura, o que pularia regras de tile).
    function pre3D(method) {
        return method && method.oldMethod ? method.oldMethod : method;
    }

    var _isMapPassable = Game_CharacterBase.prototype.isMapPassable;
    var _isMapPassable2D = pre3D(_isMapPassable);
    Game_CharacterBase.prototype.isMapPassable = function () {
        if ($gameSystem.isSRPGMode() && !mv3d.isDisabled()) {
            return _isMapPassable2D.apply(this, arguments);
        }
        return _isMapPassable.apply(this, arguments);
    };

    // O MV3D troca Game_Player.startMapEvent inteiro (sem chamar o anterior).
    // No SRPG é ele que seleciona a unidade sob o cursor; usa a cadeia original.
    var _startMapEvent = Game_Player.prototype.startMapEvent;
    var _startMapEvent2D = pre3D(_startMapEvent);
    Game_Player.prototype.startMapEvent = function () {
        if ($gameSystem.isSRPGMode() && !mv3d.isDisabled()) {
            return _startMapEvent2D.apply(this, arguments);
        }
        return _startMapEvent.apply(this, arguments);
    };

    //=========================================================================
    // Câmera giratória
    //=========================================================================

    Input.keyMapper[65] = 'dtCamLeft';   // A
    Input.keyMapper[68] = 'dtCamRight';  // D
    Input.gamepadMapper[6] = 'dtCamLeft';  // L2
    Input.gamepadMapper[7] = 'dtCamRight'; // R2

    function canRotate() {
        return is3DMap() && mv3d.mapReady && !$gameMessage.isBusy() &&
            SceneManager._scene instanceof Scene_Map && !SceneManager.isSceneChanging();
    }

    function rotateCamera(step) {
        var target = Math.round(mv3d.blendCameraYaw.targetValue() / 90 * 2) / 2 * 90 + step;
        mv3d.blendCameraYaw.setValue(target, ROTATE_TIME);
    }

    var _sceneMapUpdate = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _sceneMapUpdate.apply(this, arguments);
        if (!canRotate()) return;
        if (Input.isTriggered('dtCamLeft')) rotateCamera(-90);
        else if (Input.isTriggered('dtCamRight')) rotateCamera(90);
    };

    //=========================================================================
    // Direção dos sprites na câmera diagonal
    //=========================================================================

    // Com a câmera a 45°, cada direção do mapa cai exatamente entre duas
    // linhas da folha (ex.: sul aparece para baixo-esquerda). O MV3D desempata
    // arredondando, e um ruído de 0,0001° no giro troca a escolha. Aqui o
    // desempate é fixo:
    //   lateral: sul/norte usam os perfis (esquerda/direita), leste/oeste usam
    //            frente/costas. Unidades que se olham no eixo norte-sul do mapa
    //            2D aparecem de perfil, uma de frente para a outra.
    //   frontal: sul/norte usam frente/costas, como no mapa 2D.
    var FACING_BIAS = FACING === 'frontal' ? 1 : -1;
    var _transformFacing = mv3d.transformFacing;
    mv3d.transformFacing = function (dir, yaw, dir8) {
        if (dir8 || !is3DMap()) return _transformFacing.apply(this, arguments);
        if (yaw === undefined) yaw = mv3d.blendCameraYaw.currentValue();
        var d = mv3d.dirToYaw(dir);
        if (isNaN(d)) return _transformFacing.apply(this, arguments);
        return mv3d.yawToDir(d - yaw + FACING_BIAS, false);
    };

    //=========================================================================
    // Unidades que reaparecem (troca de equipe no preparo)
    //=========================================================================

    // O MV3D apaga o modelo 3D de um evento apagado (erase) e nunca o recria.
    // O preparo de batalha apaga o espaço e chama appear() ao colocar outro
    // Digimon nele, então a unidade trocada ficava invisível.
    function ensureCharacter(event) {
        if (!is3DMap() || !event || event._erased || !mv3d.mapReady) return;
        var s = event.mv3d_sprite;
        if (!s || (s.isDisposed && s.isDisposed())) mv3d.createCharacterFor(event, 0);
    }

    var _eventAppear = Game_Event.prototype.appear;
    if (_eventAppear) {
        Game_Event.prototype.appear = function () {
            _eventAppear.apply(this, arguments);
            ensureCharacter(this);
        };
    }

    // Rede de segurança para qualquer outro caminho que traga o evento de
    // volta (reviver, plugins de invocação etc.).
    function reviveCharacters() {
        var events = $gameMap.events();
        for (var i = 0; i < events.length; i++) ensureCharacter(events[i]);
    }

    //=========================================================================
    // Malha dos quadrados (decalque que segue o relevo)
    //=========================================================================

    var decal = null;

    function disposeDecal() {
        if (!decal) return;
        decal.mesh.dispose();
        decal.material.dispose();
        decal.texture.dispose();
        decal = null;
    }

    function tileIsEmpty(x, y) {
        for (var z = 0; z < 4; z++) {
            if ($gameMap.tileId(x, y, z)) return false;
        }
        return true;
    }

    function buildDecal() {
        disposeDecal();
        var W = $gameMap.width();
        var H = $gameMap.height();
        var canvas = document.createElement('canvas');
        canvas.width = W * RES;
        canvas.height = H * RES;
        var scene = mv3d.scene;
        var texture = new BABYLON.DynamicTexture('dtSrpgDecal', canvas, scene, false,
            BABYLON.Texture.BILINEAR_SAMPLINGMODE);
        texture.hasAlpha = true;
        texture.wrapU = texture.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;

        var positions = [], uvs = [], indices = [];
        for (var y = 0; y < H; y++) {
            for (var x = 0; x < W; x++) {
                if (tileIsEmpty(x, y)) continue;
                var z = groundZ(x, y) + LIFT;
                var base = positions.length / 3;
                var corners = [[x - 0.5, y - 0.5], [x + 0.5, y - 0.5], [x + 0.5, y + 0.5], [x - 0.5, y + 0.5]];
                for (var i = 0; i < 4; i++) {
                    var v = new mv3d.Vector3(corners[i][0], corners[i][1], z);
                    positions.push(v.x, v.y, v.z);
                    uvs.push((corners[i][0] + 0.5) / W, 1 - (corners[i][1] + 0.5) / H);
                }
                indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
            }
        }
        var mesh = new BABYLON.Mesh('dtSrpgDecal', scene);
        var data = new BABYLON.VertexData();
        data.positions = positions;
        data.uvs = uvs;
        data.indices = indices;
        data.applyToMesh(mesh);
        mesh.isPickable = false;
        mesh.renderingGroupId = mv3d.enumRenderGroups.MAIN;
        mesh.alphaIndex = 1000;

        var material = new BABYLON.StandardMaterial('dtSrpgDecal', scene);
        // Sem luz: cor = textura (emissivo branco x textura difusa).
        material.diffuseTexture = texture;
        material.useAlphaFromDiffuseTexture = true;
        material.diffuseColor = new BABYLON.Color3(1, 1, 1);
        material.emissiveColor = new BABYLON.Color3(1, 1, 1);
        material.specularColor = new BABYLON.Color3(0, 0, 0);
        material.disableLighting = true;
        material.backFaceCulling = false;
        material.fogEnabled = false;
        material.disableDepthWrite = true;
        material.zOffset = -2;
        mesh.material = material;
        mesh.isVisible = false;

        decal = {
            mapId: $gameMap.mapId(), canvas: canvas, ctx: canvas.getContext('2d'),
            texture: texture, material: material, mesh: mesh, dirty: false
        };
    }

    function bitmapSource(bitmap) {
        if (!bitmap || !bitmap.isReady() || !bitmap.width) return null;
        return bitmap._canvas || bitmap._image || bitmap.canvas;
    }

    // Desenha um sprite que foi posicionado em pixels 2D do mapa.
    function drawSprite(ctx, s) {
        if (!s || !s.visible || s.opacity <= 0) return false;
        var src = bitmapSource(s.bitmap);
        if (!src) return false;
        var f = s._frame;
        if (!f || f.width <= 0 || f.height <= 0) return false;
        var tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();
        var cx = (s.x / tw + $gameMap.displayX()) * RES;
        var cy = (s.y / th + $gameMap.displayY()) * RES;
        var kx = RES / tw * s.scale.x, ky = RES / th * s.scale.y;
        var cos = Math.cos(s.rotation), sin = Math.sin(s.rotation);
        ctx.setTransform(kx * cos, kx * sin, -ky * sin, ky * cos, cx, cy);
        ctx.globalAlpha = Math.max(0, Math.min(1, s.opacity / 255 * (s.alpha == null ? 1 : s.alpha)));
        ctx.globalCompositeOperation = s.blendMode === Graphics.BLEND_ADD ? 'lighter' : 'source-over';
        ctx.drawImage(src, f.x, f.y, f.width, f.height,
            -s.anchor.x * f.width, -s.anchor.y * f.height, f.width, f.height);
        return true;
    }

    function decalSprites(spriteset) {
        var list = [];
        if (spriteset._srpgMoveTile) list = list.concat(spriteset._srpgMoveTile);
        if (spriteset._srpgPath) list = list.concat(spriteset._srpgPath);
        if (spriteset._srpgAoE) list.push(spriteset._srpgAoE);
        var jump = spriteset._dtJumpLayer;
        if (jump && jump._dtSlots) {
            jump._dtSlots.forEach(function (slot) {
                if (slot.marker) list.push(slot.floor, slot.landing);
            });
        }
        return list;
    }

    function updateDecal(spriteset) {
        if (!decal || decal.mapId !== $gameMap.mapId()) buildDecal();
        var ctx = decal.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, decal.canvas.width, decal.canvas.height);
        var drawn = false;
        decalSprites(spriteset).forEach(function (s) {
            if (drawSprite(ctx, s)) drawn = true;
        });
        if (drawn || decal.dirty) {
            decal.texture.update(true);
        }
        decal.dirty = drawn;
        decal.mesh.isVisible = drawn;
    }

    //=========================================================================
    // Marcadores de pulo: arco 3D, selo e rótulo presos à casa
    //=========================================================================

    function jumpColor(status) {
        var ui = window.DTUI || {};
        var hex = status === 'far' ? '#c8d6e5' : status === 'blocked' ? '#ff3d5e' : (ui.GOLD || '#ffc440');
        return parseInt(String(hex).replace('#', ''), 16) || 0xffc440;
    }

    function arcPoint(m, t) {
        var h1 = groundZ(m.x, m.y), h2 = groundZ(m.landX, m.landY);
        var peak = Math.max(h1, h2) + ARC_PEAK;
        // Parábola que passa por h1 (t=0), peak (meio) e h2 (t=1).
        var z = (1 - t) * (1 - t) * h1 + 2 * (1 - t) * t * (2 * peak - (h1 + h2) / 2) + t * t * h2;
        return project(m.x + (m.landX - m.x) * t, m.y + (m.landY - m.y) * t, z + 0.1);
    }

    function updateJumpLayer(spriteset) {
        var jump = spriteset._dtJumpLayer;
        if (!jump || !jump._dtSlots) return;
        var gfx = spriteset._dtArcGfx;
        if (!gfx) {
            gfx = spriteset._dtArcGfx = new PIXI.Graphics();
            spriteset._baseSprite.addChild(gfx);
        }
        gfx.clear();
        var tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();
        jump._dtSlots.forEach(function (slot) {
            var m = slot.marker;
            // Piso e aterrissagem viram decalque; aqui somem da tela 2D.
            slot.floor.visible = false;
            slot.landing.visible = false;
            if (!m) return;
            var p = project(m.x, m.y, groundZ(m.x, m.y));
            var cx2d = ($gameMap.adjustX(m.x) + 0.5) * tw;
            var cy2d = ($gameMap.adjustY(m.y) + 0.5) * th;
            if (slot.badge.visible) {
                slot.badge.x = p.x + (slot.badge.x - cx2d);
                slot.badge.y = p.y + (slot.badge.y - cy2d);
            }
            var showArc = slot.arc.visible;
            slot.arc.visible = false;
            if (!showArc) {
                slot.runner.visible = false;
                return;
            }
            var color = jumpColor(m.status);
            var alpha = slot.arc.opacity / 255;
            gfx.lineStyle(5, 0x081022, 0.55 * alpha);
            drawArc(gfx, m);
            gfx.lineStyle(3, color, alpha);
            drawArc(gfx, m);
            var t = (Graphics.frameCount * RUNNER_SPEED + m.id * 0.17) % 1;
            var r = arcPoint(m, t);
            slot.runner.x = r.x;
            slot.runner.y = r.y;
        });
        var label = jump._dtLabel;
        if (label && label.visible) {
            var lp = project($gamePlayer.x, $gamePlayer.y, groundZ($gamePlayer.x, $gamePlayer.y));
            var half = label.bitmap ? label.bitmap.width / 2 + 4 : 0;
            label.x = Math.max(half, Math.min(Graphics.boxWidth - half, lp.x));
            label.y = Math.max(label.height + 2, lp.y - th * 1.6);
        }
    }

    function drawArc(gfx, m) {
        for (var i = 0; i <= ARC_POINTS; i++) {
            var q = arcPoint(m, 0.08 + 0.84 * i / ARC_POINTS);
            if (i === 0) gfx.moveTo(q.x, q.y);
            else gfx.lineTo(q.x, q.y);
        }
    }

    //=========================================================================
    // Efeitos: animações, dano, pós-imagens, visuais de estado...
    //=========================================================================
    // Muitos plugins põem efeitos no tilemap (this.parent de Sprite_Character).
    // O MV3D esconde o tilemap, então eles somem. Como o tilemap fica na origem
    // da tela e esses sprites usam coordenadas de tela (o MV3D projeta
    // screenX/screenY dos personagens), basta repassá-los para uma camada
    // sobre a imagem 3D.

    function isDecalSprite(spriteset, s) {
        if (!spriteset._dtDecalSet) {
            var set = spriteset._dtDecalSet = new Set();
            decalSprites(spriteset).forEach(function (d) { set.add(d); });
            (spriteset._footSteps || []).forEach(function (d) { set.add(d); });
        }
        return spriteset._dtDecalSet.has(s);
    }

    // Sombra do DT_BattleFX (tela escura com as unidades em foco por cima): no
    // 3D ela cobriria as próprias unidades em foco, então fica de fora.
    function isBattleFxShade(s) {
        return s.z === 6 && s.scale && s.scale.x > 50 && s.bitmap && s.bitmap.width === 8;
    }

    function shouldRelay(spriteset, s) {
        if (!(s instanceof Sprite) || s instanceof Sprite_Character) return false;
        if (s.mv3d_animation) return false;
        // Sombra do dirigível e destino do toque: o MV3D já cuida deles.
        if (s === spriteset._shadowSprite || s === spriteset._destinationSprite) return false;
        if (isDecalSprite(spriteset, s)) return false;
        if (spriteset._dtJumpLayer && spriteset._dtJumpLayer._dtSlots &&
            spriteset._dtJumpLayer._dtSlots.some(function (slot) { return slot.floor === s || slot.landing === s; })) {
            return false;
        }
        if (isBattleFxShade(s)) return false;
        return true;
    }

    // Barras de HP, ícones de estado/atributo etc. são filhos do próprio
    // Sprite_Character, escondido no tilemap. Esta camada desenha só esses
    // filhos (não o corpo 2D da unidade), na posição projetada pelo MV3D. Os
    // filhos continuam no lugar original, então o código que os cria e remove
    // não muda.
    function UnitChildrenLayer(tilemap) {
        PIXI.Container.call(this);
        this._dtTilemap = tilemap;
    }
    UnitChildrenLayer.prototype = Object.create(PIXI.Container.prototype);
    UnitChildrenLayer.prototype.constructor = UnitChildrenLayer;

    UnitChildrenLayer.prototype.dtUnitSprites = function () {
        return this._dtTilemap.children.filter(function (s) {
            return s instanceof Sprite_Character && s.visible && s.children.length > 0 && s._character;
        }).sort(function (a, b) { return a.y - b.y; });
    };

    function isBodyPart(cs, child) {
        return child === cs._upperBody || child === cs._lowerBody;
    }

    UnitChildrenLayer.prototype.dtRender = function (renderer, method) {
        if (!this.visible) return;
        this.dtUnitSprites().forEach(function (cs) {
            cs.updateTransform();
            for (var i = 0; i < cs.children.length; i++) {
                var child = cs.children[i];
                if (!child.visible || isBodyPart(cs, child)) continue;
                child[method](renderer);
            }
        });
    };
    UnitChildrenLayer.prototype.renderWebGL = function (renderer) {
        this.dtRender(renderer, 'renderWebGL');
    };
    UnitChildrenLayer.prototype.renderCanvas = function (renderer) {
        this.dtRender(renderer, 'renderCanvas');
    };

    function setupFxLayer(spriteset) {
        spriteset._baseSprite.addChild(new UnitChildrenLayer(spriteset._tilemap));
        var layer = new Sprite();
        spriteset._baseSprite.addChild(layer);
        spriteset._dtFxLayer = layer;
        // Quem remove pelo tilemap (this.parent.removeChild) precisa achar o
        // sprite na camada nova.
        var tilemap = spriteset._tilemap;
        var removeChild = tilemap.removeChild;
        tilemap.removeChild = function (child) {
            if (arguments.length === 1 && child && child.parent === layer) {
                return layer.removeChild(child);
            }
            return removeChild.apply(this, arguments);
        };
    }

    function relayEffects(spriteset) {
        var tilemap = spriteset._tilemap;
        var layer = spriteset._dtFxLayer;
        if (!tilemap || !layer) return;
        var moved = false;
        var children = tilemap.children.slice();
        for (var i = 0; i < children.length; i++) {
            var s = children[i];
            if (s._dtRelayChecked && !s._dtRelay) continue;
            s._dtRelayChecked = true;
            s._dtRelay = shouldRelay(spriteset, s);
            if (!s._dtRelay) continue;
            layer.addChild(s);
            moved = true;
        }
        if (moved) {
            layer.children.sort(function (a, b) {
                return (a.z || 0) - (b.z || 0) || (a.y - b.y);
            });
        }
    }

    //=========================================================================
    // Spriteset_Map
    //=========================================================================

    var _createTilemap = Spriteset_Map.prototype.createTilemap;
    Spriteset_Map.prototype.createTilemap = function () {
        _createTilemap.apply(this, arguments);
        disposeDecal();
        clearHeightCache();
        if (!mv3d.mapDisabled) setupFxLayer(this);
    };

    var _update = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function () {
        _update.apply(this, arguments);
        if (!is3DMap() || !mv3d.mapReady) {
            if (decal) decal.mesh.isVisible = false;
            return;
        }
        if (Graphics.frameCount % 15 === 0) reviveCharacters();
        updateJumpLayer(this);
        updateDecal(this);
        relayEffects(this);
    };

    var _terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        _terminate.apply(this, arguments);
        disposeDecal();
    };
})();
