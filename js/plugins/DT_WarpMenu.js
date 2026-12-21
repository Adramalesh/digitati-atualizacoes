//=============================================================================
// DT_WarpMenu.js
//=============================================================================
/*:
 * @plugindesc v1.0 Digiwarp (teletransporte) no Visual DigiTati. Pontos
 * configurados aqui, sem Eventos Comuns. Requer DT_DTerminal e DT_MainMenu.
 * @author Walter
 *
 * @param Points
 * @text Pontos de teletransporte
 * @desc Na ordem da lista (agrupados por servidor). Todo cristal mostra
 * todos os pontos liberados: nao precisa editar os outros cristais.
 * @type struct<Point>[]
 * @default ["{\"id\":\"quartel\",\"name\":\"Área do Quartel\",\"area\":\"Dufty City\",\"server\":\"Servidor Yamato\",\"icon\":\"0\",\"picture\":\"DUFTY CITY - ÁREA DO QUARTEL\",\"tilePixels\":\"0\",\"description\":\"\\\"\\\"\",\"unlockSwitch\":\"1001\",\"show\":\"\",\"destinations\":\"[\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"1605\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"409\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"29\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"17\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\",\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"1602\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"409\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"29\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"17\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\",\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"1601\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"410\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"29\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"13\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"true\\\\\\\"}\\\",\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"73\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"29\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"17\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\"]\",\"maps\":\"[\\\"412\\\",\\\"462\\\"]\",\"before\":\"\\\"\\\"\",\"clearWeather\":\"true\",\"bgs\":\"\",\"bgsVolume\":\"90\"}","{\"id\":\"forest_sul\",\"name\":\"Entrada Sul\",\"area\":\"DataBase Forest\",\"server\":\"Servidor Yamato\",\"icon\":\"0\",\"picture\":\"DATABASE FOREST - ENTRADA SUL\",\"tilePixels\":\"0\",\"description\":\"\\\"\\\"\",\"unlockSwitch\":\"1002\",\"show\":\"\",\"destinations\":\"[\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"1601\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"433\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"29\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"6\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"6\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\",\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"84\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"29\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"6\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"6\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\"]\",\"maps\":\"[]\",\"before\":\"\\\"\\\"\",\"clearWeather\":\"false\",\"bgs\":\"\",\"bgsVolume\":\"90\"}","{\"id\":\"onibus\",\"name\":\"Ônibus Abandonado\",\"area\":\"DataBase Forest\",\"server\":\"Servidor Yamato\",\"icon\":\"0\",\"picture\":\"DATABASE FOREST - ÔNIBUS ABANDONADO\",\"tilePixels\":\"0\",\"description\":\"\\\"\\\"\",\"unlockSwitch\":\"1004\",\"show\":\"\",\"destinations\":\"[\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"463\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"24\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"4\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"2\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\"]\",\"maps\":\"[]\",\"before\":\"\\\"\\\"\",\"clearWeather\":\"true\",\"bgs\":\"Wind\",\"bgsVolume\":\"90\"}","{\"id\":\"minomons\",\"name\":\"Vila dos Minomons\",\"area\":\"DataBase Forest\",\"server\":\"Servidor Yamato\",\"icon\":\"0\",\"picture\":\"DATABASE FOREST - ENTRADA CENTRO DA FLORESTA\",\"tilePixels\":\"0\",\"description\":\"\\\"\\\"\",\"unlockSwitch\":\"1003\",\"show\":\"\",\"destinations\":\"[\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"1601\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"391\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"8\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"25\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"6\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\",\\\"{\\\\\\\"switch\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"condition\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"map\\\\\\\":\\\\\\\"112\\\\\\\",\\\\\\\"x\\\\\\\":\\\\\\\"8\\\\\\\",\\\\\\\"y\\\\\\\":\\\\\\\"25\\\\\\\",\\\\\\\"direction\\\\\\\":\\\\\\\"6\\\\\\\",\\\\\\\"fadeOut\\\\\\\":\\\\\\\"false\\\\\\\"}\\\"]\",\"maps\":\"[\\\"118\\\"]\",\"before\":\"\\\"\\\"\",\"clearWeather\":\"true\",\"bgs\":\"Wind\",\"bgsVolume\":\"90\"}"]
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Tambem e o icone dos pontos sem icone proprio.
 * @default 162
 *
 * @param Header Tag
 * @text Etiqueta do cabecalho
 * @default REDE DIGIWARP · TELETRANSPORTE
 *
 * @param Title
 * @text Titulo
 * @default Digiwarp
 *
 * @param Tile Pixels
 * @text Pixels por tile nas imagens
 * @type number
 * @min 1
 * @desc Escala das imagens dos pontos (mapa inteiro). 24 = metade do
 * tamanho do mapa. Serve para centralizar a previa na chegada.
 * @default 24
 *
 * @param Unlock On Open
 * @text Liberar o ponto do cristal
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc Abrir o Digiwarp num cristal libera o ponto daquele mapa.
 * @default true
 *
 * @param Legacy Common Events
 * @text Eventos Comuns antigos
 * @desc IDs do menu antigo (YEP_CommonEventMenu). Cristal que abre um
 * menu so com estes IDs abre a tela nova. Ex.: 849-853 ou 849, 850
 * @default 849-853
 *
 * @param Travel
 * @text Viagem
 * @default
 *
 * @param Travel Effect
 * @parent Travel
 * @text Animacao da viagem
 * @type select
 * @option DigiTati
 * @option Classica
 * @desc DigiTati: feixe, blocos e painel com o destino. Classica: as
 * animacoes do banco de dados e o fade preto.
 * @default DigiTati
 *
 * @param Depart SE
 * @parent Travel
 * @text SE da saida
 * @type struct<Se>
 * @desc Toca quando o feixe aparece (animacao DigiTati).
 * @default {"name":"Teleport","volume":"90","pitch":"100"}
 *
 * @param Arrive SE
 * @parent Travel
 * @text SE da chegada
 * @type struct<Se>
 * @desc Toca quando o feixe desce no destino (animacao DigiTati).
 * @default {"name":"Ice4","volume":"80","pitch":"70"}
 *
 * @param Digimoji Intensity
 * @parent Travel
 * @text Digimojis na transicao
 * @type number
 * @max 100
 * @desc Chuva de digimojis atras do painel. 0 = sem (precisa do
 * DT_TitleScreen).
 * @default 50
 *
 * @param Travel Switches
 * @parent Travel
 * @text Switches ligadas ao viajar
 * @type switch[]
 * @default ["43"]
 *
 * @param Wait Before
 * @parent Travel
 * @text Espera antes de reunir o grupo
 * @type number
 * @desc Em quadros (60 = 1 segundo).
 * @default 20
 *
 * @param Wait After Gather
 * @parent Travel
 * @text Espera depois de reunir o grupo
 * @type number
 * @desc Em quadros (60 = 1 segundo).
 * @default 10
 *
 * @param Depart Animation
 * @parent Travel
 * @text Animacao de saida (classica)
 * @type animation
 * @desc So na animacao Classica. No jogador, antes da transferencia.
 * 0 = nenhuma.
 * @default 120
 *
 * @param Arrive Animation
 * @parent Travel
 * @text Animacao de chegada (classica)
 * @type animation
 * @desc So na animacao Classica. No jogador, depois da transferencia.
 * 0 = nenhuma.
 * @default 120
 *
 * @param Wait Arrive Animation
 * @parent Travel
 * @text Esperar a animacao de chegada
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc So na animacao Classica.
 * @default true
 *
 * @param Weather Command
 * @parent Travel
 * @text Comando para limpar o clima
 * @desc Comando de plugin usado nos pontos com "Limpar clima".
 * @default clear_all_weathers
 *
 * @help
 * ============================================================================
 * Digiwarp no Visual DigiTati
 * ============================================================================
 *
 * Substitui o menu do YEP_CommonEventMenu que os cristais abriam (Eventos
 * Comuns 849-853). A tela mostra:
 *
 *   Lista      Pontos liberados, agrupados por servidor. O ponto do
 *              cristal aparece com o selo "VOCE ESTA AQUI".
 *   Previa     Imagem do mapa centralizada no tile de chegada, origem e
 *              destino.
 *
 * Confirmar num ponto fecha a tela e faz a viagem: espera, reune o grupo,
 * animacao de saida, switches, clima, BGS, transferencia e chegada (secao
 * "Viagem" dos parametros).
 *
 * Animacao DigiTati:
 *   Saida     anel e feixe no jogador, que clareia, vira uma linha de
 *             dados e some (seguidores juntos); blocos de 1 tile cobrem a
 *             tela a partir dele e o painel mostra o destino.
 *   Chegada   a transferencia acontece por baixo do painel (sem fade
 *             preto); a barra completa, os blocos se abrem a partir do
 *             jogador e ele se materializa no feixe. O nome do mapa
 *             (DT_MapName) entra depois.
 *
 * Os cristais que ja existem continuam como estao: o plugin reconhece o
 * menu antigo (parametro "Eventos Comuns antigos") e abre a tela nova. O
 * "SceneManager.push(Scene_Map)" logo antes do OpenCommonEventMenu e
 * ignorado nesses cristais (so escurecia e recarregava o mapa).
 *
 * ----------------------------------------------------------------------------
 * Adicionar um ponto novo
 * ----------------------------------------------------------------------------
 *   1. Parametro "Pontos de teletransporte": novo item com nome, area,
 *      servidor, imagem, switch de liberado e a chegada (mapa, x, y).
 *   2. No mapa, o cristal com o comando de plugin:  DTWarp Open
 *      (ou copie um cristal existente).
 *
 * Nao precisa criar Evento Comum nem mexer nos outros cristais: todos
 * passam a listar o ponto novo assim que ele for liberado.
 *
 * O plugin descobre em que ponto o jogador esta pelo mapa: mapas de
 * chegada + "Outros mapas do cristal". Dois cristais no mesmo mapa:
 * use DTWarp Open id.
 *
 * Imagem do ponto: o mapa inteiro em img/pictures, na escala do parametro
 * "Pixels por tile nas imagens" (24 = metade do tamanho, como as atuais).
 *
 * ----------------------------------------------------------------------------
 * Chegada com variacoes
 * ----------------------------------------------------------------------------
 * Cada ponto tem uma lista de chegadas. Vale a primeira cuja switch (e
 * condicao) passar; se nenhuma passar, vale a ultima. Ex.: capitulo 3 em
 * outro mapa:
 *   1. Switch 1601 -> mapa 433
 *   2. sem switch  -> mapa 84
 *
 * "Script antes de viajar" roda ao confirmar o destino, antes de escolher
 * a chegada.
 *
 * ----------------------------------------------------------------------------
 * Comandos de plugin
 * ----------------------------------------------------------------------------
 *   DTWarp Open            abre o Digiwarp (ponto atual pelo mapa)
 *   DTWarp Open id         abre como se o jogador estivesse no ponto id
 *   DTWarp Unlock id       libera o ponto
 *   DTWarp Lock id         bloqueia o ponto
 *   DTWarp Travel id       viaja direto para o ponto, sem abrir a tela
 *
 * O evento continua depois que o jogador sai da tela (e a viagem comeca
 * logo em seguida, se ele escolheu um destino).
 *
 * ----------------------------------------------------------------------------
 * Script
 * ----------------------------------------------------------------------------
 *   DTWarp.isUnlocked('id')    true se o ponto esta liberado
 *   DTWarp.unlock('id')        libera (lock('id') bloqueia)
 *   DTWarp.current()           id do ponto do mapa atual (ou '')
 *
 * Deve ficar abaixo do YEP_CommonEventMenu, DT_DTerminal e DT_MainMenu.
 */

/*~struct~Point:
 * @param id
 * @text Identificador
 * @desc Nome interno, sem espacos. Tem que ser unico.
 * @default
 *
 * @param name
 * @text Nome
 * @default
 *
 * @param area
 * @text Area
 * @desc Linha de baixo na lista (ex.: DataBase Forest).
 * @default
 *
 * @param server
 * @text Servidor
 * @desc Grupo na lista. Pontos do mesmo servidor ficam juntos.
 * @default Servidor Yamato
 *
 * @param icon
 * @text Icone
 * @type number
 * @desc 0 = icone do cabecalho.
 * @default 0
 *
 * @param picture
 * @text Imagem
 * @type file
 * @dir img/pictures/
 * @require 1
 * @desc Mapa de chegada inteiro. A previa centraliza no tile de chegada.
 * @default
 *
 * @param tilePixels
 * @text Pixels por tile da imagem
 * @type number
 * @desc 0 = valor geral do plugin.
 * @default 0
 *
 * @param description
 * @text Descricao
 * @type note
 * @desc Opcional, curta (ate 3 linhas). Aceita codigos de texto.
 * @default ""
 *
 * @param unlockSwitch
 * @text Switch de liberado
 * @type switch
 * @desc Ligada = o ponto aparece. 0 = o plugin guarda no save (ao abrir
 * o cristal do ponto ou com DTWarp Unlock id).
 * @default 0
 *
 * @param show
 * @text Condicao extra
 * @desc Codigo JavaScript. Vazio = basta estar liberado.
 * @default
 *
 * @param destinations
 * @text Chegada
 * @desc Vale a primeira cuja switch/condicao passar; se nenhuma passar,
 * vale a ultima.
 * @type struct<Destination>[]
 * @default []
 *
 * @param maps
 * @text Outros mapas do cristal
 * @desc Mapas com o cristal deste ponto alem dos de chegada (ex.: copias
 * de cutscene). Servem para saber onde o jogador esta.
 * @type number[]
 * @default []
 *
 * @param before
 * @text Script antes de viajar
 * @type note
 * @desc Codigo JavaScript. Roda ao confirmar o destino, antes de escolher
 * a chegada.
 * @default ""
 *
 * @param clearWeather
 * @text Limpar clima
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 *
 * @param bgs
 * @text BGS da viagem
 * @type file
 * @dir audio/bgs/
 * @require 1
 * @desc Toca antes da transferencia. Vazio = silencia o BGS.
 * @default
 *
 * @param bgsVolume
 * @text Volume do BGS
 * @type number
 * @max 100
 * @default 90
 */

/*~struct~Destination:
 * @param switch
 * @text Switch
 * @type switch
 * @desc Ligada = vale esta chegada. 0 = sem switch.
 * @default 0
 *
 * @param condition
 * @text Condicao (JS)
 * @desc Opcional, alem da switch.
 * @default
 *
 * @param map
 * @text Mapa
 * @type number
 * @min 1
 * @default 1
 *
 * @param x
 * @text X
 * @type number
 * @default 0
 *
 * @param y
 * @text Y
 * @type number
 * @default 0
 *
 * @param direction
 * @text Direcao
 * @type select
 * @option Manter
 * @value 0
 * @option Baixo
 * @value 2
 * @option Esquerda
 * @value 4
 * @option Direita
 * @value 6
 * @option Cima
 * @value 8
 * @default 0
 *
 * @param fadeOut
 * @text Escurecer antes
 * @type boolean
 * @on Sim
 * @off Nao
 * @desc Escurece a tela antes da transferencia. Ela so clareia quando
 * um evento do mapa de chegada mandar.
 * @default false
 */

/*~struct~Se:
 * @param name
 * @text Arquivo
 * @type file
 * @dir audio/se/
 * @require 1
 * @default
 *
 * @param volume
 * @text Volume
 * @type number
 * @max 100
 * @default 90
 *
 * @param pitch
 * @text Tom
 * @type number
 * @min 50
 * @max 150
 * @default 100
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_WarpMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_WarpMenu');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    function paramBool(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : String(value) === 'true';
    }

    function parseJson(text, fallback) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    // Campo "note" vem como texto JSON ("\"...\"").
    function parseNote(value) {
        var text = parseJson(value, value);
        return typeof text === 'string' ? text : String(value || '');
    }

    function parseSe(text, fallback) {
        var data = parseJson(text || '', null);
        if (!data) return fallback;
        return {
            name: String(data.name || '').trim(),
            volume: data.volume === undefined || data.volume === '' ? 90 : Number(data.volume),
            pitch: data.pitch === undefined || data.pitch === '' ? 100 : Number(data.pitch),
            pan: 0
        };
    }

    // "849-853, 900" -> [849, 850, 851, 852, 853, 900]
    function parseIdList(text) {
        var ids = [];
        String(text || '').split(',').forEach(function (part) {
            var range = part.trim().match(/^(\d+)\s*-\s*(\d+)$/);
            if (range) {
                for (var id = Number(range[1]); id <= Number(range[2]); id++) ids.push(id);
            } else if (/^\d+$/.test(part.trim())) {
                ids.push(Number(part.trim()));
            }
        });
        return ids;
    }

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;
    var GAP = 8;
    var ROW_H = 54;
    var DETAIL_PAD = 12;
    var MARGIN = 6;
    var INFO_H = 80;        // etiqueta, nome e area embaixo da previa
    var DESC_H = 84;        // descricao (ate 3 linhas)
    var ROUTE_H = 56;
    var VIEW_RADIUS = 12;
    var TEXT_SIZE = 15;
    var MIN_TEXT_SIZE = 12;
    var INLINE_ICON = 20;
    var ZOOM_FRAMES = 22;
    var LAUNCH_FRAMES = 26;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var HERE = UI.GOLD;
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.08)';
    var CHIP_FILL_ON = 'rgba(79, 216, 255, 0.20)';

    var _headerIcon = paramNumber('Header Icon', 162);
    var _headerTag = paramText('Header Tag', 'REDE DIGIWARP · TELETRANSPORTE');
    var _title = paramText('Title', 'Digiwarp');
    var _tilePixels = Math.max(1, paramNumber('Tile Pixels', 24));
    var _unlockOnOpen = paramBool('Unlock On Open', true);
    var _legacyIds = parseIdList(paramText('Legacy Common Events', '849-853'));
    var _travelSwitches = (parseJson(params['Travel Switches'] || '[]', []) || []).map(Number).filter(function (id) {
        return id > 0;
    });
    var _fxOn = !/^cl/i.test(paramText('Travel Effect', 'DigiTati'));
    var _departSe = parseSe(params['Depart SE'], { name: 'Teleport', volume: 90, pitch: 100 });
    var _arriveSe = parseSe(params['Arrive SE'], { name: 'Ice4', volume: 80, pitch: 70 });
    var _digimojiPower = Math.max(0, paramNumber('Digimoji Intensity', 50)) / 100;
    var _waitBefore = paramNumber('Wait Before', 20);
    var _waitGather = paramNumber('Wait After Gather', 10);
    var _departAnim = paramNumber('Depart Animation', 120);
    var _arriveAnim = paramNumber('Arrive Animation', 120);
    var _waitArrive = paramBool('Wait Arrive Animation', true);
    var _weatherCommand = paramText('Weather Command', 'clear_all_weathers').trim();
    var _points = parsePoints(params.Points);

    //=========================================================================
    // Pontos (parametros)
    //=========================================================================

    function parsePoints(text) {
        var list = [];
        var seen = {};
        (parseJson(text || '[]', []) || []).forEach(function (raw, index) {
            var data = parseJson(raw, null);
            if (!data) return;
            var id = String(data.id || '').trim() || 'ponto' + (index + 1);
            if (seen[id]) {
                console.warn('DT_WarpMenu: identificador repetido "' + id + '" (so o primeiro vale).');
                return;
            }
            seen[id] = true;
            var point = {
                id: id,
                name: String(data.name || '').trim() || id,
                area: String(data.area || '').trim(),
                server: String(data.server || '').trim(),
                icon: Number(data.icon) || 0,
                picture: String(data.picture || '').trim(),
                tilePixels: Number(data.tilePixels) || 0,
                // Quebras digitadas no parametro valem como <br>.
                description: parseNote(data.description).replace(/\r/g, '').replace(/\n/g, '<br>'),
                unlockSwitch: Number(data.unlockSwitch) || 0,
                show: String(data.show || '').trim(),
                destinations: parseDestinations(data.destinations),
                maps: (parseJson(data.maps || '[]', []) || []).map(Number).filter(function (mapId) {
                    return mapId > 0;
                }),
                before: parseNote(data.before).trim(),
                clearWeather: String(data.clearWeather) !== 'false',
                bgs: String(data.bgs || '').trim(),
                bgsVolume: data.bgsVolume === undefined || data.bgsVolume === '' ? 90 : Number(data.bgsVolume)
            };
            if (!point.destinations.length) console.warn('DT_WarpMenu: o ponto "' + id + '" nao tem chegada (nao aparece).');
            list.push(point);
        });
        return list;
    }

    function parseDestinations(text) {
        return (parseJson(text || '[]', []) || []).map(function (raw) {
            var data = parseJson(raw, null);
            if (!data || !(Number(data.map) > 0)) return null;
            return {
                switchId: Number(data.switch) || 0,
                condition: String(data.condition || '').trim(),
                map: Number(data.map),
                x: Number(data.x) || 0,
                y: Number(data.y) || 0,
                direction: Number(data.direction) || 0,
                fadeOut: String(data.fadeOut) === 'true'
            };
        }).filter(function (d) {
            return !!d;
        });
    }

    // Erro numa condicao conta como false e avisa uma vez. As condicoes sao
    // lidas a cada refresh da lista: compiladas uma vez so.
    var _conditionErrors = {};
    var _compiled = {};

    function evalCondition(code, where) {
        try {
            if (!_compiled[code]) _compiled[code] = new Function('return (' + code + ');');
            return !!_compiled[code]();
        } catch (e) {
            if (!_conditionErrors[where]) {
                _conditionErrors[where] = true;
                console.error('DT_WarpMenu: erro na condicao (' + where + '): ' + code, e);
            }
            return false;
        }
    }

    function runScript(code, interpreter, where) {
        try {
            new Function(code).call(interpreter || null);
        } catch (e) {
            console.error('DT_WarpMenu: erro no script (' + where + '): ' + code, e);
        }
    }

    function findPoint(id) {
        id = String(id || '');
        for (var i = 0; i < _points.length; i++) {
            if (_points[i].id === id) return _points[i];
        }
        return null;
    }

    // Liberados sem switch ficam no save.
    function store() {
        if (!$gameSystem._dtWarp) $gameSystem._dtWarp = { unlocked: {} };
        return $gameSystem._dtWarp;
    }

    function isUnlocked(p) {
        return p.unlockSwitch > 0 ? $gameSwitches.value(p.unlockSwitch) : !!store().unlocked[p.id];
    }

    function setUnlocked(p, value) {
        if (p.unlockSwitch > 0) $gameSwitches.setValue(p.unlockSwitch, value);
        if (value) store().unlocked[p.id] = true;
        else delete store().unlocked[p.id];
    }

    function isAvailable(p) {
        return p.destinations.length > 0 && isUnlocked(p) && (!p.show || evalCondition(p.show, p.id + ' / condicao extra'));
    }

    function availablePoints() {
        return _points.filter(isAvailable);
    }

    // Primeira chegada cuja switch e condicao passam; senao, a ultima.
    function destinationOf(p) {
        var list = p.destinations;
        for (var i = 0; i < list.length; i++) {
            var d = list[i];
            if (d.switchId > 0 && !$gameSwitches.value(d.switchId)) continue;
            if (d.condition && !evalCondition(d.condition, p.id + ' / chegada ' + (i + 1))) continue;
            return d;
        }
        return list[list.length - 1] || null;
    }

    // Ponto do cristal: mapa de chegada ou "Outros mapas do cristal".
    function pointForMap(mapId) {
        for (var i = 0; i < _points.length; i++) {
            var p = _points[i];
            if (p.maps.indexOf(mapId) >= 0) return p;
            for (var j = 0; j < p.destinations.length; j++) {
                if (p.destinations[j].map === mapId) return p;
            }
        }
        return null;
    }

    function originPoint() {
        return findPoint($gameTemp._dtWarpOrigin);
    }

    function isOrigin(p) {
        return !!p && p.id === $gameTemp._dtWarpOrigin;
    }

    function pointIcon(p) {
        return (p && p.icon) || _headerIcon;
    }

    function stripCodes(text) {
        return String(text || '').replace(/<br>/gi, ' ').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').replace(/\s+/g, ' ').trim();
    }

    function countText(n, one, many) {
        return n === 1 ? '1 ' + one : n + ' ' + many;
    }

    //=========================================================================
    // Viagem: a mesma sequencia dos Eventos Comuns antigos, montada na hora
    //=========================================================================

    function routeCommand(code) {
        return [-1, { list: [{ code: code, indent: null }, { code: 0 }], repeat: false, skippable: false, wait: true }];
    }

    function travelCommands(p, d) {
        var list = [];
        function add(code, parameters) {
            list.push({ code: code, indent: 0, parameters: parameters });
        }
        if (_waitBefore > 0) add(230, [_waitBefore]);
        add(217, []);
        if (_waitGather > 0) add(230, [_waitGather]);
        // DigiTati: espera a tela ficar coberta; o resto acontece por baixo.
        if (_fxOn) add(356, ['DTWarp _Depart ' + p.id]);
        else if (_departAnim > 0) add(212, [-1, _departAnim, true]);
        _travelSwitches.forEach(function (id) {
            add(121, [id, id, 0]);
        });
        if (p.clearWeather && _weatherCommand) add(356, [_weatherCommand]);
        add(245, [{ name: p.bgs, volume: p.bgsVolume, pitch: 100, pan: 0 }]);
        add(205, routeCommand(39));     // atravessar
        if (d.fadeOut) add(221, []);
        add(201, [0, d.map, d.x, d.y, d.direction, _fxOn ? 2 : 0]);
        if (_fxOn) add(356, ['DTWarp _Arrive']);
        else if (_arriveAnim > 0) add(212, [-1, _arriveAnim, _waitArrive]);
        add(205, routeCommand(40));     // parar de atravessar
        add(0, []);
        return list;
    }

    Game_Interpreter.prototype.dtWarpTravel = function (id) {
        var p = findPoint(id);
        if (!p) {
            console.warn('DT_WarpMenu: ponto "' + id + '" nao existe.');
            return false;
        }
        if (p.before) runScript(p.before, this, p.id + ' / antes de viajar');
        var d = destinationOf(p);
        if (!d) return false;
        this.setupChild(travelCommands(p, d), this._eventId);
        return true;
    };

    //=========================================================================
    // Abrir a tela (comando novo e cristais antigos)
    //=========================================================================

    function openWarp(interpreter, originId) {
        var origin = originId ? findPoint(originId) : pointForMap($gameMap.mapId());
        if (originId && !origin) console.warn('DT_WarpMenu: ponto "' + originId + '" nao existe.');
        if (origin && _unlockOnOpen && !isUnlocked(origin)) setUnlocked(origin, true);
        $gameTemp._dtWarpOrigin = origin ? origin.id : null;
        $gameTemp._dtWarpChoice = null;
        $gameTemp._dtWarpOpen = true;
        SceneManager.push(Scene_DTWarp);
        if (interpreter) interpreter.setWaitMode('dtwarp');
    }

    // O evento espera a tela fechar; com destino escolhido, a viagem roda
    // como evento filho (os comandos seguintes do cristal rodam antes).
    var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dtwarp') {
            if ($gameTemp._dtWarpOpen) return true;
            this._waitMode = '';
            var id = $gameTemp._dtWarpChoice;
            $gameTemp._dtWarpChoice = null;
            if (id) this.dtWarpTravel(id);
            return false;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    // Menu do YEP_CommonEventMenu montado so com os Eventos Comuns antigos.
    function isLegacyWarpMenu() {
        if (!_legacyIds.length || !$gameSystem.getCommonEventMenuData) return false;
        var data = $gameSystem.getCommonEventMenuData() || [];
        return data.length > 0 && data.every(function (id) {
            return _legacyIds.indexOf(Number(id)) >= 0;
        });
    }

    if (Game_Interpreter.prototype.openCommonEventMenu) {
        var _Game_Interpreter_openCommonEventMenu = Game_Interpreter.prototype.openCommonEventMenu;
        Game_Interpreter.prototype.openCommonEventMenu = function () {
            if (isLegacyWarpMenu()) {
                openWarp(this, null);
                return;
            }
            _Game_Interpreter_openCommonEventMenu.call(this);
        };
    }

    // Os cristais antigos tem "SceneManager.push(Scene_Map)" logo antes do
    // OpenCommonEventMenu: escurecia a tela e recarregava o mapa antes do
    // menu. Com a tela nova nao serve para nada.
    var _Game_Interpreter_command355 = Game_Interpreter.prototype.command355;
    Game_Interpreter.prototype.command355 = function () {
        if (this.isDtWarpMapReload()) return true;
        return _Game_Interpreter_command355.call(this);
    };

    Game_Interpreter.prototype.isDtWarpMapReload = function () {
        var script = String(this.currentCommand().parameters[0] || '').replace(/[\s;]/g, '');
        if (script !== 'SceneManager.push(Scene_Map)') return false;
        var next = this._list[this._index + 1];
        if (!next || next.code !== 356 || String(next.parameters[0] || '').trim() !== 'OpenCommonEventMenu') return false;
        return isLegacyWarpMenu();
    };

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

    function hexToRgba(hex, alpha) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
        if (!m) return hex;
        var n = parseInt(m[1], 16);
        return 'rgba(' + Math.floor(n / 65536) + ', ' + (Math.floor(n / 256) % 256) + ', ' + (n % 256) + ', ' + alpha + ')';
    }

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    // Icone ampliado sem suavizar (pixel art nitida).
    function drawIconCrisp(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var ctx = bitmap._context;
        var smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        UI.drawIconScaled(bitmap, iconIndex, x, y, size);
        ctx.imageSmoothingEnabled = smooth;
    }

    function drawStylePill(bitmap, text, x, y, h, color, fontSize, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, hexToRgba(color, 0.16), color, color, fontSize, alignRight);
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        // Estilo Digivice (DT_DTerminal): cantos cortados no lugar das curvas.
        var dtui = window.DTUI;
        if (dtui && dtui.isDigivice && dtui.isDigivice()) {
            dtui.shapePath(ctx, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
            return;
        }
        r = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function drawArrow(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - 8, cy - 6);
        ctx.lineTo(x, cy);
        ctx.lineTo(x - 8, cy + 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawRing(bitmap, cx, cy, r, stroke, width, fill) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke();
        }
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

    function updateGlow(win, ix, iy) {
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
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, ix, iy, rect.width - ix * 2, rect.height - iy * 2, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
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
    // Window_DTWarpList — pontos em "chips", agrupados por servidor
    //=========================================================================

    function Window_DTWarpList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTWarpList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTWarpList.prototype.constructor = Window_DTWarpList;

    Window_DTWarpList.prototype.initialize = function (x, y, width, height) {
        this._rows = [];
        this._points = [];
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
        this.refresh();
    };

    Window_DTWarpList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTWarpList.prototype.itemHeight = function () {
        return ROW_H;
    };

    Window_DTWarpList.prototype.maxItems = function () {
        return this._rows ? this._rows.length : 0;
    };

    Window_DTWarpList.prototype.isPointRow = function (index) {
        var row = this._rows[index];
        return !!row && !!row.point;
    };

    Window_DTWarpList.prototype.point = function () {
        var row = this._rows[this.index()];
        return row && row.point ? row.point : null;
    };

    Window_DTWarpList.prototype.pointCount = function () {
        return this._points.length;
    };

    Window_DTWarpList.prototype.pointIndex = function (p) {
        return this._points.indexOf(p);
    };

    Window_DTWarpList.prototype.indexOf = function (id) {
        for (var i = 0; i < this._rows.length; i++) {
            if (this._rows[i].point && this._rows[i].point.id === id) return i;
        }
        return -1;
    };

    Window_DTWarpList.prototype.isCurrentItemEnabled = function () {
        var p = this.point();
        return !!p && !isOrigin(p);
    };

    // Servidores na ordem em que aparecem; linha de titulo antes de cada um.
    Window_DTWarpList.prototype.makeRows = function () {
        var groups = [];
        var byName = Object.create(null);
        availablePoints().forEach(function (p) {
            if (!byName[p.server]) {
                byName[p.server] = { name: p.server, points: [] };
                groups.push(byName[p.server]);
            }
            byName[p.server].points.push(p);
        });
        var rows = [];
        var points = [];
        groups.forEach(function (g) {
            if (g.name) rows.push({ group: g.name, count: g.points.length });
            g.points.forEach(function (p) {
                rows.push({ point: p });
                points.push(p);
            });
        });
        this._rows = rows;
        this._points = points;
    };

    // Primeiro o ultimo visto; senao, o primeiro que nao e o ponto atual.
    Window_DTWarpList.prototype.selectInitial = function (lastId) {
        var index = lastId ? this.indexOf(lastId) : -1;
        if (index >= 0 && isOrigin(this._rows[index].point)) index = -1;
        var first = -1;
        for (var i = 0; i < this._rows.length && index < 0; i++) {
            if (!this.isPointRow(i)) continue;
            if (first < 0) first = i;
            if (!isOrigin(this._rows[i].point)) index = i;
        }
        if (index < 0) index = first;
        this.select(index);
    };

    // A selecao segue o mesmo ponto se a lista mudar (ex.: rolagem).
    Window_DTWarpList.prototype.refresh = function () {
        var p = this.point();
        this.makeRows();
        var index = p ? this.indexOf(p.id) : -1;
        if (index >= 0) this._index = index;
        else if (this._index >= this.maxItems()) this._index = this.maxItems() - 1;
        if (this._index >= 0 && !this.isPointRow(this._index)) this._index = this.findPointRow(this._index, 1, false);
        this.createContents();
        this.drawAllItems();
        if (this._points.length === 0) this.drawEmpty();
    };

    Window_DTWarpList.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        c.drawText('Nenhum ponto liberado.', 0, Math.floor(c.height / 2) - 13, c.width, 26, 'center');
        this.resetFontSettings();
    };

    //--- Cursor: titulos de servidor nao recebem a selecao ---

    Window_DTWarpList.prototype.findPointRow = function (start, dir, wrap) {
        var max = this.maxItems();
        var index = start;
        for (var n = 0; n < max; n++) {
            index += dir;
            if (index < 0 || index >= max) {
                if (!wrap) return -1;
                index = (index + max) % max;
            }
            if (this.isPointRow(index)) return index;
        }
        return -1;
    };

    // Caiu num titulo: segue na direcao do movimento; sem ponto adiante,
    // tenta o outro lado; senao volta para onde estava.
    Window_DTWarpList.prototype.skipGroupRow = function (from, dir, wrap) {
        var index = this.index();
        if (index === from || this.isPointRow(index)) return;
        var found = this.findPointRow(index, dir, wrap);
        if (found < 0) found = this.findPointRow(index, -dir, false);
        this.select(found >= 0 ? found : from);
    };

    Window_DTWarpList.prototype.cursorDown = function (wrap) {
        var from = this.index();
        Window_Selectable.prototype.cursorDown.call(this, wrap);
        this.skipGroupRow(from, 1, wrap);
    };

    Window_DTWarpList.prototype.cursorUp = function (wrap) {
        var from = this.index();
        Window_Selectable.prototype.cursorUp.call(this, wrap);
        this.skipGroupRow(from, -1, wrap);
    };

    Window_DTWarpList.prototype.cursorPagedown = function () {
        var from = this.index();
        Window_Selectable.prototype.cursorPagedown.call(this);
        this.skipGroupRow(from, 1, false);
    };

    Window_DTWarpList.prototype.cursorPageup = function () {
        var from = this.index();
        Window_Selectable.prototype.cursorPageup.call(this);
        this.skipGroupRow(from, -1, false);
    };

    Window_DTWarpList.prototype.hitTest = function (x, y) {
        var index = Window_Selectable.prototype.hitTest.call(this, x, y);
        return this.isPointRow(index) ? index : -1;
    };

    // O titulo do servidor acompanha o primeiro ponto dele na rolagem.
    Window_DTWarpList.prototype.ensureCursorVisible = function () {
        Window_Selectable.prototype.ensureCursorVisible.call(this);
        var row = this.row();
        if (row > 0 && !this.isPointRow(row - 1) && row - 1 < this.topRow()) this.setTopRow(row - 1);
    };

    Window_DTWarpList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTWarpList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        redrawSelection(this, last, index);
    };

    Window_DTWarpList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    Window_DTWarpList.prototype.drawItem = function (index) {
        var row = this._rows[index];
        if (!row) return;
        var rect = this.itemRect(index);
        if (row.group) this.drawGroup(row, rect);
        else this.drawPoint(row.point, rect, index === this.index());
    };

    // Titulo do servidor colado no primeiro ponto, com a contagem a direita.
    Window_DTWarpList.prototype.drawGroup = function (row, rect) {
        var c = this.contents;
        var y = rect.y + rect.height - 26;
        var count = pad2(row.count);
        c.fontSize = 12;
        var cw = c.measureTextWidth(count);
        var label = row.group.toUpperCase();
        fitFont(c, label, rect.width - cw - 40, 13, 10);
        var tw = c.measureTextWidth(label);
        c.textColor = UI.ACCENT;
        c.drawText(label, rect.x + 6, y, tw + 2, 20);
        var lx = rect.x + 6 + tw + 10;
        var lw = rect.x + rect.width - 6 - cw - 10 - lx;
        if (lw > 0) c.fillRect(lx, y + 10, lw, 1, 'rgba(79, 216, 255, 0.30)');
        c.fontSize = 12;
        c.textColor = UI.MUTED;
        c.drawText(count, rect.x + rect.width - 6 - cw, y, cw, 20, 'right');
        this.resetFontSettings();
    };

    Window_DTWarpList.prototype.drawPoint = function (p, rect, selected) {
        var c = this.contents;
        var here = isOrigin(p);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
        // Faixa: ciano = destino, dourado = ponto atual.
        UI.fillRoundRect(c, x + 5, y + 8, 3, h - 16, 1.5, here ? HERE : UI.ACCENT, null);

        c.paintOpacity = here ? 140 : 255;
        drawIconCrisp(c, pointIcon(p), x + 14, y + (h - 32) / 2, 32);
        c.paintOpacity = 255;

        var tx = x + 56;
        var avail = Math.max(40, x + w - 10 - tx);
        fitFont(c, p.name, avail, 17, 13);
        c.textColor = here ? UI.MUTED : (selected ? '#ffffff' : '#d8e4f0');
        c.drawText(p.name, tx, y + 2, avail, 24);

        var sy = y + h - 21;
        var subAvail = avail;
        if (here) subAvail -= drawStylePill(c, 'VOCÊ ESTÁ AQUI', x + w - 10, sy, 17, HERE, 10, true) + 8;
        if (p.area && subAvail > 30) {
            fitFont(c, p.area, subAvail, 13, 10);
            c.textColor = UI.MUTED;
            c.drawText(p.area, tx, sy - 1, subAvail, 19);
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Sprite_DTWarpViewer — imagem do mapa com foco na chegada
    //=========================================================================

    var _markerBitmap = null;
    var _pulseBitmap = null;

    function markerBitmap() {
        if (!_markerBitmap) {
            _markerBitmap = new Bitmap(28, 28);
            drawRing(_markerBitmap, 14, 14, 9, UI.ACCENT, 2.5, 'rgba(79, 216, 255, 0.25)');
            drawRing(_markerBitmap, 14, 14, 3.5, null, 0, '#ffffff');
        }
        return _markerBitmap;
    }

    function pulseBitmap() {
        if (!_pulseBitmap) {
            _pulseBitmap = new Bitmap(64, 64);
            drawRing(_pulseBitmap, 32, 32, 26, UI.ACCENT, 2, null);
        }
        return _pulseBitmap;
    }

    function Sprite_DTWarpViewer() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTWarpViewer.prototype = Object.create(Sprite.prototype);
    Sprite_DTWarpViewer.prototype.constructor = Sprite_DTWarpViewer;

    Sprite_DTWarpViewer.prototype.initialize = function () {
        Sprite.prototype.initialize.call(this);
        this._vw = 0;
        this._vh = 0;
        this._point = null;
        this._dest = null;
        this._picture = null;
        this._zoom = 1;
        this._zoomFrom = 1;
        this._zoomTo = 1;
        this._tick = 0;
        this._duration = 0;
        this._launch = -1;
        this._launchFrom = 1;
        this._pinX = 0;
        this._pinY = 0;
        this._hasPin = false;
        this._waiting = false;
        this._dirty = false;
        this._pulse = new Sprite(pulseBitmap());
        this._pulse.anchor.x = 0.5;
        this._pulse.anchor.y = 0.5;
        this.addChild(this._pulse);
        this._marker = new Sprite(markerBitmap());
        this._marker.anchor.x = 0.5;
        this._marker.anchor.y = 0.5;
        this.addChild(this._marker);
        this._flash = new Sprite();
        this._flash.opacity = 0;
        this.addChild(this._flash);
    };

    Sprite_DTWarpViewer.prototype.setSize = function (w, h) {
        w = Math.max(1, Math.floor(w));
        h = Math.max(1, Math.floor(h));
        if (w === this._vw && h === this._vh) return;
        this._vw = w;
        this._vh = h;
        this.bitmap = new Bitmap(w, h);
        var flash = new Bitmap(w, h);
        UI.fillRoundRect(flash, 0, 0, w, h, VIEW_RADIUS, '#dff7ff', null);
        this._flash.bitmap = flash;
        this._dirty = true;
    };

    Sprite_DTWarpViewer.prototype.setPoint = function (p, dest, animate) {
        this._point = p;
        this._dest = dest;
        this._picture = p && p.picture ? ImageManager.loadPicture(p.picture) : null;
        this._zoomTo = this.baseZoom();
        if (animate) {
            this._zoomFrom = Math.max(this.fitZoom(), this._zoomTo * 0.55);
            this._zoom = this._zoomFrom;
            this._tick = 0;
            this._duration = ZOOM_FRAMES;
        } else {
            this._zoom = this._zoomTo;
            this._duration = 0;
        }
        this._dirty = true;
    };

    Sprite_DTWarpViewer.prototype.isPictureReady = function () {
        return !!this._picture && this._picture.isReady() && this._picture.width > 0;
    };

    Sprite_DTWarpViewer.prototype.tileSize = function () {
        return this._point && this._point.tilePixels > 0 ? this._point.tilePixels : _tilePixels;
    };

    // Imagem inteira na previa (inicio do zoom).
    Sprite_DTWarpViewer.prototype.fitZoom = function () {
        if (!this.isPictureReady()) return 1;
        return Math.min(this._vw / this._picture.width, this._vh / this._picture.height);
    };

    // Tamanho real da imagem (pixel art nitida), ou o minimo para cobrir.
    Sprite_DTWarpViewer.prototype.baseZoom = function () {
        if (!this.isPictureReady()) return 1;
        return Math.max(1, this._vw / this._picture.width, this._vh / this._picture.height);
    };

    // Tile de chegada na imagem; fora dela (escala errada) = sem marcador.
    Sprite_DTWarpViewer.prototype.focus = function () {
        var pic = this._picture;
        if (this._dest) {
            var t = this.tileSize();
            var fx = (this._dest.x + 0.5) * t;
            var fy = (this._dest.y + 0.5) * t;
            if (fx >= 0 && fy >= 0 && fx <= pic.width && fy <= pic.height) return { x: fx, y: fy, pin: true };
        }
        return { x: pic.width / 2, y: pic.height / 2, pin: false };
    };

    Sprite_DTWarpViewer.prototype.startLaunch = function () {
        this._launch = 0;
        this._launchFrom = this._zoom;
        this._duration = 0;
    };

    Sprite_DTWarpViewer.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._picture && !this.isPictureReady()) {
            this._waiting = true;
        } else if (this._waiting) {
            this._waiting = false;
            this._zoomTo = this.baseZoom();
            this._zoom = this._zoomTo;
            this._dirty = true;
        }
        if (this._duration > 0 && this._tick < this._duration) {
            this._tick++;
            this._zoom = this._zoomFrom + (this._zoomTo - this._zoomFrom) * ease(this._tick / this._duration);
            this._dirty = true;
        }
        if (this._launch >= 0 && this._launch < LAUNCH_FRAMES) {
            this._launch++;
            var k = this._launch / LAUNCH_FRAMES;
            this._zoom = this._launchFrom * (1 + 0.8 * ease(k));
            this._flash.opacity = 220 * Math.max(0, (k - 0.4) / 0.6);
            this._dirty = true;
        }
        if (this._dirty && this._vw > 0) {
            this._dirty = false;
            this.redraw();
        }
        this.updatePin();
    };

    Sprite_DTWarpViewer.prototype.updatePin = function () {
        var show = this._hasPin;
        this._marker.visible = show;
        this._pulse.visible = show;
        if (!show) return;
        this._marker.x = this._pulse.x = this._pinX;
        this._marker.y = this._pulse.y = this._pinY;
        var t = this._launch >= 0 ? (this._launch % 13) / 13 : (Graphics.frameCount % 54) / 54;
        this._pulse.scale.x = this._pulse.scale.y = 0.35 + t * 1.15;
        this._pulse.opacity = 255 * (1 - t);
    };

    Sprite_DTWarpViewer.prototype.redraw = function () {
        var b = this.bitmap;
        var w = this._vw;
        var h = this._vh;
        var ctx = b._context;
        b.clear();
        ctx.save();
        roundRectPath(ctx, 0, 0, w, h, VIEW_RADIUS);
        ctx.clip();
        b.fillRect(0, 0, w, h, '#050c1a');
        this._hasPin = false;
        if (this.isPictureReady()) {
            this.drawMap(b, w, h);
        } else {
            this.drawPlaceholder(b, w, h);
        }
        // Sombra nas bordas (foco no centro).
        var grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
        grad.addColorStop(0, 'rgba(2, 6, 16, 0)');
        grad.addColorStop(1, 'rgba(2, 6, 16, 0.62)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        UI.fillRoundRect(b, 1, 1, w - 2, h - 2, VIEW_RADIUS, null, UI.ACCENT_SOFT, 2);
        UI.drawCorners(b, 4, 4, w - 8, h - 8, 12, UI.ACCENT);
        b._setDirty();
    };

    Sprite_DTWarpViewer.prototype.drawMap = function (b, w, h) {
        var ctx = b._context;
        var pic = this._picture;
        var pw = pic.width;
        var ph = pic.height;
        var z = this._zoom;
        var f = this.focus();
        var sw = w / z;
        var sh = h / z;
        var sx = sw >= pw ? (pw - sw) / 2 : Math.max(0, Math.min(pw - sw, f.x - sw / 2));
        var sy = sh >= ph ? (ph - sh) / 2 : Math.max(0, Math.min(ph - sh, f.y - sh / 2));
        if (z >= 1) {
            sx = Math.round(sx * z) / z;
            sy = Math.round(sy * z) / z;
        }
        var x0 = Math.max(0, sx);
        var y0 = Math.max(0, sy);
        var x1 = Math.min(pw, sx + sw);
        var y1 = Math.min(ph, sy + sh);
        if (x1 > x0 && y1 > y0) {
            ctx.imageSmoothingEnabled = z < 0.999;
            ctx.drawImage(pic._image || pic._canvas, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * z, (y0 - sy) * z, (x1 - x0) * z, (y1 - y0) * z);
        }
        // Tom do painel por cima da imagem.
        b.fillRect(0, 0, w, h, 'rgba(8, 24, 48, 0.22)');
        // Grade alinhada aos tiles (some quando o zoom deixa os tiles miudos).
        var t = this.tileSize();
        var step = t * z;
        if (step >= 12) {
            var gx = (Math.ceil(sx / t) * t - sx) * z;
            var gy = (Math.ceil(sy / t) * t - sy) * z;
            for (; gx < w; gx += step) b.fillRect(Math.round(gx), 0, 1, h, 'rgba(79, 216, 255, 0.07)');
            for (; gy < h; gy += step) b.fillRect(0, Math.round(gy), w, 1, 'rgba(79, 216, 255, 0.07)');
        }
        if (!f.pin) return;
        var px = Math.round((f.x - sx) * z);
        var py = Math.round((f.y - sy) * z);
        var gap = 16;
        var line = 'rgba(79, 216, 255, 0.38)';
        if (px - gap > 0) b.fillRect(0, py, px - gap, 1, line);
        if (px + gap < w) b.fillRect(px + gap, py, w - px - gap, 1, line);
        if (py - gap > 0) b.fillRect(px, 0, 1, py - gap, line);
        if (py + gap < h) b.fillRect(px, py + gap, 1, h - py - gap, line);
        this._pinX = px;
        this._pinY = py;
        this._hasPin = true;
    };

    // Sem imagem: grade e o icone do ponto apagado.
    Sprite_DTWarpViewer.prototype.drawPlaceholder = function (b, w, h) {
        var x;
        var y;
        for (x = 0; x < w; x += 24) b.fillRect(x, 0, 1, h, 'rgba(79, 216, 255, 0.06)');
        for (y = 0; y < h; y += 24) b.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.06)');
        b.paintOpacity = 90;
        drawIconCrisp(b, pointIcon(this._point), Math.floor(w / 2) - 32, Math.floor(h / 2) - 32, 64);
        b.paintOpacity = 255;
    };

    //=========================================================================
    // Window_DTWarpDetail — previa, nome, descricao e origem -> destino
    //=========================================================================

    function Window_DTWarpDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTWarpDetail.prototype = Object.create(Window_Base.prototype);
    Window_DTWarpDetail.prototype.constructor = Window_DTWarpDetail;

    Window_DTWarpDetail.prototype.initialize = function (x, y, width, height) {
        this._point = null;
        this._index = -1;
        this._total = 0;
        this._key = null;
        this._route = null;
        this._launching = false;
        this._dtTextY = 0;
        this._dtFontSize = 0;
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachCorners(this);
        this._viewer = new Sprite_DTWarpViewer();
        this.addChild(this._viewer);
        this._routeDot = UI.createDotSprite(UI.ACCENT);
        this._routeDot.visible = false;
        this.addChild(this._routeDot);
    };

    Window_DTWarpDetail.prototype.standardPadding = function () {
        return DETAIL_PAD;
    };

    Window_DTWarpDetail.prototype.standardFontSize = function () {
        return this._dtFontSize || TEXT_SIZE;
    };

    // O RS_MessageAlign ignoraria o x pedido no drawTextEx.
    Window_DTWarpDetail.prototype.processAlign = function () {
    };

    Window_DTWarpDetail.prototype.wordwrapWidth = function () {
        return this.contents.width - MARGIN * 2;
    };

    Window_DTWarpDetail.prototype.setPoint = function (p, index, total) {
        var key = p ? p.id + '|' + index + '/' + total : '-';
        if (key === this._key) return;
        var changed = !this._point || !p || this._point.id !== p.id || this._key === null;
        this._key = key;
        this._point = p;
        this._index = index;
        this._total = total;
        this.refresh(changed);
    };

    // A previa ocupa o que sobra; com descricao, fica mais baixa.
    Window_DTWarpDetail.prototype.layout = function () {
        var c = this.contents;
        var descH = this._point && stripCodes(this._point.description) ? DESC_H : 0;
        var vh = c.height - MARGIN - 12 - INFO_H - descH - 12 - ROUTE_H;
        var infoY = MARGIN + vh + 12;
        return {
            vx: MARGIN,
            vy: MARGIN,
            vw: c.width - MARGIN * 2,
            vh: vh,
            infoY: infoY,
            descY: infoY + INFO_H,
            descH: descH,
            routeY: c.height - ROUTE_H
        };
    };

    Window_DTWarpDetail.prototype.refresh = function (animate) {
        if (!this.contents) return;
        var L = this.layout();
        var p = this._point;
        this._viewer.x = this.padding + L.vx;
        this._viewer.y = this.padding + L.vy;
        this._viewer.setSize(L.vw, L.vh);
        this._viewer.setPoint(p, p ? destinationOf(p) : null, animate !== false);
        var c = this.contents;
        c.clear();
        this.resetFontSettings();
        this._route = null;
        if (!p) return;
        this.drawInfo(p, L.infoY);
        if (L.descH) this.drawDescription(p, L.descY, L.descH);
        this.drawRoute(p, L.routeY);
    };

    Window_DTWarpDetail.prototype.drawInfo = function (p, y) {
        var c = this.contents;
        var w = c.width - MARGIN * 2;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('PONTO DE TELETRANSPORTE', MARGIN, y, w, 18);
        if (this._total > 1 && this._index >= 0) {
            c.textColor = UI.MUTED;
            c.drawText(pad2(this._index + 1) + ' / ' + pad2(this._total), MARGIN, y, w, 18, 'right');
        }
        fitFont(c, p.name, w, 26, 16);
        c.textColor = '#ffffff';
        c.drawText(p.name, MARGIN, y + 18, w, 36);
        var sub = [p.area, p.server].filter(function (s) {
            return !!s;
        }).join('  ·  ');
        if (sub) {
            fitFont(c, sub, w, 15, 11);
            c.textColor = UI.MUTED;
            c.drawText(sub, MARGIN, y + 54, w, 22);
        }
        this.resetFontSettings();
    };

    // Descricao que nao cabe: fonte menor (os textos sao curtos).
    Window_DTWarpDetail.prototype.drawDescription = function (p, y, h) {
        var c = this.contents;
        c.fillRect(MARGIN, y + 2, c.width - MARGIN * 2, 1, 'rgba(255, 255, 255, 0.14)');
        var top = y + 12;
        var size = TEXT_SIZE;
        for (;;) {
            this._dtFontSize = size;
            c.clearRect(0, top, c.width, y + h - top);
            var bottom = this.drawFlow(p.description, MARGIN, top);
            if (bottom <= y + h + 6 || size <= MIN_TEXT_SIZE) break;
            size--;
        }
        this._dtFontSize = 0;
        this.resetFontSettings();
    };

    // Origem a esquerda, destino a direita e um ponto correndo entre eles.
    Window_DTWarpDetail.prototype.drawRoute = function (p, y) {
        var c = this.contents;
        var w = c.width - MARGIN * 2;
        var h = ROUTE_H;
        var pad = 14;
        var colW = Math.floor((w - pad * 2) * 0.38);
        UI.fillRoundRect(c, MARGIN, y, w, h, 12, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1.5);
        var origin = originPoint();
        var originName = origin ? origin.name : ($gameMap.displayName() || '-');
        var lx = MARGIN + pad;
        c.fontSize = 11;
        c.textColor = UI.MUTED;
        c.drawText('ORIGEM', lx, y + 7, colW, 16);
        fitFont(c, originName, colW, 16, 11);
        c.textColor = '#d8e4f0';
        c.drawText(originName, lx, y + 23, colW, 24);
        var rx = MARGIN + w - pad - colW;
        if (isOrigin(p)) {
            drawStylePill(c, 'VOCÊ ESTÁ AQUI', MARGIN + w - pad, y + (h - 22) / 2, 22, HERE, 11, true);
            this.resetFontSettings();
            return;
        }
        c.fontSize = 11;
        c.textColor = UI.ACCENT;
        c.drawText('DESTINO', rx, y + 7, colW, 16, 'right');
        fitFont(c, p.name, colW, 16, 11);
        c.textColor = '#ffffff';
        c.drawText(p.name, rx, y + 23, colW, 24, 'right');
        var x0 = lx + colW + 12;
        var x1 = rx - 12;
        var cy = y + Math.floor(h / 2);
        if (x1 - x0 > 30) {
            drawRing(c, x0 + 4, cy, 4, UI.ACCENT_SOFT, 2, null);
            for (var dx = x0 + 12; dx < x1 - 12; dx += 8) c.fillRect(dx, cy - 1, 4, 2, 'rgba(79, 216, 255, 0.45)');
            drawArrow(c, x1, cy, UI.ACCENT);
            this._route = { x0: x0 + 4, x1: x1 - 10, y: cy };
        }
        this.resetFontSettings();
    };

    // Icones no meio do texto (\i[n]) menores, para caberem na linha.
    // _checkWordWrapMode: o YEP_MessageCore esta so medindo uma palavra.
    Window_DTWarpDetail.prototype.processDrawIcon = function (iconIndex, textState) {
        if (!this._checkWordWrapMode) {
            var h = textState.height || this.lineHeight();
            UI.drawIconScaled(this.contents, iconIndex, textState.x + 1, textState.y + Math.floor((h - INLINE_ICON) / 2), INLINE_ICON);
        }
        textState.x += INLINE_ICON + 4;
    };

    // Guarda onde o texto terminou (o drawTextEx so devolve a largura).
    Window_DTWarpDetail.prototype.processNewLine = function (textState) {
        Window_Base.prototype.processNewLine.call(this, textState);
        if (!this._checkWordWrapMode) this._dtTextY = Math.max(this._dtTextY, textState.y);
    };

    // Texto com codigos e quebra automatica; devolve o y logo abaixo dele.
    Window_DTWarpDetail.prototype.drawFlow = function (text, x, y) {
        this._dtTextY = y;
        this.drawTextEx('<WordWrap>' + text, x, y);
        return this._dtTextY + this.standardFontSize() + 8;
    };

    Window_DTWarpDetail.prototype.startLaunch = function () {
        this._launching = true;
        this._viewer.startLaunch();
    };

    Window_DTWarpDetail.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        this.updateRouteDot();
    };

    Window_DTWarpDetail.prototype.updateRouteDot = function () {
        var dot = this._routeDot;
        var r = this._route;
        dot.visible = !!r;
        if (!r) return;
        var period = this._launching ? 16 : 64;
        var t = (Graphics.frameCount % period) / period;
        dot.x = this.padding + r.x0 + (r.x1 - r.x0) * ease(t);
        dot.y = this.padding + r.y;
        dot.opacity = t < 0.8 ? 255 : 255 * (1 - (t - 0.8) / 0.2);
    };

    //=========================================================================
    // Moldura das telas DT: fundo, cabecalho, rodape com dica, varredura e
    // animacoes de entrada/saida (como no DT_RequestBank)
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) * 0.42);
        var detailX = EDGE + listW + GAP;
        return {
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    // Janelas com skinWindow desenham o painel 3 px para dentro.
    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function createChrome(scene, info) {
        scene._dtFrame = 0;
        scene._dtFade = 0;
        scene._dtOutro = null;
        scene._dtHintText = null;
        scene._dtHeaderKey = null;
        var index = scene.getChildIndex(scene._windowLayer);
        scene._dtDimmer = UI.createMenuBackdrop();
        scene.addChildAt(scene._dtDimmer, index++);
        scene._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, info);
        scene._dtHeader.alpha = 0;
        scene.addChildAt(scene._dtHeader, index++);
        var f = scene._dtLayout.footer;
        scene._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        scene._dtFooter.x = f.x;
        scene._dtFooter.y = f.y;
        scene._dtFooter.opacity = 0;
        scene.addChildAt(scene._dtFooter, index++);
        scene._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        scene._dtFooterDot.x = f.x + 18;
        scene._dtFooterDot.y = f.y + f.h / 2;
        scene._dtFooterDot.opacity = 0;
        scene.addChildAt(scene._dtFooterDot, index++);
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        scene._dtScanline = new Sprite(bmp);
        scene._dtScanline.opacity = 0;
        scene.addChild(scene._dtScanline);
    }

    // Janela que entra deslizando (dx) e sai para o mesmo lado.
    function addSlide(scene, win, dx, delay) {
        scene._dtSlides = scene._dtSlides || [];
        win._dtOutroDir = dx < 0 ? -1 : 1;
        win.alpha = 0;
        scene._dtSlides.push({ win: win, x: win.x, dx: dx, delay: delay });
    }

    function setHint(scene, text) {
        if (scene._dtHintText === text) return;
        scene._dtHintText = text;
        var bmp = scene._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    }

    function updateChrome(scene, hint) {
        if (!scene._dtHeader) return;
        scene._dtFrame++;
        if (scene._dtOutro !== null) {
            updateOutro(scene);
        } else {
            updateIntro(scene);
        }
        var key = scene.dtHeaderKey ? scene.dtHeaderKey() : '';
        if (key !== scene._dtHeaderKey) {
            scene._dtHeaderKey = key;
            scene._dtHeader.refresh();
        }
        setHint(scene, hint);
        scene._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * scene._dtFade;
    }

    function updateIntro(scene) {
        var f = scene._dtFrame;
        if (f > INTRO_FRAMES + 20) return;
        var e0 = ease(f / 14);
        scene._dtHeader.alpha = e0;
        scene._dtFooter.opacity = 255 * e0;
        scene._dtFade = e0;
        (scene._dtSlides || []).forEach(function (s) {
            var e = ease((f - s.delay) / 18);
            s.win.x = s.x + Math.round((1 - e) * s.dx);
            s.win.alpha = e;
        });
        var line = scene._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false.
    function startOutro(scene) {
        if (!scene._dtHeader || scene._dtOutro !== null) return;
        scene._dtOutro = 0;
        var from = { header: scene._dtHeader.alpha, windows: [] };
        scene._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha, dir: win._dtOutroDir || 0 });
        });
        scene._dtOutroFrom = from;
    }

    function updateOutro(scene) {
        var f = Math.min(++scene._dtOutro, OUTRO_FRAMES);
        var from = scene._dtOutroFrom;
        var kSide = 1 - ease(f / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        from.windows.forEach(function (e) {
            e.win.x = e.x + Math.round((1 - kSide) * 40 * e.dir);
            e.win.alpha = e.alpha * kSide;
        });
        scene._dtHeader.alpha = from.header * kAll;
        scene._dtFade = kAll;
        scene._dtFooter.opacity = 255 * kAll;
        scene._dtDimmer.opacity = 255 * kAll;
        var line = scene._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    function chromeBusy(scene) {
        return scene._dtOutro !== null && scene._dtOutro !== undefined && scene._dtOutro < OUTRO_FRAMES;
    }

    //=========================================================================
    // Scene_DTWarp
    //=========================================================================

    function Scene_DTWarp() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTWarp.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTWarp.prototype.constructor = Scene_DTWarp;

    // As imagens carregam antes de a cena comecar (troca de ponto sem atraso).
    Scene_DTWarp.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        availablePoints().forEach(function (p) {
            if (p.picture) ImageManager.reservePicture(p.picture);
        });
        this._dtLaunch = 0;
        this._dtTarget = null;
        this._dtLayout = makeLayout();
        this.createDTWindows();
        var scene = this;
        createChrome(this, {
            icon: _headerIcon,
            tag: _headerTag,
            title: _title,
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return [];
            }
        });
    };

    Scene_DTWarp.prototype.createDTWindows = function () {
        var L = this._dtLayout;

        var lr = skinRect(L.list);
        this._listWindow = new Window_DTWarpList(lr.x, lr.y, lr.w, lr.h);
        this._listWindow.setHandler('ok', this.onListOk.bind(this));
        this._listWindow.setHandler('cancel', this.popScene.bind(this));
        this.addWindow(this._listWindow);
        addSlide(this, this._listWindow, -40, 6);

        var dr = skinRect(L.detail);
        this._detailWindow = new Window_DTWarpDetail(dr.x, dr.y, dr.w, dr.h);
        this.addWindow(this._detailWindow);
        addSlide(this, this._detailWindow, 40, 9);
    };

    // Icones e cores do windowskin so estao prontos aqui.
    Scene_DTWarp.prototype.start = function () {
        Scene_MenuBase.prototype.start.call(this);
        this._listWindow.refresh();
        this._listWindow.selectInitial($gameTemp._dtWarpLast);
        this._listWindow.activate();
        this._detailWindow._key = null;
        this.syncDetail();
        this._dtHeader.refresh();
    };

    Scene_DTWarp.prototype.dtHeaderSubtitle = function () {
        var points = availablePoints();
        var servers = [];
        points.forEach(function (p) {
            if (servers.indexOf(p.server) < 0) servers.push(p.server);
        });
        var n = points.filter(function (p) {
            return !isOrigin(p);
        }).length;
        var text = n === 0 ? 'Nenhum outro ponto liberado' : countText(n, 'destino liberado', 'destinos liberados');
        if (servers.length > 1) text += '  ·  ' + servers.length + ' servidores';
        return text;
    };

    Scene_DTWarp.prototype.dtHeaderKey = function () {
        return this.dtHeaderSubtitle();
    };

    Scene_DTWarp.prototype.syncDetail = function () {
        var list = this._listWindow;
        var p = list.point();
        this._detailWindow.setPoint(p, p ? list.pointIndex(p) : -1, list.pointCount());
    };

    // Confirmar: zoom no destino e a tela fecha; a viagem roda no mapa.
    // Na proxima vez, o cursor comeca no ponto de onde o jogador saiu.
    Scene_DTWarp.prototype.onListOk = function () {
        var p = this._listWindow.point();
        if (!p) {
            this._listWindow.activate();
            return;
        }
        $gameTemp._dtWarpLast = $gameTemp._dtWarpOrigin;
        this._dtTarget = p.id;
        this._dtLaunch = LAUNCH_FRAMES;
        this._detailWindow.startLaunch();
    };

    Scene_DTWarp.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        if (this._dtLaunch > 0) {
            this._dtLaunch--;
            if (this._dtLaunch === 0) {
                $gameTemp._dtWarpChoice = this._dtTarget;
                this.popScene();
            }
        } else if (!this._dtTarget) {
            this.syncDetail();
        }
        updateChrome(this, this.dtHint());
    };

    Scene_DTWarp.prototype.dtHint = function () {
        if (this._dtTarget) return this._dtHintText || '';
        var list = this._listWindow;
        var parts = [];
        if (list.pointCount() > 1) parts.push('Cima / Baixo: escolher');
        if (list.isCurrentItemEnabled()) parts.push('Confirmar: teletransportar');
        parts.push('Cancelar: sair');
        return parts.join('      ');
    };

    Scene_DTWarp.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        if (!this._dtTarget) {
            var p = this._listWindow.point();
            if (p) $gameTemp._dtWarpLast = p.id;
        }
        startOutro(this);
    };

    Scene_DTWarp.prototype.isBusy = function () {
        return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
    };

    Scene_DTWarp.prototype.terminate = function () {
        Scene_MenuBase.prototype.terminate.call(this);
        $gameTemp._dtWarpOpen = false;
    };

    //=========================================================================
    // Animacao da viagem (Visual DigiTati)
    //   Saida:   anel e feixe no jogador, que clareia, vira uma linha de dados
    //            e some; blocos de 1 tile cobrem a tela a partir dele e o
    //            painel mostra o destino.
    //   Chegada: o mesmo painel (a transferencia acontece por baixo), a barra
    //            completa, os blocos se abrem a partir do jogador e ele se
    //            materializa no feixe.
    // A logica roda a 60 atualizacoes/s (o FPSLimit so limita o desenho).
    //=========================================================================

    var FX_CHARGE = 34;         // feixe subindo e jogador clareando
    var FX_VANISH = 14;         // jogador vira uma linha e some
    var FX_WAVE_AT = 48;        // saida: onda de blocos (depois de ele sumir)
    var FX_WAVE = 24;           // onda do jogador ate o canto mais longe
    var FX_CELL = 10;           // vida de cada bloco
    var FX_PANEL_AT = 64;
    var FX_PANEL = 14;
    var FX_COVERED = FX_WAVE_AT + FX_WAVE + 4 + FX_CELL + 2;
    var FX_BAR_SPLIT = 0.6;     // parte da barra feita antes da transferencia
    var FX_HOLD_LIMIT = 300;    // coberta e sem transferencia: desiste
    var FX_RELEASE = 16;
    var FX_IN_BAR = 16;         // chegada: barra completa
    var FX_IN_PANEL = 14;       // chegada: painel sai
    var FX_IN_WAVE_AT = 20;
    var FX_MAT_AT = 30;         // feixe descendo
    var FX_FORM_AT = 50;        // jogador se formando
    var FX_FORM = 30;
    var FX_IN_END = 94;
    var FX_DARK_FADE_AT = 20;   // chegada com a tela escura: tudo some no preto
    var FX_DARK_END = 36;
    var FX_SPARKS = 48;
    var PANEL_W = 440;
    var PANEL_H = 164;

    var _fx = null;             // { stage: 'out' | 'covered' | 'in', info }
    var _charK = 0;             // jogador e seguidores: 0 normal, 1 sumido
    var _fxFallback = false;    // animacao falhou: fade preto simples

    function clamp01(t) {
        return Math.max(0, Math.min(1, t));
    }

    function easeIn(t) {
        t = clamp01(t);
        return t * t * t;
    }

    function easeInOut(t) {
        t = clamp01(t);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function frac(v) {
        return v - Math.floor(v);
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function playSeData(se) {
        if (se && se.name) AudioManager.playSe(se);
    }

    // O MPP_EncounterEffect define Bitmap#destroy, que quebra se chamado duas
    // vezes no mesmo bitmap; so destroi enquanto o canvas ainda existe.
    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    //--- Bitmaps fixos (feitos uma vez, nunca destruidos) ---

    var _fxCache = {};

    function cached(key, make) {
        if (!_fxCache[key]) _fxCache[key] = make();
        return _fxCache[key];
    }

    // Anel do chao: dois circulos, marcas e tres arcos claros.
    function makeRingBitmap() {
        var b = new Bitmap(128, 128);
        var ctx = b._context;
        var c = 64;
        var i;
        ctx.save();
        var glow = ctx.createRadialGradient(c, c, 0, c, c, 44);
        glow.addColorStop(0, 'rgba(79, 216, 255, 0.45)');
        glow.addColorStop(1, 'rgba(79, 216, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(c, c, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = UI.ACCENT;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c, c, 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(79, 216, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(c, c, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = UI.ACCENT;
        ctx.lineWidth = 2;
        for (i = 0; i < 16; i++) {
            var a = i * Math.PI / 8;
            ctx.beginPath();
            ctx.moveTo(c + Math.cos(a) * 44, c + Math.sin(a) * 44);
            ctx.lineTo(c + Math.cos(a) * 50, c + Math.sin(a) * 50);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(205, 245, 255, 0.95)';
        ctx.lineWidth = 5;
        for (i = 0; i < 3; i++) {
            var s = i * Math.PI * 2 / 3;
            ctx.beginPath();
            ctx.arc(c, c, 60, s, s + 0.7);
            ctx.stroke();
        }
        ctx.restore();
        b._setDirty();
        return b;
    }

    function makeShockBitmap() {
        var b = new Bitmap(128, 128);
        drawRing(b, 64, 64, 58, 'rgba(191, 240, 255, 0.95)', 4, null);
        return b;
    }

    // Feixe vertical: mais forte no meio, sumindo no alto. core = filete claro.
    function makeBeamBitmap(core) {
        var w = 64;
        var h = 256;
        var b = new Bitmap(w, h);
        var ctx = b._context;
        var gx = ctx.createLinearGradient(0, 0, w, 0);
        if (core) {
            gx.addColorStop(0, 'rgba(255, 255, 255, 0)');
            gx.addColorStop(0.38, 'rgba(225, 250, 255, 0)');
            gx.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
            gx.addColorStop(0.62, 'rgba(225, 250, 255, 0)');
            gx.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
            gx.addColorStop(0, 'rgba(79, 216, 255, 0)');
            gx.addColorStop(0.25, 'rgba(79, 216, 255, 0.22)');
            gx.addColorStop(0.5, 'rgba(160, 238, 255, 0.8)');
            gx.addColorStop(0.75, 'rgba(79, 216, 255, 0.22)');
            gx.addColorStop(1, 'rgba(79, 216, 255, 0)');
        }
        ctx.fillStyle = gx;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-in';
        var gy = ctx.createLinearGradient(0, 0, 0, h);
        gy.addColorStop(0, 'rgba(0, 0, 0, 0)');
        gy.addColorStop(0.45, 'rgba(0, 0, 0, 1)');
        gy.addColorStop(1, 'rgba(0, 0, 0, 1)');
        ctx.fillStyle = gy;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        b._setDirty();
        return b;
    }

    // Bit de dados (quadradinho claro com borda ciano).
    function makeSparkBitmap() {
        var b = new Bitmap(8, 8);
        b.fillRect(0, 0, 8, 8, 'rgba(79, 216, 255, 0.55)');
        b.fillRect(2, 2, 4, 4, '#e6fbff');
        return b;
    }

    function makeBarBitmap(width) {
        var b = new Bitmap(Math.max(1, width), 6);
        b.gradientFillRect(0, 0, b.width, 6, '#2a7fff', UI.ACCENT);
        return b;
    }

    //--- Bitmaps de cada transicao ---

    // Fundo dos blocos: grade alinhada aos tiles do mapa.
    function drawFxBackdrop(b, ox, oy, tw, th) {
        var w = b.width;
        var h = b.height;
        var ctx = b._context;
        var x;
        var y;
        b.fillAll('rgb(4, 9, 20)');
        var glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
        glow.addColorStop(0, 'rgba(79, 216, 255, 0.16)');
        glow.addColorStop(1, 'rgba(79, 216, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        for (x = ox; x < w; x += tw) b.fillRect(x, 0, 1, h, 'rgba(79, 216, 255, 0.08)');
        for (y = oy; y < h; y += th) b.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.08)');
        for (y = 0; y < h; y += 4) b.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.025)');
        b.gradientFillRect(0, 0, w, 90, 'rgba(0, 0, 0, 0.45)', 'rgba(0, 0, 0, 0)', true);
        b.gradientFillRect(0, h - 90, w, 90, 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.45)', true);
    }

    function makeCellFrame(tw, th) {
        var b = new Bitmap(tw, th);
        UI.fillRoundRect(b, 2, 2, tw - 4, th - 4, 6, 'rgba(79, 216, 255, 0.2)', UI.ACCENT, 2);
        return b;
    }

    // Painel: icone, etiqueta, destino, area, rota (origem -> destino) e a
    // barra (o preenchimento e o % sao sprites).
    function drawFxPanel(b, info) {
        var w = b.width;
        UI.fillRoundRect(b, 2, 2, w - 4, b.height - 4, 14, 'rgba(8, 16, 34, 0.95)', UI.ACCENT_SOFT, 2);
        UI.drawCorners(b, 6, 6, w - 12, b.height - 12, 12, UI.ACCENT);
        UI.fillRoundRect(b, 18, 18, 60, 60, 12, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        drawIconCrisp(b, info.icon, 24, 24, 48);
        var tx = 92;
        var tw = w - tx - 18;
        fitFont(b, _headerTag, tw, 13, 10);
        b.textColor = UI.ACCENT;
        b.drawText(_headerTag, tx, 14, tw, 18);
        fitFont(b, info.name, tw, 28, 16);
        b.textColor = '#ffffff';
        b.drawText(info.name, tx, 32, tw, 36);
        if (info.sub) {
            fitFont(b, info.sub, tw, 14, 10);
            b.textColor = UI.MUTED;
            b.drawText(info.sub, tx, 66, tw, 20);
        }
        var ry = 106;
        fitFont(b, info.origin, 160, 13, 10);
        var ow = Math.min(160, Math.ceil(b.measureTextWidth(info.origin)));
        b.textColor = '#d8e4f0';
        b.drawText(info.origin, 18, ry - 10, ow + 2, 20);
        var x0 = 18 + ow + 14;
        var x1 = w - 30;
        drawRing(b, x0, ry, 4, UI.ACCENT_SOFT, 2, null);
        for (var dx = x0 + 10; dx < x1 - 16; dx += 8) b.fillRect(dx, ry - 1, 4, 2, 'rgba(79, 216, 255, 0.45)');
        drawArrow(b, x1 - 6, ry, UI.ACCENT);
        drawRing(b, x1 + 5, ry, 5, UI.ACCENT, 2, 'rgba(79, 216, 255, 0.25)');
        var barW = w - 18 - 74;
        UI.fillRoundRect(b, 18, 134, barW, 6, 3, 'rgba(255, 255, 255, 0.12)', null);
        return { routeX0: x0 + 4, routeX1: x1 - 16, routeY: ry, barX: 18, barY: 134, barW: barW };
    }

    //=========================================================================
    // Sprite_DTWarpFx — saida ('out') e chegada ('in')
    //=========================================================================

    function Sprite_DTWarpFx() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTWarpFx.prototype = Object.create(Sprite.prototype);
    Sprite_DTWarpFx.prototype.constructor = Sprite_DTWarpFx;

    Sprite_DTWarpFx.prototype.initialize = function (mode, info) {
        Sprite.prototype.initialize.call(this);
        this._mode = mode;
        this._info = info;
        this._tick = 0;
        this._hold = 0;
        this._release = 0;
        this._broken = false;
        this._bitmaps = [];
        this._w = Graphics.width;
        this._h = Graphics.height;
        this._pct = -1;
        this._cellsSettled = false;
        this._sparks = [];
        this.createCover();
        this.createField();
        this.createPanel();
        this._flash = new Sprite(this.own(new Bitmap(8, 8)));
        this._flash.bitmap.fillAll('#bff0ff');
        this._flash.scale.x = this._w / 8;
        this._flash.scale.y = this._h / 8;
        this._flash.blendMode = Graphics.BLEND_ADD;
        this._flash.opacity = 0;
        this.addChild(this._flash);
        this.createBeam();
        // Chegada com "Escurecer antes" (ex.: cutscene): a tela ja esta preta
        // por baixo; o painel so fecha e o evento do mapa clareia.
        this._dark = mode === 'in' && $gameScreen.brightness() <= 0;
        if (mode === 'in') _charK = this._dark ? 0 : 1;
        this.applyState();
    };

    Sprite_DTWarpFx.prototype.own = function (bitmap) {
        this._bitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTWarpFx.prototype.isOut = function () {
        return this._mode === 'out';
    };

    // Centro do corpo do jogador na tela (origem das ondas).
    Sprite_DTWarpFx.prototype.playerPoint = function () {
        return { x: $gamePlayer.screenX(), y: $gamePlayer.screenY() - 24 };
    };

    // Blocos alinhados aos tiles; o atraso de cada um e a distancia ate o
    // jogador (a onda sai dele e vai ate os cantos).
    Sprite_DTWarpFx.prototype.createCover = function () {
        var w = this._w;
        var h = this._h;
        var tw = $gameMap.tileWidth();
        var th = $gameMap.tileHeight();
        var ox = -Math.round(frac($gameMap.displayX()) * tw);
        var oy = -Math.round(frac($gameMap.displayY()) * th);
        var back = this.own(new Bitmap(w, h));
        drawFxBackdrop(back, ox, oy, tw, th);
        var frameBitmap = this.own(makeCellFrame(tw, th));
        var layer = new Sprite();
        var frames = new Sprite();
        var p = this.playerPoint();
        var far = Math.max(1, Math.sqrt(Math.pow(Math.max(p.x, w - p.x), 2) + Math.pow(Math.max(p.y, h - p.y), 2)));
        var start = this.isOut() ? FX_WAVE_AT : FX_IN_WAVE_AT;
        this._cells = [];
        for (var y = oy; y < h; y += th) {
            for (var x = ox; x < w; x += tw) {
                var x0 = Math.max(0, x);
                var y0 = Math.max(0, y);
                var x1 = Math.min(w, x + tw);
                var y1 = Math.min(h, y + th);
                if (x1 <= x0 || y1 <= y0) continue;
                var cx = (x0 + x1) / 2;
                var cy = (y0 + y1) / 2;
                var cell = new Sprite(back);
                cell.setFrame(x0, y0, x1 - x0, y1 - y0);
                cell.anchor.x = 0.5;
                cell.anchor.y = 0.5;
                cell.x = cx;
                cell.y = cy;
                layer.addChild(cell);
                var frame = new Sprite(frameBitmap);
                frame.anchor.x = 0.5;
                frame.anchor.y = 0.5;
                frame.x = cx;
                frame.y = cy;
                frame.blendMode = Graphics.BLEND_ADD;
                frame.visible = false;
                frames.addChild(frame);
                var dist = Math.sqrt((cx - p.x) * (cx - p.x) + (cy - p.y) * (cy - p.y)) / far;
                this._cells.push({
                    cell: cell,
                    frame: frame,
                    baseY: cy,
                    sx: (x1 - x0) / tw,
                    sy: (y1 - y0) / th,
                    at: start + dist * FX_WAVE + Math.random() * 4
                });
            }
        }
        layer.addChild(frames);
        this.addChild(layer);
    };

    Sprite_DTWarpFx.prototype.createField = function () {
        var title = window.DT_TitleScreen;
        this._field = null;
        if (_digimojiPower <= 0 || !title || !title.DigimojiField) return;
        this._field = new title.DigimojiField(this._w, this._h, _digimojiPower);
        // Na chegada a chuva ja tem que estar cheia, como no fim da saida.
        this._field.prewarm(this.isOut() ? 24 : 90);
        this.addChild(this._field);
    };

    Sprite_DTWarpFx.prototype.createPanel = function () {
        var b = this.own(new Bitmap(PANEL_W, PANEL_H));
        var L = drawFxPanel(b, this._info);
        var panel = new Sprite();
        panel.x = this._w / 2;
        panel.y = this._h / 2;
        var ox = -PANEL_W / 2;
        var oy = -PANEL_H / 2;
        var body = new Sprite(b);
        body.x = ox;
        body.y = oy;
        panel.addChild(body);
        this._barFill = new Sprite(this.own(makeBarBitmap(L.barW)));
        this._barFill.x = ox + L.barX;
        this._barFill.y = oy + L.barY;
        panel.addChild(this._barFill);
        this._pctSprite = new Sprite(this.own(new Bitmap(56, 20)));
        this._pctSprite.x = ox + PANEL_W - 18 - 56;
        this._pctSprite.y = oy + L.barY - 7;
        panel.addChild(this._pctSprite);
        this._routeDot = UI.createDotSprite(UI.ACCENT);
        this.own(this._routeDot.bitmap);
        this._routeDot.y = oy + L.routeY;
        panel.addChild(this._routeDot);
        this._panelL = L;
        this._panelOx = ox;
        this._panel = panel;
        this.addChild(panel);
    };

    // Anel (embaixo dos personagens) e feixe + bits (em cima) no tilemap,
    // que ja ordena por z: acompanham o mapa e as camadas de tiles.
    Sprite_DTWarpFx.prototype.createBeam = function () {
        var scene = SceneManager._scene;
        var tilemap = scene && scene._spriteset ? scene._spriteset._tilemap : null;
        if (!tilemap) return;
        var ground = new Sprite();
        ground.z = 1;
        var disc = new Sprite();
        disc.scale.y = 0.36;
        ground.addChild(disc);
        this._ring = new Sprite(cached('ring', makeRingBitmap));
        this._shock = new Sprite(cached('shock', makeShockBitmap));
        [this._ring, this._shock].forEach(function (s) {
            s.anchor.x = 0.5;
            s.anchor.y = 0.5;
            s.blendMode = Graphics.BLEND_ADD;
            s.opacity = 0;
            disc.addChild(s);
        });
        var air = new Sprite();
        air.z = 9;
        this._beam = new Sprite(cached('beam', function () {
            return makeBeamBitmap(false);
        }));
        this._core = new Sprite(cached('core', function () {
            return makeBeamBitmap(true);
        }));
        [this._beam, this._core].forEach(function (s) {
            s.anchor.x = 0.5;
            s.anchor.y = 0;
            s.blendMode = Graphics.BLEND_ADD;
            s.visible = false;
            air.addChild(s);
        });
        for (var i = 0; i < FX_SPARKS; i++) {
            var s = new Sprite(cached('spark', makeSparkBitmap));
            s.anchor.x = 0.5;
            s.anchor.y = 0.5;
            s.blendMode = Graphics.BLEND_ADD;
            s.visible = false;
            air.addChild(s);
            this._sparks.push({ sprite: s, t: 0, life: 0 });
        }
        this._tilemap = tilemap;
        this._ground = ground;
        this._air = air;
        tilemap.addChild(ground);
        tilemap.addChild(air);
    };

    Sprite_DTWarpFx.prototype.isCovered = function () {
        return this.isOut() && this._tick >= FX_COVERED;
    };

    Sprite_DTWarpFx.prototype.isFinished = function () {
        if (this._broken) return true;
        if (this._release > 0) return this._release >= FX_RELEASE;
        return !this.isOut() && this._tick >= (this._dark ? FX_DARK_END : FX_IN_END);
    };

    // Enquanto true, o nome do mapa (DT_MapName) espera.
    Sprite_DTWarpFx.prototype.isCovering = function () {
        if (this.isFinished()) return false;
        return this.isOut() || this._tick < FX_FORM_AT + FX_FORM;
    };

    Sprite_DTWarpFx.prototype.update = function () {
        if (this._broken) return;
        try {
            Sprite.prototype.update.call(this);
            if (this._release > 0) {
                this.updateRelease();
                return;
            }
            this._tick++;
            if (this.isCovered()) {
                if (_fx && _fx.stage === 'out') _fx.stage = 'covered';
                // Coberta e sem transferencia (o evento parou?): devolve a tela.
                if (++this._hold > FX_HOLD_LIMIT) this.startRelease();
            }
            if (this._tick === 1) playSeData(this.isOut() ? _departSe : null);
            if (!this.isOut() && this._tick === FX_MAT_AT) playSeData(_arriveSe);
            this.applyState();
        } catch (e) {
            console.error('DT_WarpMenu: animacao da viagem interrompida.', e);
            this.breakDown();
        }
    };

    Sprite_DTWarpFx.prototype.applyState = function () {
        var t = this._tick;
        var out = this.isOut();
        if (this._dark) {
            // Blocos continuam cobrindo; a barra completa e tudo some no preto.
            this.updatePanel(t, false);
            this.alpha = 1 - clamp01((t - FX_DARK_FADE_AT) / (FX_DARK_END - FX_DARK_FADE_AT));
            return;
        }
        this.updateCells(t, out);
        this.updateField(t, out);
        this.updatePanel(t, out);
        this.updateFlash(t, out);
        this.updateBeam(t, out);
        this.updateSparks(t, out);
        this.updateCharacter(t, out);
    };

    Sprite_DTWarpFx.prototype.updateCells = function (t, out) {
        if (this._cellsSettled) return;
        var pending = 0;
        var cells = this._cells;
        for (var i = 0; i < cells.length; i++) {
            var c = cells[i];
            var k = (t - c.at) / FX_CELL;
            var cell = c.cell;
            var frame = c.frame;
            if (k <= 0) {
                pending++;
                cell.visible = !out;
                cell.opacity = 255;
                cell.scale.x = cell.scale.y = 1;
                cell.y = c.baseY;
                frame.visible = false;
                continue;
            }
            if (k >= 1) {
                cell.visible = out;
                cell.opacity = 255;
                cell.scale.x = cell.scale.y = 1;
                cell.y = c.baseY;
                frame.visible = false;
                continue;
            }
            pending++;
            var e = ease(k);
            cell.visible = true;
            if (out) {
                // Bloco entrando: cresce e assenta.
                cell.opacity = 255 * e;
                cell.scale.x = cell.scale.y = 0.55 + 0.45 * e;
                cell.y = c.baseY + 10 * (1 - e);
            } else {
                // Bloco saindo: encolhe e sobe.
                cell.opacity = 255 * (1 - e);
                cell.scale.x = cell.scale.y = 1 - 0.3 * e;
                cell.y = c.baseY - 14 * e;
            }
            frame.visible = true;
            frame.opacity = 255 * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7);
            frame.scale.x = c.sx * (out ? 1.15 - 0.15 * e : 1 - 0.15 * e);
            frame.scale.y = c.sy * (out ? 1.15 - 0.15 * e : 1 - 0.15 * e);
            frame.y = cell.y;
        }
        if (pending === 0) this._cellsSettled = true;
    };

    Sprite_DTWarpFx.prototype.updateField = function (t, out) {
        if (!this._field) return;
        this._field.alpha = out ? clamp01((t - (FX_WAVE_AT + FX_WAVE * 0.6)) / 18) :
            1 - clamp01((t - FX_IN_WAVE_AT) / 14);
        this._field.visible = this._field.alpha > 0;
    };

    Sprite_DTWarpFx.prototype.updatePanel = function (t, out) {
        var panel = this._panel;
        var a = out ? ease((t - FX_PANEL_AT) / FX_PANEL) : 1 - ease((t - FX_IN_PANEL) / 12);
        panel.alpha = a;
        panel.visible = a > 0;
        if (!panel.visible) return;
        panel.scale.x = panel.scale.y = out ? 0.94 + 0.06 * a : 0.95 + 0.05 * a;
        panel.y = this._h / 2 + (out ? 14 * (1 - a) : -10 * (1 - a));
        var L = this._panelL;
        var p = out ? FX_BAR_SPLIT * easeInOut((t - FX_PANEL_AT - 2) / (FX_COVERED - FX_PANEL_AT - 2)) :
            FX_BAR_SPLIT + (1 - FX_BAR_SPLIT) * easeInOut(t / FX_IN_BAR);
        var fw = Math.round(L.barW * p);
        this._barFill.visible = fw >= 2;
        if (fw >= 2) this._barFill.setFrame(0, 0, fw, 6);
        var pct = Math.round(p * 100);
        if (pct !== this._pct) {
            this._pct = pct;
            var b = this._pctSprite.bitmap;
            b.clear();
            b.fontSize = 13;
            b.textColor = UI.ACCENT;
            b.drawText(pct + '%', 0, 0, b.width, b.height, 'right');
        }
        var c = (t % 40) / 40;
        this._routeDot.x = this._panelOx + L.routeX0 + (L.routeX1 - L.routeX0) * ease(c);
        this._routeDot.opacity = c < 0.8 ? 255 : 255 * (1 - (c - 0.8) / 0.2);
    };

    // Clarao quando o jogador some e quando termina de se formar.
    Sprite_DTWarpFx.prototype.updateFlash = function (t, out) {
        var at = out ? FX_CHARGE + FX_VANISH - 4 : FX_FORM_AT + FX_FORM - 4;
        var k = (t - at) / 12;
        this._flash.opacity = k >= 0 && k < 1 ? (out ? 110 : 70) * (1 - k) : 0;
    };

    Sprite_DTWarpFx.prototype.updateBeam = function (t, out) {
        if (!this._air) return;
        var px = $gamePlayer.screenX();
        var py = $gamePlayer.screenY();
        var full = py + 24;
        var len;
        var width;
        var alpha;
        var ringScale;
        var ringAlpha;
        var shockAt;
        if (out) {
            var vanish = clamp01((t - FX_CHARGE) / FX_VANISH);
            var fade = 1 - clamp01((t - FX_CHARGE - FX_VANISH) / 12);
            len = full * ease(t / 16);
            width = (34 + 6 * Math.sin(t / 3)) * (1 - 0.75 * ease(vanish));
            alpha = clamp01(t / 6) * fade;
            ringScale = ease(t / 12) * (1 + 0.15 * vanish);
            ringAlpha = fade;
            shockAt = FX_CHARGE + FX_VANISH - 2;
            this._beam.y = this._core.y = py - len;
        } else {
            var drop = clamp01((t - FX_MAT_AT) / 16);
            var formEnd = FX_FORM_AT + FX_FORM;
            var on = t >= FX_MAT_AT ? 1 : 0;
            len = full * easeInOut(drop);
            width = (34 + 6 * Math.sin(t / 3)) * (0.35 + 0.65 * ease(drop));
            alpha = on * (1 - clamp01((t - formEnd) / 14));
            ringScale = ease((t - FX_MAT_AT) / 12);
            ringAlpha = on * (1 - clamp01((t - formEnd - 2) / 14));
            shockAt = formEnd - 2;
            this._beam.y = this._core.y = -24;
        }
        var show = len > 1 && alpha > 0;
        this._beam.visible = this._core.visible = show;
        this._beam.x = this._core.x = px;
        this._beam.scale.y = this._core.scale.y = len / 256;
        this._beam.scale.x = width / 64;
        this._core.scale.x = width * 0.5 / 64;
        this._beam.opacity = 230 * alpha;
        this._core.opacity = 210 * alpha;
        this._ground.x = px;
        this._ground.y = py - 2;
        this._ring.scale.x = this._ring.scale.y = 0.8 * ringScale;
        this._ring.rotation += 0.05;
        this._ring.opacity = 255 * ringAlpha;
        var s = (t - shockAt) / 18;
        this._shock.visible = s >= 0 && s < 1;
        if (this._shock.visible) {
            this._shock.scale.x = this._shock.scale.y = 0.4 + 1.8 * ease(s);
            this._shock.opacity = 255 * (1 - s);
        }
    };

    // Bits de dados: saem do corpo e sobem pelo feixe (saida) ou descem e
    // entram no corpo (chegada).
    Sprite_DTWarpFx.prototype.updateSparks = function (t, out) {
        if (!this._air) return;
        var spawning = out ? t >= 4 && t < FX_CHARGE + FX_VANISH :
            t >= FX_MAT_AT + 4 && t < FX_FORM_AT + FX_FORM - 6;
        if (spawning) {
            this.spawnSpark(out);
            if (t % 2 === 0) this.spawnSpark(out);
        }
        this._sparks.forEach(function (s) {
            if (s.life <= 0) return;
            s.t++;
            var k = s.t / s.life;
            if (k >= 1) {
                s.life = 0;
                s.sprite.visible = false;
                return;
            }
            var e = out ? ease(k) : easeIn(k);
            s.sprite.x = s.sx + (s.ex - s.sx) * e;
            s.sprite.y = s.sy + (s.ey - s.sy) * e;
            s.sprite.opacity = 255 * Math.sin(Math.PI * k);
            s.sprite.scale.x = s.sprite.scale.y = out ? 1.1 - 0.6 * k : 0.5 + 0.6 * k;
        });
    };

    Sprite_DTWarpFx.prototype.spawnSpark = function (out) {
        var s = null;
        for (var i = 0; i < this._sparks.length; i++) {
            if (this._sparks[i].life <= 0) {
                s = this._sparks[i];
                break;
            }
        }
        if (!s) return;
        var px = $gamePlayer.screenX();
        var py = $gamePlayer.screenY();
        var bx = px + rand(-14, 14);
        var by = py - rand(4, 44);
        var fx = bx + rand(-28, 28);
        var fy = py - rand(70, 230);
        if (out) {
            s.sx = bx;
            s.sy = by;
            s.ex = fx;
            s.ey = fy;
            s.life = Math.round(rand(20, 36));
        } else {
            s.sx = fx;
            s.sy = fy;
            s.ex = bx;
            s.ey = by;
            s.life = Math.round(rand(16, 26));
        }
        s.t = 0;
        s.sprite.x = s.sx;
        s.sprite.y = s.sy;
        s.sprite.opacity = 0;
        s.sprite.visible = true;
    };

    // Ver Sprite_Character#updateDtWarp.
    Sprite_DTWarpFx.prototype.updateCharacter = function (t, out) {
        if (out) {
            _charK = t <= FX_CHARGE ? 0.5 * ease(t / FX_CHARGE) :
                0.5 + 0.5 * easeIn((t - FX_CHARGE) / FX_VANISH);
        } else {
            _charK = t < FX_FORM_AT ? 1 : 1 - easeInOut((t - FX_FORM_AT) / FX_FORM);
        }
    };

    Sprite_DTWarpFx.prototype.startRelease = function () {
        this._release = 1;
        if (_fx) _fx = null;
        _charK = 0;
    };

    Sprite_DTWarpFx.prototype.updateRelease = function () {
        this._release++;
        this.alpha = 1 - clamp01(this._release / FX_RELEASE);
        if (this._air) this._air.visible = this._ground.visible = false;
    };

    // Falha no meio: some tudo e o evento segue (a transferencia acontece
    // sem animacao).
    Sprite_DTWarpFx.prototype.breakDown = function () {
        this._broken = true;
        this.visible = false;
        if (this._air) this._air.visible = this._ground.visible = false;
        _fx = null;
        _charK = 0;
    };

    // Primeiro sai da arvore, depois os bitmaps sao destruidos.
    Sprite_DTWarpFx.prototype.dispose = function () {
        if (this._ground && this._ground.parent) this._ground.parent.removeChild(this._ground);
        if (this._air && this._air.parent) this._air.parent.removeChild(this._air);
        if (this.parent) this.parent.removeChild(this);
        this._bitmaps.forEach(destroyBitmap);
        this._bitmaps = [];
    };

    //--- Jogador e seguidores ---

    // k 0 -> 0.5: clareia; 0.5 -> 1: vira uma linha fina e some.
    var _Sprite_Character_update = Sprite_Character.prototype.update;
    Sprite_Character.prototype.update = function () {
        _Sprite_Character_update.call(this);
        var ch = this._character;
        if (ch === $gamePlayer || ch instanceof Game_Follower) this.updateDtWarp();
    };

    Sprite_Character.prototype.updateDtWarp = function () {
        var k = _charK;
        if (k <= 0) {
            if (this._dtWarpApplied) {
                this._dtWarpApplied = false;
                this.scale.x = 1;
                this.scale.y = 1;
                this.setBlendColor([0, 0, 0, 0]);
            }
            return;
        }
        this._dtWarpApplied = true;
        var squeeze = clamp01((k - 0.5) / 0.5);
        this.setBlendColor([200, 245, 255, Math.round(235 * Math.min(1, k * 2))]);
        this.scale.x = 1 - 0.94 * squeeze;
        this.scale.y = 1 + 0.45 * squeeze;
        this.opacity = Math.round(this.opacity * (1 - clamp01((k - 0.82) / 0.18)));
    };

    //--- Inicio, chegada e espera do evento ---

    function fxInfo(p) {
        var origin = pointForMap($gameMap.mapId());
        return {
            icon: pointIcon(p),
            name: p.name,
            sub: [p.area, p.server].filter(function (s) {
                return !!s;
            }).join('  ·  '),
            origin: origin ? origin.name : (stripCodes($gameMap.displayName()) || '-')
        };
    }

    function startDeparture(p) {
        var scene = SceneManager._scene;
        if (!p || !(scene instanceof Scene_Map) || !scene._spriteset) return false;
        disposeFx(scene);
        try {
            _fx = { stage: 'out', info: fxInfo(p) };
            var sprite = new Sprite_DTWarpFx('out', _fx.info);
            scene._dtWarpFx = sprite;
            scene.addChild(sprite);
            return true;
        } catch (e) {
            console.error('DT_WarpMenu: nao foi possivel iniciar a animacao da viagem.', e);
            _fx = null;
            _charK = 0;
            return false;
        }
    }

    function startArrival(scene) {
        _fx.stage = 'in';
        try {
            var sprite = new Sprite_DTWarpFx('in', _fx.info);
            scene._dtWarpFx = sprite;
            scene.addChild(sprite);
        } catch (e) {
            console.error('DT_WarpMenu: nao foi possivel iniciar a chegada.', e);
            _fx = null;
            _charK = 0;
        }
    }

    function disposeFx(scene) {
        var sprite = scene._dtWarpFx;
        if (!sprite) return;
        scene._dtWarpFx = null;
        // A saida coberta continua no proximo mapa; o resto encerra a viagem.
        if (!(sprite.isOut() && _fx && _fx.stage === 'covered')) {
            _fx = null;
            _charK = 0;
        }
        sprite.dispose();
    }

    function currentFx() {
        var scene = SceneManager._scene;
        return scene instanceof Scene_Map ? scene._dtWarpFx || null : null;
    }

    // Saida: espera cobrir a tela. Chegada: espera o jogador se formar.
    function fxBusy() {
        var fx = currentFx();
        if (!fx || fx._broken || fx._release > 0) return false;
        return fx.isOut() ? !fx.isCovered() : !fx.isFinished();
    }

    var _Game_Interpreter_updateWaitMode2 = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dtwarpfx') {
            if (fxBusy()) return true;
            this._waitMode = '';
            return false;
        }
        return _Game_Interpreter_updateWaitMode2.call(this);
    };

    Game_Interpreter.prototype.dtWarpDepart = function (id) {
        if (startDeparture(findPoint(id))) {
            _fxFallback = false;
            this.setWaitMode('dtwarpfx');
            return;
        }
        // Sem a animacao: fade preto (a transferencia vem sem fade).
        _fxFallback = true;
        $gameScreen.startFadeOut(this.fadeSpeed());
        this.wait(this.fadeSpeed());
    };

    Game_Interpreter.prototype.dtWarpArrive = function () {
        if (_fxFallback) {
            _fxFallback = false;
            $gameScreen.startFadeIn(this.fadeSpeed());
            this.wait(this.fadeSpeed());
            return;
        }
        this.setWaitMode('dtwarpfx');
    };

    // A chegada nasce ja cobrindo a tela, antes do primeiro quadro do mapa.
    var _Scene_Map_start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function () {
        _Scene_Map_start.call(this);
        if (_fx && _fx.stage === 'covered') startArrival(this);
        else if (!_fx) _charK = 0;
    };

    // Terminados saem aqui, fora do updateChildren da cena.
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        if (this._dtWarpFx && this._dtWarpFx.isFinished()) disposeFx(this);
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        disposeFx(this);
        _Scene_Map_terminate.call(this);
    };

    // Novo jogo / carregar: nada da viagem fica pendurado.
    var _DataManager_setupNewGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function () {
        _fx = null;
        _charK = 0;
        _fxFallback = false;
        _DataManager_setupNewGame.call(this);
    };

    var _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function (contents) {
        _fx = null;
        _charK = 0;
        _fxFallback = false;
        _DataManager_extractSaveContents.call(this, contents);
    };

    //=========================================================================
    // Comandos de plugin e API
    //=========================================================================

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toLowerCase() !== 'dtwarp') return;
        var action = String(args[0] || '').toLowerCase();
        var id = String(args[1] || '');
        var p = id ? findPoint(id) : null;
        if (action === 'open') {
            openWarp(this, id || null);
        } else if (action === '_depart') {
            this.dtWarpDepart(id);
        } else if (action === '_arrive') {
            this.dtWarpArrive();
        } else if (action === 'travel') {
            this.dtWarpTravel(id);
        } else if (action === 'unlock' || action === 'lock') {
            if (p) setUnlocked(p, action === 'unlock');
            else console.warn('DT_WarpMenu: ponto "' + id + '" nao existe.');
        }
    };

    window.Scene_DTWarp = Scene_DTWarp;
    window.DTWarp = {
        points: function () {
            return availablePoints().map(function (p) {
                return p.id;
            });
        },
        isUnlocked: function (id) {
            var p = findPoint(id);
            return !!p && isUnlocked(p);
        },
        unlock: function (id) {
            var p = findPoint(id);
            if (p) setUnlocked(p, true);
            return !!p;
        },
        lock: function (id) {
            var p = findPoint(id);
            if (p) setUnlocked(p, false);
            return !!p;
        },
        current: function () {
            var p = pointForMap($gameMap.mapId());
            return p ? p.id : '';
        },
        // Animacao da viagem cobrindo a tela (o DT_MapName espera).
        isCovering: function () {
            var fx = currentFx();
            return !!fx && fx.isCovering();
        }
    };
})();
