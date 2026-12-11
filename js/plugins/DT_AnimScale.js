//=============================================================================
// DT_AnimScale.js
//=============================================================================
/*:
 * @plugindesc v1.0 Tamanho das animações do banco no mapa, por animação (ajustado no Criador de Habilidades).
 * @author Digimon Tactics
 *
 * @help
 * As animações do banco foram feitas para a batalha de frente e ficam
 * grandes demais no mapa SRPG. Este plugin multiplica o tamanho de cada
 * animação no mapa por um fator próprio dela.
 *
 * Os fatores ficam em data/DT_AnimScale.json ({"ID da animação": fator}),
 * gravado pelo Criador de Habilidades e Itens (aba Animação, "Tamanho no
 * mapa"). Animação sem fator fica como no banco. Sem o arquivo, nada muda.
 *
 * Vale para tudo que toca a animação no mapa: habilidades, itens, passos
 * <D-Animation> do NRP e "Mostrar animação" dos eventos. Fora do mapa
 * (card game e outras telas) a animação fica como no banco.
 *
 * As células encolhem em volta do ponto da animação (cabeça, centro ou pés
 * do alvo; meio da tela nas animações de tela). Tempo, sons e clarões não
 * mudam.
 *
 * Carregar depois do NRP_DynamicAnimation.
 *
 * Script:
 *   DTAnimScale.scaleOf(id)   fator da animação (1 = como no banco)
 *   DTAnimScale.setAll(obj)   troca a tabela inteira (prévia do Criador)
 */

(function () {
    'use strict';

    var FILE = 'DT_AnimScale.json';
    var table = null;

    var DTAnimScale = window.DTAnimScale = {
        file: FILE,

        scaleOf: function (id) {
            var value = table ? Number(table[id]) : 0;
            return value > 0 ? value : 1;
        },

        setAll: function (obj) {
            table = obj && typeof obj === 'object' ? obj : {};
        },

        isLoaded: function () {
            return table !== null;
        }
    };

    //-------------------------------------------------------------------------
    // data/DT_AnimScale.json (sem o arquivo = tabela vazia, sem erro)
    //-------------------------------------------------------------------------
    function load() {
        table = null;
        var xhr = new XMLHttpRequest();
        try {
            xhr.open('GET', 'data/' + FILE);
            xhr.overrideMimeType('application/json');
            xhr.onload = function () {
                var data = {};
                if (xhr.status < 400 && xhr.responseText) {
                    try {
                        data = JSON.parse(xhr.responseText);
                    } catch (e) {
                        console.warn('DT_AnimScale: ' + FILE + ' ilegível (' + e.message + ').');
                    }
                }
                DTAnimScale.setAll(data);
            };
            xhr.onerror = function () {
                DTAnimScale.setAll({});
            };
            xhr.send();
        } catch (e) {
            DTAnimScale.setAll({});
        }
    }

    var _DataManager_loadDatabase = DataManager.loadDatabase;
    DataManager.loadDatabase = function () {
        _DataManager_loadDatabase.call(this);
        load();
    };

    var _DataManager_isDatabaseLoaded = DataManager.isDatabaseLoaded;
    DataManager.isDatabaseLoaded = function () {
        return table !== null && _DataManager_isDatabaseLoaded.call(this);
    };

    //-------------------------------------------------------------------------
    // Celulas: o core (e o NRP) poem posicao e escala de novo a cada quadro;
    // aqui so multiplica pelo fator.
    //-------------------------------------------------------------------------
    Sprite_Animation.prototype.dtAnimScale = function () {
        if (this._dtAnimScale === undefined) {
            var onMap = SceneManager._scene instanceof Scene_Map;
            this._dtAnimScale = onMap && this._animation ? DTAnimScale.scaleOf(this._animation.id) : 1;
        }
        return this._dtAnimScale;
    };

    var _Sprite_Animation_updateCellSprite = Sprite_Animation.prototype.updateCellSprite;
    Sprite_Animation.prototype.updateCellSprite = function (sprite, cell) {
        _Sprite_Animation_updateCellSprite.call(this, sprite, cell);
        if (cell[0] < 0) return;
        var f = this.dtAnimScale();
        if (f === 1) return;
        sprite.x *= f;
        sprite.y *= f;
        sprite.scale.x *= f;
        sprite.scale.y *= f;
    };
})();
