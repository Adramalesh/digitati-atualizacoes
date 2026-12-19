//=============================================================================
// DT_CardMaker.js
//=============================================================================
/*:
 * @plugindesc v2.2 Criador de cartas do TMCard numa janela do Super Tools
 * Engine (so no teste, F13 ou F7) ou fora do jogo (botao Cartas do Criador do
 * Banco de Dados).
 * Decks dos oponentes, onde obter cada carta e receitas de fusao.
 * @author Walter
 *
 * @param Shortcut Keys
 * @text Atalhos
 * @desc Teclas que abrem o criador durante o teste, separadas por espaco
 * (F1 a F24). O F12 continua abrindo o Super Tools Engine.
 * @default F13 F7
 *
 * @param First Card Id
 * @text Primeiro ID de carta
 * @type number
 * @min 1
 * @desc Carta nova usa o primeiro item vazio a partir deste ID.
 * @default 1500
 *
 * @param First Skill Id
 * @text Primeiro ID de habilidade
 * @type number
 * @min 1
 * @desc Habilidade nova usa o primeiro slot vazio procurando para baixo a
 * partir deste ID (perto das habilidades de carta 1712-1721).
 * @default 1719
 *
 * @param Card Icon
 * @text Icone do item da carta
 * @type number
 * @default 914
 *
 * @param Item Type
 * @text Tipo do item da carta
 * @type select
 * @option Item comum
 * @value 1
 * @option Item chave
 * @value 2
 * @option Item oculto A
 * @value 3
 * @option Item oculto B
 * @value 4
 * @desc Tipo do item das cartas novas. Oculto = so aparece no deck e na
 * colecao, como as cartas atuais.
 * @default 4
 *
 * @param Extra Note
 * @text Notas extras da carta nova
 * @type note
 * @desc Linhas gravadas depois das tags da carta nova (registro na colecao
 * de cartas do SceneGlossary).
 * @default "<SGDescription:>\n<SGType:3>\n<SGCategory:Cartas>\n\n<noActorItemSlot>"
 *
 * @param Backup Folder
 * @text Pasta de backup
 * @desc Pasta dentro do projeto com as copias do Items.json/Skills.json
 * (uma por sessao) e o registro das cartas criadas.
 * @default .dt-cardmaker-backups
 *
 * @param Level Rules
 * @text Regras de balanceamento
 * @type struct<DTCardLevelRule>[]
 * @desc Faixas por nivel do Digimon (secao "Balanceamento" do criador).
 * @default ["{\"Name\":\"Rookie\",\"Classes\":\"Child Rookie\",\"Cost\":\"1-3\",\"HP\":\"5-10\",\"ATK\":\"1-2\",\"Tempo Active\":\"1-2\",\"Tempo\":\"3-5\",\"Repeats\":\"1 0 0\",\"Repeats Rare\":\"1 0 0\"}","{\"Name\":\"Champion\",\"Classes\":\"Adult Champion\",\"Cost\":\"3-6\",\"HP\":\"10-15\",\"ATK\":\"2-3\",\"Tempo Active\":\"1-3\",\"Tempo\":\"3-5\",\"Repeats\":\"2 0 1\",\"Repeats Rare\":\"2 0 1\"}","{\"Name\":\"Perfect\",\"Classes\":\"Perfect\",\"Cost\":\"5-7\",\"HP\":\"16-21\",\"ATK\":\"3-4\",\"Tempo Active\":\"1-4\",\"Tempo\":\"2-5\",\"Repeats\":\"2 0 0\",\"Repeats Rare\":\"3 1 0\"}","{\"Name\":\"Ultimate\",\"Classes\":\"Ultimate Mega\",\"Cost\":\"8-10\",\"HP\":\"22-27\",\"ATK\":\"5-6\",\"Tempo Active\":\"1-4\",\"Tempo\":\"2-5\",\"Repeats\":\"3 1 0\",\"Repeats Rare\":\"4 2 1\"}"]
 *
 * @param Cost Formula
 * @text Formula do custo
 * @desc "HP por ponto, desconto, habilidade facil". 5 1 0.5 = HP/5 + ATK
 * - 1, + 0.5 por habilidade que ativa com facilidade.
 * @default 5 1 0.5
 *
 * @param Steal Limit
 * @text Limite de roubo de ATK
 * @type number
 * @desc Total de ATK que uma habilidade pode roubar por carta (valor x
 * usos) antes do aviso.
 * @default 1
 *
 * @param Rare From
 * @text Rara a partir de
 * @type number
 * @min 0
 * @desc Raridade (<cardRare>) que conta como "rara/lendaria" na regra de
 * repeticao. 2 = Rara.
 * @default 2
 *
 * @param Deck Points
 * @text Pontos do deck
 * @type number
 * @desc Total de pontos (custo) de um deck, so para o aviso.
 * @default 15
 *
 * @param Item Rules
 * @text Regras da carta item
 * @desc Por raridade, da Comum para cima, separadas por ";": "forca
 * min-max, usos no maximo". A forca arredondada e o custo.
 * @default 0-1 2; 1-1 2; 2-2 3; 3-3 4
 *
 * @param Item Formula
 * @text Formula da carta item
 * @desc "Duelo, condicao dificil, carta de resposta, acima de 1, estado
 * repetido". Usos que cabem = 1 + 9 / (recarga + 1); os outros multiplicam.
 * @default 9 0.75 0.5 0.5 0.5
 *
 * @param Item Limits
 * @text Limites da carta item
 * @desc "Recarga min-max, turno maximo da condicao, forca min-max da carta
 * de resposta".
 * @default 3-7 3 0-1
 *
 * @param Item Effect Values
 * @text Valor dos efeitos (carta item)
 * @desc Pontos de custo por uso: "efeito=valor" ou "efeito,parametro=valor".
 * "x" = vezes o parametro do efeito (8=0.45x: 0,45 por ponto de ATK).
 * @default 1=0.12x 2=0.3 3=-0.12x 4=0.2 5=0 6=0.3 7=0.12x 8=0.45x 9=-1+0.45x 10=-0.12x 11=-0.45x 12,1=0.8 13=2.2 14=0 15,0=1.1 15,1=0.6 16,0=0.6 16,1=0.3 17=0.12x 18=0 20=0 24=0 25=0 27=0 29,0=0.4 29,1=-0.5 30=2 31=0.3 33=0.6 34=0 35=0.8 36=0.45+0.12x 38=1x 39=0.3 40,0=0.8 40,1=0.5 41=0.3 42=0.5 45=0 46=0.3 48=0.2 49=0.6 50,10=0.25 50,30=1 51=0.3 52=0.12x 53,0=-0.9 53,1=0.9 54=0.5 55=0.3 56,0=1.3 56,1=0.9 57=0.4 58=1.7 59=0 60,0=0.9 60,1=-0.9 61=0.55x 62=1.3 63=1.7 64=0.6x 65=0.35 66=0.8 67=0.3 68=0.35 69=0.3 70,0=0.3 70,1=0.6 70,2=0.6 71=0.55x 72=2.2 73=0.8 80=0.1x 81=0 82=0.4x
 *
 * @param Item Banned Effects
 * @text Efeitos fora das cartas item
 * @desc Efeitos que decidem o duelo sozinhos, separados por espaco.
 * @default 13 30 51 58 62 63 72
 *
 * @param Opponent Deck Event
 * @text Evento comum dos decks
 * @type common_event
 * @desc Evento com um "Se variavel (Deck Id Variable do DT_CardRewards) =
 * N" por deck de oponente.
 * @default 66
 *
 * @param Opponent Deck Variables
 * @text Variaveis do deck
 * @desc Nome, carta item e as cartas do oponente (as do startDeckSelect dos
 * eventos), separadas por espaco.
 * @default 622 623 624 625 626
 *
 * @help
 * ============================================================================
 * Criador de cartas
 * ============================================================================
 *
 * Durante o teste, F13 ou F7 abrem a janela (ou F12 > Tool Kit > Criador de
 * Cartas). A janela do Super Tools Engine cresce e mostra:
 *
 *   Lista        Todas as cartas (itens com <cardCost>). Carta com problema
 *                de notetag aparece com aviso.
 *   Carta        Nome, atributo (Vacina/Virus/Data ou Item), raridade, custo,
 *                HP (no item: recarga), ATK, animacao de ataque, icone,
 *                tipo do item, preco e descricao.
 *   Imagem       Escolhe uma imagem de img/pictures ou importa um PNG (vira
 *                img/pictures/card_<id>.png). Arte em 192x288.
 *   Habilidades  Ativa e Passiva (no item: Basico e Especial). Cada uma pode
 *                ser nenhuma, uma habilidade de carta existente ou uma nova.
 *                A nova vai para um slot vazio de habilidade ou para uma
 *                skill existente qualquer (ex.: a skill do Digimon inimigo):
 *                as tags vao para o fim da nota dela, sem apagar nada, e a
 *                descricao e trocada. O editor lista todos os efeitos
 *                (<cardEffect>) e condicoes (<cardRules>) que o TMCard deste
 *                projeto entende, com o parametro de cada um, quando a
 *                habilidade ativa e avisos de combinacoes que nunca
 *                disparam. Varios efeitos por habilidade precisam do
 *                DT_CardEffects. A descricao sai no padrao
 *                "<Condicoes> Efeito/Efeito. Repete: N." e pode ser editada.
 *   Previa       A carta como aparece no jogo (DigiTati ou Classico).
 *
 * Salvar (ou Ctrl+S) grava no data/Items.json e no data/Skills.json e ja
 * atualiza o jogo aberto: "Ganhar 1 copia" e "Duelo de teste" funcionam na
 * hora. O rascunho fica guardado enquanto o jogo estiver aberto.
 *
 * IMPORTANTE: o editor do RPG Maker reescreve o data/ quando salva o projeto
 * (ou quando abre outro teste). Depois de criar cartas aqui, feche o projeto
 * no editor SEM salvar e abra de novo. Se ele salvar por cima, a janela avisa
 * na proxima vez e oferece "Restaurar" (o que foi gravado aqui fica
 * registrado na pasta de backup).
 *
 * Regras do TMCard que o criador ja aplica ao gravar:
 *  - Varios efeitos ("2 7,-5") so com o DT_CardEffects (o TMCard le um so).
 *    Efeitos de fases diferentes nunca ativam juntos (o editor avisa).
 *  - Tambem do DT_CardEffects: os efeitos 80 (dano na proxima carta),
 *    81 (Atropelar) e 82 (dano em todas as cartas) e o "Alvo" dos efeitos de
 *    dano direto (posicao 2 ou 3 do oponente, grava "17,2@2").
 *  - Condicoes do DT_CardEffects 1.2: 90 (nivel da carta do oponente, ou
 *    maior/menor/igual/diferente do seu) e 91/92 (oponente com/sem carta
 *    item). O nivel usado e o mesmo do "Balanceamento" (<cardLevel>).
 *  - Condicao do DT_CardEffects 1.4: 93 (a cada X turnos da carta).
 *  - Toda habilidade tem <cardRepeats> de pelo menos 1 (sem ele nunca ativa).
 *  - Condicoes que percorrem o deck (28, 31, 32, 48, 49, 52, 53, 56, 57) vao
 *    para o fim da lista: o TMCard pula as condicoes que vem depois delas.
 *  - Slot sem habilidade grava a habilidade vazia do DT_CardGame (1721),
 *    nunca 0 (copiar/roubar passiva trava com 0).
 *
 * ============================================================================
 * Balanceamento
 * ============================================================================
 *
 * A secao "Balanceamento" compara a carta com as regras do parametro "Regras
 * de balanceamento", pelo nivel do Digimon (Rookie, Champion, Perfect,
 * Ultimate), pelo tipo de efeito (so Ativa, so Passiva, as duas) e pela
 * raridade. O nivel vem da tag <cardLevel:X> da carta ou, sem ela, do
 * <srpgClass:X/...> do inimigo com o mesmo nome; o criador grava a tag.
 *
 *   Custo           HP / 5 + ATK - 1, + 0,5 por habilidade que ativa com
 *                   facilidade, arredondado e dentro da faixa do nivel. As
 *                   contas ficam no parametro "Formula do custo".
 *   HP e ATK        a faixa inteira (quem cobra a habilidade e o custo).
 *   Tempo           o turno da condicao da habilidade (47 "a partir do turno
 *                   N", 3 "so no turno N", 42/43/44 "a cada 3/4/5 turnos", 93 "a cada
 *                   X turnos da carta").
 *                   A Ativa tem que vir enquanto a carta esta viva; a Passiva
 *                   pode vir mais tarde, porque as cartas seguintes herdam.
 *   Repeticao       "Repete" da descricao (Usos - 1), por tipo de efeito, com
 *                   valores proprios para carta rara/lendaria.
 *   Cond. dificeis  no maximo uma por habilidade: as que dependem do deck, da
 *                   posicao, do tipo do oponente ou de um valor exato.
 *   Rouba ATK       valor x usos ate o "Limite de roubo de ATK": tira de um e
 *                   soma no outro, entao vale o dobro.
 *
 * "Ativa com facilidade": sem condicao dificil, no maximo uma comparacao (HP
 * ou ATK contra o oponente, turno par/impar...) e, com condicao de turno, ate
 * o limite da Ativa (na Passiva, ate o turno 4).
 *
 * Fora da regra vira aviso (nao impede salvar). "Aplicar a regra" leva cada
 * valor fora para o mais perto dentro da faixa e refaz o custo no fim;
 * condicoes dificeis e roubo de ATK ficam para ajustar a mao.
 *
 * Carta item: regras proprias, pela raridade (ela nao tem nivel, o "HP" e a
 * recarga, o ATK nao e usado e os usos valem o duelo inteiro).
 *
 *   Forca           soma, por habilidade, de: valor do efeito x usos que
 *                   cabem x condicao. O valor de cada efeito foi medido em
 *                   duelos simulados (parametro "Valor dos efeitos").
 *   Usos que cabem  o menor entre Usos e 1 + 9 / (recarga + 1).
 *   Condicao        x 0,75 com condicao dificil; x 0,5 quando depende do deck
 *                   inteiro do oponente (52, 53, 56, 57: carta de resposta).
 *   Estados         Furia, Veneno, Regeneracao, Medo... nao acumulam na
 *                   mesma carta: do segundo uso em diante conta metade.
 *   Acima de 1      o que passar de 1 ponto conta metade (efeitos somados
 *                   rendem cada vez menos no duelo).
 *   Custo           a forca arredondada, de 0 a 3.
 *   Raridade        Comum 0-1, Incomum 1, Rara 2, Lendaria 3 de forca; usos
 *                   ate 2, 2, 3 e 4. Carta de resposta: 0-1 em qualquer uma.
 *   Recarga         3 a 7 com 2 usos ou mais (com 1 uso nao importa).
 *   Turno           condicao de turno ate o turno 3.
 *   Momento         as duas habilidades precisam ativar no mesmo momento: a
 *                   que ativa primeiro gasta a recarga e trava a outra.
 *
 * ============================================================================
 * Decks dos oponentes
 * ============================================================================
 *
 * Aba "Decks dos oponentes" no topo. Os decks sao os do evento comum 66: um
 * "Se variavel 612 = N" por deck, gravando o nome (622), a carta item (623),
 * as 3 cartas (624-626) e o cenario do duelo (615, musica + fundo do TMCard).
 * O evento de cada NPC poe 612 = N, chama o evento comum e o startDeckSelect.
 *
 * Editar um deck muda so os valores daquele bloco; "+ Novo" acrescenta um
 * bloco depois do ultimo. Grava em data/CommonEvents.json (copia de seguranca
 * e registro como as cartas). O DT_CardRewards (1.3+) le o mesmo evento para
 * o premio da vitoria, entao o premio acompanha o deck editado.
 *
 * Cada posicao mostra a carta com a Ativa e a Passiva por extenso; "Trocar"
 * abre a lista de cartas com os efeitos, busca por nome ou efeito e filtros.
 *
 * "Na batalha" mostra o que vale com a 1a, a 2a e a 3a carta em campo (as
 * Passivas das que cairam continuam) e roda o duelo do proprio TMCard, sem
 * abrir a cena, contra um adversario de teste: um boneco sem habilidade do
 * nivel escolhido (meio das faixas do Balanceamento) ou 3 copias de uma carta.
 * A tabela traz, turno a turno, o que ativa, o dano e o HP. Habilidade que o
 * deck ou a posicao impedem de ativar vira aviso na Verificacao.
 *
 * "Usado por" lista os eventos que poem 612 = N ou chamam o
 * "DT_CardRewards process ... deck=N". Deck sem uso nao da carta a ninguem.
 *
 * ============================================================================
 * Onde obter
 * ============================================================================
 *
 * Aba "Onde obter" (e a secao de mesmo nome na carta): de onde cada carta
 * pode sair, lido dos arquivos do projeto:
 *
 *   Duelo      premio dos decks usados nos duelos (DT_CardRewards), NPC
 *              Rewards e cards= no comando
 *   Gachapon   maquinas do DT_CardGacha abertas por algum evento, com a
 *              chance por giro
 *   Loja       "Processamento de loja" dos eventos e produtos do Desapega
 *   Drop       drops dos inimigos (banco 1/N e <enemy drop> do HIME)
 *   Batalha    item da janela de vitoria do SRPG_VictoryBattle: eventos que
 *              poem o ID da carta na variavel "Configura Variavel - Item"
 *              (42) antes do fim da batalha
 *   Evento     "Mudar itens" e gainItem($dataItems[N]) dos eventos
 *   Plugin     transferencias (DT_UpdateSystem) e nos dos vinculos
 *   Analise    habilidade Analisar Dados (DT_AnalyzeData): a carta do
 *              inimigo analisado, nos inimigos que aparecem em algum mapa
 *              (so conta com o plugin ligado e alguem aprendendo a skill)
 *
 *   Fusao      receitas do DT_CardFusion que dao a carta (conta se algum
 *              evento tem "DTCardFusion Open")
 *
 * Fonte riscada nao conta (deck sem evento, chance 0, maquina sem evento).
 * Carta sem nenhuma fonte que conte aparece em vermelho: o jogador nao tem
 * como consegui-la. Eventos de debug que dao tudo por laco nao entram.
 *
 * ============================================================================
 * Fusoes
 * ============================================================================
 *
 * Aba "Fusoes" (precisa do DT_CardFusion ligado): o resultado de cada par de
 * cartas. Escolha a carta na lista; a tabela mostra a fusao dela com cada
 * outra carta do mesmo tipo e o resultado de cada uma, que pode ser trocado
 * ou sorteado de novo pelas regras (mesma raridade = mesma raridade;
 * raridades diferentes = uma das duas, mais chance para a menor). Resultado
 * fora da regra vira aviso, nao impede salvar.
 *
 * "Automatica" = par sem receita gravada (carta nova, por exemplo): vale o
 * sorteio fixo do plugin. Salvar grava todas em data/DT_CardFusion.json.
 *
 * ============================================================================
 * Fora do jogo
 * ============================================================================
 *
 * O botao "Cartas" (Alt+9) do Criador do Banco de Dados ("Criador do Banco
 * de Dados.bat", na pasta do projeto) abre o mesmo criador sem o teste:
 * tools/DT_SkillMaker/cards carrega o motor e os plugins do projeto
 * escondidos (so para a previa) e roda este arquivo. Tudo igual, menos
 * "Testar no jogo". Ao voltar para as cartas, o criador rele o que o resto do
 * Criador gravou (DTCardMaker.refresh). Um teste aberto ao mesmo tempo so ve
 * o que foi salvo depois de F5 nele.
 *
 * Deve ficar abaixo do SRD_SuperToolsEngine, TMCard e DT_CardGame. Fora do
 * teste (jogo exportado) o plugin nao faz nada.
 */
/*~struct~DTCardLevelRule:
 * @param Name
 * @text Nome
 * @desc Nome mostrado no criador e gravado em <cardLevel:X>.
 * @default Champion
 *
 * @param Classes
 * @text Classes
 * @desc Nomes desse nivel no <srpgClass:X/...> do inimigo e no
 * <cardLevel:X>, separados por espaco.
 * @default Adult Champion
 *
 * @param Cost
 * @text Custo (pontos)
 * @desc Faixa "min-max" (o valor sai da "Formula do custo").
 * @default 3-6
 *
 * @param HP
 * @text HP
 * @desc Faixa "min-max".
 * @default 10-15
 *
 * @param ATK
 * @text ATK
 * @desc Faixa "min-max".
 * @default 2-3
 *
 * @param Tempo Active
 * @text Tempo da Ativa
 * @desc Faixa "min-max" do turno em que a Ativa ativa (antes de a carta
 * cair).
 * @default 1-3
 *
 * @param Tempo
 * @text Tempo da Passiva
 * @desc Faixa "min-max" do turno em que a Passiva ativa.
 * @default 3-5
 *
 * @param Repeats
 * @text Repeticao
 * @desc "Ativa Passiva Ambas": quanto repete (Usos - 1) com so Ativa, so
 * Passiva e as duas.
 * @default 2 0 1
 *
 * @param Repeats Rare
 * @text Repeticao (rara/lendaria)
 * @desc Igual a Repeticao, para carta rara ou lendaria.
 * @default 2 0 1
 */

(function () {
    'use strict';

    // O Super Tools Engine so monta o editor no teste.
    if (typeof MakerManager === 'undefined' || typeof MakerManager.openMaker !== 'function') return;
    if (!window.TMPlugin || !window.TMPlugin.Card) {
        console.error('DT_CardMaker: o TMCard precisa estar acima deste plugin.');
        return;
    }

    var fs = require('fs');
    var path = require('path');
    // Fora do jogo (tools/DT_SkillMaker/cards): definido pelo motor antes dos plugins.
    var STANDALONE = window.DTCardMakerStandalone || null;
    var TM = window.TMPlugin.Card;
    var params = PluginManager.parameters('DT_CardMaker');
    var cardGameParams = PluginManager.parameters('DT_CardGame');

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    function cardGameParam(name, fallback) {
        var value = cardGameParams[name];
        return value === undefined || value === '' ? fallback : String(value);
    }

    function words(text) {
        return String(text).split(/\s+/).filter(Boolean);
    }

    function parsePairs(text) {
        var map = {};
        String(text).split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var key = pair.slice(0, cut).trim();
            if (key) map[key] = pair.slice(cut + 1).trim();
        });
        return map;
    }

    function parseNoteParam(text) {
        try {
            var value = JSON.parse(text);
            return typeof value === 'string' ? value : String(text);
        } catch (e) {
            return String(text);
        }
    }

    // "F13 F7" -> [124, 118]. Aceita tambem o keyCode direto.
    function parseKeys(text) {
        return words(text).map(function (key) {
            var m = /^F(\d{1,2})$/i.exec(key);
            if (m) return 111 + Number(m[1]);
            return Number(key) || 0;
        }).filter(Boolean);
    }

    var MODE = 'dtcard';
    var TITLE = STANDALONE ? 'Criador de Cartas - Digimon Tactics' : 'Super Tools Engine  -  Criador de Cartas  |  Digimon Tactics';
    var KEY_CODES = parseKeys(paramText('Shortcut Keys', 'F13 F7'));
    var FIRST_CARD_ID = paramNumber('First Card Id', 1500);
    var FIRST_SKILL_ID = paramNumber('First Skill Id', 1719);
    var CARD_ICON = paramNumber('Card Icon', 914);
    var ITEM_TYPE = paramNumber('Item Type', 4);
    var EXTRA_NOTE = parseNoteParam(paramText('Extra Note',
        '"<SGDescription:>\\n<SGType:3>\\n<SGCategory:Cartas>\\n\\n<noActorItemSlot>"'));
    var BACKUP_FOLDER = paramText('Backup Folder', '.dt-cardmaker-backups');
    var RARE_FROM = paramNumber('Rare From', 2);
    var DECK_POINTS = paramNumber('Deck Points', 15);

    // Regras de balanceamento por nivel (padrao = as regras do jogo).
    var DEFAULT_LEVEL_RULES = [
        { Name: 'Rookie', Classes: 'Child Rookie', Cost: '1-3', HP: '5-10', ATK: '1-2', 'Tempo Active': '1-2', Tempo: '3-5', Repeats: '1 0 0', 'Repeats Rare': '1 0 0' },
        { Name: 'Champion', Classes: 'Adult Champion', Cost: '3-6', HP: '10-15', ATK: '2-3', 'Tempo Active': '1-3', Tempo: '3-5', Repeats: '2 0 1', 'Repeats Rare': '2 0 1' },
        { Name: 'Perfect', Classes: 'Perfect', Cost: '5-7', HP: '16-21', ATK: '3-4', 'Tempo Active': '1-4', Tempo: '2-5', Repeats: '2 0 0', 'Repeats Rare': '3 1 0' },
        { Name: 'Ultimate', Classes: 'Ultimate Mega', Cost: '8-10', HP: '22-27', ATK: '5-6', 'Tempo Active': '1-4', Tempo: '2-5', Repeats: '3 1 0', 'Repeats Rare': '4 2 1' }
    ];

    function parseRange(text) {
        var m = /(-?\d+)\s*-\s*(-?\d+)/.exec(String(text || ''));
        if (m) return [Math.min(Number(m[1]), Number(m[2])), Math.max(Number(m[1]), Number(m[2]))];
        var n = Number(text);
        return isFinite(n) && String(text).trim() !== '' ? [n, n] : null;
    }

    // "Ativa Passiva Ambas" -> { active, passive, both }
    function parseRepeats(text) {
        var list = words(text).map(Number);
        return { active: list[0] || 0, passive: list[1] || 0, both: list[2] || 0 };
    }

    function readLevelRules() {
        var raw = params['Level Rules'];
        var list = DEFAULT_LEVEL_RULES;
        if (raw) {
            try {
                list = JSON.parse(raw).map(function (entry) { return JSON.parse(entry); });
            } catch (e) {
                console.warn('DT_CardMaker: "Regras de balanceamento" invalido, usando o padrao.', e);
            }
        }
        return list.map(function (r) {
            return {
                name: String(r.Name || '').trim(),
                classes: words(String(r.Classes || '') + ' ' + String(r.Name || '')).map(function (w) { return w.toLowerCase(); }),
                cost: parseRange(r.Cost),
                hp: parseRange(r.HP),
                atk: parseRange(r.ATK),
                tempo: parseRange(r.Tempo),
                tempoActive: parseRange(r['Tempo Active']) || parseRange(r.Tempo),
                repeats: parseRepeats(r.Repeats),
                repeatsRare: parseRepeats(r['Repeats Rare'] || r.Repeats)
            };
        }).filter(function (r) { return r.name; });
    }

    var LEVEL_RULES = readLevelRules();

    // "HP por ponto, desconto, habilidade facil" da formula do custo.
    var COST_FORMULA = (function () {
        var list = words(params['Cost Formula'] || '5 1 0.5').map(function (w) { return Number(w.replace(',', '.')); });
        return {
            hp: list[0] > 0 ? list[0] : 5,
            minus: isFinite(list[1]) ? list[1] : 1,
            easy: isFinite(list[2]) ? list[2] : 0.5
        };
    })();
    var STEAL_LIMIT = params['Steal Limit'] === undefined || params['Steal Limit'] === '' ? 1 : Number(params['Steal Limit']) || 0;
    var STEAL_ATK = 38;
    // Condicao dificil: depende do deck, da posicao, do tipo do oponente ou de
    // um valor exato. Comparacao: passa em parte dos duelos. O resto quase
    // sempre passa (ou so marca o momento).
    var HARD_RULES = [4, 5, 6, 7, 10, 14, 19, 22, 26, 28, 31, 32, 37, 40, 45, 48, 49, 52, 53, 56, 57, 60, 62, 64, 65, 90, 91];
    var COMPARE_RULES = [8, 9, 11, 12, 13, 15, 20, 21, 23, 24, 25, 27, 29, 30, 33, 34, 35, 36, 38, 39, 41, 92];
    var PASSIVE_EASY_TURN = 4;

    // Carta item: regras por raridade, formula da forca e valor dos efeitos.
    var FOE_DECK_RULES = [52, 53, 56, 57];
    var STATE_EFFECTS = [29, 42, 60, 70];   // repetir na mesma carta nao acumula
    var DEFAULT_ITEM_VALUES = '1=0.12x 2=0.3 3=-0.12x 4=0.2 5=0 6=0.3 7=0.12x 8=0.45x 9=-1+0.45x 10=-0.12x 11=-0.45x 12,1=0.8 13=2.2 14=0 ' +
        '15,0=1.1 15,1=0.6 16,0=0.6 16,1=0.3 17=0.12x 18=0 20=0 24=0 25=0 27=0 29,0=0.4 29,1=-0.5 30=2 31=0.3 33=0.6 ' +
        '34=0 35=0.8 36=0.45+0.12x 38=1x 39=0.3 40,0=0.8 40,1=0.5 41=0.3 42=0.5 45=0 46=0.3 48=0.2 49=0.6 50,10=0.25 ' +
        '50,30=1 51=0.3 52=0.12x 53,0=-0.9 53,1=0.9 54=0.5 55=0.3 56,0=1.3 56,1=0.9 57=0.4 58=1.7 59=0 60,0=0.9 ' +
        '60,1=-0.9 61=0.55x 62=1.3 63=1.7 64=0.6x 65=0.35 66=0.8 67=0.3 68=0.35 69=0.3 70,0=0.3 70,1=0.6 70,2=0.6 ' +
        '71=0.55x 72=2.2 73=0.8 80=0.1x 81=0 ' +
        '82=0.4x';

    // "0-1 2; 1-1 2" -> [{ power: [0, 1], uses: 2 }, ...]
    var ITEM_RULES = String(params['Item Rules'] || '0-1 2; 1-1 2; 2-2 3; 3-3 4').split(';').map(function (text) {
        var list = words(text);
        return { power: parseRange(list[0]) || [0, 3], uses: Number(list[1]) || 1 };
    });

    var ITEM_FORMULA = (function () {
        var list = words(params['Item Formula'] || '9 0.75 0.5 0.5 0.5').map(function (w) { return Number(w.replace(',', '.')); });
        return {
            turns: isFinite(list[0]) ? list[0] : 9,
            hard: isFinite(list[1]) ? list[1] : 0.75,
            answer: isFinite(list[2]) ? list[2] : 0.5,
            above: isFinite(list[3]) ? list[3] : 0.5,
            state: isFinite(list[4]) ? list[4] : 0.5
        };
    })();

    var ITEM_LIMITS = (function () {
        var list = words(params['Item Limits'] || '3-7 3 0-1');
        return { recharge: parseRange(list[0]) || [3, 7], turn: Number(list[1]) || 3, answer: parseRange(list[2]) || [0, 1] };
    })();

    var ITEM_BANNED = words(params['Item Banned Effects'] || '13 30 51 58 62 63 72').map(Number);

    // "8=0.45x 36=0.45+0.12x 40,0=0.8" -> { '8': { base: 0, per: 0.45 }, ... }
    var ITEM_VALUES = (function () {
        var map = {};
        words(params['Item Effect Values'] || DEFAULT_ITEM_VALUES).forEach(function (text) {
            var cut = text.indexOf('=');
            if (cut < 0) return;
            var value = { base: 0, per: 0 };
            (text.slice(cut + 1).match(/[+-]?[\d.]+x?/g) || []).forEach(function (term) {
                value[/x$/.test(term) ? 'per' : 'base'] += parseFloat(term);
            });
            map[text.slice(0, cut)] = value;
        });
        return map;
    })();

    var ELEMENT_NAMES = words(cardGameParam('Element Names', 'Vacina Vírus Data'));
    var ELEMENT_COLORS = words(cardGameParam('Element Colors', '#ff8a65 #c49bff #7dffa8'));
    var ITEM_NAME = cardGameParam('Item Name', 'Item');
    var ITEM_COLOR = cardGameParam('Item Color', '#ff8ad8');
    var RARITY_COLORS = words(cardGameParam('Rarity Colors', '#9fb3c8 #4fd8ff #ffc440 #ff8ad8'));
    var STATE_NAMES = parsePairs(cardGameParam('State Names',
        '1=Passiva desativada; 2=Fúria; 3=Maldição; 4=Regeneração; 5=Veneno; 6=Frenesi; 7=Medo'));
    var EMPTY_SKILL = Number(words(cardGameParam('Empty Skills', '1721'))[0]) || 1721;

    var ITEM_ATTR = 4;          // <cardType:4> = carta item
    var PREVIEW_W = 240;
    var PREVIEW_H = 360;
    var WINDOW_W = 1200;        // area interna da janela do editor
    var WINDOW_H = 800;
    var NOT_IMPLEMENTED = [19, 32, 37, 43, 44];
    // Dano direto que o DT_CardEffects manda para outra posicao ("17,2@2").
    var NEGATIVE_GAIN = 'com valor negativo AUMENTA o HP e o ATK do oponente (o efeito já subtrai): use o valor positivo.';
    var REDIRECTABLE = [10, 17, 18, 34, 36, 39, 45, 49, 50, 51, 52, 55, 58, 62, 64, 65, 71];
    var LOOP_RULES = [28, 31, 32, 48, 49, 52, 53, 56, 57];
    var CARD_TAGS = ['cardCost', 'cardHp', 'cardAtk', 'cardType', 'cardElement', 'cardRare',
        'unitSkill', 'partySkill', 'cardImage', 'cardAttackAnimation', 'cardLevel'];
    var SKILL_TAGS = ['cardEffect', 'cardRules', 'cardRepeats'];
    var ITYPES = [[1, 'Item comum'], [2, 'Item chave'], [3, 'Oculto A'], [4, 'Oculto B']];

    //=========================================================================
    // Helpers
    //=========================================================================

    function esc(text) {
        return String(text === undefined || text === null ? '' : text)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function toInt(value) {
        var n = parseInt(value, 10);
        return isFinite(n) ? n : NaN;
    }

    function isNum(value) {
        return typeof value === 'number' && isFinite(value);
    }

    // "+ 2" / "− 2"
    function pm(n) {
        return (n < 0 ? '− ' : '+ ') + Math.abs(n);
    }

    function plural(n, one, many) {
        return n + ' ' + (n === 1 ? one : many);
    }

    // Mesmo parser do DataManager.extractMetadata (sem mexer no objeto).
    function noteMeta(note) {
        var meta = {};
        var re = /<([^<>:]+)(:?)([^>]*)>/g;
        var m;
        while ((m = re.exec(String(note || '')))) {
            meta[m[1]] = m[2] === ':' ? m[3] : true;
        }
        return meta;
    }

    function metaNumber(meta, key) {
        var value = meta[key];
        if (value === undefined || value === true) return 0;
        return Number(value) || 0;
    }

    function typeName(v) {
        return ELEMENT_NAMES[v] || ('Tipo ' + v);
    }

    function rareName(v) {
        return (TM.RareNames && TM.RareNames[v]) || ('Raridade ' + v);
    }

    function stateName(v) {
        return STATE_NAMES[v] || ('Estado ' + v);
    }

    function attrColor(attr) {
        return attr === ITEM_ATTR ? ITEM_COLOR : (ELEMENT_COLORS[attr] || '#4fd8ff');
    }

    function elementIcon(attr) {
        if (attr === ITEM_ATTR) return 0;
        return (TM.ElementIcons && TM.ElementIcons[attr]) || 0;
    }

    function cardNameById(id) {
        var item = Store.items()[id];
        return item && item.name ? item.name : '#' + id;
    }

    function skillNameById(id) {
        var skill = Store.skills()[id];
        return skill && String(skill.name).trim() ? String(skill.name).trim() : '#' + id;
    }

    function isCardItem(item) {
        return !!(item && /<cardCost\s*:/.test(item.note || ''));
    }

    function isEmptyItem(item) {
        return !item || (!item.name && !item.note && !item.description);
    }

    function isEmptySkill(skill) {
        return !skill || (!skill.name && !skill.note && !skill.description && !(skill.effects && skill.effects.length));
    }

    function mkdirp(dir) {
        if (fs.existsSync(dir)) return;
        mkdirp(path.dirname(dir));
        fs.mkdirSync(dir);
    }

    function copyFile(from, to) {
        if (fs.copyFileSync) {
            fs.copyFileSync(from, to);
        } else {
            fs.writeFileSync(to, fs.readFileSync(from));
        }
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function stamp() {
        var d = new Date();
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '_' +
            pad2(d.getHours()) + '-' + pad2(d.getMinutes()) + '-' + pad2(d.getSeconds());
    }

    //=========================================================================
    // Arquivos: data/Items.json e data/Skills.json (sempre do disco: o
    // $dataItems da memoria pode ter notas acrescentadas por outros plugins)
    //=========================================================================

    var BASE_DIR = STANDALONE ? STANDALONE.projectDir : path.dirname(process.mainModule.filename);
    var SESSION = stamp();

    var Store = {
        dataDir: STANDALONE && STANDALONE.dataDir || path.join(BASE_DIR, 'data'),
        picturesDir: path.join(BASE_DIR, 'img', 'pictures'),
        backupDir: STANDALONE && STANDALONE.backupDir || path.join(BASE_DIR, BACKUP_FOLDER),
        _cache: {},
        _backedUp: {},

        file: function (name) {
            return path.join(this.dataDir, name + '.json');
        },

        read: function (name) {
            var file = this.file(name);
            var stat = fs.statSync(file);
            var cached = this._cache[name];
            if (cached && cached.mtime === stat.mtime.getTime() && cached.size === stat.size) return cached.data;
            var data = JSON.parse(fs.readFileSync(file, 'utf8'));
            this._cache[name] = { mtime: stat.mtime.getTime(), size: stat.size, data: data };
            return data;
        },

        items: function () {
            return this.read('Items');
        },

        skills: function () {
            return this.read('Skills');
        },

        // Mesmo formato do editor: uma entrada por linha.
        write: function (name, data) {
            this.backup(name);
            var text = '[\n' + data.map(function (obj) { return JSON.stringify(obj); }).join(',\n') + '\n]';
            JSON.parse(text);
            var file = this.file(name);
            var tmp = file + '.dtcm-tmp';
            fs.writeFileSync(tmp, text);
            try {
                fs.renameSync(tmp, file);
            } catch (e) {
                fs.writeFileSync(file, text);
                try { fs.unlinkSync(tmp); } catch (e2) { /* sem temporario */ }
            }
            var stat = fs.statSync(file);
            this._cache[name] = { mtime: stat.mtime.getTime(), size: stat.size, data: data };
            if (STANDALONE && STANDALONE.onWrite) STANDALONE.onWrite(name);
        },

        // Uma copia por arquivo por sessao, antes da primeira gravacao.
        backup: function (name) {
            if (this._backedUp[name]) return;
            var dir = path.join(this.backupDir, SESSION);
            mkdirp(dir);
            copyFile(this.file(name), path.join(dir, name + '.json'));
            this._backedUp[name] = dir;
        },

        picture: function (name) {
            return path.join(this.picturesDir, name + '.png');
        },

        pictureExists: function (name) {
            return !!name && fs.existsSync(this.picture(name));
        },

        pictureList: function () {
            try {
                return fs.readdirSync(this.picturesDir).filter(function (file) {
                    return /\.png$/i.test(file);
                }).map(function (file) {
                    return file.replace(/\.png$/i, '');
                }).sort();
            } catch (e) {
                return [];
            }
        }
    };

    //=========================================================================
    // Registro (journal): o que foi gravado aqui, para restaurar se o editor
    // do RPG Maker salvar o data/ por cima.
    //=========================================================================

    var Journal = {
        file: function () {
            return path.join(Store.backupDir, 'journal.json');
        },

        load: function () {
            try {
                var data = JSON.parse(fs.readFileSync(this.file(), 'utf8'));
                data.items = data.items || {};
                data.skills = data.skills || {};
                data.commonEvents = data.commonEvents || {};
                return data;
            } catch (e) {
                return { items: {}, skills: {}, commonEvents: {} };
            }
        },

        save: function (data) {
            mkdirp(Store.backupDir);
            fs.writeFileSync(this.file(), JSON.stringify(data, null, 1));
        },

        record: function (item, skills) {
            var data = this.load();
            data.items[item.id] = clone(item);
            skills.forEach(function (skill) {
                data.skills[skill.id] = clone(skill);
            });
            this.save(data);
        },

        // Evento comum dos decks dos oponentes (inteiro).
        recordEvent: function (ce) {
            var data = this.load();
            data.commonEvents[ce.id] = clone(ce);
            this.save(data);
        },

        // Entradas que sumiram ou voltaram a uma versao antiga no disco.
        check: function () {
            var data = this.load();
            var items = Store.items();
            var skills = Store.skills();
            var result = { items: [], skills: [], commonEvents: [] };
            Object.keys(data.items).forEach(function (id) {
                if (!sameEntry(items[id], data.items[id])) result.items.push(Number(id));
            });
            Object.keys(data.skills).forEach(function (id) {
                if (!sameEntry(skills[id], data.skills[id])) result.skills.push(Number(id));
            });
            var keys = Object.keys(data.commonEvents);
            if (keys.length) {
                var events = Store.read('CommonEvents');
                keys.forEach(function (id) {
                    var disk = events[id];
                    var saved = data.commonEvents[id];
                    if (!disk || disk.name !== saved.name || JSON.stringify(disk.list) !== JSON.stringify(saved.list)) result.commonEvents.push(Number(id));
                });
            }
            return result;
        },

        restore: function (list) {
            var data = this.load();
            var items = Store.items();
            var skills = Store.skills();
            var done = [];
            var blocked = [];
            list.items.forEach(function (id) {
                if (canRestore(items[id], data.items[id])) {
                    items[id] = clone(data.items[id]);
                    done.push({ list: 'items', obj: items[id] });
                } else {
                    blocked.push('item ' + id + ' (' + items[id].name + ')');
                }
            });
            list.skills.forEach(function (id) {
                if (canRestore(skills[id], data.skills[id])) {
                    skills[id] = clone(data.skills[id]);
                    done.push({ list: 'skills', obj: skills[id] });
                } else {
                    blocked.push('habilidade ' + id + ' (' + skills[id].name + ')');
                }
            });
            if (done.some(function (d) { return d.list === 'items'; })) Store.write('Items', items);
            if (done.some(function (d) { return d.list === 'skills'; })) Store.write('Skills', skills);
            done.forEach(function (d) {
                syncLive(d.list === 'items' ? $dataItems : $dataSkills, d.obj);
            });
            var restoredEvents = [];
            if ((list.commonEvents || []).length) {
                var events = Store.read('CommonEvents');
                list.commonEvents.forEach(function (id) {
                    var saved = data.commonEvents[id];
                    if (events[id] && saved && (!events[id].name || events[id].name === saved.name)) {
                        events[id] = clone(saved);
                        restoredEvents.push(events[id]);
                    } else {
                        blocked.push('evento comum ' + id + (events[id] ? ' (' + events[id].name + ')' : ''));
                    }
                });
                if (restoredEvents.length) Store.write('CommonEvents', events);
                restoredEvents.forEach(syncLiveEvent);
            }
            return { restored: done.length + restoredEvents.length, blocked: blocked };
        },

        forget: function (list) {
            var data = this.load();
            list.items.forEach(function (id) { delete data.items[id]; });
            list.skills.forEach(function (id) { delete data.skills[id]; });
            (list.commonEvents || []).forEach(function (id) { delete data.commonEvents[id]; });
            this.save(data);
        }
    };

    function sameEntry(disk, saved) {
        if (!disk || !saved) return false;
        return disk.name === saved.name && disk.note === saved.note &&
            disk.description === saved.description && disk.iconIndex === saved.iconIndex;
    }

    // So restaura em slot vazio ou com o mesmo nome (nao apaga outra coisa
    // que o editor tenha posto no mesmo ID).
    function canRestore(disk, saved) {
        if (!disk) return false;
        return (!disk.name && !disk.note) || disk.name === saved.name;
    }

    // Copia o objeto gravado para o $data da memoria, sem trocar a referencia
    // (outros plugins guardam propriedades nele).
    function syncLive(list, obj) {
        if (!list) return;
        var copy = clone(obj);
        var live = list[obj.id];
        if (live) {
            Object.keys(copy).forEach(function (key) {
                live[key] = copy[key];
            });
        } else {
            list[obj.id] = live = copy;
        }
        DataManager.extractMetadata(live);
    }

    // Evento comum gravado -> $dataCommonEvents do jogo aberto (a lista nova
    // vale no proximo duelo; evento em andamento continua com a velha).
    function syncLiveEvent(ce) {
        if (!window.$dataCommonEvents) return;
        var copy = clone(ce);
        var live = $dataCommonEvents[ce.id];
        if (live) {
            live.name = copy.name;
            live.list = copy.list;
            live.switchId = copy.switchId;
            live.trigger = copy.trigger;
        } else {
            $dataCommonEvents[ce.id] = copy;
        }
    }

    //=========================================================================
    // Catalogo dos efeitos (<cardEffect:codigo,parametro>) do TMCard deste
    // projeto. t = momento fixo do efeito (meetsEffectConditions):
    //   ownCalc  seu turno, calculo do dano      oppCalc  turno do oponente, calculo
    //   ownPrep  seu turno, preparacao           oppPrep  turno do oponente, preparacao
    //=========================================================================

    var TIMINGS = {
        ownPrep: { active: true, phase: 0 },
        ownCalc: { active: true, phase: 1 },
        oppPrep: { active: false, phase: 0 },
        oppCalc: { active: false, phase: 1 }
    };

    var PHASE_NAMES = ['no início do turno (preparação)', 'ao calcular o dano', 'depois do dano'];

    var SELF_OPP = [[0, 'Você'], [1, 'Oponente']];
    var HP_ATK = [[0, 'HP'], [1, 'ATK']];
    var PARITY = [[0, 'Par'], [1, 'Ímpar']];
    var PHASES = [[0, 'Preparação (início do turno)'], [1, 'Cálculo do dano'], [2, 'Depois do dano']];

    function typeOptions() {
        return ELEMENT_NAMES.map(function (name, i) { return [i, name]; });
    }

    function typeRelOptions() {
        return typeOptions().concat([[-1, 'Diferente do seu'], [-2, 'Igual ao seu']]);
    }

    function rareOptions() {
        return (TM.RareNames || []).map(function (name, i) { return [i, name]; });
    }

    function rareRelOptions() {
        return rareOptions().concat([[-1, 'Diferente da sua'], [-2, 'Igual à sua']]);
    }

    function stateOptions() {
        return Object.keys(STATE_NAMES).map(function (key) { return [Number(key), STATE_NAMES[key]]; });
    }

    // Niveis da condicao 90 (os do DT_CardEffects; sem ele, os do balanceamento).
    function levelNames() {
        var api = window.DTCardEffects;
        if (api && typeof api.levels === 'function') return api.levels();
        return LEVEL_RULES.map(function (rule) { return rule.name; });
    }

    function levelName(value) {
        return levelNames()[value] || 'nível ' + value;
    }

    function levelRelOptions() {
        return levelNames().map(function (name, i) { return [i, name]; }).concat([
            [-3, 'Maior que o seu'], [-4, 'Menor que o seu'], [-2, 'Igual ao seu'], [-1, 'Diferente do seu']
        ]);
    }

    function positionOptions() {
        var count = 3;
        if (window.$gameVariables) count = Math.max(1, Number($gameVariables.value(TM.VNMaxCard)) || 3);
        var list = [];
        for (var i = 0; i < count; i++) list.push([i, 'Posição ' + (i + 1) + (i === 0 ? ' (primeira carta)' : '')]);
        return list;
    }

    var P = {
        num: function (label, def, hint) {
            return { k: 'num', label: label, def: def, hint: hint || '' };
        },
        choice: function (label, opts) {
            return { k: 'choice', label: label, opts: opts };
        },
        skill: function (label) {
            return { k: 'skill', label: label };
        },
        card: function (label) {
            return { k: 'card', label: label };
        }
    };

    function specOptions(spec) {
        return typeof spec.opts === 'function' ? spec.opts() : spec.opts;
    }

    function specDefault(spec) {
        if (!spec) return null;
        if (spec.k === 'num') return spec.def;
        if (spec.k === 'choice') return specOptions(spec)[0][0];
        if (spec.k === 'skill') return EMPTY_SKILL;
        if (spec.k === 'card') return FIRST_CARD_ID;
        return 0;
    }

    function fx(code, group, name, desc, param, timing, short, extra) {
        var e = { c: code, g: group, n: name, d: desc, p: param || null, t: timing || null, s: short };
        if (extra) Object.keys(extra).forEach(function (key) { e[key] = extra[key]; });
        return e;
    }

    var G_ATK = 'Seu ataque';
    var G_DEF = 'Defesa (ataque do oponente)';
    var G_SELF = 'Seu HP e ATK';
    var G_OPP = 'HP e ATK do oponente';
    var G_DIRECT = 'Dano direto';
    var G_BENCH = 'Dano nas cartas de trás (DT_CardEffects)';
    var G_STATE = 'Estados';
    var G_SKILL = 'Habilidades';
    var G_RULES = 'Regras do duelo';
    var G_LEGACY = 'Não recomendados';

    var EFFECTS = [
        fx(1, G_ATK, 'Dano ± X', 'Soma X ao dano do seu ataque (negativo diminui; o dano não fica abaixo de 0).',
            P.num('Dano extra', 1), 'ownCalc', function (v) { return 'Dano ' + pm(v); }),
        fx(2, G_ATK, 'Dano ×2', 'Dobra o dano do seu ataque.', null, 'ownCalc',
            function () { return 'Dano dobrado'; }),
        fx(33, G_ATK, 'Dano ×3', 'Triplica o dano do seu ataque.', null, 'ownCalc',
            function () { return 'Dano triplicado'; }),
        fx(14, G_ATK, 'Dano + X, perde X de HP', 'Soma X ao dano do seu ataque e você perde X de HP (sacrifício).',
            P.num('X', 1), 'ownCalc', function (v) { return 'Dano ' + pm(v) + ' e HP do usuário ' + pm(-v); }),
        fx(41, G_ATK, 'Dano + seu ATK', 'Soma o seu ATK ao dano do ataque (na prática, ataque dobrado).', null, 'ownCalc',
            function () { return 'Dano + ATK do usuário'; }),
        fx(54, G_ATK, 'Dano + custo do oponente', 'Soma o custo da carta do oponente ao dano do ataque.', null, 'ownCalc',
            function () { return 'Dano + custo do Op.'; }),
        fx(68, G_ATK, 'Cara ou coroa: dano ×2 ou Op. −1 ATK',
            '50%: dobra o dano do ataque. Senão o oponente perde 1 de ATK (se tiver mais que 1).', null, null,
            function () { return 'Cara ou coroa: dano dobrado ou ATK do Op. − 1'; }, { rec: { code: 1, param: 1 } }),

        fx(3, G_DEF, 'Dano recebido ± X', 'Soma X ao dano que você recebe (use negativo para reduzir; não fica abaixo de 0).',
            P.num('X (negativo reduz)', -1), 'oppCalc',
            function (v) { return v < 0 ? 'Reduz o dano recebido em ' + (-v) : 'Dano recebido ' + pm(v); }),
        fx(4, G_DEF, 'Dano recebido ÷2', 'Corta pela metade o dano que você recebe (arredonda para baixo).', null, 'oppCalc',
            function () { return 'Reduz o dano recebido pela metade'; }),
        fx(46, G_DEF, 'Esquiva', 'Zera o dano do ataque do oponente.', null, 'oppCalc',
            function () { return 'Desvia do ataque'; }),
        fx(66, G_DEF, 'Absorve o dano', 'Recupera HP igual ao dano do ataque e anula o ataque.', null, 'oppCalc',
            function () { return 'Absorve o dano recebido'; }),
        fx(35, G_DEF, 'Contra-ataque', 'Anula o ataque do oponente e devolve dano a ele.',
            P.choice('Dano devolvido', [[0, 'O seu ATK'], [1, 'O dano que você receberia']]), 'oppCalc',
            function (v) { return v === 1 ? 'Reflete o dano e anula o ataque' : 'Contra-ataca com o ATK do usuário e anula o ataque'; }),
        fx(73, G_DEF, 'Bloqueia e causa dano', 'Anula o ataque do oponente e causa dano a ele.',
            P.choice('Dano', [[0, 'O seu ATK'], [1, 'O ATK do oponente']]), 'oppCalc',
            function (v) { return 'Anula o ataque do Op. e causa dano = ' + (v === 1 ? 'ATK do Op.' : 'ATK do usuário'); }),
        fx(6, G_DEF, 'Paralisa', 'O oponente pula o ataque do turno dele.', null, 'oppPrep',
            function () { return 'Paralisa o Op.'; }),
        fx(31, G_DEF, 'Cura no ataque do oponente', 'Recupera HP quando o oponente ataca.',
            P.choice('Quanto', [[0, 'O seu ATK'], [1, 'O ATK do oponente'], [2, 'O dano recebido']]), 'oppCalc',
            function (v) { return 'Recupera HP = ' + (['ATK do usuário', 'ATK do Op.', 'dano recebido'][v] || 'dano recebido'); }),
        fx(69, G_DEF, 'Cara ou coroa: esquiva ou +2 HP', '50%: zera o dano recebido. Senão recupera 2 de HP.', null, null,
            function () { return 'Cara ou coroa: desvia ou + 2 de HP'; }, { rec: { code: 2, param: 1 } }),

        fx(7, G_SELF, 'HP ± X', 'Você ganha X de HP (negativo perde).', P.num('X', 1), null,
            function (v) { return v < 0 ? 'Perde ' + (-v) + ' de HP' : 'Recupera ' + v + ' de HP'; }),
        fx(8, G_SELF, 'ATK ± X', 'Você ganha X de ATK (respeita o limite de ATK).', P.num('X', 1), null,
            function (v) { return (v < 0 ? '−' : '+') + Math.abs(v) + ' de ATK'; }),
        fx(9, G_SELF, 'ATK vira X', 'O seu ATK passa a ser X.', P.num('X', 5), null,
            function (v) { return 'ATK vira ' + v; }),
        fx(61, G_SELF, 'HP e ATK + X', 'Você ganha X de HP e X de ATK.', P.num('X', 1), null,
            function (v) { return (v < 0 ? '−' : '+') + Math.abs(v) + ' de HP e ATK'; }),
        fx(56, G_SELF, 'Dobra HP ou ATK', 'Dobra o seu HP ou o seu ATK.', P.choice('O quê', HP_ATK), null,
            function (v) { return v === 1 ? 'Dobra o ATK' : 'Dobra o HP'; }),
        fx(53, G_SELF, 'Inverte HP e ATK', 'O HP vira o ATK e o ATK vira o HP.', P.choice('De quem', SELF_OPP), null,
            function (v) { return v === 1 ? 'Inverte HP e ATK do Op.' : 'Inverte o próprio HP e ATK'; }),
        fx(13, G_SELF, 'ATK no máximo', 'Leva o ATK ao limite do duelo (padrão ' + TM.MaxAtk + ').',
            P.choice('De quem', SELF_OPP), null,
            function (v) { return v === 1 ? 'ATK do Op. no máximo' : 'ATK no máximo'; }),
        fx(67, G_SELF, 'Absorve HP = seu ATK', 'Recupera HP igual ao seu ATK (no máximo o HP atual do oponente). Não causa dano.',
            null, null, function () { return 'Absorve HP = ATK do usuário'; }),
        fx(38, G_SELF, 'Rouba ATK', 'Tira X de ATK do oponente e soma em você.', P.num('X', 1), null,
            function (v) { return 'Rouba ' + v + ' de ATK do Op.'; }),
        fx(15, G_SELF, 'Troca com o oponente', 'Troca o seu HP (ou ATK) com o do oponente.', P.choice('O quê', HP_ATK), null,
            function (v) { return v === 1 ? 'Troca os ATK' : 'Troca o HP com o Op.'; }),
        fx(16, G_SELF, 'Média com o oponente', 'Você e o oponente ficam com a média dos dois (arredonda para baixo).',
            P.choice('O quê', HP_ATK), null,
            function (v) { return v === 1 ? 'Iguala os ATK pela média' : 'Iguala o HP pela média'; }),

        fx(10, G_OPP, 'HP do oponente ± X', 'Soma X ao HP do oponente (negativo = dano direto, sem fase fixa).',
            P.num('X (negativo = dano)', -1), null,
            function (v) { return 'HP do Op. ' + pm(v); }),
        fx(11, G_OPP, 'ATK do oponente ± X', 'Soma X ao ATK do oponente.', P.num('X', -1), null,
            function (v) { return 'ATK do Op. ' + pm(v); }),
        fx(12, G_OPP, 'ATK do oponente vira X', 'O ATK do oponente passa a ser X.', P.num('X', 1), null,
            function (v) { return 'ATK do Op. vira ' + v; }),
        fx(40, G_OPP, 'Corta pela metade', 'Corta o HP ou o ATK do oponente pela metade (arredonda).',
            P.choice('O quê', [[0, 'HP do oponente'], [1, 'ATK do oponente']]), null,
            function (v) { return v === 1 ? 'Corta o ATK do Op. pela metade' : 'Corta o HP do Op. pela metade'; }),
        fx(71, G_OPP, 'Oponente − X de HP e ATK', 'O oponente perde X de HP e X de ATK.', P.num('X', 1), null,
            function (v) { return v < 0 ? 'Op. ganha ' + (-v) + ' de HP e ATK' : 'Op. − ' + v + ' de HP e ATK'; }, { gain: true }),
        fx(36, G_OPP, 'Oponente −1 ATK e X de dano', 'O oponente perde 1 de ATK e recebe X de dano.', P.num('Dano', 2), null,
            function (v) { return 'ATK do Op. − 1 e ' + v + ' de dano'; }),

        fx(17, G_DIRECT, 'X de dano direto', 'Causa X de dano no início do seu turno.', P.num('Dano', 1), 'ownPrep',
            function (v) { return v + ' de dano direto'; }),
        fx(18, G_DIRECT, 'X de dano em ambos', 'Você e o oponente recebem X de dano no início do seu turno.',
            P.num('Dano', 1), 'ownPrep', function (v) { return v + ' de dano direto em ambos'; }),
        fx(39, G_DIRECT, 'Dano = seu ATK', 'Causa dano direto igual ao seu ATK.', null, null,
            function () { return 'Dano direto = ATK do usuário'; }),
        fx(55, G_DIRECT, 'Dano = ATK do oponente', 'Causa dano direto igual ao ATK do oponente.', null, null,
            function () { return 'Dano direto = ATK do Op.'; }),
        fx(49, G_DIRECT, 'Dano = seu ATK + ATK do oponente', 'Causa dano direto igual à soma dos dois ATK.', null, null,
            function () { return 'Dano direto = ATK do usuário + ATK do Op.'; }),
        fx(34, G_DIRECT, 'Ambos recebem o próprio ATK', 'Cada um recebe dano igual ao próprio ATK.', null, null,
            function () { return 'Ambos recebem dano igual ao próprio ATK'; }),
        fx(51, G_DIRECT, 'Dano = seu ATK × seu HP', 'Causa dano igual ao seu ATK vezes o seu HP e zera o seu ATK.',
            null, null, function () { return 'Dano direto = ATK × HP do usuário; zera o ATK'; }),
        fx(58, G_DIRECT, 'Dano = ATK do oponente × seu HP', 'Causa dano igual ao ATK do oponente vezes o seu HP.',
            null, null, function () { return 'Dano direto = ATK do Op. × HP do usuário'; }),
        fx(62, G_DIRECT, 'Dano = |ATK do Op. − seu HP| × seu ATK',
            'Causa dano igual à diferença entre o ATK do oponente e o seu HP, vezes o seu ATK.', null, null,
            function () { return 'Dano direto = (ATK do Op. − HP do usuário) × ATK do usuário'; }),
        fx(52, G_DIRECT, 'MultiHit (seu ATK − 1) × X', 'Causa dano direto igual a (seu ATK − 1) × X.',
            P.num('Dano por golpe', 1), null,
            function (v) { return 'MultiHit: dano direto = (ATK − 1) × ' + v; }),
        fx(64, G_DIRECT, 'MultiHit (seu ATK + ATK do Op.) × X', 'Causa dano direto igual a (seu ATK + ATK do oponente) × X.',
            P.num('Dano por golpe', 1), null,
            function (v) { return 'MultiHit: dano direto = (ATK + ATK do Op.) × ' + v; }),
        fx(45, G_DIRECT, 'Sacrifício', 'Você perde HP e o oponente recebe o mesmo valor de dano.',
            P.choice('Quanto', [[0, 'Metade do HP − 1'], [1, 'Todo o HP']]), null,
            function (v) { return v === 1 ? 'Sacrifica todo o HP para causar o mesmo dano' : 'Sacrifica metade do HP para causar dano'; },
            { warnFor: { 0: 'Com HP ímpar a metade sai quebrada (ex.: HP 7 tira 2,5).' } }),
        fx(63, G_DIRECT, 'Derrota instantânea', 'Zera o HP do oponente.', null, null,
            function () { return 'Derrota o Op. na hora'; }),
        fx(65, G_DIRECT, 'Dano aleatório', 'Causa um dano sorteado.',
            P.choice('Faixa', [[0, 'Do seu ATK até seu ATK + ATK do Op. − 1'], [1, 'Do ATK do Op. até ATK do Op. + seu ATK − 1']]), null,
            function () { return 'Dano direto aleatório'; }),
        fx(50, G_DIRECT, 'Sorte', 'Rola de 1 a 100: se cair até X ou a partir de 100 − X, causa X de dano (chance perto de 2X%).',
            P.num('X (chance e dano)', 10), null,
            function (v) { return 'Sorte: ' + v + ' de dano direto'; }),

        fx(80, G_BENCH, 'X de dano na próxima carta', 'Guarda X de dano na próxima carta do oponente: ela entra no campo já com esse dano ' +
            '(se zerar o HP, cai na hora e a seguinte entra).', P.num('Dano', 2), null,
            function (v) { return v + ' de dano na próxima carta do Op.'; }, { dt: true }),
        fx(81, G_BENCH, 'Atropelar', 'Neste ataque, o dano que passar do HP da carta do oponente vai para a próxima carta dele.', null, 'ownCalc',
            function () { return 'Atropelar: o dano que sobrar vai para a próxima carta'; }, { dt: true }),
        fx(82, G_BENCH, 'X de dano em todas as cartas', 'A carta ativa do oponente recebe X de dano e cada carta de trás guarda X para quando entrar.',
            P.num('Dano', 1), null, function (v) { return v + ' de dano em todas as cartas do Op.'; }, { dt: true }),

        fx(42, G_STATE, 'Regeneração ou Veneno', 'Regeneração: +1 HP por turno. Veneno: −1 HP por turno. Duram até a carta sair.',
            P.choice('Qual', [[0, 'Regeneração em você'], [1, 'Veneno no oponente']]), null,
            function (v) { return v === 1 ? 'Inflige Veneno (−1 de HP por turno)' : 'Ganha Regeneração (+1 de HP por turno)'; }),
        fx(60, G_STATE, 'Fúria', 'Fúria: +1 ATK por turno, até a carta sair.', P.choice('Em quem', SELF_OPP), null,
            function (v) { return v === 1 ? 'Inflige Fúria no Op. (+1 de ATK por turno)' : 'Ganha Fúria (+1 de ATK por turno)'; }),
        fx(70, G_STATE, 'Frenesi, Medo ou Maldição',
            'Frenesi: −1 HP e +1 ATK por turno. Medo: −1 ATK e +1 HP por turno. Maldição: −1 ATK por turno.',
            P.choice('Qual', [[0, 'Frenesi em você'], [1, 'Medo no oponente'], [2, 'Maldição no oponente']]), null,
            function (v) { return ['Entra em Frenesi', 'Inflige Medo no Op.', 'Inflige Maldição no Op.'][v] || 'Entra em Frenesi'; }),
        fx(29, G_STATE, 'ATK vira 1 + Fúria', 'O ATK cai para 1 e ganha Fúria (+1 ATK por turno).', P.choice('Em quem', SELF_OPP), null,
            function (v) { return v === 1 ? 'ATK do Op. vira 1 com Fúria' : 'ATK vira 1 com Fúria'; }),
        fx(30, G_STATE, 'ATK no máximo + Maldição', 'O ATK vai ao limite e ganha Maldição (−1 ATK por turno).',
            P.choice('Em quem', SELF_OPP), null,
            function (v) { return v === 1 ? 'ATK do Op. no máximo com Maldição' : 'ATK no máximo com Maldição'; }),
        fx(5, G_STATE, 'Passiva desativada', 'O oponente fica só com a passiva da carta atual: as herdadas das cartas derrotadas param de ativar.',
            null, null, function () { return 'Desativa a passiva do Op.'; }),

        fx(20, G_SKILL, 'Copia a passiva do oponente', 'Esta habilidade vira a passiva atual do oponente.', null, null,
            function () { return 'Copia a passiva do Op.'; }),
        fx(21, G_SKILL, 'Rouba a passiva do oponente', 'Esta habilidade vira a passiva do oponente e ele fica sem ela.', null, null,
            function () { return 'Rouba a passiva do Op.'; },
            { warn: 'Se a passiva do oponente já tiver sido roubada, copiar ou roubar de novo trava o duelo.' }),
        fx(22, G_SKILL, 'Troca a passiva do oponente', 'A passiva atual do oponente vira a habilidade escolhida.',
            P.skill('Nova passiva do oponente'), null,
            function (v) { return 'Troca a passiva do Op. por ' + skillNameById(v); }),
        fx(23, G_SKILL, 'Troca a ativa do oponente', 'A ativa atual do oponente vira a habilidade escolhida.',
            P.skill('Nova ativa do oponente'), null,
            function (v) { return 'Troca a ativa do Op. por ' + skillNameById(v); }),
        fx(57, G_SKILL, 'Sela as habilidades do oponente', 'A ativa e a passiva atuais do oponente viram uma habilidade sem efeito (300).',
            null, null, function () { return 'Sela as habilidades do Op.'; }),
        fx(24, G_SKILL, 'Renova seus usos', 'Zera a contagem de usos das suas habilidades (a ativa e as passivas herdadas).',
            null, null, function () { return 'Renova os usos das habilidades'; }),
        fx(48, G_SKILL, 'Esgota os usos do oponente', 'As habilidades do oponente gastam todos os usos.', null, null,
            function () { return 'Esgota as habilidades do Op.'; }),
        fx(59, G_SKILL, 'Avança X turnos', 'Soma X ao turno desta carta. Se chegar exatamente a ' + TM.MaxCardTurn +
            ' (maxCardTurn), vence por Ascensão.', P.num('Turnos', 1), null,
            function (v) { return 'Avança ' + plural(v, 'turno', 'turnos'); }),

        fx(25, G_RULES, 'Desativa a vantagem de atributo', 'Até o fim do duelo ninguém ganha o +1 da vantagem (' +
            typeName(0) + ' > ' + typeName(1) + ' > ' + typeName(2) + ' > ' + typeName(0) + ').', null, null,
            function () { return 'Desativa a vantagem de atributo'; }),
        fx(26, G_RULES, 'Limite de ATK vira X', 'Muda o limite de ATK do duelo (padrão ' + TM.MaxAtk + ').',
            P.num('Limite', 8), null, function (v) { return 'Limite de ATK vira ' + v; }),
        fx(27, G_RULES, 'Limite de ATK ± X', 'Soma X ao limite de ATK do duelo.', P.num('X', 2), null,
            function (v) { return 'Limite de ATK ' + pm(v); }),
        fx(28, G_RULES, 'Limite de ATK = seu ATK', 'O limite de ATK do duelo vira o seu ATK atual.', null, null,
            function () { return 'Limite de ATK = ATK do usuário'; }),

        fx(72, G_LEGACY, 'ATK no máximo (igual ao 13)', 'Mesmo efeito do 13.', P.choice('De quem', SELF_OPP), null,
            function (v) { return v === 1 ? 'ATK do Op. no máximo' : 'ATK no máximo'; }, { legacy: true }),
        fx(47, G_LEGACY, 'Sorteia uma ativa (demo)', 'Do demo do TMCard: troca uma habilidade por 60, 88, 89, 94 ou 95 — quase todas sem efeito de carta neste projeto.',
            null, null, function () { return 'Sorteia uma nova habilidade'; }, { legacy: true })
    ];

    //=========================================================================
    // Catalogo das condicoes (<cardRules:cod,param cod,param ...>). Todas
    // precisam valer. loop = percorre o deck (precisa ser a ultima).
    //=========================================================================

    function rx(code, group, name, param, short, extra) {
        var r = { c: code, g: group, n: name, p: param || null, s: short };
        if (extra) Object.keys(extra).forEach(function (key) { r[key] = extra[key]; });
        if (LOOP_RULES.indexOf(code) >= 0) r.loop = true;
        return r;
    }

    var R_TURN = 'Fase e turno';
    var R_OPP = 'Oponente';
    var R_SELF = 'Você';
    var R_CMP = 'Comparação com o oponente';
    var R_DECK = 'Deck';
    var R_COMP = 'Composição do deck';
    var R_STATE = 'Estados';

    var RULES = [
        rx(1, R_TURN, 'No seu turno, na fase…', P.choice('Fase', PHASES),
            function (v) { return ['Seu turno', 'No seu ataque', 'Após o seu ataque'][v] || 'Seu turno'; }),
        rx(2, R_TURN, 'No turno do oponente, na fase…', P.choice('Fase', PHASES),
            function (v) { return ['Turno do Op.', 'No ataque do Op.', 'Após o ataque do Op.'][v] || 'Turno do Op.'; }),
        rx(47, R_TURN, 'A partir do turno N da carta', P.num('Depois do turno', 4, '4 = a partir do turno 5'),
            function (v) { return 'Turno ' + (v + 1); }),
        rx(46, R_TURN, 'Antes do turno N da carta', P.num('Antes do turno', 3),
            function (v) { return 'Antes do turno ' + v; }),
        rx(3, R_TURN, 'Só no turno N da carta', P.num('Turno', 3),
            function (v) { return 'Só no turno ' + v; }),
        rx(41, R_TURN, 'Turno par ou ímpar', P.choice('Turno', PARITY),
            function (v) { return v === 1 ? 'Turno ímpar' : 'Turno par'; }),
        rx(93, R_TURN, 'A cada X turnos da carta', P.num('X (turnos)', 2, '2 = nos turnos 2, 4, 6…'),
            function (v) { return v === 1 ? 'Todo turno da carta' : 'A cada ' + v + ' turnos da carta'; },
            { dt: true, since: 1.4, min: 1, d: 'Vale nos turnos X, 2X, 3X… da carta em campo; a contagem recomeça quando ela cai. ' +
                'Na Passiva herdada, conta os turnos da carta que está em campo. Precisa do DT_CardEffects 1.4.' }),
        rx(42, R_TURN, 'A cada 3 turnos', null, function () { return 'A cada 3 turnos'; }),
        rx(43, R_TURN, 'A cada 4 turnos', null, function () { return 'A cada 4 turnos'; }),
        rx(44, R_TURN, 'A cada 5 turnos', null, function () { return 'A cada 5 turnos'; }),

        rx(4, R_OPP, 'Tipo do oponente', P.choice('Tipo', typeRelOptions),
            function (v) { return v === -1 ? 'Vs tipo diferente' : v === -2 ? 'Vs mesmo tipo' : 'Vs ' + typeName(v); }),
        rx(5, R_OPP, 'Atributo do oponente', P.choice('Atributo', typeRelOptions),
            function (v) { return v === -1 ? 'Vs atributo diferente' : v === -2 ? 'Vs mesmo atributo' : 'Vs ' + typeName(v); }),
        rx(6, R_OPP, 'Raridade do oponente', P.choice('Raridade', rareRelOptions),
            function (v) { return v === -1 ? 'Vs raridade diferente' : v === -2 ? 'Vs mesma raridade' : 'Vs ' + rareName(v); }),
        rx(7, R_OPP, 'Posição do oponente', P.choice('Posição', positionOptions),
            function (v) { return 'Op. na posição ' + (v + 1); }),
        rx(8, R_OPP, 'HP do oponente ≥ N', P.num('N', 5), function (v) { return 'HP do Op. ' + v + ' ou mais'; }),
        rx(9, R_OPP, 'HP do oponente ≤ N', P.num('N', 4), function (v) { return 'HP do Op. ' + v + ' ou menos'; }),
        rx(10, R_OPP, 'HP do oponente = N', P.num('N', 5), function (v) { return 'HP do Op. igual a ' + v; }),
        rx(11, R_OPP, 'HP do oponente par ou ímpar', P.choice('HP', PARITY),
            function (v) { return 'HP do Op. ' + (v === 1 ? 'ímpar' : 'par'); }),
        rx(12, R_OPP, 'ATK do oponente ≥ N', P.num('N', 2), function (v) { return 'ATK do Op. ' + v + ' ou mais'; }),
        rx(13, R_OPP, 'ATK do oponente ≤ N', P.num('N', 2), function (v) { return 'ATK do Op. ' + v + ' ou menos'; }),
        rx(14, R_OPP, 'ATK do oponente = N', P.num('N', 2), function (v) { return 'ATK do Op. igual a ' + v; }),
        rx(15, R_OPP, 'ATK do oponente par ou ímpar', P.choice('ATK', PARITY),
            function (v) { return 'ATK do Op. ' + (v === 1 ? 'ímpar' : 'par'); }),
        rx(45, R_OPP, 'Custo da carta do oponente = N', P.num('Custo', 5), function (v) { return 'Vs custo ' + v; }),
        rx(90, R_OPP, 'Nível da carta do oponente', P.choice('Nível', levelRelOptions), function (v) {
            return v === -1 ? 'Vs nível diferente' : v === -2 ? 'Vs mesmo nível' : v === -3 ? 'Vs nível maior' :
                v === -4 ? 'Vs nível menor' : 'Vs ' + levelName(v);
        }, { dt: true, d: 'Nível da carta ativa do oponente: a tag <cardLevel> dela ou a classe do inimigo com o mesmo nome. ' +
            'Carta sem nível não passa. "Maior/menor/igual/diferente" comparam com a sua carta ativa. Precisa do DT_CardEffects.' }),
        rx(58, R_OPP, 'Oponente vivo', null, function () { return 'Op. vivo'; }),
        rx(51, R_OPP, 'ATK do oponente dentro do limite', null, function () { return ''; }, { always: true }),

        rx(16, R_SELF, 'Seu tipo', P.choice('Tipo', typeOptions), function (v) { return 'Sendo ' + typeName(v); }),
        rx(17, R_SELF, 'Seu atributo', P.choice('Atributo', typeOptions), function (v) { return 'Sendo ' + typeName(v); }),
        rx(18, R_SELF, 'Sua raridade', P.choice('Raridade', rareOptions), function (v) { return 'Sendo ' + rareName(v); }),
        rx(19, R_SELF, 'Sua posição', P.choice('Posição', positionOptions), function (v) { return 'Posição ' + (v + 1); }),
        rx(20, R_SELF, 'Seu HP ≥ N', P.num('N', 5), function (v) { return 'HP ' + v + ' ou mais'; }),
        rx(21, R_SELF, 'Seu HP ≤ N', P.num('N', 5), function (v) { return 'HP ' + v + ' ou menos'; }),
        rx(22, R_SELF, 'Seu HP = N', P.num('N', 5), function (v) { return 'HP igual a ' + v; }),
        rx(23, R_SELF, 'Seu HP par ou ímpar', P.choice('HP', PARITY), function (v) { return 'HP ' + (v === 1 ? 'ímpar' : 'par'); }),
        rx(24, R_SELF, 'Seu ATK ≥ N', P.num('N', 2), function (v) { return 'ATK ' + v + ' ou mais'; }),
        rx(25, R_SELF, 'Seu ATK ≤ N', P.num('N', 2), function (v) { return 'ATK ' + v + ' ou menos'; }),
        rx(26, R_SELF, 'Seu ATK = N', P.num('N', 2), function (v) { return 'ATK igual a ' + v; }),
        rx(27, R_SELF, 'Seu ATK par ou ímpar', P.choice('ATK', PARITY), function (v) { return 'ATK ' + (v === 1 ? 'ímpar' : 'par'); }),
        rx(54, R_SELF, 'Custo da sua carta < N', P.num('N', 5), function (v) { return 'Custo menor que ' + v; }),
        rx(55, R_SELF, 'Custo da sua carta > N', P.num('N', 3), function (v) { return 'Custo maior que ' + v; }),
        rx(59, R_SELF, 'Você vivo', null, function () { return 'Vivo'; }),
        rx(50, R_SELF, 'Seu ATK dentro do limite', null, function () { return ''; }, { always: true }),

        rx(35, R_CMP, 'Seu HP ≥ HP do oponente', null, function () { return 'Mais HP vs Op.'; }),
        rx(36, R_CMP, 'Seu HP ≤ HP do oponente', null, function () { return 'HP menor que Op.'; }),
        rx(37, R_CMP, 'HP igual ao do oponente', null, function () { return 'HP igual ao Op.'; }),
        rx(38, R_CMP, 'Seu ATK ≥ ATK do oponente', null, function () { return 'Mais ATK vs Op.'; }),
        rx(39, R_CMP, 'Seu ATK ≤ ATK do oponente', null, function () { return 'ATK menor que Op.'; }),
        rx(40, R_CMP, 'ATK igual ao do oponente', null, function () { return 'ATK igual ao Op.'; }),
        rx(29, R_CMP, 'Seu custo < custo do oponente', null, function () { return 'Custo menor que Op.'; }),
        rx(30, R_CMP, 'Seu custo > custo do oponente', null, function () { return 'Custo maior que Op.'; }),

        rx(48, R_DECK, 'Seu deck todo de um tipo', P.choice('Tipo', typeOptions), function (v) { return 'Deck todo ' + typeName(v); }),
        rx(49, R_DECK, 'Seu deck todo de um atributo', P.choice('Atributo', typeOptions), function (v) { return 'Deck todo ' + typeName(v); }),
        rx(31, R_DECK, 'Seu deck todo do mesmo tipo', null, function () { return 'Deck de tipo único'; }),
        rx(32, R_DECK, 'Seu deck todo do mesmo atributo', null, function () { return 'Deck de atributo único'; }),
        rx(56, R_DECK, 'Deck do oponente todo de um tipo', P.choice('Tipo', typeOptions), function (v) { return 'Vs deck todo ' + typeName(v); }),
        rx(57, R_DECK, 'Deck do oponente todo de um atributo', P.choice('Atributo', typeOptions), function (v) { return 'Vs deck todo ' + typeName(v); }),
        rx(52, R_DECK, 'Deck do oponente todo do mesmo tipo', null, function () { return 'Vs deck de tipo único'; }),
        rx(53, R_DECK, 'Deck do oponente todo do mesmo atributo', null, function () { return 'Vs deck de atributo único'; }),
        rx(33, R_DECK, 'Custo total do seu deck ≥ N', P.num('Custo', 10), function (v) { return 'Deck com custo ' + v + ' ou mais'; }),
        rx(34, R_DECK, 'Custo total do seu deck ≤ N', P.num('Custo', 10), function (v) { return 'Deck com custo ' + v + ' ou menos'; }),
        rx(28, R_DECK, 'Você herdou a habilidade', P.skill('Habilidade'), function (v) { return 'Com ' + skillNameById(v); }),

        rx(64, R_COMP, 'Carta no seu deck', P.card('Carta'), function (v) { return 'Com ' + cardNameById(v) + ' no deck'; }),
        rx(65, R_COMP, 'Carta no deck do oponente', P.card('Carta'), function (v) { return 'Vs ' + cardNameById(v) + ' no deck'; }),
        rx(66, R_COMP, 'Carta fora do seu deck', P.card('Carta'), function (v) { return 'Sem ' + cardNameById(v) + ' no deck'; }),
        rx(67, R_COMP, 'Carta fora do deck do oponente', P.card('Carta'), function (v) { return 'Vs deck sem ' + cardNameById(v); }),
        rx(91, R_COMP, 'Oponente com carta item', null, function () { return 'Vs deck com carta item'; },
            { dt: true, d: 'O oponente montou o deck com uma carta item (pronta ou recarregando). Precisa do DT_CardEffects.' }),
        rx(92, R_COMP, 'Oponente sem carta item', null, function () { return 'Vs deck sem carta item'; },
            { dt: true, d: 'O oponente montou o deck sem carta item. Precisa do DT_CardEffects.' }),

        rx(60, R_STATE, 'Oponente com o estado', P.choice('Estado', stateOptions), function (v) { return 'Op. com ' + stateName(v); }),
        rx(61, R_STATE, 'Oponente sem o estado', P.choice('Estado', stateOptions), function (v) { return 'Op. sem ' + stateName(v); }),
        rx(62, R_STATE, 'Você com o estado', P.choice('Estado', stateOptions), function (v) { return 'Com ' + stateName(v); }),
        rx(63, R_STATE, 'Você sem o estado', P.choice('Estado', stateOptions), function (v) { return 'Sem ' + stateName(v); })
    ];

    var EFFECT_BY_CODE = {};
    EFFECTS.forEach(function (e) { EFFECT_BY_CODE[e.c] = e; });
    var RULE_BY_CODE = {};
    RULES.forEach(function (r) { RULE_BY_CODE[r.c] = r; });

    //=========================================================================
    // Leitura das tags de habilidade (do jeito que o TMCard le)
    //=========================================================================

    function tagValue(note, tag) {
        var m = new RegExp('<' + tag + ':([^>]*)>', 'i').exec(note || '');
        return m ? m[1] : null;
    }

    // Varios efeitos (separados por espaco) so funcionam com o DT_CardEffects.
    function multiEffectSupported() {
        return !!(window.Imported && window.Imported.DT_CardEffects);
    }

    var MULTI_EFFECT_MISSING = 'Vários efeitos, alvo em outra posição e os efeitos 80–82 precisam do plugin DT_CardEffects ' +
        '(sem ele o TMCard lê um efeito só e quebra o valor).';

    // Condicoes 90-92: DT_CardEffects 1.2 ou mais novo; 93: 1.4.
    function ruleSupported(spec) {
        return parseFloat(window.Imported && window.Imported.DT_CardEffects) >= (spec.since || 1.2);
    }

    // Oponente com menos cartas que o jogador: DT_CardEffects 1.3 ou mais novo.
    function shortDeckSafe() {
        return parseFloat(window.Imported && window.Imported.DT_CardEffects) >= 1.3;
    }

    function ruleMissing(spec) {
        return 'A condição ' + spec.c + ' precisa do DT_CardEffects ' + (spec.since || 1.2) +
            ' ou mais novo (sem ele a condição é ignorada e a habilidade ativa sempre).';
    }

    // Condicao com valor minimo (93: inteiro de 1 em diante).
    function validRuleValue(spec, value) {
        return value >= spec.min && value === Math.floor(value);
    }

    function ruleValueText(spec) {
        return 'A condição ' + spec.c + ' (' + spec.n + ') precisa de um número inteiro a partir de ' + spec.min + ': com outro valor ela nunca passa.';
    }

    function parseSkillTags(note) {
        var result = { hasEffect: false, effects: [], rules: [], repeats: 0, issues: [] };
        var effectRaw = tagValue(note, 'cardEffect');
        var rulesRaw = tagValue(note, 'cardRules');
        var repeatsRaw = tagValue(note, 'cardRepeats');
        if (effectRaw === null || !effectRaw.trim()) {
            result.issues.push('Sem <cardEffect>: a habilidade nunca ativa no duelo.');
        } else {
            result.hasEffect = true;
            var tokens = effectRaw.trim().split(/\s+/);
            var needsDT = tokens.length > 1;
            tokens.forEach(function (text) {
                var at = text.indexOf('@');
                var body = at >= 0 ? text.slice(0, at) : text;
                var pos = at >= 0 ? Math.floor(Number(text.slice(at + 1))) : 1;
                var parts = body.split(',').map(Number);
                var code = parts[0];
                var param = parts.length > 1 ? parts[1] : null;
                var eff = EFFECT_BY_CODE[code];
                result.effects.push({ code: code, param: param, pos: pos >= 1 ? pos : 1 });
                if (parts.length > 2 || parts.some(function (n) { return !isFinite(n); }) || !(pos >= 1)) {
                    result.issues.push('Efeito "' + text + '" mal escrito.');
                } else if (!eff) {
                    result.issues.push('O efeito ' + code + ' não existe no TMCard (não faz nada).');
                } else if (eff.p && !isNum(param)) {
                    result.issues.push('O efeito ' + code + ' precisa de um valor (' + code + ',X).');
                }
                if (eff && eff.gain && param < 0) result.issues.push('O efeito ' + code + ' ' + NEGATIVE_GAIN);
                if (pos > 1 && REDIRECTABLE.indexOf(code) < 0) result.issues.push('O efeito ' + code + ' não aceita alvo em outra posição (@' + pos + ').');
                if (pos > 1 || (eff && eff.dt)) needsDT = true;
            });
            if (needsDT && !multiEffectSupported()) result.issues.push(MULTI_EFFECT_MISSING);
        }
        if (rulesRaw !== null && rulesRaw.trim()) {
            var list = rulesRaw.trim().split(/\s+/);
            list.forEach(function (text, index) {
                var p = text.split(',').map(Number);
                var spec = RULE_BY_CODE[p[0]];
                result.rules.push({ code: p[0], param: p.length > 1 ? p[1] : null });
                if (p.some(function (n) { return !isFinite(n); }) || p.length > 2) {
                    result.issues.push('Condição "' + text + '" mal escrita.');
                } else if (!spec) {
                    result.issues.push('A condição ' + p[0] + ' não existe no TMCard.');
                } else if (!spec.p && p.length > 1 && [52, 53].indexOf(p[0]) < 0) {
                    result.issues.push('Condição "' + text + '": a ' + p[0] + ' não usa valor (faltou um espaço entre condições?).');
                } else if (spec.p && p.length < 2) {
                    result.issues.push('A condição ' + p[0] + ' está sem valor: o TMCard trata como sempre verdadeira.');
                }
                if (spec && spec.loop && index < list.length - 1) {
                    result.issues.push('A condição ' + p[0] + ' percorre o deck e não é a última: o TMCard pula as que vêm depois dela.');
                }
                if (spec && spec.min !== undefined && isNum(p[1]) && !validRuleValue(spec, p[1])) result.issues.push(ruleValueText(spec));
                if (spec && spec.dt && !ruleSupported(spec) && result.issues.indexOf(ruleMissing(spec)) < 0) result.issues.push(ruleMissing(spec));
            });
        }
        result.repeats = repeatsRaw === null ? 0 : Number(repeatsRaw);
        if (!(result.repeats >= 1)) result.issues.push('Sem <cardRepeats> (ou 0): a habilidade nunca ativa.');
        return result;
    }

    //=========================================================================
    // Modelo da carta (vem do disco)
    //=========================================================================

    // hostId (so no modo 'new'): 0 = slot vazio; senao, a skill existente
    // que recebe as tags no fim da nota.
    function newSlot(mode, attr) {
        return {
            mode: mode, id: 0, hostId: 0, name: '', description: '', iconIndex: mode === 'new' ? elementIcon(attr) : 0,
            animationId: 0, effects: [{ code: 0, param: null, pos: 1 }], rules: [], repeats: 1,
            autoDesc: mode === 'new', edited: mode === 'new', issues: []
        };
    }

    function hasValidEffect(slot) {
        return slot.effects.some(function (e) { return !!EFFECT_BY_CODE[e.code]; });
    }

    function slotFromSkill(id) {
        id = Number(id) || 0;
        var skill = Store.skills()[id];
        if (!id || id === EMPTY_SKILL || isEmptySkill(skill)) {
            var none = newSlot('none');
            if (id && id !== EMPTY_SKILL) none.issues.push('A habilidade #' + id + ' está vazia: grava a vazia (' + EMPTY_SKILL + ').');
            return none;
        }
        var tags = parseSkillTags(skill.note);
        var slot = {
            mode: 'existing', id: id, hostId: 0, name: String(skill.name || '').trim(), description: String(skill.description || ''),
            iconIndex: skill.iconIndex || 0, animationId: skill.animationId || 0,
            effects: tags.effects.length ? tags.effects : [{ code: 0, param: null, pos: 1 }], rules: tags.rules, repeats: tags.repeats,
            autoDesc: false, edited: false, issues: tags.issues
        };
        var conflict = hasValidEffect(slot) ? timingWindow(slot).conflict : '';
        if (conflict) slot.issues.push('Nunca ativa: ' + conflict + '.');
        return slot;
    }

    function splitCardNote(note) {
        return removeTags(note, CARD_TAGS).text.replace(/^\s+/, '');
    }

    // Tira as tags da nota. at = linha onde estava a primeira (ou -1).
    function removeTags(note, tags) {
        var re = new RegExp('<(' + tags.join('|') + ')\\s*:[^>]*>', 'gi');
        var lines = String(note || '').split('\n');
        var out = [];
        var at = -1;
        lines.forEach(function (line) {
            if (re.test(line)) {
                re.lastIndex = 0;
                if (at < 0) at = out.length;
                var rest = line.replace(re, '');
                if (rest.trim()) out.push(rest);
            } else {
                out.push(line);
            }
            re.lastIndex = 0;
        });
        return { text: out.join('\n'), at: at, lines: out };
    }

    function cardFromItem(item) {
        var m = noteMeta(item.note);
        var type = metaNumber(m, 'cardType');
        var element = metaNumber(m, 'cardElement');
        var image = m.cardImage && m.cardImage !== true ? String(m.cardImage).trim() : '';
        var card = {
            id: item.id, origId: item.id, name: String(item.name || ''), description: String(item.description || ''),
            iconIndex: item.iconIndex || 0, itypeId: item.itypeId || ITEM_TYPE, price: item.price || 0,
            attr: type === ITEM_ATTR ? ITEM_ATTR : type, element: element, rare: metaNumber(m, 'cardRare'),
            cost: metaNumber(m, 'cardCost'), hp: metaNumber(m, 'cardHp'), atk: metaNumber(m, 'cardAtk'),
            image: image || 'card_' + item.id, attackAnim: metaNumber(m, 'cardAttackAnimation'),
            restNote: splitCardNote(item.note),
            unit: slotFromSkill(m.unitSkill), party: slotFromSkill(m.partySkill),
            level: '', levelFrom: '', issues: []
        };
        var tagged = m.cardLevel && m.cardLevel !== true ? findLevelRule(m.cardLevel) : null;
        if (tagged) {
            card.level = tagged.name;
            card.levelFrom = 'tag';
        } else {
            detectLevel(card);
        }
        if (type !== ITEM_ATTR && type !== element) {
            card.issues.push('Tipo (' + type + ') e atributo (' + element + ') diferentes: ao salvar os dois ficam iguais ao atributo escolhido.');
        }
        if (m.unitSkill === undefined) card.issues.push('Sem a tag <unitSkill>: ao salvar grava a vazia (' + EMPTY_SKILL + ').');
        if (m.partySkill === undefined) card.issues.push('Sem a tag <partySkill>: copiar/roubar passiva contra esta carta trava o duelo. Ao salvar grava a vazia (' + EMPTY_SKILL + ').');
        if (!image) card.issues.push('Sem <cardImage>: o TMCard usa card_' + item.id + '.');
        return card;
    }

    function nextFreeCardId(skip) {
        var items = Store.items();
        for (var i = FIRST_CARD_ID; i < items.length; i++) {
            if (isEmptyItem(items[i]) && i !== skip) return i;
        }
        return items.length;
    }

    function newCard() {
        var id = nextFreeCardId();
        return {
            id: id, origId: null, name: '', description: '', iconIndex: CARD_ICON, itypeId: ITEM_TYPE, price: 0,
            attr: 0, element: 0, rare: 0, cost: 3, hp: 10, atk: 2,
            image: 'card_' + id, attackAnim: 0, restNote: EXTRA_NOTE,
            unit: newSlot('none'), party: newSlot('none'), level: '', levelFrom: '', issues: []
        };
    }

    //=========================================================================
    // Nivel do Digimon e regras de balanceamento
    //=========================================================================

    function findLevelRule(name) {
        var key = String(name || '').trim().toLowerCase();
        if (!key) return null;
        for (var i = 0; i < LEVEL_RULES.length; i++) {
            if (LEVEL_RULES[i].name.toLowerCase() === key || LEVEL_RULES[i].classes.indexOf(key) >= 0) return LEVEL_RULES[i];
        }
        return null;
    }

    // Nivel pelo <srpgClass:X/...> do inimigo com o mesmo nome da carta.
    function enemyLevelName(cardName) {
        var key = normName(cardName);
        if (!key || !window.$dataEnemies) return '';
        for (var i = 1; i < $dataEnemies.length; i++) {
            var enemy = $dataEnemies[i];
            if (!enemy || normName(enemy.name) !== key) continue;
            var m = /<srpgClass:([^>\/]*)/i.exec(enemy.note || '');
            if (m && findLevelRule(m[1])) return m[1].trim();
        }
        return '';
    }

    // Detecta o nivel se ele nao foi escolhido a mao nem veio da tag.
    function detectLevel(card) {
        if (card.levelFrom === 'tag' || card.levelFrom === 'manual') return;
        var found = findLevelRule(enemyLevelName(card.name));
        card.level = found ? found.name : '';
        card.levelFrom = found ? 'enemy' : '';
    }

    // Tipo de efeito da carta: so Ativa, so Passiva ou as duas.
    function effectKind(card) {
        var active = card.unit.mode !== 'none';
        var passive = card.party.mode !== 'none';
        if (active && passive) return 'both';
        if (active) return 'active';
        if (passive) return 'passive';
        return '';
    }

    var KIND_NAMES = { active: 'só Ativa', passive: 'só Passiva', both: 'Ativa e Passiva' };

    // Todos os valores de uma faixa: 2-6 -> [2,3,4,5,6].
    function rangeValues(range) {
        if (!range) return null;
        var all = [];
        for (var v = range[0]; v <= range[1]; v++) all.push(v);
        return all;
    }

    function bandText(list) {
        if (!list || !list.length) return '—';
        return list[0] === list[list.length - 1] ? String(list[0]) : list[0] + '–' + list[list.length - 1];
    }

    function nearestIn(list, value) {
        var best = list[0];
        list.forEach(function (v) {
            if (Math.abs(v - value) < Math.abs(best - value)) best = v;
        });
        return best;
    }

    // Turno do efeito pelas condicoes: 47 (a partir do turno N+1), 3 (so no
    // turno N), 42/43/44 (a cada 3/4/5 turnos), 93 (a cada X turnos da carta).
    var PERIODIC_RULES = { 42: 3, 43: 4, 44: 5 };

    function slotTempo(slot) {
        for (var i = 0; i < slot.rules.length; i++) {
            var rule = slot.rules[i];
            if (rule.code === 47 && isNum(rule.param)) return { value: rule.param + 1, rule: rule };
            if (rule.code === 3 && isNum(rule.param)) return { value: rule.param, rule: rule };
            if (rule.code === 93 && isNum(rule.param)) return { value: rule.param, rule: rule };
            if (PERIODIC_RULES[rule.code]) return { value: PERIODIC_RULES[rule.code], rule: rule };
        }
        return null;
    }

    function setSlotTempo(rule, value) {
        if (rule.code === 47) rule.param = value - 1;
        else if (rule.code === 3 || rule.code === 93) rule.param = value;
        else if (value >= 3 && value <= 5) rule.code = 39 + value;
        else return false;
        return true;
    }

    function countRules(slot, codes) {
        return slot.rules.filter(function (rule) { return codes.indexOf(rule.code) >= 0; }).length;
    }

    // Habilidade que ativa com facilidade (cobrada no custo).
    function isEasySlot(key, slot, rule) {
        if (slot.mode === 'none' || countRules(slot, HARD_RULES) || countRules(slot, COMPARE_RULES) > 1) return false;
        var tempo = slotTempo(slot);
        if (!tempo) return true;
        // "A cada 3 turnos" ainda cabe na vida de qualquer carta.
        var limit = key === 'party' ? PASSIVE_EASY_TURN : Math.max(3, rule.tempoActive ? rule.tempoActive[1] : 3);
        return tempo.value <= limit;
    }

    function decimalText(value) {
        return String(Math.round(value * 10) / 10).replace('.', ',');
    }

    // Custo pela forca: HP / 5 + ATK - 1 + 0,5 por habilidade facil.
    function costInfo(card, rule) {
        var atk = Math.max(1, card.atk);
        var easy = ['unit', 'party'].filter(function (key) { return isEasySlot(key, card[key], rule); });
        var raw = card.hp / COST_FORMULA.hp + atk - COST_FORMULA.minus + easy.length * COST_FORMULA.easy;
        var value = Math.round(raw);
        var limited = rule.cost ? Math.min(Math.max(value, rule.cost[0]), rule.cost[1]) : Math.max(0, value);
        var text = 'HP ' + card.hp + ' ÷ ' + decimalText(COST_FORMULA.hp) + ' + ATK ' + atk + ' − ' + decimalText(COST_FORMULA.minus);
        easy.forEach(function (key) { text += ' + ' + decimalText(COST_FORMULA.easy) + ' (' + slotLabel(key, false) + ' fácil)'; });
        text += ' = ' + decimalText(raw) + ' → ' + limited;
        if (limited !== value) text += ' (faixa do nível: ' + rule.cost[0] + '–' + rule.cost[1] + ')';
        return { value: limited, text: text, easy: easy };
    }

    // Total de ATK que a habilidade rouba enquanto a carta esta em campo.
    function stolenAtk(slot) {
        return slot.effects.reduce(function (sum, e) {
            return sum + (e.code === STEAL_ATK && e.param > 0 ? e.param * slot.repeats : 0);
        }, 0);
    }

    // Arredonda sem tropecar em 1,4999999 (0,6 x 2,5).
    function roundPower(value) {
        return Math.round(value + 1e-6);
    }

    function cents(value) {
        return String(Math.round(value * 100) / 100).replace('.', ',');
    }

    // Pontos de custo de um uso do efeito; null = sem medida.
    function itemEffectValue(effect) {
        var value = ITEM_VALUES[effect.code + ',' + effect.param] || ITEM_VALUES[effect.code];
        if (!value) return null;
        var points = value.base + value.per * (Number(effect.param) || 0);
        // A 3a carta do oponente muitas vezes nem entra, ou ja entrou.
        return targetPos(effect) > 2 ? points / 2 : points;
    }

    function isAnswerSlot(slot) {
        return slot.mode !== 'none' && countRules(slot, FOE_DECK_RULES) > 0;
    }

    // Forca da carta item, em pontos de custo, e a conta por extenso.
    function itemPower(card) {
        var out = { value: 0, text: '', unknown: [], weak: [], banned: [], answer: false };
        var parts = [];
        ['unit', 'party'].forEach(function (key) {
            var slot = card[key];
            if (slot.mode === 'none') return;
            var fit = 1 + ITEM_FORMULA.turns / (Math.max(0, card.hp) + 1);
            var uses = Math.min(Math.max(0, slot.repeats), fit);
            var points = 0;
            var terms = [];
            slot.effects.forEach(function (e) {
                var eff = EFFECT_BY_CODE[e.code];
                if (!eff) return;
                var value = itemEffectValue(e);
                if (ITEM_BANNED.indexOf(e.code) >= 0) out.banned.push(eff.n);
                if (value === null) out.unknown.push(eff.n);
                else if (Math.abs(value) < 0.05) out.weak.push(eff.n);
                var times = STATE_EFFECTS.indexOf(e.code) >= 0 && uses > 1 ? 1 + (uses - 1) * ITEM_FORMULA.state : uses;
                points += (value || 0) * times;
                terms.push(cents(value || 0) + ' × ' + cents(times) + (times === 1 ? ' uso' : ' usos'));
            });
            var hard = countRules(slot, HARD_RULES);
            var answer = isAnswerSlot(slot);
            var factor = answer ? ITEM_FORMULA.answer : hard ? ITEM_FORMULA.hard : 1;
            if (answer) out.answer = true;
            out.value += points * factor;
            parts.push(slotLabel(key, true) + ' ' + (terms.length > 1 && factor !== 1 ? '(' + terms.join(' + ') + ')' : terms.join(' + ')) +
                (factor === 1 ? '' : ' × ' + cents(factor) + (answer ? ' (carta de resposta)' : ' (condição difícil)')));
        });
        var sum = out.value;
        if (sum > 1) out.value = 1 + (sum - 1) * ITEM_FORMULA.above;
        out.text = parts.length ? parts.join(' + ') + ' = ' + cents(sum) +
            (sum > 1 ? ' → ' + cents(out.value) + ' (o que passa de 1 conta metade)' : '') : 'sem habilidade';
        return out;
    }

    function itemCostInfo(card) {
        var power = itemPower(card);
        var top = ITEM_RULES.reduce(function (max, r) { return Math.max(max, r.power[1]); }, 0);
        var value = Math.min(Math.max(0, roundPower(power.value)), top);
        return { value: value, text: power.text + ' → custo ' + value, power: power };
    }

    // Quando a habilidade dispara: "qualquer momento" sai no inicio do seu
    // turno, que e quando a recarga termina.
    function momentKey(slot) {
        var win = timingWindow(slot);
        return (win.active === false ? 'op' : 'seu') + (win.phase === null ? 0 : win.phase);
    }

    // Balanceamento da carta item: pela raridade, sem nivel.
    function itemBalanceInfo(card) {
        var rule = ITEM_RULES[Math.min(Math.max(0, card.rare), ITEM_RULES.length - 1)];
        var info = { item: true, rule: { name: 'item ' + rareName(card.rare) }, kind: effectKind(card), rare: card.rare >= RARE_FROM, rows: [] };
        function row(key, label, want, have, extra) {
            var r = { key: key, label: label, want: want, have: have, ok: want.indexOf(have) >= 0 };
            if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
            info.rows.push(r);
        }
        function problem(key, label, haveText, wantText) {
            info.rows.push({ key: key, label: label, want: [], have: haveText, wantText: wantText, ok: false, manual: true });
        }
        info.cost = itemCostInfo(card);
        var power = info.cost.power;
        info.answer = power.answer;
        row('cost', 'Custo (pontos)', [info.cost.value], card.cost, { why: info.cost.text });
        row('power', 'Força', rangeValues(power.answer ? ITEM_LIMITS.answer : rule.power), Math.max(0, roundPower(power.value)),
            { manual: true, why: power.answer ? 'carta de resposta' : 'raridade ' + rareName(card.rare), haveText: cents(power.value) });
        var slots = ['unit', 'party'].filter(function (key) { return card[key].mode !== 'none'; });
        var reuse = slots.some(function (key) { return card[key].repeats > 1; });
        row('hp', 'Recarga', rangeValues(ITEM_LIMITS.recharge), card.hp, reuse ? null : { ok: true, none: true, haveText: 'não importa com 1 uso' });
        slots.forEach(function (key) {
            var slot = card[key];
            var label = slotLabel(key, true);
            var tempo = slotTempo(slot);
            if (tempo) row(key + 'Tempo', 'Tempo (' + label + ')', rangeValues([1, ITEM_LIMITS.turn]), tempo.value, { slot: key, tempo: tempo });
            row(key + 'Repeats', 'Repete (' + label + ')', rangeValues([0, rule.uses - 1]), slot.repeats - 1, { slot: key });
            row(key + 'Hard', 'Condições difíceis (' + label + ')', [0, 1], countRules(slot, HARD_RULES), { slot: key, manual: true });
            var stolen = stolenAtk(slot);
            if (stolen) row(key + 'Steal', 'ATK roubado no total (' + label + ')', rangeValues([0, STEAL_LIMIT]), stolen, { slot: key, manual: true });
        });
        if (slots.length > 1 && momentKey(card.unit) !== momentKey(card.party)) {
            problem('moment', 'Momento', 'as habilidades ativam em momentos diferentes', 'o mesmo momento (a primeira gasta a recarga e trava a outra)');
        }
        if (power.banned.length) problem('banned', 'Efeito', power.banned.join(', '), 'fora das cartas item (decide o duelo sozinho)');
        if (power.weak.length) problem('weak', 'Efeito', power.weak.join(', '), 'outro efeito (este quase não rende numa carta item)');
        if (power.unknown.length) problem('unknown', 'Efeito', power.unknown.join(', '), 'confira à mão (sem valor medido, ficou fora da força)');
        return info;
    }

    // Linhas da secao Balanceamento: { label, want: [valores], have, ok }.
    function balanceInfo(card) {
        if (card.attr === ITEM_ATTR) return itemBalanceInfo(card);
        var rule = findLevelRule(card.level);
        var info = { rule: rule, kind: effectKind(card), rare: card.rare >= RARE_FROM, rows: [] };
        if (!rule) return info;
        var kind = info.kind;
        function row(key, label, want, have, extra) {
            var r = { key: key, label: label, want: want, have: have, ok: want ? want.indexOf(have) >= 0 : true };
            if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
            info.rows.push(r);
        }
        info.cost = costInfo(card, rule);
        row('cost', 'Custo (pontos)', [info.cost.value], card.cost, { why: info.cost.text });
        row('hp', 'HP', rangeValues(rule.hp), card.hp);
        row('atk', 'ATK', rangeValues(rule.atk), card.atk);
        var repeats = info.rare ? rule.repeatsRare : rule.repeats;
        ['unit', 'party'].forEach(function (key) {
            var slot = card[key];
            if (slot.mode === 'none') return;
            var label = slotLabel(key, false);
            var tempo = slotTempo(slot);
            var want = rangeValues(key === 'unit' ? rule.tempoActive : rule.tempo);
            if (tempo) {
                row(key + 'Tempo', 'Tempo (' + label + ')', want, tempo.value, { slot: key, tempo: tempo });
            } else {
                info.rows.push({ key: key + 'Tempo', label: 'Tempo (' + label + ')', want: want, have: null, ok: true, none: true });
            }
            var times = kind ? repeats[kind] : null;
            var stolen = stolenAtk(slot);
            // Quem rouba ATK pode repetir menos que a regra (limite de roubo).
            var wantTimes = !isNum(times) ? null : stolen ? rangeValues([0, times]) : [times];
            row(key + 'Repeats', 'Repete (' + label + ')', wantTimes, slot.repeats - 1, { slot: key });
            row(key + 'Hard', 'Condições difíceis (' + label + ')', [0, 1], countRules(slot, HARD_RULES), { slot: key, manual: true });
            if (stolen) {
                row(key + 'Steal', 'ATK roubado no total (' + label + ')', rangeValues([0, STEAL_LIMIT]), stolen, { slot: key, manual: true });
            }
        });
        return info;
    }

    // IDs que as habilidades novas vao ocupar (na ordem ativa, passiva).
    function allocateSkillIds(count, avoid) {
        var skills = Store.skills();
        var ids = [];
        var start = Math.min(FIRST_SKILL_ID, skills.length - 1);
        var i;
        for (i = start; i >= 1 && ids.length < count; i--) {
            if (isEmptySkill(skills[i]) && avoid.indexOf(i) < 0) ids.push(i);
        }
        for (i = start + 1; i < skills.length && ids.length < count; i++) {
            if (isEmptySkill(skills[i]) && avoid.indexOf(i) < 0) ids.push(i);
        }
        return ids;
    }

    // So as habilidades novas sem skill de destino ocupam slot vazio.
    function pendingSkillIds() {
        var keys = ['unit', 'party'].filter(function (key) { return S.card[key].mode === 'new' && !S.card[key].hostId; });
        var ids = allocateSkillIds(keys.length, []);
        var map = {};
        keys.forEach(function (key, i) { map[key] = ids[i] || 0; });
        return map;
    }

    //=========================================================================
    // Tags e descricao geradas
    //=========================================================================

    function orderedRules(slot) {
        var normal = [];
        var loops = [];
        slot.rules.forEach(function (rule) {
            var spec = RULE_BY_CODE[rule.code];
            (spec && spec.loop ? loops : normal).push(rule);
        });
        return normal.concat(loops);
    }

    function skillTags(slot) {
        var effects = slot.effects.map(function (e) {
            var eff = EFFECT_BY_CODE[e.code];
            var text = eff && eff.p ? e.code + ',' + e.param : String(e.code);
            return text + (targetPos(e) > 1 ? '@' + targetPos(e) : '');
        });
        var lines = ['<cardEffect:' + effects.join(' ') + '>'];
        var rules = orderedRules(slot).map(function (rule) {
            var spec = RULE_BY_CODE[rule.code];
            return spec && spec.p ? rule.code + ',' + rule.param : String(rule.code);
        });
        if (rules.length) lines.push('<cardRules:' + rules.join(' ') + '>');
        lines.push('<cardRepeats:' + slot.repeats + '>');
        return lines.join('\n');
    }

    // Posicao do alvo (so dano direto aceita outra alem da ativa).
    function targetPos(effect) {
        return REDIRECTABLE.indexOf(effect.code) >= 0 && effect.pos > 1 ? effect.pos : 1;
    }

    function describeSkill(slot) {
        var effects = slot.effects.map(function (e) {
            var eff = EFFECT_BY_CODE[e.code];
            if (!eff) return '';
            var pos = targetPos(e);
            return eff.s(e.param) + (pos > 1 ? ' na carta da posição ' + pos + ' do Op.' : '');
        }).filter(Boolean);
        if (!effects.length) return slot.description || '';
        var conds = orderedRules(slot).map(function (rule) {
            var spec = RULE_BY_CODE[rule.code];
            return spec ? spec.s(rule.param) : '';
        }).filter(Boolean);
        var body = effects.join('/');
        var text = (conds.length ? '<' + conds.join('/') + '> ' : '') + body + (/[.!?]$/.test(body) ? '' : '.');
        if (slot.repeats > 1) text += '\nRepete: ' + (slot.repeats - 1) + '.';
        return text;
    }

    function cardTags(card, unitId, partyId) {
        var isItem = card.attr === ITEM_ATTR;
        var lines = [
            '<cardCost:' + card.cost + '>',
            '<cardHp:' + card.hp + '>',
            '<cardAtk:' + card.atk + '>',
            '<cardType:' + (isItem ? ITEM_ATTR : card.attr) + '>',
            '<cardElement:' + (isItem ? card.element : card.attr) + '>',
            '<cardRare:' + card.rare + '>',
            '<unitSkill:' + unitId + '>',
            '<partySkill:' + partyId + '>',
            '<cardImage:' + card.image + '>'
        ];
        if (card.attackAnim > 0 && !isItem) lines.push('<cardAttackAnimation:' + card.attackAnim + '>');
        if (card.level && !isItem) lines.push('<cardLevel:' + card.level + '>');
        return lines.join('\n');
    }

    function cardNote(card, unitId, partyId) {
        var rest = String(card.restNote || '').replace(/^\s+/, '');
        return cardTags(card, unitId, partyId) + (rest ? '\n\n' + rest : '');
    }

    function mergeSkillNote(note, block) {
        var removed = removeTags(note, SKILL_TAGS);
        if (removed.at < 0) {
            var text = removed.text.replace(/\s+$/, '');
            return text ? text + '\n\n' + block : block;
        }
        removed.lines.splice(removed.at, 0, block);
        return removed.lines.join('\n');
    }

    //=========================================================================
    // Verificacao
    //=========================================================================

    // Com varios efeitos, a habilidade so ativa quando todos podem ativar.
    function timingWindow(slot) {
        var fixed = null;
        var fixedName = '';
        var conflict = '';
        slot.effects.forEach(function (e) {
            var eff = EFFECT_BY_CODE[e.code];
            if (!eff || !eff.t) return;
            var t = TIMINGS[eff.t];
            if (!fixed) {
                fixed = t;
                fixedName = eff.n;
            } else if (fixed.active !== t.active || fixed.phase !== t.phase) {
                conflict = conflict || 'os efeitos "' + fixedName + '" e "' + eff.n + '" ativam em momentos diferentes';
            }
        });
        var active = fixed ? fixed.active : null;
        var phase = fixed ? fixed.phase : null;
        slot.rules.forEach(function (rule) {
            if (rule.code !== 1 && rule.code !== 2) return;
            var a = rule.code === 1;
            if (active !== null && active !== a) {
                conflict = conflict || (fixed ? 'o efeito só ativa ' + (fixed.active ? 'no seu turno' : 'no turno do oponente') :
                    'há uma condição de "seu turno" e outra de "turno do oponente"');
            } else if (phase !== null && phase !== rule.param) {
                conflict = conflict || (fixed ? 'o efeito só ativa ' + PHASE_NAMES[fixed.phase] : 'há duas condições de fase diferentes');
            }
            active = a;
            phase = rule.param;
        });
        return { active: active, phase: phase, conflict: conflict };
    }

    function whenText(slot, isItem) {
        if (!hasValidEffect(slot)) return '';
        var win = timingWindow(slot);
        if (win.conflict) return 'Nunca ativa: ' + win.conflict + '.';
        var text;
        if (win.active === null && win.phase === null) {
            text = 'Ativa na primeira chance em que as condições valerem (no seu turno ou no do oponente, em qualquer fase).';
        } else {
            text = (win.active === true ? 'No seu turno' : win.active === false ? 'No turno do oponente' : 'Em qualquer turno') +
                (win.phase === null ? '' : ', ' + PHASE_NAMES[win.phase]) + '.';
        }
        text += isItem ? ' As duas habilidades da carta item disparam quando ela está pronta; depois esperam a recarga.' :
            ' No máximo uma vez por rodada.';
        return 'Quando: ' + text;
    }

    function issue(level, text) {
        return { level: level, text: text };
    }

    function validateSlot(slot, label, isItem) {
        var out = [];
        if (slot.mode === 'none') {
            slot.issues.forEach(function (text) { out.push(issue('warn', label + ': ' + text)); });
            return out;
        }
        if (slot.mode === 'existing' && !slot.edited) {
            slot.issues.forEach(function (text) {
                out.push(issue('warn', label + ' (#' + slot.id + ', como está no banco): ' + text));
            });
            if (slot.issues.length) out.push(issue('info', label + ': edite a habilidade aqui para gravar as tags no formato certo.'));
            return out;
        }
        if (!String(slot.name).trim()) out.push(issue('err', label + ': falta o nome.'));
        var many = slot.effects.length > 1;
        slot.effects.forEach(function (e, i) {
            var eff = EFFECT_BY_CODE[e.code];
            var tag = label + (many ? ', efeito ' + (i + 1) : '') + ': ';
            if (!e.code) {
                out.push(issue('err', tag + 'escolha um efeito.'));
                return;
            }
            if (!eff) {
                out.push(issue('err', tag + 'o efeito ' + e.code + ' não existe no TMCard. Escolha outro.'));
                return;
            }
            if (eff.p && !isNum(e.param)) out.push(issue('err', tag + 'falta o valor de "' + eff.n + '".'));
            if (eff.p && eff.p.k === 'skill' && isNum(e.param) && isEmptySkill(Store.skills()[e.param])) {
                out.push(issue('err', tag + 'a habilidade #' + e.param + ' não existe.'));
            }
            if (eff.gain && e.param < 0) out.push(issue('warn', tag + '"' + eff.n + '" ' + NEGATIVE_GAIN));
            if (eff.legacy) out.push(issue('warn', tag + '"' + eff.n + '" não é recomendado (' + eff.d + ')'));
            if (eff.warn) out.push(issue('warn', tag + eff.warn));
            if (eff.warnFor && eff.warnFor[e.param]) out.push(issue('warn', tag + eff.warnFor[e.param]));
            if (eff.rec && !slot.rules.some(function (r) { return r.code === eff.rec.code && r.param === eff.rec.param; })) {
                out.push(issue('warn', tag + '"' + eff.n + '" só faz sentido com a condição "' +
                    RULE_BY_CODE[eff.rec.code].s(eff.rec.param) + '" (' + eff.rec.code + ',' + eff.rec.param + ').'));
            }
        });
        var needsDT = many || slot.effects.some(function (e) {
            var eff = EFFECT_BY_CODE[e.code];
            return targetPos(e) > 1 || !!(eff && eff.dt);
        });
        if (needsDT && !multiEffectSupported()) out.push(issue('err', label + ': ' + MULTI_EFFECT_MISSING));
        if (slot.effects.some(function (e) { return targetPos(e) > 1; })) {
            out.push(issue('info', label + ': o dano com alvo em outra posição é calculado com a carta ativa e guardado na carta escolhida; ' +
                'sem carta naquela posição, ele se perde.'));
        }
        var eff = hasValidEffect(slot);
        if (slot.mode === 'new' && slot.hostId) validateHost(slot, label, out);
        var loops = 0;
        slot.rules.forEach(function (rule, i) {
            var spec = RULE_BY_CODE[rule.code];
            var n = i + 1;
            if (!spec) {
                out.push(issue('err', label + ': a condição ' + n + ' (' + rule.code + ') não existe no TMCard.'));
                return;
            }
            if (spec.p && !isNum(rule.param)) out.push(issue('err', label + ': falta o valor da condição ' + n + ' (' + spec.n + ').'));
            if (spec.p && spec.p.k === 'card' && isNum(rule.param) && !isCardItem(Store.items()[rule.param])) {
                out.push(issue('err', label + ': a condição ' + n + ' aponta para o item #' + rule.param + ', que não é carta.'));
            }
            if (spec.always) out.push(issue('info', label + ': a condição "' + spec.n + '" é sempre verdadeira.'));
            if (spec.loop) loops++;
            if (spec.min !== undefined && isNum(rule.param) && !validRuleValue(spec, rule.param)) out.push(issue('err', label + ': ' + ruleValueText(spec)));
            if (spec.dt && !ruleSupported(spec)) out.push(issue('err', label + ': ' + ruleMissing(spec)));
        });
        if (loops > 1) out.push(issue('warn', label + ': só uma condição de deck funciona por habilidade (o TMCard pula a segunda).'));
        var win = timingWindow(slot);
        if (eff && win.conflict) out.push(issue('err', label + ': nunca ativa — ' + win.conflict + '.'));
        if (!(slot.repeats >= 1)) out.push(issue('err', label + ': "Usos" precisa ser 1 ou mais (sem usos a habilidade nunca ativa).'));
        if (!String(slot.description).trim()) {
            out.push(issue('warn', label + ': sem descrição (o jogador não vê o que ela faz).'));
        } else if (slot.mode === 'existing' && !slot.autoDesc && eff && slot.description !== describeSkill(slot)) {
            out.push(issue('info', label + ': confira se a descrição ainda bate com o efeito (ou marque "gerar automaticamente").'));
        }
        if (slot.mode === 'new' && !slot.hostId && !pendingSkillIds()[slotKeyOf(slot)]) {
            out.push(issue('err', label + ': não há ID livre para a habilidade nova (grave numa skill existente).'));
        }
        if (isItem && slot.repeats === 1) out.push(issue('info', label + ': na carta item os usos valem para o duelo inteiro (com 1 uso a recarga não importa).'));
        return out;
    }

    // Habilidade nova gravada numa skill existente (tags no fim da nota).
    function validateHost(slot, label, out) {
        var host = Store.skills()[slot.hostId];
        if (!host) {
            out.push(issue('err', label + ': a skill #' + slot.hostId + ' não existe.'));
            return;
        }
        if (slot.hostId === EMPTY_SKILL) {
            out.push(issue('err', label + ': a #' + EMPTY_SKILL + ' é a habilidade vazia das cartas. Escolha outra skill.'));
            return;
        }
        if (/<cardEffect\s*:/i.test(host.note || '')) {
            var users = (S.cardUse[slot.hostId] || []).map(function (u) { return u.name; });
            out.push(issue('warn', label + ': a skill #' + slot.hostId + ' já tem dados de carta' +
                (users.length ? ' (' + users.join(', ') + ')' : '') + ' — serão trocados por estes.'));
        }
        if (S.srpgUse[slot.hostId]) {
            var changed = [];
            if (String(slot.name).trim() !== String(host.name || '').trim()) changed.push('nome');
            if (slot.iconIndex !== host.iconIndex) changed.push('ícone');
            if (slot.animationId !== host.animationId) changed.push('animação');
            if (changed.length) {
                out.push(issue('warn', label + ': ' + changed.join(', ') + ' diferente(s) da skill #' + slot.hostId +
                    ', que é usada no SRPG — muda lá também.'));
            }
        }
    }

    // Skill que este slot vai gravar (0 = nenhuma).
    function slotTarget(slot) {
        if (slot.mode === 'existing' && slot.edited) return slot.id;
        if (slot.mode === 'new' && slot.hostId) return slot.hostId;
        return 0;
    }

    function slotKeyOf(slot) {
        return S.card.unit === slot ? 'unit' : 'party';
    }

    function slotLabel(key, isItem) {
        if (isItem) return key === 'unit' ? (TM.ItemCardParamNames[1] || 'Básico') : (TM.ItemCardParamNames[2] || 'Especial');
        return key === 'unit' ? (TM.ParamNames[7] || 'Ativa') : (TM.ParamNames[8] || 'Passiva');
    }

    function validateCard(card) {
        var out = [];
        var isItem = card.attr === ITEM_ATTR;
        var items = Store.items();
        card.issues.forEach(function (text) { out.push(issue('warn', text)); });
        if (!String(card.name).trim()) out.push(issue('err', 'Falta o nome da carta.'));
        if (!(card.id > 0)) {
            out.push(issue('err', 'ID inválido.'));
        } else if (card.id >= items.length) {
            out.push(issue('err', 'O ID ' + card.id + ' passa do fim do banco de itens (' + (items.length - 1) + ').'));
        } else if (card.origId !== card.id && !isEmptyItem(items[card.id])) {
            out.push(issue('err', 'O ID ' + card.id + ' já é "' + items[card.id].name + '". Use um item vazio.'));
        }
        if (!(card.cost >= 0)) out.push(issue('err', 'Custo inválido.'));
        if (isItem) {
            if (!(card.hp >= 0)) out.push(issue('err', 'Recarga inválida.'));
        } else {
            if (!(card.hp >= 1)) out.push(issue('err', 'O HP precisa ser pelo menos 1.'));
            if (!(card.atk >= 0)) out.push(issue('err', 'ATK inválido.'));
            else if (card.atk < 1) out.push(issue('info', 'ATK ' + card.atk + ' entra como 1 no duelo.'));
            else if (card.atk > TM.MaxAtk) out.push(issue('warn', 'ATK acima do limite (' + TM.MaxAtk + '): entra como ' + TM.MaxAtk + ' no duelo.'));
            if (card.attackAnim > 0 && !$dataAnimations[card.attackAnim]) out.push(issue('warn', 'A animação de ataque #' + card.attackAnim + ' não existe.'));
        }
        if (!String(card.image).trim()) {
            out.push(issue('err', 'Escolha a imagem da carta.'));
        } else if (!Store.pictureExists(card.image)) {
            out.push(issue('warn', 'img/pictures/' + card.image + '.png não existe: o duelo e o editor de deck travam com esta carta.'));
        }
        var maxCost = window.$gameVariables ? Number($gameVariables.value(TM.VNMaxCost)) || 0 : 0;
        if (maxCost > 0 && card.cost > maxCost) {
            out.push(issue('warn', 'Custo maior que o máximo do deck agora (' + maxCost + ', variável ' + TM.VNMaxCost + '): não cabe em nenhum deck.'));
        }
        out = out.concat(validateSlot(card.unit, slotLabel('unit', isItem), isItem));
        out = out.concat(validateSlot(card.party, slotLabel('party', isItem), isItem));
        var comparesLevel = [card.unit, card.party].some(function (slot) {
            return slot.mode !== 'none' && slot.rules.some(function (rule) { return rule.code === 90 && rule.param < 0; });
        });
        if (comparesLevel && !isItem && !card.level) {
            out.push(issue('warn', 'Esta carta não tem nível: a condição de nível que compara com a sua carta (maior/menor/igual/diferente) nunca passa. ' +
                'Escolha o nível em "Balanceamento".'));
        }
        var target = slotTarget(card.unit);
        if (target && target === slotTarget(card.party)) {
            out.push(issue('err', 'As duas habilidades gravam na mesma skill (#' + target + '). Escolha skills diferentes.'));
        }
        return out;
    }

    //=========================================================================
    // Uso das habilidades e imagens (para avisar o que e compartilhado)
    //=========================================================================

    function computeUsage() {
        var cardUse = {};
        var imageUse = {};
        Store.items().forEach(function (item) {
            if (!isCardItem(item)) return;
            var m = noteMeta(item.note);
            [['unitSkill', 'unit'], ['partySkill', 'party']].forEach(function (pair) {
                var id = metaNumber(m, pair[0]);
                if (!id || id === EMPTY_SKILL) return;
                (cardUse[id] = cardUse[id] || []).push({ id: item.id, name: item.name, slot: pair[1], item: metaNumber(m, 'cardType') === ITEM_ATTR });
            });
            var image = m.cardImage && m.cardImage !== true ? String(m.cardImage).trim() : 'card_' + item.id;
            (imageUse[image] = imageUse[image] || []).push({ id: item.id, name: item.name });
        });
        var srpgUse = {};
        var enemyUse = {};
        function add(id) {
            srpgUse[id] = (srpgUse[id] || 0) + 1;
        }
        $dataClasses.forEach(function (c) {
            if (c) c.learnings.forEach(function (l) { add(l.skillId); });
        });
        $dataEnemies.forEach(function (e) {
            if (!e) return;
            e.actions.forEach(function (a) {
                add(a.skillId);
                var names = enemyUse[a.skillId] = enemyUse[a.skillId] || [];
                if (e.name && names.indexOf(e.name) < 0) names.push(e.name);
            });
        });
        [$dataActors, $dataClasses, $dataWeapons, $dataArmors, $dataStates].forEach(function (list) {
            list.forEach(function (obj) {
                if (obj && obj.traits) obj.traits.forEach(function (t) { if (t.code === 43) add(t.dataId); });
            });
        });
        S.cardUse = cardUse;
        S.imageUse = imageUse;
        S.srpgUse = srpgUse;
        S.enemyUse = enemyUse;
    }

    function normName(text) {
        return String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    // Skills dos inimigos com o mesmo nome da carta (a carta costuma copiar
    // a skill do Digimon inimigo).
    function suggestedHostIds() {
        var name = normName(S.card.name);
        var ids = [];
        if (!name) return ids;
        $dataEnemies.forEach(function (e) {
            if (!e || normName(e.name) !== name) return;
            e.actions.forEach(function (a) {
                if (a.skillId > 1 && ids.indexOf(a.skillId) < 0) ids.push(a.skillId);
            });
        });
        return ids;
    }

    function cardSkillList() {
        var list = [];
        Store.skills().forEach(function (skill) {
            if (!skill || skill.id === EMPTY_SKILL) return;
            if (!/<cardEffect\s*:/i.test(skill.note || '') && !S.cardUse[skill.id]) return;
            list.push(skill);
        });
        return list;
    }

    //=========================================================================
    // Decks dos oponentes (evento comum 66). Cada deck e um "Se variavel 612
    // = N" que grava nome, carta item e as 3 cartas nas variaveis que o
    // startDeckSelect dos eventos le (\v[622] \v[623] \v[624],\v[625],\v[626])
    // e o cenario (musica + fundo do duelo) na variavel do TMCard (615).
    // Editar muda so os valores daquele bloco; deck novo entra depois do
    // ultimo bloco, no mesmo nivel (o resto do evento fica igual).
    //=========================================================================

    var DECK_EVENT = paramNumber('Opponent Deck Event', 66);
    var DECK_VAR = Number(PluginManager.parameters('DT_CardRewards')['Deck Id Variable'] || 612);
    var DECK_VARS = words(paramText('Opponent Deck Variables', '622 623 624 625 626')).map(Number);
    var NAME_VAR = DECK_VARS[0] || 622;
    var ITEM_VAR = DECK_VARS[1] || 623;
    var CARD_VARS = DECK_VARS.length > 2 ? DECK_VARS.slice(2) : [624, 625, 626];
    var SCENE_VAR = Number(window.TMPlugin.SBM && TMPlugin.SBM.cardmusic && TMPlugin.SBM.cardmusic.variableId) || 0;

    function sceneNames() {
        var music = (window.TMPlugin.SBM && TMPlugin.SBM.cardmusic && TMPlugin.SBM.cardmusic.name) || [];
        var images = (window.TMPlugin.SBI && TMPlugin.SBI.cardbattle && TMPlugin.SBI.cardbattle.images) || [];
        var count = Math.max(music.length, images.length, 1);
        var list = [];
        for (var i = 1; i <= count; i++) list.push([i, i + ' · ' + (music[i - 1] || '—') + ' / ' + (images[i - 1] || 'cardbattle')]);
        return list;
    }

    function deckEvent() {
        return Store.read('CommonEvents')[DECK_EVENT] || null;
    }

    function isDeckBranch(cmd) {
        var p = cmd && cmd.code === 111 ? cmd.parameters : null;
        return !!p && p[0] === 1 && p[1] === DECK_VAR && p[2] === 0 && p[4] === 0;
    }

    // Comando 122 de uma variavel so: [inicio, fim, operacao, tipo, a, b].
    function readAssign(cmd) {
        var p = cmd.parameters;
        if (p[0] !== p[1] || p[2] !== 0) return { kind: 'other' };
        if (p[3] === 0) return { kind: 'const', value: Number(p[4]) || 0 };
        if (p[3] === 2) return { kind: 'random', min: Number(p[4]) || 0, max: Number(p[5]) || 0 };
        if (p[3] === 4) return { kind: 'script', text: String(p[4]) };
        return { kind: 'other' };
    }

    // "\"Tayson\"" (texto entre aspas no script) -> Tayson; outra coisa -> null.
    function scriptString(text) {
        var t = String(text).trim();
        if (/^"(?:[^"\\]|\\.)*"$/.test(t)) {
            try {
                return JSON.parse(t);
            } catch (e) {
                return null;
            }
        }
        if (/^'(?:[^'\\]|\\.)*'$/.test(t)) return t.slice(1, -1).replace(/\\'/g, "'");
        return null;
    }

    function parseDecks(ce) {
        var list = ce ? ce.list : [];
        var decks = [];
        list.forEach(function (cmd, index) {
            if (!isDeckBranch(cmd)) return;
            var deck = {
                n: cmd.parameters[3], index: index, indent: cmd.indent, name: '', item: 0, cards: [],
                sceneMin: 0, sceneMax: 0, hasScene: false, editable: true, notes: []
            };
            for (var i = index + 1; i < list.length; i++) {
                var c = list[i];
                if (c.indent <= cmd.indent) break;
                if (c.indent !== cmd.indent + 1 || c.code === 0) continue;
                if (c.code !== 122 || c.parameters[0] !== c.parameters[1]) {
                    deck.editable = false;
                    if (deck.notes.indexOf('script') < 0) deck.notes.push('script');
                    continue;
                }
                var v = c.parameters[0];
                var a = readAssign(c);
                if (v === NAME_VAR) {
                    var name = a.kind === 'script' ? scriptString(a.text) : null;
                    if (name === null) {
                        deck.editable = false;
                        deck.name = a.kind === 'script' ? '(' + a.text.slice(0, 30) + ')' : '(variável)';
                    } else {
                        deck.name = name;
                    }
                } else if (v === ITEM_VAR) {
                    if (a.kind === 'const') deck.item = a.value; else deck.editable = false;
                } else if (CARD_VARS.indexOf(v) >= 0) {
                    if (a.kind === 'const') deck.cards[CARD_VARS.indexOf(v)] = a.value; else deck.editable = false;
                } else if (v === SCENE_VAR && (a.kind === 'random' || a.kind === 'const')) {
                    deck.hasScene = true;
                    deck.sceneMin = a.kind === 'const' ? a.value : a.min;
                    deck.sceneMax = a.kind === 'const' ? a.value : a.max;
                }
            }
            for (var k = 0; k < CARD_VARS.length; k++) deck.cards[k] = deck.cards[k] || 0;
            if (!deck.editable && !deck.name) deck.name = '(sorteio por script)';
            decks.push(deck);
        });
        return decks;
    }

    // Rascunho editavel de um deck (ou de um novo).
    function deckDraft(deck) {
        return {
            n: deck.n,
            origN: deck.origN === undefined ? deck.n : deck.origN,
            name: deck.name,
            item: deck.item,
            cards: deck.cards.slice(),
            sceneMin: deck.hasScene ? deck.sceneMin : 1,
            sceneMax: deck.hasScene ? deck.sceneMax : 1,
            editable: deck.editable
        };
    }

    function newDeckDraft() {
        var decks = parseDecks(deckEvent());
        var n = decks.reduce(function (m, d) { return Math.max(m, d.n); }, 0) + 1;
        return { n: n, origN: null, name: '', item: 0, cards: CARD_VARS.map(function () { return 0; }), sceneMin: 1, sceneMax: 1, editable: true };
    }

    function deckBody(draft, indent) {
        var body = [{ code: 122, indent: indent, parameters: [NAME_VAR, NAME_VAR, 0, 4, JSON.stringify(String(draft.name || ''))] },
            { code: 122, indent: indent, parameters: [ITEM_VAR, ITEM_VAR, 0, 0, draft.item || 0] }];
        CARD_VARS.forEach(function (v, k) {
            body.push({ code: 122, indent: indent, parameters: [v, v, 0, 0, draft.cards[k] || 0] });
        });
        if (SCENE_VAR) body.push({ code: 122, indent: indent, parameters: [SCENE_VAR, SCENE_VAR, 0, 2, draft.sceneMin || 1, draft.sceneMax || draft.sceneMin || 1] });
        return body;
    }

    // Troca (ou acrescenta antes do "fim" do bloco) a atribuicao da variavel.
    function setDeckAssign(list, branchIndex, params) {
        var indent = list[branchIndex].indent;
        var found = -1;
        var close = -1;
        for (var i = branchIndex + 1; i < list.length; i++) {
            var c = list[i];
            if (c.indent <= indent) break;
            if (c.indent !== indent + 1) continue;
            if (c.code === 122 && c.parameters[0] === params[0] && c.parameters[1] === params[0]) found = i;
            if (c.code === 0) close = i;
        }
        if (found >= 0) {
            list[found].parameters = params;
        } else {
            list.splice(close >= 0 ? close : branchIndex + 1, 0, { code: 122, indent: indent + 1, parameters: params });
        }
    }

    // Indice do 412 ("fim") do "Se" que comeca em start.
    function branchEnd(list, start) {
        var indent = list[start].indent;
        for (var i = start + 1; i < list.length; i++) {
            if (list[i].indent < indent) return i - 1;
            if (list[i].indent === indent && list[i].code === 412) return i;
        }
        return list.length - 1;
    }

    function writeDeck(list, draft) {
        var decks = parseDecks({ list: list });
        var target = draft.origN === null ? null : decks.filter(function (d) { return d.n === draft.origN; })[0];
        if (target) {
            if (draft.n !== draft.origN) list[target.index].parameters = [1, DECK_VAR, 0, draft.n, 0];
            deckBody(draft, target.indent + 1).forEach(function (cmd) {
                setDeckAssign(list, target.index, cmd.parameters);
            });
            return;
        }
        var last = null;
        decks.forEach(function (d) { if (!last || d.index > last.index) last = d; });
        var indent = last ? last.indent : 0;
        var at = last ? branchEnd(list, last.index) + 1 : Math.max(0, list.length - 1);
        var block = [{ code: 111, indent: indent, parameters: [1, DECK_VAR, 0, draft.n, 0] }].concat(deckBody(draft, indent + 1), [
            { code: 0, indent: indent + 1, parameters: [] },
            { code: 411, indent: indent, parameters: [] },
            { code: 0, indent: indent + 1, parameters: [] },
            { code: 412, indent: indent, parameters: [] }
        ]);
        Array.prototype.splice.apply(list, [at, 0].concat(block));
    }

    function cardMetaOf(id) {
        var item = Store.items()[id];
        return isCardItem(item) ? noteMeta(item.note) : null;
    }

    function isItemCard(id) {
        var meta = cardMetaOf(id);
        return !!meta && metaNumber(meta, 'cardType') === ITEM_ATTR;
    }

    // Cartas que a vitoria pode dar (DT_CardRewards: item + cartas, sem
    // repetir e so o que e carta).
    function deckRewardPool(draft) {
        var pool = [];
        [draft.item].concat(draft.cards).forEach(function (id) {
            if (id && cardMetaOf(id) && pool.indexOf(id) < 0) pool.push(id);
        });
        return pool;
    }

    function validateDeck(draft) {
        var out = [];
        var decks = parseDecks(deckEvent());
        if (!(draft.n >= 1)) out.push(issue('err', 'Número do deck tem que ser 1 ou mais.'));
        if (decks.some(function (d) { return d.n === draft.n && d.n !== draft.origN; })) out.push(issue('err', 'Já existe um deck #' + draft.n + ' no evento comum ' + DECK_EVENT + '.'));
        if (!String(draft.name || '').trim()) out.push(issue('warn', 'Sem nome: o duelo mostra o oponente sem nome.'));
        if (draft.item) {
            if (!cardMetaOf(draft.item)) out.push(issue('err', 'Carta item #' + draft.item + ' não é carta.'));
            else if (!isItemCard(draft.item)) out.push(issue('err', cardNameById(draft.item) + ' não é carta item (vai como carta normal na posição do item).'));
        }
        var count = 0;
        draft.cards.forEach(function (id, k) {
            if (!id) return;
            count++;
            if (!cardMetaOf(id)) out.push(issue('err', 'Posição ' + (k + 1) + ': #' + id + ' não é carta.'));
            else if (isItemCard(id)) out.push(issue('err', 'Posição ' + (k + 1) + ': ' + cardNameById(id) + ' é carta item (vai no campo "Carta item").'));
        });
        if (!count) out.push(issue('err', 'Deck sem cartas.'));
        else if (count < CARD_VARS.length) out.push(issue('info', 'Posição vazia: o oponente joga com ' + plural(count, 'carta', 'cartas') + '.'));
        var max = sceneNames().length;
        if (SCENE_VAR && (draft.sceneMin < 1 || draft.sceneMax < draft.sceneMin || draft.sceneMax > max)) {
            out.push(issue('warn', 'Cenário fora da lista (1 a ' + max + '): o duelo usa o padrão.'));
        }
        var cost = deckCost(draft);
        if (cost > DECK_POINTS) out.push(issue('info', 'Custo total ' + cost + ' (o jogador monta decks de até ' + DECK_POINTS + ' pontos).'));
        if (draft.origN !== null && Sources.data && !deckUses(draft.origN).length) {
            out.push(issue('warn', 'Nenhum evento usa este deck: as cartas dele não saem como prêmio.'));
        }
        return out;
    }

    function deckCost(draft) {
        var cost = 0;
        [draft.item].concat(draft.cards).forEach(function (id) {
            var meta = id ? cardMetaOf(id) : null;
            if (meta) cost += metaNumber(meta, 'cardCost');
        });
        return cost;
    }

    //=========================================================================
    // Onde obter cada carta: prêmio dos decks usados nos duelos, gachapon,
    // lojas e "Mudar itens" dos eventos, drops dos inimigos e plugins
    // (Desapega, transferencias, vinculos, NPC Rewards). Lido do disco.
    //=========================================================================

    var Sources = {
        data: null,
        _maps: {},
        _busy: false,

        // Le tudo de novo (mapas so os que mudaram).
        scan: function () {
            var acc = emptyAcc();
            var infos = Store.read('MapInfos');
            var files = [];
            try {
                files = fs.readdirSync(Store.dataDir).filter(function (f) { return /^Map\d+\.json$/i.test(f); });
            } catch (e) {
                acc.errors.push('mapas: ' + e.message);
            }
            var cache = this._maps;
            files.forEach(function (file) {
                var full = path.join(Store.dataDir, file);
                var stat;
                try {
                    stat = fs.statSync(full);
                } catch (e) {
                    return;
                }
                var key = stat.mtime.getTime() + ':' + stat.size;
                var entry = cache[file];
                if (!entry || entry.key !== key) {
                    entry = { key: key, acc: emptyAcc() };
                    try {
                        var map = JSON.parse(fs.readFileSync(full, 'utf8').replace(/^﻿/, ''));
                        var mapId = Number(/\d+/.exec(file)[0]);
                        var mapName = infos[mapId] ? infos[mapId].name : 'Mapa ' + mapId;
                        (map.events || []).forEach(function (ev) {
                            if (!ev) return;
                            var enemyId = enemyOfEvent(ev);
                            if (enemyId) (entry.acc.enemyMaps[enemyId] = entry.acc.enemyMaps[enemyId] || []).push({ map: mapId, mapName: mapName, ev: ev.id, evName: ev.name, page: 1 });
                            (ev.pages || []).forEach(function (page, p) {
                                scanCommands(page.list, { map: mapId, mapName: mapName, ev: ev.id, evName: ev.name, page: p + 1 }, entry.acc);
                            });
                        });
                    } catch (e) {
                        entry.acc.errors.push(file + ': ' + e.message);
                    }
                    cache[file] = entry;
                }
                mergeAcc(acc, entry.acc);
            });
            Store.read('CommonEvents').forEach(function (ce) {
                if (ce) scanCommands(ce.list, { ce: ce.id, evName: ce.name }, acc);
            });
            Store.read('Troops').forEach(function (troop) {
                if (troop) troop.pages.forEach(function (page, p) { scanCommands(page.list, { troop: troop.id, evName: troop.name, page: p + 1 }, acc); });
            });
            this.data = buildSources(acc);
            return this.data;
        },

        // Depois de um quadro (a janela desenha "Lendo..." antes).
        ensure: function (done) {
            if (this.data) {
                if (done) done(this.data);
                return;
            }
            if (this._busy) return;
            this._busy = true;
            var self = this;
            setTimeout(function () {
                try {
                    self.scan();
                } catch (e) {
                    console.error(e);
                    self.data = { error: e.message, byCard: {}, deckUse: {}, decks: [], machines: [] };
                }
                self._busy = false;
                if (done) done(self.data);
            }, 30);
        },

        invalidate: function () {
            this.data = null;
        }
    };

    // SRPG_VictoryBattle: a janela de vitoria da batalha SRPG da o item cujo
    // ID esta nesta variavel (42 no projeto).
    var VICTORY_ITEM_VAR = Number(PluginManager.parameters('SRPG_VictoryBattle')['Configura Variável - Item'] || 0);

    function emptyAcc() {
        return { deckSet: {}, rewards: [], gachaUse: {}, shop: [], gift: [], script: [], literal: [], victory: [], fusionUse: [], enemyMaps: {}, learn: {}, errors: [] };
    }

    function mergeAcc(into, from) {
        Object.keys(from.deckSet).forEach(function (n) { into.deckSet[n] = (into.deckSet[n] || []).concat(from.deckSet[n]); });
        Object.keys(from.gachaUse).forEach(function (id) { into.gachaUse[id] = (into.gachaUse[id] || []).concat(from.gachaUse[id]); });
        ['enemyMaps', 'learn'].forEach(function (key) {
            Object.keys(from[key]).forEach(function (id) { into[key][id] = (into[key][id] || []).concat(from[key][id]); });
        });
        ['rewards', 'shop', 'gift', 'script', 'literal', 'victory', 'fusionUse', 'errors'].forEach(function (key) { into[key] = into[key].concat(from[key]); });
    }

    // "Variavel 42 = X" (constante, sorteio entre A e B ou script com numero).
    function victoryItems(p) {
        if (p[3] === 0) return { ids: [Number(p[4]) || 0] };
        if (p[3] === 2) {
            var ids = [];
            for (var id = Math.min(p[4], p[5]); id <= Math.max(p[4], p[5]) && ids.length < 2000; id++) ids.push(id);
            return { ids: ids, range: Math.min(p[4], p[5]) + '–' + Math.max(p[4], p[5]) };
        }
        if (p[3] === 4 && /^\s*\d+\s*$/.test(String(p[4]))) return { ids: [Number(p[4])] };
        return null;
    }

    function whereText(w) {
        if (w.ce) return 'Evento comum ' + w.ce + (w.evName ? ' ' + w.evName : '');
        if (w.troop) return 'Tropa ' + w.troop + (w.evName ? ' ' + w.evName : '');
        return 'Mapa ' + w.map + ' ' + w.mapName + ' · ev ' + w.ev + (w.evName ? ' ' + w.evName : '') + (w.page > 1 ? ' (pág. ' + w.page + ')' : '');
    }

    function scanCommands(list, where, acc) {
        (list || []).forEach(function (c) {
            if (!c) return;
            var p = c.parameters || [];
            if (c.code === 122 && VICTORY_ITEM_VAR && p[0] <= VICTORY_ITEM_VAR && p[1] >= VICTORY_ITEM_VAR && p[2] === 0) {
                var won = victoryItems(p);
                if (won) acc.victory.push({ where: where, ids: won.ids, range: won.range || '' });
            }
            if ((c.code === 355 || c.code === 655) && VICTORY_ITEM_VAR) {
                var sv = /\$gameVariables\.setValue\(\s*(\d+)\s*,\s*(\d+)\s*\)/g;
                var hit;
                while ((hit = sv.exec(String(p[0] || '')))) {
                    if (Number(hit[1]) === VICTORY_ITEM_VAR) acc.victory.push({ where: where, ids: [Number(hit[2])], range: '' });
                }
            }
            if (c.code === 122 && p[0] <= DECK_VAR && p[1] >= DECK_VAR && p[2] === 0 && p[3] === 0) {
                (acc.deckSet[p[4]] = acc.deckSet[p[4]] || []).push(where);
            } else if (c.code === 356) {
                var text = String(p[0] || '').trim();
                var m;
                if ((m = /^DT_CardRewards\s+process\b(.*)$/i.exec(text))) {
                    var reward = { where: where, key: '', deck: null, cards: null };
                    m[1].trim().split(/\s+/).forEach(function (token) {
                        if (!token) return;
                        var eq = token.indexOf('=');
                        if (eq < 0) {
                            if (!reward.key) reward.key = token;
                            return;
                        }
                        var k = token.slice(0, eq).toLowerCase();
                        var v = token.slice(eq + 1);
                        if (k === 'deck') reward.deck = Number(v);
                        if (k === 'cards') reward.cards = v.split(',').map(Number).filter(function (n) { return n > 0; });
                    });
                    acc.rewards.push(reward);
                } else if ((m = /^DTGacha\s+Open\s+(\S+)/i.exec(text))) {
                    (acc.gachaUse[m[1]] = acc.gachaUse[m[1]] || []).push(where);
                } else if (/^DTCardFusion\s+Open\b/i.test(text)) {
                    acc.fusionUse.push(where);
                } else if ((m = /^(?:startDeckSelect|startCardBattle)\s+(.*)$/.exec(text))) {
                    var args = m[1].split(/\s+/);
                    if (args.length >= 3 && !/\\v/i.test(args[1] + args[2])) {
                        acc.literal.push({ where: where, ids: [Number(args[1]) || 0].concat(args[2].split(',').map(Number)) });
                    }
                }
            } else if (c.code === 318 && p[2] === 0) {
                (acc.learn[p[3]] = acc.learn[p[3]] || []).push(where);
            } else if ((c.code === 302 || c.code === 605) && p[0] === 0) {
                acc.shop.push({ where: where, id: p[1], price: p[2] === 0 ? null : p[3] });
            } else if (c.code === 126 && p[1] === 0) {
                acc.gift.push({ where: where, id: p[0], amount: p[2] === 0 ? p[3] : 'variável ' + p[3] });
            } else if (c.code === 355 || c.code === 655) {
                var re = /gainItem\(\s*\$dataItems\[\s*(\d+)\s*\]/g;
                var s;
                while ((s = re.exec(String(p[0] || '')))) acc.script.push({ where: where, id: Number(s[1]) });
            }
        });
    }

    function pluginList(name, key) {
        try {
            return JSON.parse(PluginManager.parameters(name)[key] || '[]').map(function (text) {
                try {
                    return typeof text === 'string' ? JSON.parse(text) : text;
                } catch (e) {
                    return null;
                }
            }).filter(function (x) { return !!x; });
        } catch (e) {
            return [];
        }
    }

    function idList(value) {
        if (Array.isArray(value)) return value.map(Number).filter(function (n) { return n > 0; });
        try {
            return JSON.parse(value || '[]').map(Number).filter(function (n) { return n > 0; });
        } catch (e) {
            return String(value || '').split(/[\s,]+/).map(Number).filter(function (n) { return n > 0; });
        }
    }

    // Mesma conta do DT_CardGacha: raridade pela chance (so as presentes),
    // depois uma entrada da raridade.
    function gachaOdds(cards, chances) {
        var groups = [0, 1, 2, 3].map(function (r) { return { rare: r, weight: chances[r] || 0, entries: [] }; });
        cards.forEach(function (id) {
            var meta = cardMetaOf(id);
            if (!meta) return;
            var g = groups[Math.max(0, Math.min(3, metaNumber(meta, 'cardRare')))];
            g.entries.push(id);
        });
        var live = groups.filter(function (g) { return g.entries.length; });
        var total = live.reduce(function (s, g) { return s + g.weight; }, 0);
        var odds = {};
        live.forEach(function (g) {
            var chance = total > 0 ? g.weight / total : 1 / live.length;
            g.entries.forEach(function (id) { odds[id] = (odds[id] || 0) + chance / g.entries.length; });
        });
        return odds;
    }

    function pct(rate) {
        var v = Math.round(rate * 1000) / 10;
        return String(v).replace('.', ',') + '%';
    }

    function buildSources(acc) {
        var byCard = {};
        function add(id, entry) {
            id = Number(id);
            if (!cardMetaOf(id)) return;
            (byCard[id] = byCard[id] || []).push(entry);
        }
        var decks = parseDecks(deckEvent());
        var deckUse = {};
        Object.keys(acc.deckSet).forEach(function (n) {
            acc.deckSet[n].forEach(function (w) { (deckUse[n] = deckUse[n] || []).push({ where: w, how: 'var' }); });
        });
        var npcRewards = {};
        pluginList('DT_CardRewards', 'NPC Rewards').forEach(function (r) {
            if (r.key) npcRewards[String(r.key).trim()] = idList(r.chainCards);
        });
        var usedKeys = {};
        acc.rewards.forEach(function (r) {
            if (r.key) usedKeys[r.key] = (usedKeys[r.key] || 0) + 1;
            if (r.deck) (deckUse[r.deck] = deckUse[r.deck] || []).push({ where: r.where, how: 'reward', key: r.key });
            if (r.cards) r.cards.forEach(function (id) { add(id, { kind: 'duel', ok: true, text: 'Prêmio de duelo (cards=)', sub: whereText(r.where) }); });
        });
        decks.forEach(function (d) {
            var uses = deckUse[d.n] || [];
            var pool = deckRewardPool(d);
            var keys = U(uses.filter(function (u) { return u.key; }).map(function (u) { return u.key; }));
            pool.forEach(function (id) {
                add(id, {
                    kind: 'duel', ok: uses.length > 0, deck: d.n,
                    text: 'Deck #' + d.n + ' ' + (d.name || '') + (uses.length ? '' : ' (nenhum evento usa)'),
                    sub: uses.length ? plural(uses.length, 'evento', 'eventos') + (keys.length ? ' · ' + keys.join(', ') : '') + ' · 1 em ' + pool.length + ' por vitória' : ''
                });
            });
        });
        Object.keys(npcRewards).forEach(function (key) {
            npcRewards[key].forEach(function (id) {
                add(id, { kind: 'duel', ok: !!usedKeys[key], text: 'NPC Rewards: ' + key, sub: usedKeys[key] ? 'baralho próprio do NPC' : 'chave sem evento' });
            });
        });
        acc.literal.forEach(function (l) {
            l.ids.forEach(function (id) { if (id) add(id, { kind: 'duel', ok: false, text: 'Oponente com cartas fixas no comando', sub: whereText(l.where) + ' (só prêmio se o process cair nelas)' }); });
        });
        var machines = pluginList('DT_CardGacha', 'Machines').map(function (m) {
            var chances = [0, 1, 2, 3].map(function (r) {
                var v = m['chance' + r];
                return v === undefined || v === '' ? [61, 25, 14, 0][r] : Math.max(0, Number(v) || 0);
            });
            var cards = idList(m.cards);
            return { id: String(m.id || '').trim(), name: String(m.name || m.id || ''), price: Number(m.price || 0), cards: cards, chances: chances, odds: gachaOdds(cards, chances), use: acc.gachaUse[String(m.id || '').trim()] || [] };
        });
        machines.forEach(function (m) {
            U(m.cards).forEach(function (id) {
                var odds = m.odds[id] || 0;
                add(id, {
                    kind: 'gacha', ok: odds > 0 && m.use.length > 0,
                    text: 'Gachapon ' + m.id + ' · ' + pct(odds) + ' por giro',
                    sub: (odds > 0 ? '' : 'raridade com chance 0 · ') + (m.use.length ? plural(m.use.length, 'evento', 'eventos') : 'máquina sem evento') + ' · ' + m.price + ' por giro'
                });
            });
        });
        var missingMachines = Object.keys(acc.gachaUse).filter(function (id) {
            return !machines.some(function (m) { return m.id === id; });
        });
        acc.victory.forEach(function (v) {
            v.ids.forEach(function (id) {
                add(id, {
                    kind: 'victory', ok: true,
                    text: 'Vitória SRPG (var ' + VICTORY_ITEM_VAR + (v.range ? ' = sorteio ' + v.range : '') + ')',
                    sub: whereText(v.where)
                });
            });
        });
        acc.shop.forEach(function (s) { add(s.id, { kind: 'shop', ok: true, text: 'Loja' + (s.price !== null ? ' · ' + s.price : ''), sub: whereText(s.where) }); });
        acc.gift.forEach(function (g) { add(g.id, { kind: 'event', ok: true, text: 'Evento dá ' + g.amount, sub: whereText(g.where) }); });
        acc.script.forEach(function (s) { add(s.id, { kind: 'event', ok: true, text: 'Script gainItem', sub: whereText(s.where) }); });
        Store.read('Enemies').forEach(function (e) {
            if (!e || !e.name) return;
            (e.dropItems || []).forEach(function (d) {
                if (d.kind === 1 && d.denominator > 0) add(d.dataId, { kind: 'drop', ok: true, text: 'Drop de ' + e.name + ' · 1 em ' + d.denominator, sub: 'inimigo #' + e.id });
            });
            var re = /<enemy[-_ ]drop>([\s\S]*?)<\/enemy[-_ ]drop>/gi;
            var m;
            while ((m = re.exec(e.note || ''))) {
                var code = /item_code\s*:\s*["']i(\d+)["']/.exec(m[1]);
                var chance = /chance\s*:\s*["']([^"']*)["']/.exec(m[1]);
                if (code) add(code[1], { kind: 'drop', ok: true, text: 'Drop de ' + e.name + ' · ' + (chance ? chance[1] : '100') + '%', sub: 'inimigo #' + e.id + ' (HIME)' });
            }
        });
        pluginList('DT_Desapega', 'Products').forEach(function (prod) {
            if (String(prod.kind || 'item') === 'item') add(prod.itemId, { kind: 'shop', ok: true, text: 'Desapega · ' + (prod.price || 0), sub: String(prod.name || '') });
        });
        pluginList('DT_UpdateSystem', 'Transfers').forEach(function (t) {
            var id = Number(t['Reward Item'] || 0);
            if (id) add(id, { kind: 'plugin', ok: true, text: 'Transferência (DT_UpdateSystem)', sub: String(t.Name || t.name || '') });
        });
        pluginList('SRPG_BondSystem', 'Bond Nodes').forEach(function (node) {
            var id = Number(node.itemId || 0);
            if (id) add(id, { kind: 'plugin', ok: true, text: 'Vínculo (nó de nível)', sub: String(node.name || node.title || '') });
        });
        analyzeSources(add, acc);
        fusionSources(add, acc);
        return {
            decks: decks, deckUse: deckUse, machines: machines, missingMachines: missingMachines,
            fusionUse: acc.fusionUse, byCard: byCard, errors: acc.errors, time: Date.now()
        };
    }

    // Unidade inimiga do SRPG no mapa: <type:enemy><id:N> na nota do evento.
    function enemyOfEvent(ev) {
        var note = String(ev.note || '');
        if (!/<type\s*:\s*enemy\s*>/i.test(note)) return 0;
        var id = /<id\s*:\s*(\d+)\s*>/i.exec(note);
        return id ? Number(id[1]) : 0;
    }

    // Mesma normalizacao do DT_AnalyzeData (sem acento, letras repetidas
    // viram uma).
    function analyzeNorm(text) {
        var s = String(text || '').toLowerCase();
        if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return s.replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
    }

    function pluginOn(name) {
        return typeof $plugins !== 'undefined' && $plugins.some(function (p) { return p && p.name === name && p.status; });
    }

    // Mesmas regras do DT_AnalyzeData: <DT Analisar Dados: sim|nao> (sem
    // tag, nao funciona em <boss>); carta = <DT Analisar Carta: id> ou a
    // carta com o mesmo nome do inimigo.
    function analyzeWorks(meta) {
        var raw = meta['DT Analisar Dados'];
        if (typeof raw === 'string') {
            var v = analyzeNorm(raw);
            if (/^(nao|no|false|0|off)$/.test(v)) return false;
            if (/^(sim|yes|true|1|on)$/.test(v)) return true;
        }
        return !meta.boss;
    }

    function analyzeCard(enemy, meta, byName) {
        var raw = meta['DT Analisar Carta'];
        if (raw !== undefined && raw !== true) {
            var id = parseInt(raw, 10);
            return cardMetaOf(id) ? id : 0;
        }
        return byName[analyzeNorm(enemy.name)] || 0;
    }

    // Quem aprende cada habilidade: classes (aprendizado e traco), atores,
    // equipamentos e estados (traco "Adicionar habilidade") e eventos (318).
    function skillLearners(acc) {
        var out = {};
        function push(id, text) { (out[id] = out[id] || []).push(text); }
        function traits(list, label) {
            (list || []).forEach(function (obj) {
                if (!obj) return;
                (obj.traits || []).forEach(function (t) { if (t.code === 43) push(t.dataId, label + ' ' + obj.name); });
            });
        }
        try {
            var classes = Store.read('Classes');
            classes.forEach(function (c) {
                if (c) (c.learnings || []).forEach(function (l) { push(l.skillId, 'Classe ' + c.name + ' (nível ' + l.level + ')'); });
            });
            traits(classes, 'Classe');
            traits(Store.read('Actors'), 'Ator');
            traits(Store.read('Weapons'), 'Equipamento');
            traits(Store.read('Armors'), 'Equipamento');
            traits(Store.read('States'), 'Estado');
        } catch (e) {
            acc.errors.push('aprendizado: ' + e.message);
        }
        Object.keys(acc.learn).forEach(function (id) {
            acc.learn[id].forEach(function (w) { push(Number(id), whereText(w)); });
        });
        return out;
    }

    function analyzeSources(add, acc) {
        var skills = Store.skills().filter(function (s) { return s && /<DT Analisar Dados>/i.test(s.note || ''); });
        if (!skills.length) return;
        var learners = skillLearners(acc);
        var learned = skills.some(function (s) { return (learners[s.id] || []).length > 0; });
        var params = PluginManager.parameters('DT_AnalyzeData') || {};
        var base = Number(params['Base Chance'] || 25);
        var low = Number(params['Low HP Chance'] || 50);
        var rate = Number(params['Low HP Rate'] || 50);
        var byName = {};
        Store.items().forEach(function (item, id) {
            if (!item || !cardMetaOf(id)) return;
            var key = analyzeNorm(item.name);
            if (key && !byName[key]) byName[key] = id;
        });
        var why = !pluginOn('DT_AnalyzeData') ? 'DT_AnalyzeData desligado no plugins.js' :
            !learned ? 'ninguém aprende ' + skills.map(function (s) { return '#' + s.id + ' ' + s.name; }).join(', ') : '';
        Store.read('Enemies').forEach(function (e) {
            if (!e || !e.name) return;
            var meta = noteMeta(e.note);
            if (!analyzeWorks(meta)) return;
            var card = analyzeCard(e, meta, byName);
            if (!card) return;
            var maps = acc.enemyMaps[e.id] || [];
            var seen = {};
            var mapNames = maps.filter(function (w) {
                if (seen[w.map]) return false;
                seen[w.map] = true;
                return true;
            }).map(function (w) { return 'Mapa ' + w.map + ' ' + w.mapName; });
            add(card, {
                kind: 'analyze', ok: !why && maps.length > 0,
                text: 'Analisar Dados em ' + e.name + ' · ' + base + '% (' + low + '% com HP ≤ ' + rate + '%)',
                sub: why || 'inimigo #' + e.id + ' · ' + (mapNames.length ? mapNames.slice(0, 3).join(' · ') + (mapNames.length > 3 ? ' · +' + (mapNames.length - 3) + ' mapas' : '') :
                    'não aparece em nenhum mapa')
            });
        });
    }

    function U(list) {
        return list.filter(function (x, i) { return list.indexOf(x) === i; });
    }

    function deckUses(n) {
        return (Sources.data && Sources.data.deckUse[n]) || [];
    }

    // Fontes iguais (mesmo tipo e texto, ex.: o mesmo NPC em varios mapas)
    // viram uma so, com "×N" e os lugares juntos.
    function cardSources(id) {
        var raw = (Sources.data && Sources.data.byCard[id]) || [];
        var out = [];
        var byKey = {};
        raw.forEach(function (s) {
            var key = s.kind + '|' + s.text + '|' + s.ok;
            var entry = byKey[key];
            if (!entry) {
                entry = byKey[key] = { kind: s.kind, text: s.text, ok: s.ok, deck: s.deck, subs: [], count: 0 };
                out.push(entry);
            }
            entry.count++;
            if (s.sub && entry.subs.indexOf(s.sub) < 0) entry.subs.push(s.sub);
        });
        out.forEach(function (e) {
            e.sub = e.subs.slice(0, 3).join(' · ') + (e.subs.length > 3 ? ' · +' + (e.subs.length - 3) : '');
            if (e.count > 1) e.text += ' ×' + e.count;
        });
        return out;
    }

    function isObtainable(id) {
        return cardSources(id).some(function (s) { return s.ok; });
    }

    var SOURCE_KINDS = { duel: 'Duelo', gacha: 'Gachapon', shop: 'Loja', drop: 'Drop', victory: 'Batalha', analyze: 'Análise', fusion: 'Fusão', event: 'Evento', plugin: 'Plugin' };

    //=========================================================================
    // Estado da janela
    //=========================================================================

    var S = {
        card: null,
        dirty: false,
        style: null,
        filter: '',
        stash: { unit: {}, party: {} },
        picVersion: {},
        cardUse: {},
        imageUse: {},
        srpgUse: {},
        editorOpen: false,
        journal: null,
        testDeck: { cards: [0, 0, 0], item: 0 },
        modal: null,
        enlarged: null,
        view: 'cards',      // cards | decks | sources | fusion
        deck: null,         // rascunho do deck aberto
        deckDirty: false,
        deckFilter: '',
        // adversario de teste da previsao (card = 0: boneco; attr -1: o mesmo da carta)
        foe: { level: (findLevelRule('Champion') || LEVEL_RULES[0] || { name: '' }).name, attr: -1, card: 0 },
        pick: { k: 0, q: '', attr: -1, level: '', kind: '', sort: 'id' },
        srcFilter: 'all',
        srcQuery: '',
        fusion: null,       // rascunho das receitas de fusao
        fusionVer: 0,
        fusionCard: 0,
        fusionFilter: 'all',
        fusionQuery: ''
    };

    var _ready = false;
    var _openOnLoad = false;
    var _refreshTimer = 0;
    var _toastTimer = 0;
    var _previewToken = 0;

    function doc() {
        return MakerManager.document;
    }

    function $(id) {
        var d = doc();
        return d ? d.getElementById(id) : null;
    }

    function isOpen() {
        return !!(MakerManager.window && _ready && MakerManager.mode === MODE && $('dtcm'));
    }

    function confirmDialog(text) {
        var win = MakerManager.window && MakerManager.window.window;
        return win ? win.confirm(text) : window.confirm(text);
    }

    function toast(text, kind) {
        var el = $('dtcm-toast');
        if (!el) return;
        el.textContent = text;
        el.className = 'toast show' + (kind ? ' ' + kind : '');
        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(function () {
            var e = $('dtcm-toast');
            if (e) e.className = 'toast';
        }, kind === 'err' ? 5200 : 3200);
    }

    function markDirty() {
        S.dirty = true;
    }

    //=========================================================================
    // HTML
    //=========================================================================

    function options(list, value) {
        return list.map(function (opt) {
            return '<option value="' + esc(opt[0]) + '"' + (opt[0] === value ? ' selected' : '') + '>' + esc(opt[1]) + '</option>';
        }).join('');
    }

    function iconHtml(index, size) {
        size = size || 24;
        if (!index) return '<span class="icon none" style="width:' + size + 'px;height:' + size + 'px"></span>';
        var w = Window_Base._iconWidth || 32;
        var h = Window_Base._iconHeight || 32;
        var k = size / w;
        var x = index % 16 * w * k;
        var y = Math.floor(index / 16) * h * k;
        return '<span class="icon" style="width:' + size + 'px;height:' + size + 'px;background-position:-' + x + 'px -' + y +
            'px;background-size:' + (16 * w * k) + 'px auto"></span>';
    }

    function picUrl(name) {
        return 'img/pictures/' + encodeURIComponent(name) + '.png?v=' + (S.picVersion[name] || 0);
    }

    function attrOptions(value) {
        return options(typeOptions().concat([[ITEM_ATTR, ITEM_NAME + ' (carta item)']]), value);
    }

    function animOptions(value, noneLabel) {
        var html = '<option value="0"' + (value ? '' : ' selected') + '>' + esc(noneLabel) + '</option>';
        for (var i = 1; i < $dataAnimations.length; i++) {
            var anim = $dataAnimations[i];
            if (!anim) continue;
            html += '<option value="' + i + '"' + (i === value ? ' selected' : '') + '>' + pad3(i) + ' · ' + esc(anim.name) + '</option>';
        }
        return html;
    }

    function pad3(n) {
        return ('00' + n).slice(-3);
    }

    function groupedOptions(list, value, labelOf, placeholder) {
        var groups = [];
        var byGroup = {};
        list.forEach(function (entry) {
            if (!byGroup[entry.g]) {
                byGroup[entry.g] = [];
                groups.push(entry.g);
            }
            byGroup[entry.g].push(entry);
        });
        var html = placeholder ? '<option value="0"' + (value ? '' : ' selected') + '>' + esc(placeholder) + '</option>' : '';
        var known = list.some(function (entry) { return entry.c === value; });
        if (value && !known) html += '<option value="' + esc(value) + '" selected>' + esc(value) + ' · (não existe no TMCard)</option>';
        groups.forEach(function (group) {
            html += '<optgroup label="' + esc(group) + '">';
            byGroup[group].forEach(function (entry) {
                html += '<option value="' + entry.c + '"' + (entry.c === value ? ' selected' : '') + '>' + esc(labelOf(entry)) + '</option>';
            });
            html += '</optgroup>';
        });
        return html;
    }

    function effectOptions(value) {
        return groupedOptions(EFFECTS, value, function (e) { return e.c + ' · ' + e.n; }, '— escolha um efeito —');
    }

    function ruleOptions(value) {
        return groupedOptions(RULES, value, function (r) { return r.c + ' · ' + r.n; }, null);
    }

    function skillSelectOptions(value) {
        var html = '';
        var list = cardSkillList();
        if (isNum(value) && !list.some(function (s) { return s.id === value; })) {
            html += '<option value="' + esc(value) + '" selected>#' + esc(value) + ' · ' + esc(skillNameById(value)) + '</option>';
        }
        list.forEach(function (skill) {
            html += '<option value="' + skill.id + '"' + (skill.id === value ? ' selected' : '') + '>#' + skill.id + ' · ' + esc(String(skill.name).trim()) + '</option>';
        });
        return html;
    }

    function cardSelectOptions(value, includeNone, filter) {
        var html = includeNone ? '<option value="0"' + (value ? '' : ' selected') + '>' + esc(includeNone) + '</option>' : '';
        var found = false;
        Store.items().forEach(function (item) {
            if (!isCardItem(item)) return;
            if (filter && !filter(item)) return;
            if (item.id === value) found = true;
            html += '<option value="' + item.id + '"' + (item.id === value ? ' selected' : '') + '>#' + item.id + ' · ' + esc(item.name) + '</option>';
        });
        if (value && !found && !includeNone) html = '<option value="' + esc(value) + '" selected>#' + esc(value) + ' (não é carta)</option>' + html;
        return html;
    }

    function paramControl(spec, value, fieldPath, cls) {
        if (!spec) return '';
        var label = '<label' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(spec.label);
        if (spec.k === 'num') {
            return label + '<input type="number" data-f="' + fieldPath + '" data-t="int" value="' + (isNum(value) ? value : '') + '">' +
                (spec.hint ? '<small>' + esc(spec.hint) + '</small>' : '') + '</label>';
        }
        if (spec.k === 'choice') {
            var opts = specOptions(spec);
            if (!opts.some(function (o) { return o[0] === value; })) opts = [[value, String(value) + ' (fora da lista)']].concat(opts);
            return label + '<select data-f="' + fieldPath + '" data-t="int">' + options(opts, value) + '</select></label>';
        }
        if (spec.k === 'skill') {
            return label + '<select data-f="' + fieldPath + '" data-t="int">' + skillSelectOptions(value) + '</select></label>';
        }
        if (spec.k === 'card') {
            return label + '<select data-f="' + fieldPath + '" data-t="int">' + cardSelectOptions(value) + '</select></label>';
        }
        return '';
    }

    function layoutHtml() {
        return '<div id="dtcm">' +
            '<header class="top"><div class="brand"><span class="dot">◆</span> Criador de Cartas <small>TMCard · Digimon Tactics</small></div>' +
            '<nav id="dtcm-nav" class="seg nav"></nav>' +
            '<div id="dtcm-banner" class="banner"></div>' +
            (STANDALONE ? '' : '<button class="btn ghost" data-act="back">← Super Tools</button>') + '</header>' +
            '<aside class="col list"><div id="dtcm-tools" class="list-tools"></div><div id="dtcm-list" class="cards"></div></aside>' +
            '<main id="dtcm-form" class="col form"></main>' +
            '<section id="dtcm-side" class="col side"></section>' +
            '<div id="dtcm-modal" class="modal hidden"></div>' +
            '<div id="dtcm-toast" class="toast"></div>' +
            '<input type="file" id="dtcm-file" accept=".png,image/png" style="display:none">' +
            '</div>';
    }

    var CARD_HINT = 'Vantagem de atributo (+1 de dano): ' + typeName(0) + ' > ' + typeName(1) + ' > ' + typeName(2) + ' > ' + typeName(0) +
        '. Começa quem tem o menor custo total de deck; empate: ' + typeName(1) + ' > ' + typeName(0) + ' > ' + typeName(2) +
        ', depois o menor HP e o menor ATK da primeira carta. ATK entra entre 1 e ' + TM.MaxAtk + '.';
    var ITEM_HINT = 'A carta item fica ao lado do deck: não ataca nem recebe dano. As duas habilidades disparam juntas quando ela ' +
        'está pronta; depois de usar, espera a recarga (HP + 1 dos seus turnos).';

    function cardSection() {
        var c = S.card;
        var isItem = c.attr === ITEM_ATTR;
        var isNew = c.origId === null;
        var html = '<div class="sec"><h3>Carta <span class="pill">' + (isNew ? 'nova' : '#' + c.origId) + '</span>' +
            (S.dirty ? '<span class="pill warn">não salva</span>' : '') + '</h3><div class="grid">';
        html += '<label>ID' + (isNew ? '<input type="number" min="1" data-f="card.id" data-t="int" value="' + c.id + '">' :
            '<input value="' + c.id + '" disabled>') + '</label>';
        html += '<label class="span3">Nome<input data-f="card.name" maxlength="40" value="' + esc(c.name) + '"></label>';
        html += '<label>Atributo<select data-f="card.attr" data-t="int" data-re="1">' + attrOptions(c.attr) + '</select></label>';
        html += '<label>Raridade<select data-f="card.rare" data-t="int">' + options(rareOptions(), c.rare) + '</select></label>';
        html += '<label>Custo<input type="number" min="0" data-f="card.cost" data-t="int" value="' + c.cost + '"></label>';
        html += '<label>' + (isItem ? 'Recarga (turnos)' : 'HP') + '<input type="number" min="0" data-f="card.hp" data-t="int" value="' + c.hp + '"></label>';
        if (!isItem) {
            html += '<label>ATK<input type="number" min="0" data-f="card.atk" data-t="int" value="' + c.atk + '"></label>';
            html += '<label class="span3">Animação do ataque<select data-f="card.attackAnim" data-t="int">' +
                animOptions(c.attackAnim, 'Padrão do TMCard (' + TM.AnimationAttack + ')') + '</select></label>';
        }
        html += '<label>Ícone do item<button class="btn ghost iconbtn" data-act="icon" data-target="card">' + iconHtml(c.iconIndex, 22) +
            '<span>' + c.iconIndex + '</span></button></label>';
        html += '<label>Tipo do item<select data-f="card.itypeId" data-t="int">' + options(ITYPES, c.itypeId) + '</select></label>';
        html += '<label>Preço<input type="number" min="0" data-f="card.price" data-t="int" value="' + c.price + '"></label>';
        html += '<label class="span4">Descrição do item<textarea rows="2" data-f="card.description">' + esc(c.description) + '</textarea></label>';
        html += '</div><p class="hint">' + esc(isItem ? ITEM_HINT : CARD_HINT) + '</p></div>';
        return html;
    }

    // Nivel do Digimon + tabela das regras (preenchida por renderBalance).
    function balanceSection() {
        var c = S.card;
        if (c.attr === ITEM_ATTR) {
            return '<div class="sec"><h3>Balanceamento</h3><div class="balinfo" id="dtcm-balinfo"></div><div id="dtcm-balance"></div>' +
                '<div class="row"><button class="btn" data-act="balanceApply">Aplicar a regra no que estiver fora</button></div></div>';
        }
        var auto = findLevelRule(enemyLevelName(c.name));
        var opts = [['', 'Automático: ' + (auto ? auto.name + ' (inimigo ' + c.name + ')' : 'sem inimigo com este nome')]]
            .concat(LEVEL_RULES.map(function (r) { return [r.name, r.name]; }));
        var value = c.levelFrom === 'manual' || c.levelFrom === 'tag' ? c.level : '';
        return '<div class="sec"><h3>Balanceamento</h3><div class="grid">' +
            '<label class="span2">Nível do Digimon<select data-f="card.level" data-re="1">' + options(opts, value) + '</select></label>' +
            '<div class="span2 balinfo" id="dtcm-balinfo"></div></div>' +
            '<div id="dtcm-balance"></div>' +
            '<div class="row"><button class="btn" data-act="balanceApply">Aplicar a regra no que estiver fora</button></div></div>';
    }

    function renderBalance() {
        var el = $('dtcm-balance');
        var head = $('dtcm-balinfo');
        if (!el || !head) return;
        var info = balanceInfo(S.card);
        if (!info.rule) {
            head.textContent = '';
            el.innerHTML = '<p class="muted">Escolha o nível do Digimon para ver as regras.</p>';
            return;
        }
        head.textContent = info.item ? 'Carta item · ' + rareName(S.card.rare) + (info.answer ? ' · carta de resposta' : '') +
            ' · deck com até ' + DECK_POINTS + ' pontos' : info.rule.name + ' · ' + (KIND_NAMES[info.kind] || 'sem habilidade') + ' · ' +
            (info.rare ? 'rara/lendária' : 'comum/incomum') + ' · deck com até ' + DECK_POINTS + ' pontos';
        var html = '<table class="bal"><tr><th>Regra</th><th>Pela regra</th><th>Atual</th><th></th></tr>';
        info.rows.forEach(function (row) {
            var want = esc(row.wantText || bandText(row.want));
            if (/Repeats$/.test(row.key) && row.want) want += ' (Usos ' + bandText(row.want.map(function (n) { return n + 1; })) + ')';
            var have = row.haveText || (row.none ? 'sem condição de turno' : String(row.have));
            var mark = row.none ? '<span class="muted">—</span>' : row.ok ? '<span class="good">✓</span>' : '<span class="warnc">!</span>';
            if (/Tempo$/.test(row.key) && row.want) want = 'turno ' + want;
            if (row.why) want += '<small>' + esc(row.why) + '</small>';
            html += '<tr' + (row.ok ? '' : ' class="off"') + '><td>' + esc(row.label) + '</td><td>' + want + '</td><td>' + esc(have) + '</td><td>' + mark + '</td></tr>';
        });
        html += '</table>';
        if (info.item) {
            html += '<p class="hint">Força em pontos de custo: valor do efeito × usos que cabem no duelo × condição. 1 ponto vale cerca de 15% de vitória.</p>';
        } else if (S.card.party.mode !== 'none') {
            html += '<p class="hint">Os usos da Passiva se renovam a cada carta: na 1ª posição do deck ela pode render até 3 vezes mais.</p>';
        }
        el.innerHTML = html;
    }

    function balanceIssues(card) {
        var info = balanceInfo(card);
        if (!info.rule) return [issue('info', 'Sem nível do Digimon: escolha em "Balanceamento" para conferir as regras.')];
        var out = [];
        info.rows.forEach(function (row) {
            if (row.ok || row.none || !row.want) return;
            out.push(issue('warn', 'Regra (' + info.rule.name + (info.item ? '' : ', ' + (KIND_NAMES[info.kind] || '')) + '): ' + row.label + ' ' + (row.haveText || row.have) +
                ' — pela regra ' + (row.wantText || bandText(row.want)) + (row.why ? ' (' + row.why + ')' : '') + '.'));
        });
        return out;
    }

    // Ajusta o "Repete: N" de uma descricao escrita a mao.
    function fixRepeatText(text, times) {
        var re = /\s*Repete:\s*\d+\.?/i;
        if (re.test(text)) return times > 0 ? text.replace(/Repete:\s*\d+/i, 'Repete: ' + times) : text.replace(re, '');
        return times > 0 ? text.replace(/\s+$/, '') + '\nRepete: ' + times + '.' : text;
    }

    // Leva cada valor fora da regra para o mais perto dentro da faixa.
    function applyBalance() {
        var card = S.card;
        var info = balanceInfo(card);
        if (!info.rule) {
            toast('Escolha o nível do Digimon primeiro.', 'err');
            return;
        }
        var changed = [];
        var manual = [];
        // Texto antes da mudanca, para atualizar descricoes escritas a mao.
        var before = {};
        ['unit', 'party'].forEach(function (key) {
            var slot = card[key];
            var tempo = slot.mode === 'none' ? null : slotTempo(slot);
            before[key] = {
                auto: slot.mode === 'none' ? '' : describeSkill(slot),
                tempoText: tempo && RULE_BY_CODE[tempo.rule.code] ? RULE_BY_CODE[tempo.rule.code].s(tempo.rule.param) : '',
                touched: false
            };
        });
        info.rows.forEach(function (row) {
            if (row.ok || row.none || !row.want) return;
            if (row.manual) {
                manual.push(row.label);
                return;
            }
            // O custo depende dos outros valores: fica para o fim.
            if (row.key === 'cost') return;
            var target = nearestIn(row.want, row.have);
            if ( row.key === 'hp' || row.key === 'atk') {
                card[row.key] = target;
                changed.push(row.label);
            } else if (/Repeats$/.test(row.key)) {
                card[row.slot].repeats = target + 1;
                before[row.slot].touched = true;
                changed.push(row.label);
            } else if (/Tempo$/.test(row.key) && setSlotTempo(row.tempo.rule, target)) {
                before[row.slot].touched = true;
                changed.push(row.label);
            } else {
                manual.push(row.label);
            }
        });
        var cost = info.item ? itemCostInfo(card).value : costInfo(card, info.rule).value;
        if (card.cost !== cost) {
            card.cost = cost;
            changed.push('Custo (pontos)');
        }
        // Na carta item, menos usos ou outra recarga ja pode ter acertado a forca.
        if (info.item) {
            manual = itemBalanceInfo(card).rows.filter(function (row) { return !row.ok && row.manual; }).map(function (row) { return row.label; });
        }
        ['unit', 'party'].forEach(function (key) {
            var b = before[key];
            if (!b.touched) return;
            var slot = card[key];
            var written = !slot.autoDesc;
            slotChanged(key);
            if (!written) return;
            if (slot.description === b.auto) {
                // A descricao era a gerada: gera de novo.
                slot.description = describeSkill(slot);
                return;
            }
            var tempo = slotTempo(slot);
            if (b.tempoText && tempo && RULE_BY_CODE[tempo.rule.code]) {
                slot.description = slot.description.split(b.tempoText).join(RULE_BY_CODE[tempo.rule.code].s(tempo.rule.param));
            }
            slot.description = fixRepeatText(slot.description, slot.repeats - 1);
        });
        if (!changed.length) {
            toast(manual.length ? 'Ajuste à mão: ' + manual.join(', ') + '.' : 'Nada a ajustar pela regra.');
            return;
        }
        markDirty();
        renderForm();
        toast('Ajustado pela regra: ' + changed.join(', ') + '.' + (manual.length ? ' Ajuste à mão: ' + manual.join(', ') + '.' : ''));
    }

    function imageSection() {
        var c = S.card;
        var exists = Store.pictureExists(c.image);
        var used = (S.imageUse[c.image] || []).filter(function (u) { return u.id !== c.origId; });
        var html = '<div class="sec"><h3>Imagem</h3><div class="img-row">';
        html += '<div class="thumb"' + (exists ? ' style="background-image:url(\'' + picUrl(c.image) + '\')"' : '') + '>' +
            (exists ? '' : '<span>sem imagem</span>') + '</div><div class="img-info">';
        html += '<label>Arquivo em img/pictures<input data-f="card.image" data-re="1" value="' + esc(c.image) + '"></label>';
        html += '<p id="dtcm-imginfo" class="hint"></p>';
        if (used.length) {
            html += '<div class="note warn">Também usada por: ' + used.map(function (u) { return esc('#' + u.id + ' ' + u.name); }).join(', ') + '</div>';
        }
        html += '<div class="row"><button class="btn" data-act="gallery">Escolher imagem…</button>' +
            '<button class="btn" data-act="import">Importar PNG…</button>' +
            '<button class="btn ghost" data-act="showFolder">Abrir pasta</button></div>';
        html += '<p class="hint">Arte em 192×288, como as card_15xx. "Importar" copia o PNG para img/pictures/card_' + c.id + '.png.</p>';
        html += '</div></div></div>';
        return html;
    }

    function slotHint(key, isItem) {
        if (isItem) return key === 'unit' ? 'Básico: dispara junto com o Especial quando a carta item está pronta.' :
            'Especial: dispara junto com o Básico quando a carta item está pronta.';
        return key === 'unit' ? 'Ativa: só vale enquanto esta carta está em campo.' :
            'Passiva: vale com esta carta em campo e continua para as próximas cartas do deck depois que ela é derrotada.';
    }

    function usageNote(slot) {
        var others = (S.cardUse[slot.id] || []).filter(function (u) { return u.id !== S.card.origId; });
        var srpg = S.srpgUse[slot.id] || 0;
        if (!others.length && !srpg) return '';
        var parts = [];
        if (others.length) {
            parts.push('Também nas cartas: ' + others.map(function (u) {
                return '#' + u.id + ' ' + u.name + ' (' + slotLabel(u.slot, u.item).toLowerCase() + ')';
            }).join(', ') + '.');
        }
        if (srpg) parts.push('Também usada no SRPG (' + plural(srpg, 'classe/inimigo/traço', 'classes/inimigos/traços') + '): nome, ícone e descrição mudam lá também.');
        return '<div class="note ' + (slot.edited ? 'warn' : 'info') + '">' + esc(parts.join(' ')) + ' Alterar esta habilidade muda todas.</div>';
    }

    function seg(key, mode, label, slot) {
        return '<button data-act="slotMode" data-slot="' + key + '" data-mode="' + mode + '"' + (slot.mode === mode ? ' class="on"' : '') + '>' + label + '</button>';
    }

    // Destino da habilidade nova: slot vazio ou uma skill existente (as tags
    // vao para o fim da nota dela, sem apagar nada).
    function hostSection(key, slot) {
        var pending = pendingSkillIds()[key];
        var html = '<div class="subhead">Gravar em</div><div class="seg">' +
            '<button data-act="hostMode" data-slot="' + key + '" data-host="0"' + (slot.hostId ? '' : ' class="on"') + '>Slot vazio' +
            (slot.hostId ? '' : ' · #' + (pending || '—')) + '</button>' +
            '<button data-act="hostMode" data-slot="' + key + '" data-host="1"' + (slot.hostId ? ' class="on"' : '') + '>Skill existente</button></div>';
        if (!slot.hostId) {
            return html + '<p class="hint lead">Usa a primeira habilidade vazia a partir da #' + FIRST_SKILL_ID + '.</p>';
        }
        var host = Store.skills()[slot.hostId];
        html += '<div class="row"><span class="hostname">' + iconHtml(host ? host.iconIndex : 0, 22) + '<b>#' + slot.hostId + ' ' +
            esc(host ? String(host.name).trim() : '?') + '</b></span>' +
            '<button class="btn small" data-act="pickHost" data-slot="' + key + '">Trocar skill…</button></div>';
        var enemies = S.enemyUse[slot.hostId] || [];
        var parts = ['As tags de carta vão para o fim da nota desta skill (o resto da nota fica igual) e a descrição é trocada pela de baixo.'];
        if (enemies.length) parts.push('Usada por: ' + enemies.slice(0, 6).join(', ') + (enemies.length > 6 ? '…' : '') + '.');
        if (S.srpgUse[slot.hostId]) parts.push('Nome, ícone e animação aparecem no SRPG: só mude se quiser mudar lá também.');
        return html + '<div class="note info">' + esc(parts.join(' ')) + '</div>';
    }

    function slotSection(key) {
        var c = S.card;
        var slot = c[key];
        var isItem = c.attr === ITEM_ATTR;
        var pending = slot.mode === 'new' && !slot.hostId ? pendingSkillIds()[key] : 0;
        var html = '<div class="sec skill"><h3>Habilidade ' + esc(slotLabel(key, isItem).toLowerCase()) +
            (slot.mode === 'existing' ? ' <span class="pill">#' + slot.id + '</span>' : '') +
            (slot.mode === 'new' ? ' <span class="pill new">nova · ' + (slot.hostId ? 'na skill #' + slot.hostId : 'ID ' + (pending || '—')) + '</span>' : '') +
            (slot.mode === 'existing' && slot.edited ? ' <span class="pill warn">alterada</span>' : '') + '</h3>';
        html += '<div class="seg">' + seg(key, 'none', 'Nenhuma', slot) + seg(key, 'existing', 'Existente', slot) + seg(key, 'new', 'Nova', slot) + '</div>';
        html += '<p class="hint lead">' + esc(slotHint(key, isItem)) + '</p>';
        if (slot.mode === 'none') {
            slot.issues.forEach(function (text) { html += '<div class="note warn">' + esc(text) + '</div>'; });
            return html + '<p class="muted">Sem habilidade (grava a habilidade vazia #' + EMPTY_SKILL + ').</p></div>';
        }
        if (slot.mode === 'existing') {
            html += '<div class="row"><button class="btn" data-act="pickSkill" data-slot="' + key + '">Trocar habilidade…</button>' +
                '<button class="btn ghost small" data-act="revertSkill" data-slot="' + key + '"' + (slot.edited ? '' : ' disabled') + '>Desfazer alterações</button></div>';
            html += usageNote(slot);
            if (!slot.edited && slot.issues.length) {
                html += '<div class="note err"><b>Problemas na habilidade como está no banco:</b><br>' +
                    slot.issues.map(esc).join('<br>') + '</div>';
            }
        }
        if (slot.mode === 'new') html += hostSection(key, slot);
        return html + skillEditor(key, slot, isItem) + '</div>';
    }

    function skillEditor(key, slot, isItem) {
        var win = timingWindow(slot);
        var html = '<div class="grid">';
        html += '<label class="span2">Nome<input data-f="' + key + '.name" maxlength="30" value="' + esc(slot.name) + '"></label>';
        html += '<label>Ícone<button class="btn ghost iconbtn" data-act="icon" data-target="' + key + '">' + iconHtml(slot.iconIndex, 22) +
            '<span>' + slot.iconIndex + '</span></button></label>';
        html += '<label>Usos<input type="number" min="1" data-f="' + key + '.repeats" data-t="int" value="' + (isNum(slot.repeats) ? slot.repeats : '') + '">' +
            '<small>' + (isItem ? 'no duelo inteiro' : 'enquanto a carta está em campo') + '</small></label>';
        html += '<label class="span4">Animação ao ativar<select data-f="' + key + '.animationId" data-t="int">' + animOptions(slot.animationId, 'Nenhuma') + '</select></label>';
        html += '</div>';
        html += '<div class="subhead">Efeitos <span class="muted">— rodam em ordem na mesma ativação' +
            (multiEffectSupported() ? '' : ' (mais de um precisa do DT_CardEffects)') + '</span></div><div class="rules">';
        slot.effects.forEach(function (e, i) { html += effectRow(key, e, i, slot.effects.length); });
        html += '</div><button class="btn small" data-act="effectAdd" data-slot="' + key + '">+ Efeito</button>';
        html += '<p class="when' + (win.conflict ? ' bad' : '') + '" id="dtcm-when-' + key + '">' + esc(whenText(slot, isItem)) + '</p>';
        html += '<div class="subhead">Condições <span class="muted">— todas precisam valer</span></div><div class="rules">';
        if (slot.rules.length) {
            slot.rules.forEach(function (rule, i) { html += ruleRow(key, rule, i); });
        } else {
            html += '<p class="muted">Sem condições.</p>';
        }
        html += '</div><button class="btn small" data-act="ruleAdd" data-slot="' + key + '">+ Condição</button>';
        html += '<div class="subhead">Descrição <label class="inline"><input type="checkbox" data-f="' + key + '.autoDesc" data-t="bool"' +
            (slot.autoDesc ? ' checked' : '') + '> gerar automaticamente</label></div>';
        html += '<textarea rows="2" id="dtcm-desc-' + key + '" data-f="' + key + '.description">' + esc(slot.description) + '</textarea>';
        html += '<p class="hint">Aparece no detalhe da carta (editor de deck e coleção). Padrão: &lt;Condições&gt; Efeito. Repete: N.</p>';
        html += '<div class="subhead">Tags gravadas</div><pre class="tags" id="dtcm-tags-' + key + '">' + esc(slotTagsPreview(slot)) + '</pre>';
        return html;
    }

    function slotTagsPreview(slot) {
        if (slot.mode === 'existing' && !slot.edited) {
            var note = Store.skills()[slot.id] ? Store.skills()[slot.id].note : '';
            return SKILL_TAGS.map(function (tag) {
                var value = tagValue(note, tag);
                return value === null ? '' : '<' + tag + ':' + value + '>';
            }).filter(Boolean).join('\n') + '\n(sem alterações: não regrava)';
        }
        if (slot.mode === 'new' && slot.hostId) {
            var host = Store.skills()[slot.hostId];
            var had = host && /<cardEffect\s*:/i.test(host.note || '');
            return skillTags(slot) + '\n(' + (had ? 'troca as tags de carta' : 'acrescentado ao fim da nota') + ' da skill #' + slot.hostId + ')';
        }
        return skillTags(slot);
    }

    function targetOptions() {
        return positionOptions().map(function (opt) {
            return [opt[0] + 1, opt[0] === 0 ? 'Carta ativa' : 'Posição ' + (opt[0] + 1) + (opt[0] === 1 ? ' (a próxima)' : '')];
        });
    }

    function effectRow(key, effect, i, count) {
        var eff = EFFECT_BY_CODE[effect.code];
        var html = '<div class="rule eff"><label>Efeito' + (count > 1 ? ' ' + (i + 1) : '') + '<select data-f="' + key + '.effects.' + i +
            '.code" data-t="int" data-re="1">' + effectOptions(effect.code) + '</select></label>';
        html += eff && eff.p ? paramControl(eff.p, effect.param, key + '.effects.' + i + '.param') : '<span></span>';
        html += REDIRECTABLE.indexOf(effect.code) >= 0 ?
            '<label>Alvo<select data-f="' + key + '.effects.' + i + '.pos" data-t="int" data-re="1">' + options(targetOptions(), effect.pos || 1) + '</select></label>' :
            '<span></span>';
        html += count > 1 ? '<button class="btn ghost small x" data-act="effectDel" data-slot="' + key + '" data-i="' + i + '" title="Remover">×</button>' :
            '<span></span>';
        if (eff) html += '<p class="desc full">' + esc(eff.d) + '</p>';
        return html + '</div>';
    }

    function ruleRow(key, rule, i) {
        var spec = RULE_BY_CODE[rule.code];
        var html = '<div class="rule"><label>Condição ' + (i + 1) + '<select data-f="' + key + '.rules.' + i + '.code" data-t="int" data-re="1">' +
            ruleOptions(rule.code) + '</select>' + (spec && spec.loop ? '<small class="loop">percorre o deck: vai para o fim da lista</small>' : '') + '</label>';
        html += spec && spec.p ? paramControl(spec.p, rule.param, key + '.rules.' + i + '.param') : '<span></span>';
        html += '<button class="btn ghost small x" data-act="ruleDel" data-slot="' + key + '" data-i="' + i + '" title="Remover">×</button>';
        if (spec && spec.d) html += '<p class="desc full">' + esc(spec.d) + '</p>';
        return html + '</div>';
    }

    function notesSection() {
        return '<div class="sec"><h3>Outras notas do item</h3><textarea rows="5" class="mono" data-f="card.restNote">' + esc(S.card.restNote) + '</textarea>' +
            '<p class="hint">Linhas da nota que não são da carta (registro na coleção do SceneGlossary etc.). As tags da carta são gravadas antes delas.</p></div>';
    }

    function sideHtml() {
        var styleOn = function (style) { return S.style === style ? ' class="on"' : ''; };
        return '<div class="sec"><h3>Prévia</h3><div class="preview-wrap"><canvas id="dtcm-canvas" width="' + PREVIEW_W + '" height="' + PREVIEW_H + '"></canvas>' +
            '<div class="seg"><button data-act="style" data-style="digitati"' + styleOn('digitati') + '>DigiTati</button>' +
            '<button data-act="style" data-style="classic"' + styleOn('classic') + '>Clássico</button></div></div></div>' +
            '<div class="sec"><h3>Verificação</h3><div id="dtcm-checks" class="checks"></div></div>' +
            '<div class="sec"><h3>Onde obter</h3><div id="dtcm-sources" class="sources"></div></div>' +
            '<div class="sec actions"><h3>Gravar</h3>' +
            '<button class="btn primary" data-act="save">Salvar carta <span class="kbd">Ctrl+S</span></button>' +
            '<div class="row"><button class="btn" data-act="duplicate">Duplicar</button><button class="btn ghost" data-act="discard">Descartar alterações</button></div>' +
            '<div id="dtcm-saveinfo" class="hint"></div></div>' + (STANDALONE ? standaloneTestHtml() :
            '<div class="sec actions"><h3>Testar no jogo</h3><div id="dtcm-owned" class="hint"></div>' +
            '<div class="row"><button class="btn" data-act="gain">Ganhar 1 cópia</button><button class="btn" data-act="deckEdit">Editor de deck</button></div>' +
            '<div class="subhead">Duelo de teste — deck do oponente</div><div id="dtcm-testdeck"></div>' +
            '<button class="btn" data-act="duel">Começar duelo de teste</button>' +
            '<p class="hint">Com o jogo no mapa, fora de evento. O duelo conta nas variáveis de vitória/derrota do TMCard.</p></div>');
    }

    function standaloneTestHtml() {
        return '<div class="sec actions"><h3>Testar no jogo</h3>' +
            '<p class="hint lead">Ganhar cópia, editor de deck e duelo de teste ficam no criador dentro do teste do jogo (F7).</p>' +
            '<p class="hint">Teste já aberto: aperte F5 nele para carregar o que foi salvo aqui.</p></div>';
    }

    function testDeckHtml() {
        var html = '<div class="grid g1">';
        for (var i = 0; i < 3; i++) {
            html += '<label>Posição ' + (i + 1) + '<select data-act-change="testDeck" data-i="' + i + '">' +
                cardSelectOptions(S.testDeck.cards[i], '— vazia —', function (item) { return metaNumber(noteMeta(item.note), 'cardType') !== ITEM_ATTR; }) +
                '</select></label>';
        }
        html += '<label>Carta item<select data-act-change="testDeck" data-i="item">' +
            cardSelectOptions(S.testDeck.item, '— nenhuma —', function (item) { return metaNumber(noteMeta(item.note), 'cardType') === ITEM_ATTR; }) +
            '</select></label></div>';
        return html;
    }

    //=========================================================================
    // Renderizacao
    //=========================================================================

    function renderAll() {
        renderBanner();
        renderNav();
        renderTools();
        if (S.view === 'decks') {
            renderDeckList();
            renderDeckForm();
            renderDeckSide();
        } else if (S.view === 'sources') {
            renderSourceList();
            renderSourcesMain();
            renderSourcesSide();
        } else if (S.view === 'fusion') {
            renderFusion();
        } else {
            renderList();
            renderForm();
            renderSide();
        }
    }

    function renderList() {
        var el = $('dtcm-list');
        if (!el || S.view !== 'cards') return;
        var query = S.filter.toLowerCase().trim();
        var html = '';
        if (S.card && S.card.origId === null) {
            html += '<div class="ci on new"><span class="dot" style="background:' + attrColor(S.card.attr) + '"></span>' +
                '<span class="nm">' + esc(S.card.name || 'Nova carta') + '</span><span class="id">novo #' + S.card.id + '</span></div>';
        }
        Store.items().forEach(function (item) {
            if (!isCardItem(item)) return;
            if (query && String(item.name).toLowerCase().indexOf(query) < 0 && String(item.id).indexOf(query) < 0) return;
            var card = cardFromItem(item);
            var problems = validateCard(card).filter(function (x) { return x.level !== 'info'; });
            var on = S.card && S.card.origId === item.id;
            html += '<div class="ci' + (on ? ' on' : '') + '" data-act="load" data-id="' + item.id + '" title="' +
                esc(problems.map(function (p) { return '• ' + p.text; }).join('\n')) + '">' +
                '<span class="dot" style="background:' + attrColor(card.attr) + '"></span>' +
                '<span class="nm">' + esc(item.name) + '</span>' +
                (problems.length ? '<span class="warnmark">⚠</span>' : '') +
                '<span class="id">#' + item.id + '</span></div>';
        });
        el.innerHTML = html || '<p class="muted pad">Nenhuma carta.</p>';
    }

    // Nome/ID da carta nova na lista, sem revalidar todas as cartas.
    function updateNewRow() {
        var row = doc().querySelector('#dtcm-list .ci.new');
        if (!row) return;
        row.querySelector('.nm').textContent = S.card.name || 'Nova carta';
        row.querySelector('.id').textContent = 'novo #' + S.card.id;
    }

    function renderForm() {
        var el = $('dtcm-form');
        if (!el || !S.card || S.view !== 'cards') return;
        var top = el.scrollTop;
        el.innerHTML = cardSection() + balanceSection() + imageSection() + slotSection('unit') + slotSection('party') + notesSection();
        el.scrollTop = top;
        checkImageSize();
        scheduleRefresh();
    }

    function renderSide() {
        var el = $('dtcm-side');
        if (!el || S.view !== 'cards') return;
        el.innerHTML = sideHtml();
        renderTestDeck();
        renderCardSources();
        scheduleRefresh();
    }

    function renderTestDeck() {
        var el = $('dtcm-testdeck');
        if (el) el.innerHTML = testDeckHtml();
    }

    function renderBanner() {
        var el = $('dtcm-banner');
        if (!el) return;
        var html = '';
        var j = S.journal;
        var events = j && j.commonEvents ? j.commonEvents : [];
        if (j && (j.items.length || j.skills.length || events.length)) {
            var parts = [];
            if (j.items.length) parts.push(plural(j.items.length, 'carta', 'cartas') + ' (' + j.items.join(', ') + ')');
            if (j.skills.length) parts.push(plural(j.skills.length, 'habilidade', 'habilidades') + ' (' + j.skills.join(', ') + ')');
            if (events.length) parts.push('os decks dos oponentes (evento comum ' + events.join(', ') + ')');
            html += '<span class="b err">' + esc(parts.join(' e ')) + ' gravadas aqui sumiram ou mudaram no data/ (o editor do RPG Maker salvou por cima?) ' +
                '<button class="btn small" data-act="journalRestore">Restaurar</button> <button class="btn ghost small" data-act="journalForget">Esquecer</button></span>';
        }
        if (S.editorOpen) {
            html += '<span class="b warn" title="O editor guarda o banco na memória e reescreve o data/ ao salvar ou ao abrir outro teste.">' +
                'RPG Maker aberto: depois de salvar aqui, feche o projeto no editor SEM salvar e abra de novo.</span>';
        }
        el.innerHTML = html;
    }

    function scheduleRefresh() {
        clearTimeout(_refreshTimer);
        _refreshTimer = setTimeout(refreshDynamic, 90);
    }

    // Partes que mudam a cada tecla (sem redesenhar o formulario).
    function refreshDynamic() {
        if (!isOpen() || !S.card) return;
        renderChecks();
        renderBalance();
        renderPreview();
        renderOwned();
        ['unit', 'party'].forEach(function (key) {
            var slot = S.card[key];
            var tags = $('dtcm-tags-' + key);
            if (tags) tags.textContent = slotTagsPreview(slot);
            var when = $('dtcm-when-' + key);
            if (when) {
                when.textContent = whenText(slot, S.card.attr === ITEM_ATTR);
                when.className = 'when' + (timingWindow(slot).conflict ? ' bad' : '');
            }
        });
    }

    function renderChecks() {
        var el = $('dtcm-checks');
        if (!el) return;
        var list = validateCard(S.card);
        var errors = list.filter(function (x) { return x.level === 'err'; }).length;
        var warns = list.filter(function (x) { return x.level === 'warn'; }).length;
        // Regras de balanceamento: so avisam (nao impedem salvar).
        list = list.concat(balanceIssues(S.card));
        var html = errors || warns ? '' : '<div class="c ok">✓ Tudo certo para salvar.</div>';
        ['err', 'warn', 'info'].forEach(function (level) {
            list.forEach(function (x) {
                if (x.level !== level) return;
                html += '<div class="c ' + level + '"><span>' + (level === 'err' ? '✕' : level === 'warn' ? '!' : 'i') + '</span><span>' + esc(x.text) + '</span></div>';
            });
        });
        el.innerHTML = html;
        var info = $('dtcm-saveinfo');
        if (info) {
            var ids = pendingSkillIds();
            var parts = [];
            if (S.card.origId === null) parts.push('item #' + S.card.id + ' (novo)');
            else parts.push('item #' + S.card.origId);
            ['unit', 'party'].forEach(function (key) {
                var slot = S.card[key];
                if (slot.mode === 'new' && slot.hostId) parts.push('habilidade no fim da nota da skill #' + slot.hostId);
                else if (slot.mode === 'new') parts.push('habilidade nova #' + (ids[key] || '?'));
                else if (slot.mode === 'existing' && slot.edited) parts.push('habilidade #' + slot.id + ' (alterada)');
            });
            info.textContent = 'Grava: ' + parts.join(', ') + '.' + (errors ? ' Corrija os itens com ✕ antes.' : '');
        }
    }

    function renderOwned() {
        var el = $('dtcm-owned');
        if (!el) return;
        if (!window.$gameParty || S.card.origId === null) {
            el.textContent = S.card.origId === null ? 'Salve a carta para testar.' : 'Carregue um jogo para testar.';
            return;
        }
        el.textContent = 'O grupo tem ' + ownedCount(S.card.origId) + ' (inventário + decks montados).';
    }

    function ownedCount(id) {
        var item = $dataItems[id];
        var count = item ? $gameParty.numItems(item) : 0;
        (($gameParty._deck) || []).forEach(function (deck) {
            (deck || []).forEach(function (cardId) { if (cardId === id) count++; });
        });
        (($gameParty._itemCards) || []).forEach(function (cardId) { if (cardId === id) count++; });
        return count;
    }

    function checkImageSize() {
        var el = $('dtcm-imginfo');
        if (!el) return;
        var name = S.card.image;
        if (!Store.pictureExists(name)) {
            el.textContent = 'Arquivo não encontrado.';
            el.className = 'hint bad';
            return;
        }
        var Img = MakerManager.window.window.Image;
        var img = new Img();
        img.onload = function () {
            var e = $('dtcm-imginfo');
            if (!e || S.card.image !== name) return;
            var ok = img.naturalWidth === 192 && img.naturalHeight === 288;
            e.textContent = img.naturalWidth + '×' + img.naturalHeight + (ok ? ' — tamanho certo.' :
                ' — o TMCard espera 192×288 (no visual Clássico a arte é recortada a partir do canto).');
            e.className = 'hint ' + (ok ? 'good' : 'warnc');
        };
        img.src = picUrl(name);
    }

    function previewData() {
        var c = S.card;
        var isItem = c.attr === ITEM_ATTR;
        function slotPreview(slot) {
            if (slot.mode === 'none') return { dt: null, classic: $dataSkills[EMPTY_SKILL] || null };
            var obj = { name: String(slot.name || ''), iconIndex: slot.iconIndex || 0 };
            var blank = !obj.name.trim() || /^-+$/.test(obj.name.trim());
            return { dt: blank ? null : obj, classic: obj };
        }
        var unit = slotPreview(c.unit);
        var party = slotPreview(c.party);
        return {
            id: c.id, item: { name: c.name, meta: {} }, name: String(c.name || '').trim(),
            cost: c.cost || 0, hp: isNum(c.hp) ? c.hp : 0, atk: isNum(c.atk) ? c.atk : 0,
            type: isItem ? ITEM_ATTR : c.attr, element: isItem ? c.element : c.attr, rare: c.rare, isItem: isItem,
            unitSkill: unit.dt, partySkill: party.dt, classicSkills: [unit.classic, party.classic],
            // Imagem inexistente para o jogo inteiro (erro de carregamento): previa sem arte.
            image: Store.pictureExists(c.image) ? c.image : ''
        };
    }

    function renderPreview() {
        var canvas = $('dtcm-canvas');
        if (!canvas) return;
        var ctx = canvas.getContext('2d');
        if (!window.DTCardGame || !window.DTCardGame.renderFace) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#9fb3c8';
            ctx.font = '13px sans-serif';
            ctx.fillText('A prévia precisa do DT_CardGame.', 12, 30);
            return;
        }
        var token = ++_previewToken;
        var bitmap = new Bitmap(PREVIEW_W, PREVIEW_H);
        window.DTCardGame.renderFace(bitmap, previewData(), S.style, function () {
            if (token !== _previewToken) return;
            var target = $('dtcm-canvas');
            if (!target) return;
            var source = bitmap.canvas || bitmap._canvas;
            var g = target.getContext('2d');
            g.clearRect(0, 0, target.width, target.height);
            if (source) g.drawImage(source, 0, 0, target.width, target.height);
        });
    }

    //=========================================================================
    // Telas: Decks dos oponentes e Onde obter
    //=========================================================================

    var VIEWS = [['cards', 'Cartas'], ['decks', 'Decks dos oponentes'], ['sources', 'Onde obter'], ['fusion', 'Fusões']];

    function renderNav() {
        var el = $('dtcm-nav');
        if (!el) return;
        el.innerHTML = VIEWS.map(function (v) {
            var dirty = (v[0] === 'cards' && S.dirty) || (v[0] === 'decks' && S.deckDirty) || (v[0] === 'fusion' && S.fusion && S.fusion.dirty);
            return '<button data-act="view" data-view="' + v[0] + '"' + (S.view === v[0] ? ' class="on"' : '') + '>' + esc(v[1]) + (dirty ? ' •' : '') + '</button>';
        }).join('');
    }

    function renderTools() {
        var el = $('dtcm-tools');
        if (!el) return;
        if (S.view === 'decks') {
            el.innerHTML = '<input id="dtcm-dsearch" data-act-input="dsearch" placeholder="Buscar deck…" value="' + esc(S.deckFilter) + '">' +
                '<button class="btn small" data-act="deckNew">+ Novo</button>';
        } else if (S.view === 'sources') {
            el.innerHTML = '<input id="dtcm-ssearch" data-act-input="ssearch" placeholder="Buscar carta…" value="' + esc(S.srcQuery) + '">' +
                '<select data-act-change="sfilter">' + options([['all', 'Todas'], ['none', 'Sem fonte'], ['one', 'Uma fonte só'], ['gacha', 'Só gachapon'], ['duel', 'Só duelo'], ['fusion', 'Só fusão'], ['analyze', 'Pela Análise']], S.srcFilter) + '</select>';
        } else if (S.view === 'fusion') {
            el.innerHTML = '<input id="dtcm-fsearch" data-act-input="fsearch" placeholder="Buscar carta…" value="' + esc(S.fusionQuery) + '">' +
                '<select data-act-change="ffilter">' + options([['all', 'Todas'], ['off', 'Fora da regra'], ['never', 'Nunca saem'], ['auto', 'Com automáticas']], S.fusionFilter) + '</select>';
        } else {
            el.innerHTML = '<input id="dtcm-search" data-act-input="search" placeholder="Buscar carta…" value="' + esc(S.filter) + '">' +
                '<button class="btn small" data-act="new">+ Nova</button>';
        }
    }

    function setView(view) {
        if (S.view === view) return;
        S.view = view;
        if ($('dtcm-form')) $('dtcm-form').scrollTop = 0;
        closeModal();
        if (view === 'decks' && !S.deck) {
            var first = parseDecks(deckEvent()).filter(function (d) { return d.editable; })[0];
            S.deck = first ? deckDraft(first) : newDeckDraft();
            S.deckDirty = false;
        }
        renderAll();
        if (view !== 'cards') {
            Sources.ensure(function () {
                if (S.view === view) renderAll();
            });
        }
    }

    function loadingHtml(text) {
        return '<p class="muted pad"><span class="spin"></span> ' + esc(text || 'Lendo mapas, eventos e plugins…') + '</p>';
    }

    //-------------------------------------------------------------------------
    // Decks
    //-------------------------------------------------------------------------

    function renderDeckList() {
        var el = $('dtcm-list');
        if (!el) return;
        var query = String(S.deckFilter || '').toLowerCase().trim();
        var decks = parseDecks(deckEvent());
        var html = '';
        if (S.deck && S.deck.origN === null) {
            html += '<div class="ci on new"><span class="dot"></span><span class="nm">' + esc(S.deck.name || 'Novo deck') + '</span><span class="id">novo #' + S.deck.n + '</span></div>';
        }
        decks.forEach(function (d) {
            var text = (d.n + ' ' + d.name + ' ' + d.cards.concat([d.item]).map(cardNameById).join(' ')).toLowerCase();
            if (query && text.indexOf(query) < 0) return;
            var uses = Sources.data ? deckUses(d.n).length : -1;
            var on = S.deck && S.deck.origN === d.n;
            var count = d.cards.filter(function (id) { return id > 0; }).length;
            html += '<div class="ci deck' + (on ? ' on' : '') + (d.editable ? '' : ' ro') + '" data-act="deckLoad" data-n="' + d.n + '">' +
                '<span class="dn">#' + d.n + '</span><span class="nm">' + esc(d.name || '(sem nome)') +
                '<small>' + (d.editable ? count + ' carta' + (count === 1 ? '' : 's') + (d.item ? ' + item' : '') : 'sorteio por script') +
                (uses >= 0 ? ' · ' + (uses ? 'usado ' + uses + '×' : 'sem uso') : '') + '</small></span>' +
                (uses === 0 && d.editable ? '<span class="warnmark" title="Nenhum evento usa este deck">⚠</span>' : '') + '</div>';
        });
        el.innerHTML = html || '<p class="muted pad">Nenhum deck no evento comum ' + DECK_EVENT + '.</p>';
    }

    function deckCardThumb(id, label) {
        var meta = id ? cardMetaOf(id) : null;
        if (!meta) {
            return '<div class="dthumb empty"><div class="art"></div><b>' + esc(label) + '</b><small>' + (id ? '#' + id + ' não é carta' : 'vazia') + '</small></div>';
        }
        var image = meta.cardImage && meta.cardImage !== true ? String(meta.cardImage).trim() : 'card_' + id;
        var type = metaNumber(meta, 'cardType');
        var stats = type === ITEM_ATTR ? 'custo ' + metaNumber(meta, 'cardCost') + ' · recarga ' + metaNumber(meta, 'cardHp')
            : 'custo ' + metaNumber(meta, 'cardCost') + ' · HP ' + metaNumber(meta, 'cardHp') + ' · ATK ' + metaNumber(meta, 'cardAtk');
        return '<div class="dthumb" data-act="openCard" data-id="' + id + '" title="Abrir a carta">' +
            '<div class="art" style="background-image:url(\'' + picUrl(image) + '\')"></div>' +
            '<b><span class="dot" style="background:' + attrColor(type) + '"></span>' + esc(cardNameById(id)) + '</b>' +
            '<small>' + esc(label) + ' · ' + esc(rareName(metaNumber(meta, 'cardRare'))) + '</small><small>' + stats + '</small></div>';
    }

    //-------------------------------------------------------------------------
    // Previsao do duelo: roda o duelo do proprio TMCard (com o DT_CardEffects)
    // sem abrir a cena, com o deck do oponente contra um adversario de teste.
    // Cada carta comeca como ela entra no jogo: com as passivas das cartas
    // que ja cairam, HP cheio e os turnos dela zerados.
    //-------------------------------------------------------------------------

    var FORECAST_TURNS = 8;
    // Condicoes que so dependem do deck e da posicao (nao do adversario).
    var DECK_RULES = [16, 17, 18, 19, 28, 31, 32, 33, 34, 48, 49, 54, 55, 64, 66];
    var TURN_RULES = [3, 42, 43, 44, 47, 93];
    var LUCK_EFFECTS = [47, 50, 65, 68, 69];
    var SOURCE_NAMES = { unit: 'Ativa', party: 'Passiva', inherit: 'Herdada', item: 'Item' };

    // Boneco de cada nivel: o meio das faixas do Balanceamento.
    function foeStats(level) {
        var rule = findLevelRule(level) || LEVEL_RULES[0];
        function middle(range, fallback) {
            return range ? Math.floor((range[0] + range[1]) / 2) : fallback;
        }
        return { name: rule.name, hp: middle(rule.hp, 10), atk: middle(rule.atk, 2), cost: middle(rule.cost, 4) };
    }

    var DuelEngine = {
        battle: null,
        foe: [],

        // O duelo e a cena ficam dentro do TMCard: pega a classe da cena no
        // comando de plugin (sem trocar de cena) e o objeto do duelo quando o
        // prepare chama o setDecks.
        capture: function (cards) {
            var KEY = '_firstAttack';
            var found = null;
            var sceneClass = null;
            var push = SceneManager.push;
            var prepare = SceneManager.prepareNextScene;
            var next = SceneManager._nextScene;
            SceneManager.push = function (cls) { sceneClass = cls; };
            SceneManager.prepareNextScene = function () {};
            try {
                new Game_Interpreter().pluginCommand('startCardBattle', ['Deck', '0', cards.join(',')]);
            } finally {
                SceneManager.push = push;
                SceneManager.prepareNextScene = prepare;
            }
            if (!sceneClass) throw new Error('o TMCard não preparou o duelo');
            Object.defineProperty(Object.prototype, KEY, {
                configurable: true,
                enumerable: false,
                get: function () { return undefined; },
                set: function (value) {
                    if (!found && this._playerDeck && this._enemyDeck) found = this;
                    Object.defineProperty(this, KEY, { value: value, writable: true, configurable: true, enumerable: true });
                }
            });
            SceneManager._nextScene = Object.create(sceneClass.prototype);
            try {
                SceneManager.prepareNextScene('Deck', 0, cards);
            } finally {
                delete Object.prototype[KEY];
                SceneManager._nextScene = next;
            }
            if (!found) throw new Error('não achei o duelo do TMCard');
            this.battle = found;
        },

        // Roda fn(engine) com variaveis, grupo, sorte e banco de itens
        // provisorios (nada do jogo aberto muda) e depois devolve tudo.
        run: function (fn) {
            var scene = SceneManager._scene;
            if (scene && (scene._dtDuelScene || (scene.constructor && scene.constructor.name === 'Scene_CardBattle'))) {
                throw new Error('termine o duelo aberto no jogo para ver a previsão');
            }
            var saved = { vars: window.$gameVariables, party: window.$gameParty, system: window.$gameSystem };
            var random = Math.random;
            var itemCount = $dataItems.length;
            var seed = 7;
            var self = this;
            this.foe = [];
            window.$gameVariables = Object.create(saved.vars || Game_Variables.prototype);
            window.$gameVariables.value = function () { return 0; };
            window.$gameVariables.setValue = function () {};
            window.$gameParty = Object.create(saved.party || Game_Party.prototype);
            window.$gameParty.battleMembers = function () { return []; };
            window.$gameParty.itemCard = function () { return null; };
            window.$gameParty.activeDeck = function () { return self.foe; };
            window.$gameSystem = Object.create(saved.system || Game_System.prototype);
            window.$gameSystem.isTypeBonusEnabled = function () { return true; };
            Math.random = function () {
                seed = (seed * 16807) % 2147483647;
                return seed / 2147483647;
            };
            try {
                fn(this);
            } finally {
                Math.random = random;
                $dataItems.length = itemCount;
                window.$gameVariables = saved.vars;
                window.$gameParty = saved.party;
                window.$gameSystem = saved.system;
                if (this.battle) {
                    delete this.battle.useSkill;
                    this.battle._messages = [];
                }
            }
        },

        // Tres copias do adversario: uma carta de verdade ou um boneco sem
        // habilidades (item provisorio, fora do banco).
        setFoe: function (foe, ownId) {
            var id = foe.card;
            if (!id) {
                var stats = foeStats(foe.level);
                var attr = foe.attr >= 0 ? foe.attr : metaNumber(cardMetaOf(ownId), 'cardType');
                id = $dataItems.length + 10;
                $dataItems[id] = {
                    id: id, name: 'Boneco', note: '', iconIndex: 0,
                    meta: {
                        cardCost: String(stats.cost), cardHp: String(stats.hp), cardAtk: String(stats.atk), cardType: String(attr),
                        cardElement: String(attr), cardRare: '0', cardLevel: stats.name,
                        unitSkill: String(EMPTY_SKILL), partySkill: String(EMPTY_SKILL)
                    }
                };
            }
            this.foe = [id, id, id];
        }
    };

    function deckSlots(d) {
        var list = [];
        d.cards.forEach(function (id, k) {
            if (id && cardMetaOf(id) && !isItemCard(id)) list.push({ id: id, pos: k });
        });
        return list;
    }

    // Condicoes cuja descricao no jogo e ambigua: aqui por extenso (no TMCard
    // "mais HP" e "HP menor" tambem valem no empate).
    var PLAIN_RULES = {
        47: function (v) { return 'A partir do turno ' + (v + 1); },
        35: function () { return 'HP maior ou igual ao do Op.'; },
        36: function () { return 'HP menor ou igual ao do Op.'; },
        38: function () { return 'ATK maior ou igual ao do Op.'; },
        39: function () { return 'ATK menor ou igual ao do Op.'; }
    };

    function ruleText(rule) {
        var spec = RULE_BY_CODE[rule.code];
        if (PLAIN_RULES[rule.code]) return PLAIN_RULES[rule.code](rule.param);
        return spec ? spec.s(rule.param) || spec.n : 'condição ' + rule.code;
    }

    function effectTexts(slot) {
        return slot.effects.map(function (e) {
            var eff = EFFECT_BY_CODE[e.code];
            if (!eff) return '';
            // Valor negativo no 71: o ganho fica na carta ativa, sem mudar de alvo.
            var pos = eff.gain && e.param < 0 ? 1 : targetPos(e);
            return eff.s(e.param) + (pos > 1 ? ' na carta da posição ' + pos + ' do Op.' : '');
        }).filter(Boolean);
    }

    // Habilidades que valem com a carta k em campo, na ordem em que o TMCard
    // confere: Ativa, Passiva, herdadas (da mais nova para a mais antiga), item.
    function stageSkills(slots, item, k) {
        var list = [];
        function add(source, index, cardId, tag) {
            var slot = slotFromSkill(metaNumber(cardMetaOf(cardId), tag));
            if (slot.mode === 'none' || !hasValidEffect(slot)) return;
            list.push({
                source: source, index: index, cardId: cardId, slot: slot, turns: [],
                rules: slot.rules.map(function (rule) {
                    return { rule: rule, ok: false, tested: false, fixed: DECK_RULES.indexOf(rule.code) >= 0 };
                })
            });
        }
        add('unit', slots.length, slots[k].id, 'unitSkill');
        add('party', k, slots[k].id, 'partySkill');
        for (var i = k - 1; i >= 0; i--) add('inherit', i, slots[i].id, 'partySkill');
        if (item) {
            add('item', slots.length + 1, item, 'unitSkill');
            add('item', slots.length + 2, item, 'partySkill');
        }
        return list;
    }

    function forecastStage(engine, slots, item, k, foe) {
        var skills = stageSkills(slots, item, k);
        var byIndex = {};
        skills.forEach(function (entry) { byIndex[entry.index] = entry; });
        var ids = slots.map(function (s) { return s.id; });
        engine.setFoe(foe, slots[k].id);
        if (!engine.battle) engine.capture(ids);
        var battle = engine.battle;
        var proto = Object.getPrototypeOf(battle);
        battle.setDecks('Deck', item, ids);
        var own = battle._enemyDeck;
        var opp = battle._playerDeck;
        battle._turn = false;
        battle._firstAttack = false;
        for (var i = 0; i < k; i++) own.knockout();
        battle._messages = [];

        var stage = { pos: slots[k].pos, id: slots[k].id, skills: skills, rows: [], end: '' };
        var row = null;

        // Guarda quais condicoes chegaram a valer (so ate a 1a ativacao).
        function testRules(entry, skill, target, active) {
            if (entry.turns.length) return;
            var inTime = proto.meetsEffectConditions.call(battle, skill, active);
            entry.rules.forEach(function (r) {
                if (r.ok || (!r.fixed && !inTime)) return;
                var text = r.rule.code + (isNum(r.rule.param) ? ',' + r.rule.param : '');
                r.tested = true;
                r.ok = proto.meetsConditions.call(battle, { meta: { cardEffect: '7,0', cardRules: text, cardRepeats: '1' } },
                    own, entry.index, target, active);
            });
        }

        battle.useSkill = function (user, index, target, active) {
            var skill = user.skill(index);
            var used = user._usedSkills[index];
            var entry = user === own ? byIndex[index] : null;
            if (entry && skill) testRules(entry, skill, target, active);
            proto.useSkill.call(this, user, index, target, active);
            if (used || !user._usedSkills[index] || !row) return;
            if (entry) {
                if (entry.turns.indexOf(row.turn) < 0) entry.turns.push(row.turn);
                (active ? row.mine : row.theirs).push(entry);
            } else if (user === opp && skill) {
                (active ? row.theirs : row.mine).push({ foe: true, slot: slotFromSkill(skill.id) });
            }
        };

        var steps = [proto.updatePreparationPhase, proto.updateCalculationPhase, proto.updateAttackPhase,
            proto.updateJudgmentPhase, proto.updateEndPhase];
        for (var guard = 0; guard < 400 && !stage.end; guard++) {
            var phase = battle._phase;
            var mine = battle.attackerDeck() === own;
            if (phase === 0 && mine) {
                if (stage.rows.length >= FORECAST_TURNS) {
                    stage.end = 'limit';
                    break;
                }
                row = {
                    turn: own.cardturn + 1, mine: [], theirs: [], attack: null, taken: null, foeTurn: false,
                    direct: 0, lost: 0, hp: 0, atk: 0, foeHp: 0, foeAtk: 0, foeDown: false
                };
                stage.rows.push(row);
            }
            if (phase === 0 && !mine) row.foeTurn = true;
            var ownHp = own.hp;
            var oppHp = opp.hp;
            var foeLose = opp.lose;
            var hit = 0;
            if (phase === 2) {
                hit = battle._damage;
                if (mine) row.attack = hit;
                else row.taken = hit;
            }
            steps[phase].call(battle);
            battle._messages = [];
            if (phase < 3) {
                row.direct += Math.max(0, oppHp - opp.hp - (mine ? Math.min(hit, oppHp) : 0));
                row.lost += Math.max(0, ownHp - own.hp - (mine ? 0 : Math.min(hit, ownHp)));
                row.hp = own.hp;
                row.atk = Math.max(1, Math.min(own.atk, battle.maxAtk));
                row.foeHp = opp.hp;
                row.foeAtk = Math.max(1, Math.min(opp.atk, battle.maxAtk));
            } else if (phase === 3) {
                if (opp.lose > foeLose) row.foeDown = true;
                if (own.lose > k) stage.end = 'down';
                else if (opp.lose >= opp.size()) stage.end = 'win';
            } else if (battle._phase === 5) {
                stage.end = 'limit';
            }
        }
        return stage;
    }

    function forecastDeck(d) {
        var result = { slots: deckSlots(d), stages: [], error: '' };
        if (!result.slots.length) return result;
        var item = d.item && isItemCard(d.item) ? d.item : 0;
        try {
            DuelEngine.run(function (engine) {
                result.slots.forEach(function (slot, k) {
                    result.stages.push(forecastStage(engine, result.slots, item, k, S.foe));
                });
            });
        } catch (e) {
            console.error(e);
            result.error = String(e && e.message || e);
        }
        return result;
    }

    function quoteRules(list) {
        return list.map(function (r) { return '“' + ruleText(r.rule) + '”'; }).join(' e ');
    }

    function blockedByDeck(entry) {
        return entry.rules.filter(function (r) { return r.fixed && r.tested && !r.ok; });
    }

    // Por que a habilidade ativou (ou nao) neste teste.
    function skillStatus(entry, stage) {
        var slot = entry.slot;
        if (entry.turns.length) {
            return { cls: 'ok', text: (entry.turns.length > 1 ? 'Ativa nos turnos ' : 'Ativa no turno ') + entry.turns.join(', ') };
        }
        if (!(slot.repeats >= 1)) return { cls: 'bad', text: 'Nunca ativa: está sem usos (<cardRepeats>)' };
        var conflict = timingWindow(slot).conflict;
        if (conflict) return { cls: 'bad', text: 'Nunca ativa: ' + conflict };
        var fixed = blockedByDeck(entry);
        if (fixed.length) return { cls: 'bad', text: 'Nunca ativa aqui: falta ' + quoteRules(fixed) };
        var missing = entry.rules.filter(function (r) { return !r.ok; });
        if (missing.length) {
            var late = stage.end === 'down' && missing.every(function (r) { return TURN_RULES.indexOf(r.rule.code) >= 0; });
            return {
                cls: 'warn',
                text: late ? 'A carta cai no turno ' + stage.rows.length + ', antes de ' + quoteRules(missing) :
                    'Neste teste não ativa: faltou ' + quoteRules(missing)
            };
        }
        return {
            cls: 'warn',
            text: entry.rules.length > 1 ? 'Neste teste não ativa: as condições não valeram ao mesmo tempo' : 'Neste teste não chegou a hora de ativar'
        };
    }

    // Avisos da previsao que nao dependem do adversario de teste.
    function forecastIssues(d, forecast) {
        var out = [];
        var size = forecast.slots.length;

        // from/to = cartas em campo em que a habilidade pode valer.
        function check(index, from, to, label) {
            var seen = [];
            forecast.stages.slice(from, to + 1).forEach(function (stage) {
                stage.skills.forEach(function (entry) {
                    if (entry.index === index) seen.push(entry);
                });
            });
            if (!seen.length || !seen.every(function (entry) { return !entry.turns.length && blockedByDeck(entry).length; })) return;
            out.push(issue('warn', label + ' (' + seen[0].slot.name + ') nunca ativa neste deck — falta ' + quoteRules(blockedByDeck(seen[0])) + '.'));
        }

        forecast.slots.forEach(function (slot, k) {
            var place = 'Posição ' + (slot.pos + 1) + ': a ';
            check(size, k, k, place + 'Ativa de ' + cardNameById(slot.id));
            check(k, k, size - 1, place + 'Passiva de ' + cardNameById(slot.id));
        });
        // Problemas gravados na propria habilidade.
        var listed = [];
        forecast.stages.forEach(function (stage) {
            stage.skills.forEach(function (entry) {
                if (!entry.slot.issues.length || listed.indexOf(entry.slot.id) >= 0) return;
                listed.push(entry.slot.id);
                entry.slot.issues.forEach(function (text, i, all) {
                    if (all.indexOf(text) === i) out.push(issue('warn', cardNameById(entry.cardId) + ' (' + entry.slot.name + '): ' + text));
                });
            });
        });
        check(size + 1, 0, size - 1, 'Carta item: o Básico de ' + cardNameById(d.item));
        check(size + 2, 0, size - 1, 'Carta item: o Especial de ' + cardNameById(d.item));
        if (size && size < CARD_VARS.length) {
            out.push(issue('warn', 'O deck tem só ' + size + (size === 1 ? ' carta' : ' cartas') + ': o jogador usa ' + CARD_VARS.length + ', então o oponente fica em desvantagem.' +
                (shortDeckSafe() ? '' : ' E o duelo pode travar se o jogador usar a condição "Deck do oponente todo de um tipo/atributo" (56/57); ' +
                'o DT_CardEffects 1.3 corrige isso.')));
        }
        return out;
    }

    //-------------------------------------------------------------------------
    // Cartas do deck com os efeitos a vista
    //-------------------------------------------------------------------------

    // Quando ativa, do ponto de vista da dona da carta.
    function momentText(slot) {
        var win = timingWindow(slot);
        if (win.conflict) return 'nunca ativa';
        if (win.active === null && win.phase === null) return 'a qualquer momento';
        var who = win.active === true ? 'no turno dela' : win.active === false ? 'no turno do Op.' : 'em qualquer turno';
        if (win.phase === null) return who;
        return who + ', ' + ['no início', 'no ataque', 'depois do ataque'][win.phase];
    }

    function effectBlock(label, cls, id, extra) {
        var slot = slotFromSkill(id);
        if (slot.mode === 'none') return '<div class="dsk none"><i>' + esc(label) + '</i> —</div>';
        var conds = orderedRules(slot).map(ruleText);
        return '<div class="dsk ' + cls + '"><div class="h"><i>' + esc(label) + '</i> ' + esc(slot.name) +
            (slot.issues.length ? ' <span class="warnmark" title="' + esc(slot.issues.join('\n')) + '">⚠</span>' : '') + '</div>' +
            '<div class="fx">' + esc(effectTexts(slot).join(' + ') || 'sem efeito de carta') + '</div>' +
            (conds.length ? '<div class="cds">' + conds.map(function (text) { return '<span>' + esc(text) + '</span>'; }).join('') + '</div>' : '') +
            '<small>' + esc(momentText(slot) + ' · ' + plural(slot.repeats || 0, 'uso', 'usos') + (extra || '')) + '</small></div>';
    }

    function cardBadges(card) {
        var isItem = card.attr === ITEM_ATTR;
        return '<div class="bdg"><span style="color:' + attrColor(card.attr) + '">' + esc(isItem ? ITEM_NAME : typeName(card.attr)) + '</span>' +
            (card.level ? '<span>' + esc(card.level) + '</span>' : '') + '<span>' + esc(rareName(card.rare)) + '</span></div>' +
            '<div class="sts"><span>Custo <b>' + card.cost + '</b></span><span>' + (isItem ? 'Recarga' : 'HP') + ' <b>' + card.hp + '</b></span>' +
            (isItem ? '' : '<span>ATK <b>' + card.atk + '</b></span>') + '</div>';
    }

    function cardArt(id) {
        var meta = cardMetaOf(id) || {};
        var image = meta.cardImage && meta.cardImage !== true ? String(meta.cardImage).trim() : 'card_' + id;
        return 'style="background-image:url(\'' + picUrl(image) + '\')"';
    }

    function cardEffects(id, passiveNote) {
        var meta = cardMetaOf(id);
        var isItem = isItemCard(id);
        return effectBlock(slotLabel('unit', isItem), isItem ? 'item' : 'unit', meta.unitSkill) +
            effectBlock(slotLabel('party', isItem), isItem ? 'item' : 'party', meta.partySkill, passiveNote);
    }

    // k = posicao (0..) ou 'item'.
    function deckPanel(d, k, ro) {
        var isItem = k === 'item';
        var id = isItem ? d.item : d.cards[k];
        var label = isItem ? 'Carta item' : (k + 1) + 'ª posição' + (k === 0 ? ' · entra primeiro' : '');
        var head = '<div class="ph"><span>' + esc(label) + '</span>';
        if (!ro && !isItem) {
            head += '<button class="btn ghost small" data-act="deckMove" data-k="' + k + '" data-dir="-1" title="Trocar com a posição anterior"' +
                (k ? '' : ' disabled') + '>◀</button>' +
                '<button class="btn ghost small" data-act="deckMove" data-k="' + k + '" data-dir="1" title="Trocar com a próxima posição"' +
                (k < d.cards.length - 1 ? '' : ' disabled') + '>▶</button>';
        }
        if (!ro && id) head += '<button class="btn ghost small" data-act="deckClear" data-k="' + k + '" title="Tirar do deck">×</button>';
        head += '</div>';
        if (!id || !cardMetaOf(id)) {
            return '<div class="dpanel empty">' + head + (id ? '<p class="bad">#' + id + ' não é carta.</p>' : '') +
                (ro ? '<p class="muted">vazia</p>' : '<button class="btn" data-act="deckPick" data-k="' + k + '">+ Escolher ' +
                (isItem ? 'carta item' : 'carta') + '</button>') + '</div>';
        }
        var after = isItem ? 0 : d.cards.slice(k + 1).filter(function (c) { return c > 0; }).length;
        return '<div class="dpanel">' + head + '<div class="pc"><div class="art"' +
            (ro ? '' : ' data-act="deckPick" data-k="' + k + '" title="Trocar a carta"') + ' ' + cardArt(id) + '></div>' +
            '<div class="pi"><b>' + esc(cardNameById(id)) + '</b>' + cardBadges(cardFromItem(Store.items()[id])) +
            '<div class="pb">' + (ro ? '' : '<button class="btn small" data-act="deckPick" data-k="' + k + '">Trocar</button>') +
            '<button class="btn ghost small" data-act="openCard" data-id="' + id + '">Editar carta</button></div></div></div>' +
            cardEffects(id, after ? ' por carta, e passa para ' + (after === 1 ? 'a próxima' : 'as ' + after + ' próximas') : '') + '</div>';
    }

    //-------------------------------------------------------------------------
    // "Na batalha": efeitos acumulados de cada carta
    //-------------------------------------------------------------------------

    function foeControls() {
        var foe = S.foe;
        var value = foe.card ? 'card:' + foe.card : 'level:' + foe.level;
        function option(key, text) {
            return '<option value="' + esc(key) + '"' + (key === value ? ' selected' : '') + '>' + esc(text) + '</option>';
        }
        var html = '<div class="row foe"><span class="muted">Adversário de teste (o jogador):</span><select data-act-change="foe">' +
            '<optgroup label="Bonecos sem habilidade">' + LEVEL_RULES.map(function (rule) {
                var st = foeStats(rule.name);
                return option('level:' + rule.name, 'Boneco ' + rule.name + ' · HP ' + st.hp + ' · ATK ' + st.atk);
            }).join('') + '</optgroup><optgroup label="Três cópias de uma carta">';
        Store.items().forEach(function (item) {
            if (isCardItem(item) && !isItemCard(item.id)) html += option('card:' + item.id, item.name);
        });
        html += '</optgroup></select>';
        if (!foe.card) {
            html += '<span class="seg">' + [[-1, 'Mesmo atributo']].concat(typeOptions()).map(function (opt) {
                return '<button data-act="foeAttr" data-a="' + opt[0] + '"' + (opt[0] === foe.attr ? ' class="on"' : '') + '>' + esc(opt[1]) + '</button>';
            }).join('') + '</span>';
        }
        return html + '</div>';
    }

    function entryChip(entry) {
        var text = effectTexts(entry.slot).join(' + ');
        if (entry.slot.effects.some(function (e) { return LUCK_EFFECTS.indexOf(e.code) >= 0; })) text += ' (sorte)';
        if (entry.foe) return '<span class="ev foe" title="' + esc(entry.slot.name) + '">Jogador: ' + esc(text) + '</span>';
        return '<span class="ev ' + entry.source + '" title="' +
            esc(SOURCE_NAMES[entry.source] + ' · ' + cardNameById(entry.cardId) + ' · ' + entry.slot.name) + '">' + esc(text) + '</span>';
    }

    function chipCell(list) {
        return '<td>' + (list.map(entryChip).join('') || '<span class="muted">—</span>') + '</td>';
    }

    function turnRowHtml(row, down) {
        var taken = [];
        if (row.foeTurn) taken.push(row.taken === null ? '<b class="good">não é atacada</b>' : '<b>' + row.taken + '</b>');
        if (row.lost) taken.push(row.lost + ' por efeito');
        return '<tr' + (down ? ' class="down"' : '') + '><td>' + row.turn + '</td>' + chipCell(row.mine) +
            '<td><b>' + (row.attack === null ? 'não ataca' : row.attack) + '</b>' + (row.direct ? ' + ' + row.direct + ' direto' : '') + '</td>' +
            chipCell(row.theirs) + '<td>' + (taken.join(' + ') || '—') + '</td>' +
            '<td><b>' + row.hp + '</b> / ' + row.atk + '</td><td>' + (row.foeDown ? '<span class="good">caiu</span>' : row.foeHp + ' / ' + row.foeAtk) + '</td></tr>';
    }

    function stageSkillHtml(entry, stage) {
        var status = skillStatus(entry, stage);
        var conds = orderedRules(entry.slot).map(ruleText);
        return '<div class="sk ' + entry.source + '"><span class="s">' + SOURCE_NAMES[entry.source] +
            (entry.source === 'inherit' ? '<small>de ' + esc(cardNameById(entry.cardId)) + '</small>' : '') + '</span>' +
            '<span class="t"><b>' + esc(effectTexts(entry.slot).join(' + ')) + '</b>' +
            (conds.length ? '<small>Se: ' + esc(conds.join(' · ')) + '</small>' : '') +
            '<small>' + esc(entry.slot.name + ' · ' + momentText(entry.slot) + ' · ' + plural(entry.slot.repeats || 0, 'uso', 'usos')) + '</small></span>' +
            '<span class="st ' + status.cls + '">' + esc(status.text) + '</span></div>';
    }

    function stageHtml(forecast, stage, k) {
        var fallen = forecast.slots.slice(0, k).map(function (s) { return esc(cardNameById(s.id)); });
        var total = stage.skills.length;
        var inherited = stage.skills.filter(function (e) { return e.source === 'inherit'; }).length;
        var n = stage.rows.length;
        var name = esc(cardNameById(stage.id));
        var end = stage.end === 'down' ? name + ' cai no turno ' + n + '.' :
            stage.end === 'win' ? 'Derrota os 3 adversários de teste no turno ' + n + '.' : 'Ainda de pé depois de ' + plural(n, 'turno', 'turnos') + '.';
        return '<div class="stage"><div class="sh"><div class="art" ' + cardArt(stage.id) + '></div><div><b>' + (k + 1) + 'ª carta: ' + name + '</b><small>' +
            (fallen.length ? 'Depois que ' + fallen.join(' e ') + (fallen.length > 1 ? ' caíram' : ' caiu') : 'Começo do duelo') +
            ' · ' + plural(total, 'efeito em campo', 'efeitos em campo') + (inherited ? ' (' + plural(inherited, 'herdado', 'herdados') + ')' : '') +
            '</small></div></div><div class="stk">' +
            (stage.skills.map(function (entry) { return stageSkillHtml(entry, stage); }).join('') || '<p class="muted">Nenhum efeito: só o ataque normal.</p>') +
            '</div><table class="tl"><colgroup><col style="width:46px"><col><col style="width:110px"><col><col style="width:125px"><col style="width:80px"><col style="width:100px"></colgroup><thead><tr><th>Turno</th><th>No turno dela</th><th>Dano que causa</th><th>No turno do jogador</th>' +
            '<th>Dano que leva</th><th>HP / ATK dela</th><th>HP / ATK jogador</th></tr></thead><tbody>' +
            stage.rows.map(function (row, i) { return turnRowHtml(row, i === n - 1 && stage.end === 'down'); }).join('') +
            '</tbody></table><p class="hint">' + end + '</p></div>';
    }

    function forecastHtml(d, forecast) {
        var html = '<div class="sec"><h3>Na batalha: efeitos acumulados</h3>' +
            '<p class="hint lead">Quando uma carta cai, a <b>Passiva</b> dela continua valendo para as próximas, com os usos renovados. ' +
            'A Ativa só vale com a própria carta em campo. Cada bloco é a carta entrando com HP cheio e jogando primeiro.</p>' + foeControls();
        if (!forecast.slots.length) return html + '<p class="muted">Escolha as cartas para ver a previsão.</p></div>';
        if (forecast.error) return html + '<div class="note err">A previsão parou: ' + esc(forecast.error) + '.</div></div>';
        html += forecast.stages.map(function (stage, k) { return stageHtml(forecast, stage, k); }).join('');
        if (d.item) html += '<p class="hint">Carta item: os usos valem para o duelo inteiro. Cada bloco mostra o item pronto e sem uso gasto.</p>';
        return html + '</div>';
    }

    //-------------------------------------------------------------------------
    // Escolher a carta de uma posicao vendo os efeitos
    //-------------------------------------------------------------------------

    function normText(text) {
        return String(text || '').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function openDeckPicker(k) {
        var p = S.pick;
        var isItem = k === 'item';
        p.k = k;
        openModal('deckPick', '<div class="mhead"><b>' + (isItem ? 'Carta item' : (k + 1) + 'ª posição') + '</b>' +
            '<input id="dtcm-pq" data-act-input="pickQ" placeholder="Nome ou efeito (veneno, paralisa…)" value="' + esc(p.q) + '">' +
            (isItem ? '' :
                '<select data-act-change="pickAttr">' + options([[-1, 'Todo atributo']].concat(typeOptions()), p.attr) + '</select>' +
                '<select data-act-change="pickLevel">' + options([['', 'Todo nível']].concat(LEVEL_RULES.map(function (r) { return [r.name, r.name]; })), p.level) + '</select>' +
                '<select data-act-change="pickKind">' + options([['', 'Ativa ou Passiva'], ['active', 'Só Ativa'], ['passive', 'Só Passiva'], ['both', 'As duas']], p.kind) + '</select>') +
            '<select data-act-change="pickSort">' + options([['id', 'Ordem: número'], ['name', 'Ordem: nome'], ['cost', 'Ordem: custo'],
                ['hp', isItem ? 'Ordem: recarga' : 'Ordem: HP'], ['atk', 'Ordem: ATK']], p.sort) + '</select>' +
            '<button class="btn ghost small" data-act="closeModal">×</button></div><div class="mbody"><div id="dtcm-pick" class="pick"></div></div>');
        renderDeckPicker();
        var input = $('dtcm-pq');
        if (input) input.focus();
    }

    function renderDeckPicker() {
        var el = $('dtcm-pick');
        if (!el || !S.deck) return;
        var p = S.pick;
        var isItem = p.k === 'item';
        var current = isItem ? S.deck.item : S.deck.cards[p.k];
        var query = normText(p.q);
        var list = [];
        Store.items().forEach(function (item) {
            if (!isCardItem(item) || isItemCard(item.id) !== isItem) return;
            var card = cardFromItem(item);
            if (!isItem && ((p.attr >= 0 && card.attr !== p.attr) || (p.level && card.level !== p.level) || (p.kind && effectKind(card) !== p.kind))) return;
            var text = item.id + ' ' + item.name + ' ' + [card.unit, card.party].map(function (slot) {
                return slot.mode === 'none' ? '' : slot.name + ' ' + describeSkill(slot);
            }).join(' ');
            if (!query || normText(text).indexOf(query) >= 0) list.push(card);
        });
        list.sort(function (a, b) {
            if (p.sort === 'name') return String(a.name).localeCompare(String(b.name));
            if (p.sort === 'id') return a.id - b.id;
            return (p.sort === 'cost' ? a.cost - b.cost : b[p.sort] - a[p.sort]) || a.id - b.id;
        });
        el.innerHTML = list.map(function (card) {
            var inDeck = !isItem && S.deck.cards.indexOf(card.id) >= 0;
            return '<div class="dpanel pk' + (card.id === current ? ' on' : '') + '" data-act="deckPickId" data-id="' + card.id + '"><div class="pc">' +
                '<div class="art" ' + cardArt(card.id) + '></div><div class="pi"><b>' + esc(card.name) + '</b>' + cardBadges(card) +
                '<small class="muted">#' + card.id + (inDeck ? ' · já no deck' : '') + '</small></div></div>' + cardEffects(card.id, '') + '</div>';
        }).join('') || '<p class="muted">Nenhuma carta com esse filtro.</p>';
    }

    function setDeckCard(k, id) {
        if (!S.deck || !S.deck.editable) return;
        if (k === 'item') S.deck.item = id;
        else S.deck.cards[k] = id;
        S.deckDirty = true;
        closeModal();
        deckChanged(true);
    }

    function moveDeckCard(k, dir) {
        var d = S.deck;
        var to = k + dir;
        if (!d || !d.editable || to < 0 || to >= d.cards.length) return;
        var id = d.cards[k];
        d.cards[k] = d.cards[to];
        d.cards[to] = id;
        S.deckDirty = true;
        deckChanged(true);
    }

    // data-k dos botoes: numero da posicao ou 'item'.
    function deckKey(el) {
        var k = el.getAttribute('data-k');
        return k === 'item' ? k : Number(k);
    }

    function setFoe(value) {
        var parts = String(value).split(':');
        S.foe.card = parts[0] === 'card' ? Number(parts[1]) || 0 : 0;
        if (parts[0] === 'level') S.foe.level = parts[1];
        deckChanged(true);
    }

    function renderDeckForm() {
        var el = $('dtcm-form');
        if (!el) return;
        var d = S.deck;
        var top = el.scrollTop;
        if (!d) {
            el.innerHTML = '<p class="muted pad">Escolha um deck.</p>';
            return;
        }
        var ro = !d.editable;
        var isNew = d.origN === null;
        var html = '<div class="sec"><h3>Deck do oponente <span class="pill' + (isNew ? ' new' : '') + '">' + (isNew ? 'novo' : '#' + d.origN) + '</span>' +
            (S.deckDirty ? '<span class="pill warn">não salvo</span>' : '') + '</h3>';
        if (ro) html += '<div class="note warn">Este deck é sorteado por script no evento comum ' + DECK_EVENT + ' (não é editável aqui). Nenhum duelo usa o deck ' + d.n + '?' + '</div>';
        html += '<div class="grid">' +
            '<label>Número (var ' + DECK_VAR + ')<input type="number" min="1" data-d="n" value="' + d.n + '"' + (isNew ? '' : ' disabled title="Os eventos apontam para este número"') + '></label>' +
            '<label class="span3">Nome do oponente (var ' + NAME_VAR + ')<input data-d="name" maxlength="40" value="' + esc(d.name) + '"' + (ro ? ' disabled' : '') + '></label>';
        if (SCENE_VAR) {
            var scenes = sceneNames();
            html += '<label>Cenário: de (var ' + SCENE_VAR + ')<select data-d="sceneMin"' + (ro ? ' disabled' : '') + '>' + options(scenes, d.sceneMin) + '</select></label>' +
                '<label>até<select data-d="sceneMax"' + (ro ? ' disabled' : '') + '>' + options(scenes, d.sceneMax) + '</select></label>';
        }
        html += '</div><p class="hint">O cenário é a música + o fundo do duelo (parâmetros "CardBattle BGM/BackImage" do TMCard); "de 1 até 3" sorteia a cada duelo.</p></div>';

        html += '<div class="sec"><h3>Cartas <span class="pill">custo total ' + deckCost(d) + '</span></h3><div class="dpanels">' +
            d.cards.map(function (id, k) { return deckPanel(d, k, ro); }).join('') + deckPanel(d, 'item', ro) + '</div>' +
            '<p class="hint">Nos efeitos, "Op." é o adversário da carta: aqui, o jogador.</p></div>';

        if (!ro) html += forecastHtml(d, forecastDeck(d));

        var pool = deckRewardPool(d);
        html += '<div class="sec"><h3>Prêmio da vitória (DT_CardRewards)</h3>' +
            (pool.length ? '<p class="desc">Cada vitória dá <b>uma</b> destas, sorteio igual (1 em ' + pool.length + '): ' +
                pool.map(function (id) { return '<a data-act="openCard" data-id="' + id + '">' + esc(cardNameById(id)) + '</a>'; }).join(', ') + '.</p>' +
                '<p class="hint">A partir de 10 vitórias seguidas contra o mesmo NPC (Victory Chain) vem uma que o jogador ainda não tem; com todas, só o aviso.</p>'
                : '<p class="muted">Sem cartas: a vitória não dá nada.</p>') + '</div>';

        html += '<div class="sec"><h3>Usado por</h3><div id="dtcm-deckuse">' + deckUseHtml(d) + '</div></div>';
        el.innerHTML = html;
        el.scrollTop = top;
    }

    function deckUseHtml(d) {
        if (!Sources.data) return loadingHtml();
        if (d.origN === null) return '<p class="muted">Deck novo: para usar, o evento do NPC faz "Variável ' + DECK_VAR + ' = ' + d.n + '", chama o evento comum ' + DECK_EVENT +
            ', o <code>startDeckSelect \\v[' + NAME_VAR + '] \\v[' + ITEM_VAR + '] \\v[' + CARD_VARS.join('],\\v[') + ']</code> e o <code>DT_CardRewards process &lt;chave&gt; deck=' + d.n + '</code>.</p>';
        var uses = deckUses(d.origN);
        if (!uses.length) return '<div class="note warn">Nenhum evento põe ' + DECK_VAR + ' = ' + d.origN + ' nem usa deck=' + d.origN + ' no DT_CardRewards: ninguém duela com este deck.</div>';
        var rows = [];
        var byKey = {};
        uses.forEach(function (u) {
            var label = u.how === 'var' ? 'var ' + DECK_VAR + ' = ' + d.origN : 'prêmio deck=' + d.origN + (u.key ? ' · ' + u.key : '');
            var key = label + '|' + whereText(u.where);
            if (byKey[key]) {
                byKey[key].count++;
                return;
            }
            byKey[key] = { label: label, where: whereText(u.where), count: 1 };
            rows.push(byKey[key]);
        });
        return '<div class="uses">' + rows.map(function (r) {
            return '<div class="use"><span class="k">' + esc(r.label) + '</span><span>' + esc(r.where) + (r.count > 1 ? ' <span class="muted">×' + r.count + '</span>' : '') + '</span></div>';
        }).join('') + '</div>';
    }

    function renderDeckSide() {
        var el = $('dtcm-side');
        if (!el) return;
        var d = S.deck;
        var html = '<div class="sec"><h3>Verificação</h3><div class="checks">' + (d ? checksHtml(validateDeck(d).concat(d.editable ? forecastIssues(d, forecastDeck(d)) : [])) : '') + '</div></div>' +
            '<div class="sec actions"><h3>Gravar</h3>' +
            '<button class="btn primary" data-act="deckSave"' + (d && d.editable ? '' : ' disabled') + '>Salvar deck <span class="kbd">Ctrl+S</span></button>' +
            '<div class="row"><button class="btn" data-act="deckDup"' + (d ? '' : ' disabled') + '>Duplicar</button>' +
            '<button class="btn ghost" data-act="deckDiscard"' + (S.deckDirty ? '' : ' disabled') + '>Descartar alterações</button></div>' +
            '<p class="hint">Grava no evento comum ' + DECK_EVENT + ' (data/CommonEvents.json): só os valores deste deck mudam; deck novo entra depois do último. ' +
            'O DT_CardRewards lê o mesmo evento para o prêmio.</p></div>';
        if (!STANDALONE) {
            html += '<div class="sec actions"><h3>Testar no jogo</h3><button class="btn" data-act="deckDuel"' + (d && !S.deckDirty && d.origN !== null ? '' : ' disabled') + '>Duelar contra este deck</button>' +
                '<p class="hint">Com o jogo no mapa e um deck pronto. Salve antes.</p></div>';
        }
        el.innerHTML = html;
    }

    function checksHtml(list) {
        var errors = list.filter(function (x) { return x.level === 'err' || x.level === 'warn'; }).length;
        var html = errors ? '' : '<div class="c ok">✓ Tudo certo para salvar.</div>';
        ['err', 'warn', 'info'].forEach(function (level) {
            list.forEach(function (x) {
                if (x.level !== level) return;
                html += '<div class="c ' + level + '"><span>' + (level === 'err' ? '✕' : level === 'warn' ? '!' : 'i') + '</span><span>' + esc(x.text) + '</span></div>';
            });
        });
        return html;
    }

    function setDeckField(el) {
        var d = S.deck;
        if (!d) return;
        var field = el.getAttribute('data-d');
        var value = field === 'name' ? el.value : toInt(el.value) || 0;
        if (field.indexOf('cards.') === 0) {
            d.cards[Number(field.split('.')[1])] = value;
        } else {
            d[field] = value;
        }
        if (field === 'sceneMin' && d.sceneMax < d.sceneMin) d.sceneMax = d.sceneMin;
        if (field === 'sceneMax' && d.sceneMin > d.sceneMax) d.sceneMin = d.sceneMax;
        S.deckDirty = true;
    }

    function loadDeck(n) {
        if (S.deckDirty && !confirmDialog('Descartar as alterações não salvas deste deck?')) return;
        var deck = parseDecks(deckEvent()).filter(function (d) { return d.n === n; })[0];
        if (!deck) return;
        S.deck = deckDraft(deck);
        S.deckDirty = false;
        renderAll();
    }

    function startNewDeck(copyFrom) {
        if (!copyFrom && S.deckDirty && !confirmDialog('Descartar as alterações não salvas deste deck?')) return;
        var draft = newDeckDraft();
        if (copyFrom) {
            draft.name = copyFrom.name;
            draft.item = copyFrom.item;
            draft.cards = copyFrom.cards.slice();
            draft.sceneMin = copyFrom.sceneMin;
            draft.sceneMax = copyFrom.sceneMax;
        }
        S.deck = draft;
        S.deckDirty = true;
        renderAll();
        var name = doc().querySelector('input[data-d="name"]');
        if (name) name.focus();
    }

    function saveDeck() {
        var d = S.deck;
        if (!d) return;
        if (!d.editable) {
            toast('Este deck é montado por script: edite no evento comum ' + DECK_EVENT + '.', 'err');
            return;
        }
        var problems = validateDeck(d).filter(function (x) { return x.level === 'err'; });
        if (problems.length) {
            toast('Não salvou: ' + problems[0].text, 'err');
            return;
        }
        var events = Store.read('CommonEvents');
        if (!events[DECK_EVENT]) {
            toast('O evento comum ' + DECK_EVENT + ' não existe.', 'err');
            return;
        }
        var ce = clone(events[DECK_EVENT]);
        var isNew = d.origN === null;
        try {
            writeDeck(ce.list, d);
            events[DECK_EVENT] = ce;
            Store.write('CommonEvents', events);
            Journal.recordEvent(ce);
        } catch (e) {
            console.error(e);
            Store._cache = {};
            toast('Erro ao gravar: ' + e.message, 'err');
            return;
        }
        syncLiveEvent(ce);
        Sources.invalidate();
        var saved = parseDecks(ce).filter(function (x) { return x.n === d.n; })[0];
        S.deck = saved ? deckDraft(saved) : d;
        S.deckDirty = false;
        S.journal = Journal.check();
        renderAll();
        Sources.ensure(function () { if (S.view === 'decks') renderAll(); });
        toast('Salvo: deck #' + d.n + ' ' + d.name + (isNew ? ' (novo, no fim do evento comum ' + DECK_EVENT + ')' : '') + '.');
    }

    function discardDeck() {
        if (!S.deckDirty || !confirmDialog('Descartar as alterações deste deck?')) return;
        var orig = S.deck.origN === null ? null : parseDecks(deckEvent()).filter(function (x) { return x.n === S.deck.origN; })[0];
        var first = parseDecks(deckEvent()).filter(function (x) { return x.editable; })[0];
        S.deck = orig ? deckDraft(orig) : first ? deckDraft(first) : null;
        S.deckDirty = false;
        renderAll();
    }

    function duelDeck() {
        var d = S.deck;
        if (!d || S.deckDirty || d.origN === null) return;
        if (!window.$gameParty || !window.$gameMap || !(SceneManager._scene instanceof Scene_Map) || SceneManager.isSceneChanging() || $gameMap.isEventRunning()) {
            toast('Deixe o jogo no mapa (fora de evento) para testar.', 'err');
            return;
        }
        if (!$gameParty.isDeckReady()) {
            toast('O jogador não tem deck pronto. Monte um no Editor de deck.', 'err');
            return;
        }
        new Game_Interpreter().pluginCommand('startDeckSelect', [String(d.name || 'Oponente'), String(d.item || 0),
            d.cards.filter(function (id) { return id > 0; }).join(',')]);
        focusGame();
    }

    //-------------------------------------------------------------------------
    // Onde obter
    //-------------------------------------------------------------------------

    function sourceChip(s) {
        return '<span class="src ' + s.kind + (s.ok ? '' : ' off') + '" title="' + esc(s.subs ? s.subs.join('\n') : s.sub || '') + '"' +
            (s.deck ? ' data-act="deckOpen" data-n="' + s.deck + '"' : '') + '><b>' + esc(SOURCE_KINDS[s.kind] || s.kind) + '</b> ' + esc(s.text) + '</span>';
    }

    function sourceFilterMatch(item) {
        var list = cardSources(item.id);
        var ok = list.filter(function (s) { return s.ok; });
        var query = String(S.srcQuery || '').toLowerCase().trim();
        if (query && String(item.name).toLowerCase().indexOf(query) < 0 && String(item.id).indexOf(query) < 0) return false;
        switch (S.srcFilter) {
        case 'none': return ok.length === 0;
        case 'one': return ok.length === 1;
        case 'gacha': return ok.length > 0 && ok.every(function (s) { return s.kind === 'gacha'; });
        case 'duel': return ok.length > 0 && ok.every(function (s) { return s.kind === 'duel'; });
        case 'fusion': return ok.length > 0 && ok.every(function (s) { return s.kind === 'fusion'; });
        case 'analyze': return list.some(function (s) { return s.kind === 'analyze'; });
        default: return true;
        }
    }

    function allCards() {
        return Store.items().filter(isCardItem);
    }

    function renderSourceList() {
        var el = $('dtcm-list');
        if (!el) return;
        if (!Sources.data) {
            el.innerHTML = loadingHtml();
            return;
        }
        var html = '';
        allCards().forEach(function (item) {
            if (!sourceFilterMatch(item)) return;
            var count = cardSources(item.id).filter(function (s) { return s.ok; }).length;
            var meta = noteMeta(item.note);
            html += '<div class="ci" data-act="openCard" data-id="' + item.id + '" title="Abrir a carta">' +
                '<span class="dot" style="background:' + attrColor(metaNumber(meta, 'cardType')) + '"></span>' +
                '<span class="nm">' + esc(item.name) + '</span>' +
                (count ? '<span class="cnt">' + count + '</span>' : '<span class="cnt none">0</span>') +
                '<span class="id">#' + item.id + '</span></div>';
        });
        el.innerHTML = html || '<p class="muted pad">Nenhuma carta neste filtro.</p>';
    }

    function renderSourcesMain() {
        var el = $('dtcm-form');
        if (!el) return;
        if (!Sources.data) {
            el.innerHTML = '<div class="sec"><h3>Onde obter</h3>' + loadingHtml() + '</div>';
            return;
        }
        var data = Sources.data;
        var cards = allCards();
        var none = cards.filter(function (item) { return !isObtainable(item.id); });
        var html = '<div class="sec"><h3>Onde obter cada carta</h3><p class="hint lead">Prêmio de duelo (deck usado por algum evento), gachapon (máquina aberta por algum evento e chance &gt; 0), ' +
            'lojas e "Mudar itens" dos eventos, drops dos inimigos, item da vitória SRPG (variável ' + VICTORY_ITEM_VAR + ' do SRPG_VictoryBattle), ' +
            'Analisar Dados do Licht (inimigo que aparece em algum mapa) e plugins ' +
            '(Desapega, transferências, vínculos). Fonte apagada = existe mas não conta (deck sem evento, chance 0, máquina sem evento).</p>' +
            (none.length ? '<div class="note err"><b>' + plural(none.length, 'carta sem fonte', 'cartas sem fonte') + ':</b> ' +
                none.map(function (item) { return '<a data-act="openCard" data-id="' + item.id + '">#' + item.id + ' ' + esc(item.name) + '</a>'; }).join(', ') + '</div>'
                : '<div class="note info">Todas as cartas têm pelo menos uma fonte.</div>');
        if (data.missingMachines.length) html += '<div class="note warn">Eventos abrem máquina que não existe no DT_CardGacha: ' + esc(data.missingMachines.join(', ')) + '.</div>';
        if (data.errors.length) html += '<div class="note warn">Arquivos não lidos: ' + esc(data.errors.slice(0, 5).join('; ')) + '</div>';
        html += '<table class="srct"><tr><th>Carta</th><th>Fontes</th></tr>';
        cards.forEach(function (item) {
            if (!sourceFilterMatch(item)) return;
            var list = cardSources(item.id).slice().sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0); });
            var ok = list.some(function (s) { return s.ok; });
            var meta = noteMeta(item.note);
            html += '<tr class="' + (ok ? '' : 'bad') + '"><td><a data-act="openCard" data-id="' + item.id + '"><span class="dot" style="background:' + attrColor(metaNumber(meta, 'cardType')) + '"></span>' +
                esc(item.name) + '</a><small>#' + item.id + ' · ' + esc(rareName(metaNumber(meta, 'cardRare'))) + '</small></td><td>' +
                (list.length ? list.map(sourceChip).join('') : '<span class="muted">nenhuma</span>') + '</td></tr>';
        });
        html += '</table></div>';
        el.innerHTML = html;
    }

    function renderSourcesSide() {
        var el = $('dtcm-side');
        if (!el) return;
        if (!Sources.data) {
            el.innerHTML = '<div class="sec"><h3>Resumo</h3>' + loadingHtml() + '</div>';
            return;
        }
        var data = Sources.data;
        var cards = allCards();
        var counts = { none: 0, one: 0 };
        cards.forEach(function (item) {
            var n = cardSources(item.id).filter(function (s) { return s.ok; }).length;
            if (!n) counts.none++;
            if (n === 1) counts.one++;
        });
        var unused = data.decks.filter(function (d) { return d.editable && !deckUses(d.n).length; });
        var html = '<div class="sec"><h3>Resumo</h3>' +
            '<div class="kv"><span>Cartas</span><b>' + cards.length + '</b></div>' +
            '<div class="kv"><span>Sem fonte</span><b class="' + (counts.none ? 'bad' : 'good') + '">' + counts.none + '</b></div>' +
            '<div class="kv"><span>Uma fonte só</span><b>' + counts.one + '</b></div>' +
            '<div class="kv"><span>Decks sem evento</span><b class="' + (unused.length ? 'warnc' : '') + '">' + unused.length + '</b></div>' +
            '<button class="btn small" data-act="rescan">Ler de novo</button></div>';
        html += '<div class="sec"><h3>Gachapon</h3>' + data.machines.map(function (m) {
            return '<div class="kv"><span>' + esc(m.id) + ' · ' + m.cards.length + ' cartas</span><b class="' + (m.use.length ? '' : 'warnc') + '">' +
                (m.use.length ? plural(m.use.length, 'evento', 'eventos') : 'sem evento') + '</b></div>';
        }).join('') + '<p class="hint">Chance por giro = chance da raridade (entre as raridades presentes na máquina) ÷ cartas daquela raridade.</p></div>';
        if (unused.length) {
            html += '<div class="sec"><h3>Decks sem evento</h3>' + unused.map(function (d) {
                return '<div class="kv"><a data-act="deckOpen" data-n="' + d.n + '">#' + d.n + ' ' + esc(d.name) + '</a></div>';
            }).join('') + '</div>';
        }
        el.innerHTML = html;
    }

    // Secao "Onde obter" da carta aberta (aba Cartas).
    function renderCardSources() {
        var el = $('dtcm-sources');
        if (!el || !S.card) return;
        if (S.card.origId === null) {
            el.innerHTML = '<p class="muted">Salve a carta e ponha em algum deck, gachapon, loja ou drop.</p>';
            return;
        }
        if (!Sources.data) {
            el.innerHTML = loadingHtml();
            Sources.ensure(function () { renderCardSources(); });
            return;
        }
        var list = cardSources(S.card.origId).slice().sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0); });
        var ok = list.some(function (s) { return s.ok; });
        el.innerHTML = (ok ? '' : '<div class="note err">O jogador não tem como conseguir esta carta.</div>') +
            list.map(function (s) {
                return '<div class="srcrow' + (s.ok ? '' : ' off') + '"' + (s.deck ? ' data-act="deckOpen" data-n="' + s.deck + '"' : '') + '><span class="src ' + s.kind + '"><b>' +
                    esc(SOURCE_KINDS[s.kind] || s.kind) + '</b></span><span>' + esc(s.text) + (s.sub ? '<small>' + esc(s.sub) + '</small>' : '') + '</span></div>';
            }).join('');
    }

    function openCardFromView(id) {
        if (S.dirty && !(S.card && S.card.origId === id) && !confirmDialog('Descartar as alterações não salvas da carta aberta?')) return;
        var item = Store.items()[id];
        if (!isCardItem(item)) return;
        S.view = 'cards';
        if (!(S.card && S.card.origId === id)) {
            S.card = cardFromItem(item);
            S.dirty = false;
            S.stash = { unit: {}, party: {} };
            resetTestDeck();
        }
        renderAll();
    }

    function openDeckFromView(n) {
        if (S.deckDirty && !(S.deck && S.deck.origN === n) && !confirmDialog('Descartar as alterações não salvas do deck aberto?')) return;
        var deck = parseDecks(deckEvent()).filter(function (d) { return d.n === n; })[0];
        if (!deck) return;
        if (!(S.deck && S.deck.origN === n)) {
            S.deck = deckDraft(deck);
            S.deckDirty = false;
        }
        S.view = 'decks';
        renderAll();
    }

    //-------------------------------------------------------------------------
    // Fusoes (DT_CardFusion): o resultado de cada par de cartas, gravado em
    // data/DT_CardFusion.json. Par sem receita no arquivo = sorteio fixo do
    // plugin ("automatica"), o mesmo que o jogo usa.
    //-------------------------------------------------------------------------

    var FUSION_FILE = 'DT_CardFusion';

    function fusionApi() {
        return window.DTCardFusion && window.DTCardFusion.Rules ? window.DTCardFusion : null;
    }

    var Fusion = {
        file: function () {
            return Store.file(FUSION_FILE);
        },

        read: function () {
            var file = this.file();
            if (!fs.existsSync(file)) return { recipes: {}, missing: true };
            try {
                var data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
                return { recipes: data && data.recipes ? data.recipes : {}, missing: false };
            } catch (e) {
                return { recipes: {}, missing: false, error: e.message };
            }
        },

        // Uma receita por linha, em ordem de ID (diff legivel).
        write: function (recipes) {
            var file = this.file();
            if (fs.existsSync(file)) Store.backup(FUSION_FILE);
            var keys = Object.keys(recipes).sort(function (x, y) {
                var a = x.split('+').map(Number);
                var b = y.split('+').map(Number);
                return a[0] - b[0] || a[1] - b[1];
            });
            var text = '{\n"version": 1,\n"recipes": {\n' + keys.map(function (key) {
                return JSON.stringify(key) + ': ' + Number(recipes[key]);
            }).join(',\n') + '\n}\n}\n';
            JSON.parse(text);
            var tmp = file + '.dtcm-tmp';
            fs.writeFileSync(tmp, text);
            try {
                fs.renameSync(tmp, file);
            } catch (e) {
                fs.writeFileSync(file, text);
                try { fs.unlinkSync(tmp); } catch (e2) { /* sem temporario */ }
            }
            if (STANDALONE && STANDALONE.onWrite) STANDALONE.onWrite(FUSION_FILE);
            var api = fusionApi();
            if (api) api.setData({ recipes: recipes });
        },

        cards: function () {
            return Store.items().filter(isCardItem).map(function (item) {
                var meta = noteMeta(item.note);
                return { id: item.id, rare: Math.max(0, metaNumber(meta, 'cardRare')), item: metaNumber(meta, 'cardType') === ITEM_ATTR };
            });
        }
    };

    // Todas as receitas valendo: as do rascunho (ou do disco) e as
    // automaticas. byCard = receitas em que a carta entra; produced = as que
    // dao a carta.
    var _fusionCache = { key: null, table: null };

    function fusionTable(recipes, version) {
        var api = fusionApi();
        if (!api) return null;
        var items = Store.items();
        if (version !== undefined && _fusionCache.key === version && _fusionCache.items === items) return _fusionCache.table;
        var cards = Fusion.cards();
        var byId = {};
        cards.forEach(function (c) { byId[c.id] = c; });
        var chance = api.lowerChance();
        var table = { cards: cards, byId: byId, pairs: [], byCard: {}, produced: {}, autos: 0, off: 0 };
        cards.forEach(function (c) {
            table.byCard[c.id] = [];
            table.produced[c.id] = [];
        });
        api.Rules.pairs(cards).forEach(function (pair) {
            var a = pair[0];
            var b = pair[1];
            var key = api.pairKey(a.id, b.id);
            var saved = Number(recipes[key]) || 0;
            var auto = !saved || !byId[saved];
            var r = auto ? api.Rules.roll(cards, a, b, api.seeded(key), chance, null) : saved;
            var entry = { key: key, a: a, b: b, r: r, auto: auto, lost: saved && !byId[saved] ? saved : 0, problem: api.Rules.problem(a, b, byId[r]) };
            table.pairs.push(entry);
            table.byCard[a.id].push(entry);
            if (b.id !== a.id) table.byCard[b.id].push(entry);
            if (r && table.produced[r]) table.produced[r].push(entry);
            if (auto) table.autos++;
            if (entry.problem) table.off++;
        });
        if (version !== undefined) _fusionCache = { key: version, items: items, table: table };
        return table;
    }

    function ensureFusion() {
        if (S.fusion) return;
        var disk = Fusion.read();
        S.fusion = { recipes: clone(disk.recipes), dirty: false, missing: disk.missing, error: disk.error || '', ver: (S.fusionVer = (S.fusionVer || 0) + 1) };
    }

    function currentFusionTable() {
        ensureFusion();
        return fusionTable(S.fusion.recipes, S.fusion.ver);
    }

    function fusionChanged() {
        S.fusion.dirty = true;
        S.fusion.ver = S.fusionVer = (S.fusionVer || 0) + 1;
    }

    function rarityDot(rare) {
        return '<span class="dot" style="background:' + (RARITY_COLORS[rare] || '#9fb3c8') + '"></span>';
    }

    function fusionPairText(e) {
        return cardNameById(e.a.id) + ' + ' + cardNameById(e.b.id);
    }

    function fusionMatch(card, table) {
        var query = String(S.fusionQuery || '').toLowerCase().trim();
        if (query && cardNameById(card.id).toLowerCase().indexOf(query) < 0 && String(card.id).indexOf(query) < 0) return false;
        switch (S.fusionFilter) {
        case 'off': return table.byCard[card.id].some(function (e) { return e.problem; });
        case 'never': return table.produced[card.id].length === 0;
        case 'auto': return table.byCard[card.id].some(function (e) { return e.auto; });
        default: return true;
        }
    }

    function renderFusionList() {
        var el = $('dtcm-list');
        if (!el) return;
        var table = currentFusionTable();
        if (!table) {
            el.innerHTML = '<p class="muted pad">DT_CardFusion desligado.</p>';
            return;
        }
        var html = '';
        table.cards.forEach(function (c) {
            if (!fusionMatch(c, table)) return;
            var made = table.produced[c.id].length;
            var off = table.byCard[c.id].some(function (e) { return e.problem; });
            html += '<div class="ci' + (S.fusionCard === c.id ? ' on' : '') + '" data-act="fusionLoad" data-id="' + c.id + '" title="Sai de ' + plural(made, 'receita', 'receitas') + '">' +
                rarityDot(c.rare) + '<span class="nm">' + esc(cardNameById(c.id)) + (c.item ? ' <span class="tag">item</span>' : '') + '</span>' +
                (off ? '<span class="warnmark" title="Receita fora da regra">⚠</span>' : '') +
                '<span class="cnt' + (made ? '' : ' none') + '">' + made + '</span><span class="id">#' + c.id + '</span></div>';
        });
        el.innerHTML = html || '<p class="muted pad">Nenhuma carta neste filtro.</p>';
    }

    // Opcoes do resultado: primeiro as raridades da regra, depois as outras.
    function fusionOptions(table, e) {
        var api = fusionApi();
        var allowed = api.Rules.rarities(e.a, e.b);
        var others = [0, 1, 2, 3].filter(function (r) { return allowed.indexOf(r) < 0; });
        var html = '';
        allowed.concat(others).forEach(function (rare) {
            var list = table.cards.filter(function (c) { return c.rare === rare && !!c.item === !!e.a.item; });
            if (!list.length) return;
            html += '<optgroup label="' + esc(rareName(rare) + (allowed.indexOf(rare) >= 0 ? '' : ' (fora da regra)')) + '">' +
                list.map(function (c) {
                    return '<option value="' + c.id + '"' + (c.id === e.r ? ' selected' : '') + '>' + esc(cardNameById(c.id)) + ' #' + c.id + '</option>';
                }).join('') + '</optgroup>';
        });
        return html;
    }

    var FUSION_PROBLEMS = { kind: 'resultado de outro tipo (Digimon × item)', rarity: 'raridade fora da regra', missing: 'sem resultado' };

    function renderFusionMain() {
        var el = $('dtcm-form');
        if (!el) return;
        var api = fusionApi();
        if (!api) {
            el.innerHTML = '<div class="sec"><h3>Fusões</h3><div class="note err">O DT_CardFusion não está ligado no plugins.js: ligue-o (abaixo do TMCard e do DT_CardGame) para editar as fusões.</div></div>';
            return;
        }
        var table = currentFusionTable();
        var card = table.byId[S.fusionCard];
        if (!card) {
            el.innerHTML = '<p class="muted pad">Escolha uma carta.</p>';
            return;
        }
        var made = table.produced[card.id];
        var html = '<div class="sec"><h3>' + esc(cardNameById(card.id)) + ' <span class="pill">' + esc(rareName(card.rare)) + '</span>' +
            (card.item ? '<span class="pill">carta item</span>' : '') + (S.fusion.dirty ? '<span class="pill warn">não salvo</span>' : '') + '</h3>' +
            '<div class="img-row">' + deckCardThumb(card.id, 'Carta') + '<div class="img-info">' +
            '<p class="desc"><b>Sai de ' + plural(made.length, 'receita', 'receitas') + '</b>' + (made.length ? ': ' : '.') +
            made.slice(0, 14).map(function (e) {
                return '<a data-act="fusionLoad" data-id="' + e.a.id + '">' + esc(fusionPairText(e)) + '</a>';
            }).join(', ') + (made.length > 14 ? ' e mais ' + (made.length - 14) : '') + '</p>' +
            (made.length ? '' : '<div class="note warn">Nenhuma fusão dá esta carta.</div>') +
            '<div class="row"><button class="btn small" data-act="fusionRollCard">Sortear de novo as fusões desta carta</button></div>' +
            '<p class="hint">O sorteio segue as regras e prefere os resultados que saem de menos receitas.</p></div></div></div>';

        var rows = table.byCard[card.id].slice().sort(function (x, y) {
            var ox = x.a.id === card.id ? x.b.id : x.a.id;
            var oy = y.a.id === card.id ? y.b.id : y.a.id;
            return ox - oy;
        });
        html += '<div class="sec"><h3>' + esc(cardNameById(card.id)) + ' + … <span class="pill">' + rows.length + '</span></h3>' +
            '<table class="fus"><tr><th>Com</th><th>Resultado</th><th></th></tr>';
        rows.forEach(function (e) {
            var other = e.a.id === card.id ? e.b : e.a;
            var problem = e.problem ? FUSION_PROBLEMS[e.problem] || e.problem : '';
            html += '<tr class="' + (problem ? 'off' : '') + (e.auto ? ' auto' : '') + '"><td><a data-act="fusionLoad" data-id="' + other.id + '">' + rarityDot(other.rare) +
                esc(cardNameById(other.id)) + '</a><small>#' + other.id + ' · ' + esc(rareName(other.rare)) + (other.id === card.id ? ' · a mesma carta (2 cópias)' : '') + '</small></td>' +
                '<td><select data-act-change="fusionSet" data-key="' + e.key + '">' + fusionOptions(table, e) + '</select>' +
                (problem || e.auto || e.lost ? '<small class="' + (problem ? 'warnc' : 'muted') + '">' +
                    [problem, e.lost ? 'a carta #' + e.lost + ' gravada não existe mais' : '', e.auto ? 'automática (ainda não gravada)' : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</td>' +
                '<td><button class="btn ghost small" data-act="fusionRoll" data-key="' + e.key + '" title="Sortear de novo">Sortear</button></td></tr>';
        });
        html += '</table></div>';
        el.innerHTML = html;
    }

    function renderFusionSide() {
        var el = $('dtcm-side');
        if (!el) return;
        var api = fusionApi();
        if (!api) {
            el.innerHTML = '';
            return;
        }
        var table = currentFusionTable();
        var never = table.cards.filter(function (c) { return !table.produced[c.id].length; });
        var items = table.cards.filter(function (c) { return c.item; }).length;
        var html = '<div class="sec"><h3>Resumo</h3>' +
            '<div class="kv"><span>Cartas</span><b>' + (table.cards.length - items) + ' Digimon · ' + items + ' item</b></div>' +
            '<div class="kv"><span>Receitas (pares)</span><b>' + table.pairs.length + '</b></div>' +
            '<div class="kv"><span>Automáticas (não gravadas)</span><b class="' + (table.autos ? 'warnc' : 'good') + '">' + table.autos + '</b></div>' +
            '<div class="kv"><span>Fora da regra</span><b class="' + (table.off ? 'warnc' : 'good') + '">' + table.off + '</b></div>' +
            '<div class="kv"><span>Cartas que nunca saem</span><b class="' + (never.length ? 'bad' : 'good') + '">' + never.length + '</b></div>' +
            (never.length ? '<p class="desc">' + never.map(function (c) { return '<a data-act="fusionLoad" data-id="' + c.id + '">' + esc(cardNameById(c.id)) + '</a>'; }).join(', ') + '</p>' : '') +
            (S.fusion.missing ? '<div class="note warn">data/' + FUSION_FILE + '.json não existe: todas são automáticas até salvar.</div>' : '') +
            (S.fusion.error ? '<div class="note err">data/' + FUSION_FILE + '.json ilegível (' + esc(S.fusion.error) + '): salvar regrava o arquivo.</div>' : '') +
            '</div>';
        html += '<div class="sec"><h3>Regras do sorteio</h3><p class="desc">Mesma raridade: resultado da mesma raridade. Raridades diferentes: uma das duas, ' +
            api.lowerChance() + '% de chance para a menor (parâmetro "Chance da raridade menor" do DT_CardFusion). Digimon só com Digimon, item só com item. ' +
            'O resultado evita as duas cartas usadas.</p><p class="hint">No jogo, o resultado aparece antes de fundir quando o jogador conhece a carta ou já fez a fusão. ' +
            'Fusão que passaria do limite de ' + api.limit() + ' cópias não é feita.</p></div>';
        html += '<div class="sec"><h3>Usado por</h3>' + fusionUseHtml() + '</div>';
        html += '<div class="sec actions"><h3>Gravar</h3>' +
            '<button class="btn primary" data-act="fusionSave">Salvar receitas <span class="kbd">Ctrl+S</span></button>' +
            '<div class="row"><button class="btn" data-act="fusionRollAll">Sortear todas de novo</button>' +
            '<button class="btn ghost" data-act="fusionDiscard"' + (S.fusion.dirty ? '' : ' disabled') + '>Descartar alterações</button></div>' +
            '<p class="hint">Grava data/' + FUSION_FILE + '.json com todas as receitas, as automáticas também (assim elas não mudam quando entrar carta nova).</p></div>';
        el.innerHTML = html;
    }

    function fusionUseHtml() {
        if (!Sources.data) return loadingHtml();
        var uses = Sources.data.fusionUse || [];
        if (!pluginOn('DT_CardFusion')) return '<div class="note err">DT_CardFusion desligado no plugins.js.</div>';
        if (!uses.length) return '<div class="note warn">Nenhum evento abre a fusão. No evento do NPC: comando de plugin <code>DTCardFusion Open</code>.</div>';
        return '<div class="uses">' + uses.map(function (w) {
            return '<div class="use"><span>' + esc(whereText(w)) + '</span></div>';
        }).join('') + '</div>';
    }

    function renderFusion() {
        if (!S.fusionCard || !Store.items()[S.fusionCard] || !isCardItem(Store.items()[S.fusionCard])) {
            var first = Fusion.cards()[0];
            S.fusionCard = first ? first.id : 0;
        }
        renderFusionList();
        renderFusionMain();
        renderFusionSide();
    }

    function loadFusionCard(id) {
        S.fusionCard = id;
        renderFusion();
        var form = $('dtcm-form');
        if (form) form.scrollTop = 0;
    }

    // Quantas receitas dao cada carta, sem as do conjunto "skip".
    function fusionUsage(table, skip) {
        var usage = {};
        table.pairs.forEach(function (e) {
            if (!skip[e.key] && e.r) usage[e.r] = (usage[e.r] || 0) + 1;
        });
        return usage;
    }

    function rerollFusions(entries) {
        var api = fusionApi();
        var table = currentFusionTable();
        var skip = {};
        entries.forEach(function (e) { skip[e.key] = true; });
        var usage = fusionUsage(table, skip);
        entries.forEach(function (e) {
            var id = api.Rules.roll(table.cards, e.a, e.b, Math.random, api.lowerChance(), usage);
            if (id) S.fusion.recipes[e.key] = id;
        });
        fusionChanged();
        renderFusion();
    }

    function rerollAllFusions() {
        if (!confirmDialog('Sortear de novo TODAS as receitas? As escolhidas à mão também mudam.')) return;
        var api = fusionApi();
        ensureFusion();
        S.fusion.recipes = api.Rules.generate(Fusion.cards(), { rand: Math.random, lowerChance: api.lowerChance() });
        fusionChanged();
        renderFusion();
        toast('Receitas sorteadas. Confira e salve.');
    }

    function setFusionRecipe(key, value) {
        ensureFusion();
        S.fusion.recipes[key] = value;
        fusionChanged();
        renderFusion();
    }

    function saveFusion() {
        var table = currentFusionTable();
        if (!table) return;
        var recipes = {};
        table.pairs.forEach(function (e) {
            if (e.r) recipes[e.key] = e.r;
        });
        try {
            Fusion.write(recipes);
        } catch (e) {
            console.error(e);
            toast('Erro ao gravar: ' + e.message, 'err');
            return;
        }
        S.fusion = null;
        ensureFusion();
        Sources.invalidate();
        renderAll();
        Sources.ensure(function () { if (S.view === 'fusion') renderAll(); });
        toast('Salvo: ' + Object.keys(recipes).length + ' receitas em data/' + FUSION_FILE + '.json.');
    }

    function discardFusion() {
        if (!S.fusion || !S.fusion.dirty || !confirmDialog('Descartar as alterações das fusões?')) return;
        S.fusion = null;
        renderAll();
    }

    // Fonte "Fusao" do Onde obter (receitas gravadas no disco).
    function fusionSources(add, acc) {
        if (!fusionApi()) return;
        var table = fusionTable(Fusion.read().recipes);
        var why = !pluginOn('DT_CardFusion') ? 'DT_CardFusion desligado no plugins.js' : !acc.fusionUse.length ? 'nenhum evento abre a fusão (DTCardFusion Open)' : '';
        Object.keys(table.produced).forEach(function (id) {
            var list = table.produced[id];
            if (!list.length) return;
            add(id, {
                kind: 'fusion', ok: !why,
                text: 'Fusão · ' + plural(list.length, 'receita', 'receitas'),
                sub: why || list.slice(0, 3).map(fusionPairText).join(' · ') + (list.length > 3 ? ' · +' + (list.length - 3) : '')
            });
        });
    }

    //=========================================================================
    // Modais
    //=========================================================================

    function openModal(kind, html) {
        var el = $('dtcm-modal');
        if (!el) return;
        S.modal = kind;
        el.innerHTML = '<div class="mbox' + (kind === 'icon' ? ' narrow' : kind === 'deckPick' ? ' wide' : '') + '">' + html + '</div>';
        el.className = 'modal';
    }

    function closeModal() {
        var el = $('dtcm-modal');
        if (el) {
            el.className = 'modal hidden';
            el.innerHTML = '';
        }
        S.modal = null;
    }

    function openGallery() {
        S.galleryAll = false;
        S.galleryFilter = '';
        openModal('gallery', '<div class="mhead"><b>Imagem da carta</b><input id="dtcm-gfilter" data-act-input="gfilter" placeholder="Filtrar…">' +
            '<label class="inline"><input type="checkbox" data-act-change="gall"> todas as imagens</label>' +
            '<button class="btn ghost small" data-act="closeModal">×</button></div><div class="mbody"><div id="dtcm-gallery" class="gallery"></div></div>');
        renderGallery();
    }

    function renderGallery() {
        var el = $('dtcm-gallery');
        if (!el) return;
        var query = String(S.galleryFilter || '').toLowerCase();
        var names = Store.pictureList().filter(function (name) {
            if (!S.galleryAll && !/^card_/i.test(name)) return false;
            return !query || name.toLowerCase().indexOf(query) >= 0;
        });
        el.innerHTML = names.map(function (name) {
            var used = S.imageUse[name] || [];
            return '<div class="g' + (name === S.card.image ? ' on' : '') + '" data-act="pickImage" data-name="' + esc(name) + '">' +
                '<img src="' + picUrl(name) + '"><span>' + esc(name) + '</span>' +
                (used.length ? '<small>' + esc(used.map(function (u) { return u.name; }).join(', ')) + '</small>' : '') + '</div>';
        }).join('') || '<p class="muted">Nenhuma imagem.</p>';
    }

    function openIconPicker(target) {
        S.iconTarget = target;
        var current = iconTargetValue();
        var sheet = ImageManager.loadSystem('IconSet');
        var w = Window_Base._iconWidth || 32;
        var h = Window_Base._iconHeight || 32;
        var height = sheet.isReady() ? sheet.height : 10000;
        openModal('icon', '<div class="mhead"><b>Ícone</b><input type="number" id="dtcm-iconnum" min="0" value="' + current + '">' +
            '<button class="btn small" data-act="iconApply">Usar este número</button><button class="btn ghost small" data-act="iconNone">Sem ícone</button>' +
            '<button class="btn ghost small" data-act="closeModal">×</button></div>' +
            '<div class="mbody"><div class="iconscroll" id="dtcm-iconscroll"><div class="iconsheet" data-act="iconClick" style="width:' + (16 * w) +
            'px;height:' + height + 'px"><div class="iconsel" style="width:' + w + 'px;height:' + h + 'px;left:' + (current % 16 * w) + 'px;top:' +
            (Math.floor(current / 16) * h) + 'px"></div></div></div></div>');
        var scroll = $('dtcm-iconscroll');
        if (scroll) scroll.scrollTop = Math.max(0, Math.floor(current / 16) * h - 150);
    }

    function iconTargetValue() {
        return S.iconTarget === 'card' ? S.card.iconIndex : S.card[S.iconTarget].iconIndex;
    }

    function setIcon(index) {
        index = Math.max(0, toInt(index) || 0);
        if (S.iconTarget === 'card') {
            S.card.iconIndex = index;
        } else {
            var slot = S.card[S.iconTarget];
            slot.iconIndex = index;
            slotChanged(S.iconTarget);
        }
        markDirty();
        closeModal();
        renderForm();
    }

    function openSkillPicker(key) {
        S.pickTarget = key;
        S.skillFilter = '';
        openModal('skill', '<div class="mhead"><b>Habilidade existente</b><input id="dtcm-sfilter" data-act-input="sfilter" placeholder="Buscar por nome, ID ou efeito…">' +
            '<button class="btn ghost small" data-act="closeModal">×</button></div><div class="mbody"><div id="dtcm-slist" class="slist"></div></div>');
        renderSkillList();
        var input = $('dtcm-sfilter');
        if (input) input.focus();
    }

    function renderSkillList() {
        var el = $('dtcm-slist');
        if (!el) return;
        var query = String(S.skillFilter || '').toLowerCase();
        var html = '';
        cardSkillList().forEach(function (skill) {
            var slot = slotFromSkill(skill.id);
            var summary = hasValidEffect(slot) ? describeSkill(slot).replace(/\n/g, ' ') : '';
            var text = (skill.id + ' ' + skill.name + ' ' + summary + ' ' + skill.description).toLowerCase();
            if (query && text.indexOf(query) < 0) return;
            var uses = (S.cardUse[skill.id] || []).map(function (u) { return u.name; });
            html += '<div class="srow" data-act="pickSkillId" data-id="' + skill.id + '">' + iconHtml(skill.iconIndex, 24) +
                '<b>#' + skill.id + ' ' + esc(String(skill.name).trim()) + (slot.issues.length ? ' <span class="warnmark" title="' +
                esc(slot.issues.join('\n')) + '">⚠</span>' : '') + '</b>' +
                '<span class="sdesc">' + esc(summary || plainText(skill.description)) + '</span>' +
                '<span class="suse">' + esc(uses.length ? uses.join(', ') : '—') + (S.srpgUse[skill.id] ? ' · SRPG' : '') + '</span></div>';
        });
        el.innerHTML = html || '<p class="muted">Nada encontrado.</p>';
    }

    // Qualquer skill do banco pode receber a habilidade de carta.
    function openHostPicker(key) {
        S.pickTarget = key;
        S.hostFilter = '';
        openModal('host', '<div class="mhead"><b>Gravar a habilidade em qual skill?</b><input id="dtcm-hfilter" data-act-input="hfilter" placeholder="Buscar por nome, ID, inimigo…">' +
            '<button class="btn ghost small" data-act="closeModal">×</button></div>' +
            '<div class="mbody"><p class="hint lead">As tags da carta vão para o fim da nota da skill escolhida; o resto da nota não muda. A descrição da skill é trocada pela da carta.</p>' +
            '<div id="dtcm-hlist" class="slist"></div></div>');
        renderHostList();
        var input = $('dtcm-hfilter');
        if (input) input.focus();
    }

    // Descricao sem codigos de texto (\c[n], \i[n], <br>) para as listas.
    function plainText(text) {
        return String(text || '').replace(/<br\s*\/?>/gi, ' ').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '')
            .replace(/\\[{}.|!><^]/g, '').replace(/\s+/g, ' ').trim();
    }

    function hostRow(skill, current) {
        var enemies = S.enemyUse[skill.id] || [];
        var cards = (S.cardUse[skill.id] || []).map(function (u) { return u.name; });
        var uses = [];
        if (enemies.length) uses.push(enemies.slice(0, 3).join(', ') + (enemies.length > 3 ? '…' : ''));
        if (cards.length) uses.push('carta: ' + cards.join(', '));
        var isCard = /<cardEffect\s*:/i.test(skill.note || '');
        return '<div class="srow' + (skill.id === current ? ' on' : '') + '" data-act="pickHostId" data-id="' + skill.id + '">' + iconHtml(skill.iconIndex, 24) +
            '<b>#' + skill.id + ' ' + esc(String(skill.name).trim()) + (isCard ? ' <span class="pill">carta</span>' : '') + '</b>' +
            '<span class="sdesc">' + esc(plainText(skill.description) || '—') + '</span>' +
            '<span class="suse">' + esc(uses.join(' · ') || '—') + '</span></div>';
    }

    function renderHostList() {
        var el = $('dtcm-hlist');
        if (!el) return;
        var slot = S.card[S.pickTarget];
        var current = slot ? slot.hostId : 0;
        var query = String(S.hostFilter || '').toLowerCase();
        var skills = Store.skills();
        var suggested = suggestedHostIds().filter(function (id) {
            return skills[id] && !isEmptySkill(skills[id]) && id !== EMPTY_SKILL;
        });
        var html = '';
        if (!query && suggested.length) {
            html += '<div class="subhead">Skills do inimigo ' + esc(S.card.name) + '</div>';
            suggested.forEach(function (id) { html += hostRow(skills[id], current); });
            html += '<div class="subhead">Todas as skills</div>';
        }
        var count = 0;
        skills.forEach(function (skill) {
            if (!skill || skill.id === EMPTY_SKILL || isEmptySkill(skill)) return;
            if (query) {
                var text = (skill.id + ' ' + skill.name + ' ' + skill.description + ' ' + (S.enemyUse[skill.id] || []).join(' ')).toLowerCase();
                if (text.indexOf(query) < 0) return;
            }
            count++;
            html += hostRow(skill, current);
        });
        el.innerHTML = count || suggested.length ? html : '<p class="muted">Nada encontrado.</p>';
    }

    function pickHost(id) {
        var key = S.pickTarget;
        var slot = key && S.card[key];
        var host = Store.skills()[id];
        if (!slot || !host) return;
        slot.hostId = id;
        // Nome, icone e animacao da carta vem da skill (o card mostra a skill).
        slot.name = String(host.name || '').trim();
        slot.iconIndex = host.iconIndex || 0;
        slot.animationId = host.animationId || 0;
        slotChanged(key);
        markDirty();
        closeModal();
        renderForm();
    }

    function setHostMode(key, useHost) {
        if (useHost) {
            openHostPicker(key);
            return;
        }
        var slot = S.card[key];
        if (!slot.hostId) return;
        slot.hostId = 0;
        slotChanged(key);
        markDirty();
        renderForm();
    }

    //=========================================================================
    // Edicao
    //=========================================================================

    function fieldValue(el) {
        var type = el.getAttribute('data-t');
        if (type === 'int') return toInt(el.value);
        if (type === 'bool') return !!el.checked;
        return el.value;
    }

    function setField(el) {
        var fieldPath = el.getAttribute('data-f');
        var value = fieldValue(el);
        var parts = fieldPath.split('.');
        var root = parts[0];
        var target = root === 'card' ? S.card : S.card[root];
        for (var i = 1; i < parts.length - 1; i++) target = target[parts[i]];
        var prop = parts[parts.length - 1];
        var before = target[prop];
        target[prop] = value;
        markDirty();
        if (root === 'card') {
            if (prop === 'attr') attrChanged(before, value);
            if (prop === 'id' && S.card.origId === null && S.card.image === 'card_' + before) S.card.image = 'card_' + value;
            if (prop === 'name' || prop === 'id') updateNewRow();
            if (prop === 'name') detectLevel(S.card);
            if (prop === 'level') {
                // "" = automatico pelo inimigo; senao, escolhido a mao.
                S.card.levelFrom = value ? 'manual' : '';
                detectLevel(S.card);
            }
            return;
        }
        var slot = S.card[root];
        if (prop === 'code') {
            var entry = parts[1] === 'rules' ? RULE_BY_CODE[value] : EFFECT_BY_CODE[value];
            target.param = entry && entry.p ? specDefault(entry.p) : null;
            if (parts[1] === 'effects' && REDIRECTABLE.indexOf(value) < 0) target.pos = 1;
        } else if (prop === 'description') {
            slot.autoDesc = false;
            var box = doc().querySelector('input[data-f="' + root + '.autoDesc"]');
            if (box) box.checked = false;
        }
        slotChanged(root);
    }

    function attrChanged(before, value) {
        ['unit', 'party'].forEach(function (key) {
            var slot = S.card[key];
            if (slot.mode === 'new' && slot.iconIndex === elementIcon(before)) slot.iconIndex = elementIcon(value);
        });
        if (value === ITEM_ATTR && before !== ITEM_ATTR) S.card.element = before;
    }

    function slotChanged(key) {
        var slot = S.card[key];
        slot.edited = true;
        if (slot.autoDesc) {
            slot.description = describeSkill(slot);
            var area = $('dtcm-desc-' + key);
            if (area && doc().activeElement !== area) area.value = slot.description;
        }
    }

    function setSlotMode(key, mode) {
        var current = S.card[key];
        if (current.mode === mode && mode !== 'existing') return;
        S.stash[key][current.mode] = current;
        if (mode === 'existing') {
            openSkillPicker(key);
            return;
        }
        S.card[key] = S.stash[key][mode] || newSlot(mode, S.card.attr);
        markDirty();
        renderForm();
    }

    function pickSkill(id) {
        var key = S.pickTarget;
        if (!key) return;
        S.card[key] = slotFromSkill(id);
        markDirty();
        closeModal();
        renderForm();
    }

    function loadCard(id) {
        if (S.dirty && !confirmDialog('Descartar as alterações não salvas desta carta?')) return;
        var item = Store.items()[id];
        if (!isCardItem(item)) return;
        S.card = cardFromItem(item);
        afterLoad();
    }

    function startNewCard() {
        if (S.dirty && !confirmDialog('Descartar as alterações não salvas desta carta?')) return;
        S.card = newCard();
        afterLoad();
        var name = doc().querySelector('input[data-f="card.name"]');
        if (name) name.focus();
    }

    function duplicateCard() {
        var copy = clone(S.card);
        copy.id = nextFreeCardId();
        copy.origId = null;
        copy.name = (S.card.name || 'Carta') + ' (cópia)';
        copy.image = S.card.image;
        S.card = copy;
        S.dirty = true;
        S.stash = { unit: {}, party: {} };
        renderAll();
        toast('Cópia criada no ID #' + copy.id + ' (ainda não salva).');
    }

    function afterLoad() {
        S.dirty = false;
        S.stash = { unit: {}, party: {} };
        resetTestDeck();
        renderAll();
    }

    function resetTestDeck() {
        var c = S.card;
        if (c.origId === null) {
            S.testDeck = { cards: [0, 0, 0], item: 0 };
        } else if (c.attr === ITEM_ATTR) {
            var others = Store.items().filter(function (item) {
                return isCardItem(item) && metaNumber(noteMeta(item.note), 'cardType') !== ITEM_ATTR;
            }).slice(0, 3).map(function (item) { return item.id; });
            S.testDeck = { cards: [others[0] || 0, others[1] || 0, others[2] || 0], item: c.origId };
        } else {
            S.testDeck = { cards: [c.origId, c.origId, c.origId], item: 0 };
        }
    }

    //=========================================================================
    // Gravar
    //=========================================================================

    // Ctrl+S / botao: grava o que esta aberto na tela atual.
    function save() {
        if (S.view === 'decks') {
            saveDeck();
        } else if (S.view === 'cards') {
            saveCard();
        } else if (S.view === 'fusion') {
            saveFusion();
        }
    }

    function isDirty() {
        return !!(S.dirty || S.deckDirty || (S.fusion && S.fusion.dirty));
    }

    //-------------------------------------------------------------------------
    // Fora do jogo, o resto do Criador do Banco de Dados grava no mesmo data/.
    // refresh() rele o que mudou no disco desde a ultima leitura: so as
    // entradas mudadas vao para o $data (as outras podem ter notas que
    // plugins acrescentaram na memoria) e a tela e redesenhada sem perder a
    // carta ou o deck que estao sendo editados aqui.
    //-------------------------------------------------------------------------

    var LIVE_FILES = { Items: '$dataItems', Skills: '$dataSkills', Enemies: '$dataEnemies' };
    var _diskSeen = {};

    function rememberDisk() {
        Object.keys(LIVE_FILES).forEach(function (name) {
            try {
                _diskSeen[name] = Store.read(name);
            } catch (e) {
                console.warn('DT_CardMaker: ' + name + '.json', e);
            }
        });
    }

    function refresh() {
        var changed = false;
        Object.keys(LIVE_FILES).forEach(function (name) {
            var before = _diskSeen[name];
            var now;
            try {
                now = Store.read(name);
            } catch (e) {
                console.warn('DT_CardMaker: ' + name + '.json', e);
                return;
            }
            _diskSeen[name] = now;
            var live = window[LIVE_FILES[name]];
            if (!before || before === now || !live) return;
            now.forEach(function (obj, id) {
                if (!obj || JSON.stringify(obj) === JSON.stringify(before[id])) return;
                syncLive(live, obj);
                changed = true;
            });
        });
        if (changed) {
            if (window.DTCardGame && window.DTCardGame.clearCache) window.DTCardGame.clearCache();
            Sources.invalidate();
        }
        if (!isOpen()) return;
        var journal = Journal.check();
        if (!changed && JSON.stringify(journal) === JSON.stringify(S.journal)) return;
        S.journal = journal;
        if (changed) computeUsage();
        if (changed && !S.dirty && S.card && S.card.origId !== null) {
            var item = Store.items()[S.card.origId];
            if (isCardItem(item)) {
                var autoDesc = { unit: S.card.unit.autoDesc, party: S.card.party.autoDesc };
                S.card = cardFromItem(item);
                S.card.unit.autoDesc = autoDesc.unit;
                S.card.party.autoDesc = autoDesc.party;
            }
        }
        renderAll();
        if (S.view !== 'cards') Sources.ensure(function () { renderAll(); });
    }

    // Abre a carta do item (botao "Abrir no Criador de Cartas" do item).
    function openCard(id) {
        if (S.view !== 'cards') setView('cards');
        if (S.card && S.card.origId === id) return;
        loadCard(id);
    }

    function saveCard() {
        if (!S.card) return;
        var problems = validateCard(S.card).filter(function (x) { return x.level === 'err'; });
        if (problems.length) {
            toast('Não salvou: ' + problems[0].text, 'err');
            return;
        }
        var card = S.card;
        var items = Store.items();
        var skills = Store.skills();
        var target = items[card.id];
        var isNew = card.origId === null;
        if (!target || (isNew && !isEmptyItem(target))) {
            toast('O item #' + card.id + ' não está vazio no disco. Escolha outro ID.', 'err');
            return;
        }
        var ids = pendingSkillIds();
        var writtenSkills = [];
        var slotIds = {};
        ['unit', 'party'].forEach(function (key) {
            var slot = card[key];
            if (slot.mode === 'none') {
                slotIds[key] = EMPTY_SKILL;
                return;
            }
            if (slot.mode === 'new' && slot.hostId) {
                // Skill existente: tags no fim da nota (o resto fica), descricao trocada.
                var host = skills[slot.hostId];
                host.name = String(slot.name).trim();
                host.description = slot.description;
                host.iconIndex = slot.iconIndex;
                host.animationId = slot.animationId;
                host.note = mergeSkillNote(host.note, skillTags(slot));
                writtenSkills.push(host);
                slotIds[key] = host.id;
                return;
            }
            if (slot.mode === 'new') {
                var obj = skills[ids[key]];
                obj.name = String(slot.name).trim();
                obj.description = slot.description;
                obj.iconIndex = slot.iconIndex;
                obj.animationId = slot.animationId;
                obj.occasion = 3;
                obj.note = skillTags(slot);
                writtenSkills.push(obj);
                slotIds[key] = obj.id;
                return;
            }
            slotIds[key] = slot.id;
            if (slot.edited) {
                var skill = skills[slot.id];
                skill.name = String(slot.name).trim();
                skill.description = slot.description;
                skill.iconIndex = slot.iconIndex;
                skill.animationId = slot.animationId;
                skill.note = mergeSkillNote(skill.note, skillTags(slot));
                writtenSkills.push(skill);
            }
        });
        // A mesma habilidade nos dois slots: grava uma vez so.
        writtenSkills = writtenSkills.filter(function (skill, i) { return writtenSkills.indexOf(skill) === i; });

        target.name = String(card.name).trim();
        target.description = card.description;
        target.iconIndex = card.iconIndex;
        target.itypeId = card.itypeId;
        target.price = Math.max(0, card.price || 0);
        if (isNew) {
            target.consumable = false;
            target.occasion = 3;
            target.scope = 0;
        }
        target.note = cardNote(card, slotIds.unit, slotIds.party);

        try {
            if (writtenSkills.length) Store.write('Skills', skills);
            Store.write('Items', items);
            Journal.record(target, writtenSkills);
        } catch (e) {
            console.error(e);
            Store._cache = {};
            toast('Erro ao gravar: ' + e.message, 'err');
            return;
        }
        syncLive($dataItems, target);
        writtenSkills.forEach(function (skill) { syncLive($dataSkills, skill); });
        if (window.DTCardGame && window.DTCardGame.clearCache) window.DTCardGame.clearCache();

        S.card = cardFromItem(target);
        S.card.unit.autoDesc = card.unit.autoDesc;
        S.card.party.autoDesc = card.party.autoDesc;
        S.dirty = false;
        S.stash = { unit: {}, party: {} };
        computeUsage();
        Sources.invalidate();
        S.journal = Journal.check();
        if (isNew) resetTestDeck();
        renderAll();
        toast('Salvo: item #' + target.id + ' ' + target.name +
            (writtenSkills.length ? ' + habilidade ' + writtenSkills.map(function (s) { return '#' + s.id; }).join(', ') : '') + '.');
    }

    function discardChanges() {
        if (!S.dirty) return;
        if (!confirmDialog('Descartar as alterações desta carta?')) return;
        S.dirty = false;
        if (S.card.origId === null) {
            S.card = newCard();
        } else {
            S.card = cardFromItem(Store.items()[S.card.origId]);
        }
        afterLoad();
    }

    //=========================================================================
    // Imagens
    //=========================================================================

    // Tira a imagem do cache do jogo (trocada no disco com o mesmo nome).
    function forgetPicture(name) {
        var cache = ImageManager._imageCache;
        if (!cache || !cache._items) return;
        var prefix = 'img/pictures/' + encodeURIComponent(name) + '.png';
        Object.keys(cache._items).forEach(function (key) {
            if (key.indexOf(prefix) === 0) delete cache._items[key];
        });
    }

    function importPicture(file) {
        if (!file || !file.path) return;
        var name = 'card_' + S.card.id;
        var dest = Store.picture(name);
        if (fs.existsSync(dest) && path.resolve(file.path) !== path.resolve(dest) &&
            !confirmDialog('img/pictures/' + name + '.png já existe. Substituir?')) return;
        try {
            if (path.resolve(file.path) !== path.resolve(dest)) copyFile(file.path, dest);
        } catch (e) {
            toast('Não copiou a imagem: ' + e.message, 'err');
            return;
        }
        forgetPicture(name);
        S.picVersion[name] = Date.now();
        S.card.image = name;
        markDirty();
        renderForm();
        toast('Imagem copiada para img/pictures/' + name + '.png.');
    }

    function showPictureFolder() {
        try {
            var target = Store.pictureExists(S.card.image) ? Store.picture(S.card.image) : Store.picturesDir;
            require('nw.gui').Shell.showItemInFolder(target);
        } catch (e) {
            toast('Não abriu a pasta: ' + e.message, 'err');
        }
    }

    //=========================================================================
    // Testes no jogo
    //=========================================================================

    function focusGame() {
        try {
            require('nw.gui').Window.get().focus();
        } catch (e) {
            // sem foco
        }
    }

    function gameReady(needMap) {
        if (!window.$gameParty || !window.$gameMap || !$gameParty.members) {
            toast('Carregue um jogo antes de testar.', 'err');
            return false;
        }
        if (S.dirty || S.card.origId === null) {
            toast('Salve a carta antes de testar.', 'err');
            return false;
        }
        if (!needMap) return true;
        if (!(SceneManager._scene instanceof Scene_Map) || SceneManager.isSceneChanging()) {
            toast('Deixe o jogo no mapa para testar.', 'err');
            return false;
        }
        if ($gameMap.isEventRunning()) {
            toast('Espere o evento do mapa terminar.', 'err');
            return false;
        }
        if ($gameSystem.isSRPGMode && $gameSystem.isSRPGMode()) {
            toast('Saia da batalha SRPG antes de testar.', 'err');
            return false;
        }
        return true;
    }

    function gainCopy() {
        if (!gameReady(false)) return;
        $gameParty.gainItem($dataItems[S.card.origId], 1);
        SoundManager.playUseItem();
        renderOwned();
        toast('+1 ' + S.card.name + ' no inventário.');
    }

    function openDeckEdit() {
        if (!gameReady(true)) return;
        new Game_Interpreter().pluginCommand('startDeckEdit', []);
        focusGame();
    }

    function startTestDuel() {
        if (!gameReady(true)) return;
        if (!$gameParty.isDeckReady()) {
            toast('O jogador não tem deck pronto. Monte um no Editor de deck.', 'err');
            return;
        }
        var cards = S.testDeck.cards.filter(function (id) { return id > 0; });
        if (!cards.length) {
            toast('Escolha as cartas do oponente.', 'err');
            return;
        }
        new Game_Interpreter().pluginCommand('startDeckSelect', ['Teste', String(S.testDeck.item || 0), cards.join(',')]);
        focusGame();
    }

    //=========================================================================
    // Eventos da pagina
    //=========================================================================

    function onClick(event) {
        var modal = $('dtcm-modal');
        if (event.target === modal) {
            closeModal();
            return;
        }
        var el = event.target.closest ? event.target.closest('[data-act]') : null;
        if (!el || el.disabled) return;
        var act = el.getAttribute('data-act');
        var key = el.getAttribute('data-slot');
        try {
            switch (act) {
            case 'view': setView(el.getAttribute('data-view')); break;
            case 'deckLoad': loadDeck(Number(el.getAttribute('data-n'))); break;
            case 'deckNew': startNewDeck(null); break;
            case 'deckDup': startNewDeck(S.deck); break;
            case 'deckSave': saveDeck(); break;
            case 'deckDiscard': discardDeck(); break;
            case 'deckDuel': duelDeck(); break;
            case 'deckPick': openDeckPicker(deckKey(el)); break;
            case 'deckPickId': setDeckCard(S.pick.k, Number(el.getAttribute('data-id'))); break;
            case 'deckClear': setDeckCard(deckKey(el), 0); break;
            case 'deckMove': moveDeckCard(deckKey(el), Number(el.getAttribute('data-dir'))); break;
            case 'foeAttr':
                S.foe.attr = Number(el.getAttribute('data-a'));
                deckChanged(true);
                break;
            case 'deckOpen': openDeckFromView(Number(el.getAttribute('data-n'))); break;
            case 'openCard': openCardFromView(Number(el.getAttribute('data-id'))); break;
            case 'fusionLoad': loadFusionCard(Number(el.getAttribute('data-id'))); break;
            case 'fusionRoll':
                rerollFusions(currentFusionTable().pairs.filter(function (e) { return e.key === el.getAttribute('data-key'); }));
                break;
            case 'fusionRollCard': rerollFusions(currentFusionTable().byCard[S.fusionCard] || []); break;
            case 'fusionRollAll': rerollAllFusions(); break;
            case 'fusionSave': saveFusion(); break;
            case 'fusionDiscard': discardFusion(); break;
            case 'rescan':
                Sources.invalidate();
                renderAll();
                Sources.ensure(function () { renderAll(); });
                break;
            case 'back': returnToMaker(); break;
            case 'new': startNewCard(); break;
            case 'load': loadCard(Number(el.getAttribute('data-id'))); break;
            case 'save': save(); break;
            case 'duplicate': duplicateCard(); break;
            case 'discard': discardChanges(); break;
            case 'style':
                S.style = el.getAttribute('data-style');
                renderSide();
                break;
            case 'slotMode': setSlotMode(key, el.getAttribute('data-mode')); break;
            case 'pickSkill': openSkillPicker(key); break;
            case 'pickSkillId': pickSkill(Number(el.getAttribute('data-id'))); break;
            case 'hostMode': setHostMode(key, el.getAttribute('data-host') === '1'); break;
            case 'pickHost': openHostPicker(key); break;
            case 'pickHostId': pickHost(Number(el.getAttribute('data-id'))); break;
            case 'balanceApply': applyBalance(); break;
            case 'effectAdd':
                S.card[key].effects.push({ code: 0, param: null, pos: 1 });
                slotChanged(key);
                markDirty();
                renderForm();
                break;
            case 'effectDel':
                S.card[key].effects.splice(Number(el.getAttribute('data-i')), 1);
                slotChanged(key);
                markDirty();
                renderForm();
                break;
            case 'revertSkill':
                S.card[key] = slotFromSkill(S.card[key].id);
                renderForm();
                break;
            case 'ruleAdd':
                S.card[key].rules.push({ code: 47, param: 4 });
                slotChanged(key);
                markDirty();
                renderForm();
                break;
            case 'ruleDel':
                S.card[key].rules.splice(Number(el.getAttribute('data-i')), 1);
                slotChanged(key);
                markDirty();
                renderForm();
                break;
            case 'icon': openIconPicker(el.getAttribute('data-target')); break;
            case 'iconClick': {
                var rect = el.getBoundingClientRect();
                var w = Window_Base._iconWidth || 32;
                var h = Window_Base._iconHeight || 32;
                var col = Math.floor((event.clientX - rect.left) / w);
                var row = Math.floor((event.clientY - rect.top) / h);
                if (col >= 0 && col < 16 && row >= 0) setIcon(row * 16 + col);
                break;
            }
            case 'iconApply': setIcon(($('dtcm-iconnum') || {}).value); break;
            case 'iconNone': setIcon(0); break;
            case 'gallery': openGallery(); break;
            case 'pickImage':
                S.card.image = el.getAttribute('data-name');
                markDirty();
                closeModal();
                renderForm();
                break;
            case 'import': {
                var input = $('dtcm-file');
                if (input) {
                    input.value = '';
                    input.click();
                }
                break;
            }
            case 'showFolder': showPictureFolder(); break;
            case 'closeModal': closeModal(); break;
            case 'gain': gainCopy(); break;
            case 'deckEdit': openDeckEdit(); break;
            case 'duel': startTestDuel(); break;
            case 'journalRestore': restoreJournal(); break;
            case 'journalForget':
                if (confirmDialog('Esquecer o registro dessas entradas? (não mexe no data/)')) {
                    Journal.forget(S.journal);
                    S.journal = Journal.check();
                    renderBanner();
                }
                break;
            }
        } catch (e) {
            console.error(e);
            toast('Erro: ' + e.message, 'err');
        }
    }

    function deckChanged(full) {
        if (full) renderDeckForm();
        renderDeckSide();
        renderDeckList();
        renderNav();
    }

    function onInput(event) {
        var el = event.target;
        if (el.hasAttribute('data-d')) {
            if (el.tagName === 'SELECT') return;
            setDeckField(el);
            deckChanged(false);
            return;
        }
        if (el.hasAttribute('data-f')) {
            if (el.tagName === 'SELECT' || el.type === 'checkbox') return;
            setField(el);
            scheduleRefresh();
            return;
        }
        var act = el.getAttribute('data-act-input');
        if (act === 'search') {
            S.filter = el.value;
            renderList();
        } else if (act === 'gfilter') {
            S.galleryFilter = el.value;
            renderGallery();
        } else if (act === 'sfilter') {
            S.skillFilter = el.value;
            renderSkillList();
        } else if (act === 'hfilter') {
            S.hostFilter = el.value;
            renderHostList();
        } else if (act === 'dsearch') {
            S.deckFilter = el.value;
            renderDeckList();
        } else if (act === 'pickQ') {
            S.pick.q = el.value;
            renderDeckPicker();
        } else if (act === 'ssearch') {
            S.srcQuery = el.value;
            renderSourceList();
            renderSourcesMain();
        } else if (act === 'fsearch') {
            S.fusionQuery = el.value;
            renderFusionList();
        }
    }

    function onChange(event) {
        var el = event.target;
        if (el.id === 'dtcm-file') {
            importPicture(el.files && el.files[0]);
            return;
        }
        if (el.hasAttribute('data-d')) {
            if (el.tagName === 'SELECT') setDeckField(el);
            deckChanged(true);
            return;
        }
        if (el.hasAttribute('data-f')) {
            if (el.tagName !== 'SELECT' && el.type !== 'checkbox') {
                if (el.hasAttribute('data-re')) renderForm();
                return;
            }
            setField(el);
            var fieldPath = el.getAttribute('data-f');
            if (el.hasAttribute('data-re') || /\.autoDesc$/.test(fieldPath)) {
                renderForm();
                if (fieldPath === 'card.attr') renderList();
            } else {
                scheduleRefresh();
            }
            return;
        }
        var act = el.getAttribute('data-act-change');
        if (act === 'gall') {
            S.galleryAll = !!el.checked;
            renderGallery();
        } else if (act === 'testDeck') {
            var index = el.getAttribute('data-i');
            var value = toInt(el.value) || 0;
            if (index === 'item') S.testDeck.item = value;
            else S.testDeck.cards[Number(index)] = value;
        } else if (act === 'sfilter') {
            S.srcFilter = el.value;
            renderSourceList();
            renderSourcesMain();
        } else if (act === 'foe') {
            setFoe(el.value);
        } else if (act === 'pickAttr') {
            S.pick.attr = toInt(el.value);
            renderDeckPicker();
        } else if (act === 'pickLevel' || act === 'pickKind' || act === 'pickSort') {
            S.pick[act.slice(4).toLowerCase()] = el.value;
            renderDeckPicker();
        } else if (act === 'fusionSet') {
            setFusionRecipe(el.getAttribute('data-key'), toInt(el.value) || 0);
        } else if (act === 'ffilter') {
            S.fusionFilter = el.value;
            renderFusionList();
        }
    }

    function onKeyDown(event) {
        if (event.keyCode === 27 && S.modal) {
            closeModal();
            event.preventDefault();
        }
    }

    function bindEvents() {
        var root = $('dtcm');
        if (!root) return;
        root.addEventListener('click', onClick);
        root.addEventListener('input', onInput);
        root.addEventListener('change', onChange);
        root.addEventListener('keydown', onKeyDown);
    }

    //=========================================================================
    // Registro (restaurar)
    //=========================================================================

    function restoreJournal() {
        if (!S.journal) return;
        if (!confirmDialog('Regravar no data/ as entradas registradas que sumiram ou mudaram?')) return;
        var result = Journal.restore(S.journal);
        computeUsage();
        S.journal = Journal.check();
        renderAll();
        toast('Restaurado: ' + result.restored + '.' + (result.blocked.length ? ' Não restaurados (ID ocupado): ' + result.blocked.join(', ') : ''),
            result.blocked.length ? 'err' : '');
    }

    //=========================================================================
    // Janela do Super Tools Engine
    //=========================================================================

    // No NW.js 0.29 a janela so muda de tamanho se for redimensionavel, e o
    // resizeTo conta a moldura (o width/height lido nao): usa os setters.
    function enlargeWindow() {
        var win = MakerManager.window;
        if (!win || S.enlarged) return;
        S.enlarged = { width: win.width, height: win.height, x: win.x, y: win.y };
        try {
            if (win.setResizable) win.setResizable(true);
            var screen = win.window.screen;
            var w = Math.min(WINDOW_W, screen.availWidth - 40);
            var h = Math.min(WINDOW_H, screen.availHeight - 80);
            win.width = w;
            win.height = h;
            var x = Math.max(0, Math.min(win.x, screen.availWidth - w - 20));
            var y = Math.max(0, Math.min(win.y, screen.availHeight - h - 60));
            win.moveTo(x, y);
        } catch (e) {
            console.warn('DT_CardMaker: nao redimensionou a janela.', e);
        }
    }

    function restoreWindow() {
        var win = MakerManager.window;
        var saved = S.enlarged;
        S.enlarged = null;
        if (!win || !saved) return;
        try {
            if (win.setResizable) win.setResizable(true);
            win.width = saved.width;
            win.height = saved.height;
            win.moveTo(saved.x, saved.y);
            setTimeout(function () {
                if (MakerManager.window === win && MakerManager.mode !== MODE && win.setResizable) win.setResizable(false);
            }, 300);
        } catch (e) {
            console.warn('DT_CardMaker: nao restaurou a janela.', e);
        }
    }

    function checkEditorProcess() {
        if (process.platform !== 'win32') return;
        try {
            require('child_process').exec('tasklist /FI "IMAGENAME eq RPGMV.exe" /NH', function (error, stdout) {
                S.editorOpen = !error && /RPGMV\.exe/i.test(String(stdout));
                if (isOpen()) renderBanner();
            });
        } catch (e) {
            S.editorOpen = false;
        }
    }

    function setupWindowHtml() {
        if (!MakerManager.window || !doc()) return;
        MakerManager.window.title = TITLE;
        MakerManager.mode = MODE;
        MakerManager.style.innerHTML = CSS;
        doc().body.style.cssText = 'margin:0;background:#060c19;';
        enlargeWindow();
        try {
            if (!S.style) S.style = window.DTCardGame && window.DTCardGame.style ? window.DTCardGame.style() : 'digitati';
            // O $data acabou de sair do disco: base do refresh().
            if (STANDALONE && !_diskSeen.Items) rememberDisk();
            computeUsage();
            S.journal = Journal.check();
            if (!S.card) {
                S.card = newCard();
                resetTestDeck();
            }
            MakerManager.mainHTML = layoutHtml();
            bindEvents();
            renderAll();
        } catch (e) {
            console.error(e);
            MakerManager.mainHTML = '<div style="padding:20px;color:#ffb0b0;font:14px sans-serif">DT_CardMaker: erro ao abrir — ' + esc(e.message) +
                '<br><br><button onclick="MakerManager.setupWindowHtml()">Voltar</button></div>';
        }
        checkEditorProcess();
    }

    function returnToMaker() {
        finish();
        MakerManager.setupWindowHtml();
    }

    function finish() {
        closeModal();
        restoreWindow();
    }

    function leaveCurrentTool() {
        var mode = MakerManager.mode;
        try {
            if (mode === 'data') DataManagerEX.onFinish();
            else if (mode === 'debug') DebugManager.onFinish();
            else if (mode === 'window') WindowManager.onFinish();
            else if (mode === 'hud' && typeof HUDManager !== 'undefined') HUDManager.onFinish();
        } catch (e) {
            console.error(e);
        }
    }

    function focusEditor() {
        try {
            MakerManager.window.restore();
            MakerManager.window.focus();
        } catch (e) {
            // sem foco
        }
    }

    function open() {
        if (MakerManager.window && _ready) {
            if (MakerManager.mode !== MODE) {
                leaveCurrentTool();
                setupWindowHtml();
            }
            focusEditor();
        } else if (MakerManager.window) {
            _openOnLoad = true;
        } else {
            _openOnLoad = true;
            MakerManager.openMaker();
        }
    }

    var _MakerManager_createWindow = MakerManager.createWindow;
    MakerManager.createWindow = function () {
        _ready = false;
        S.enlarged = null;
        _MakerManager_createWindow.apply(this, arguments);
    };

    var _MakerManager_onWindowLoad = MakerManager.onWindowLoad;
    MakerManager.onWindowLoad = function () {
        _MakerManager_onWindowLoad.apply(this, arguments);
        _ready = true;
        if (_openOnLoad) {
            _openOnLoad = false;
            setupWindowHtml();
        }
    };

    var _MakerManager_deleteMaker = MakerManager.deleteMaker;
    MakerManager.deleteMaker = function () {
        _ready = false;
        S.enlarged = null;
        S.modal = null;
        _MakerManager_deleteMaker.apply(this, arguments);
    };

    var _MakerManager_onFinish = MakerManager.onFinish;
    MakerManager.onFinish = function () {
        if (this.mode === MODE) finish();
        _MakerManager_onFinish.apply(this, arguments);
    };

    var _MakerManager_assignWindow = MakerManager.assignWindow;
    MakerManager.assignWindow = function () {
        _MakerManager_assignWindow.apply(this, arguments);
        this.window.window.DTCardMaker = DTCardMaker;
    };

    var _MakerManager_getLauncherButtonsRaw = MakerManager.getLauncherButtonsRaw;
    MakerManager.getLauncherButtonsRaw = function () {
        var result = _MakerManager_getLauncherButtonsRaw.apply(this, arguments);
        result.push(this.generateLauncherRow('Criador de Cartas', 'Cria e edita as cartas do card game (TMCard): atributos, imagem, ' +
            'habilidades e efeitos. Atalho: ' + paramText('Shortcut Keys', 'F13 F7') + '.', 'DTCardMaker.setupWindowHtml()', '#1b8fbf'));
        return result;
    };

    var _SceneManager_onKeyDown = SceneManager.onKeyDown;
    SceneManager.onKeyDown = function (event) {
        _SceneManager_onKeyDown.apply(this, arguments);
        if (event.ctrlKey && !event.altKey && event.keyCode === 83 && MakerManager.mode === MODE && isOpen()) {
            event.preventDefault();
            save();
        } else if (!event.ctrlKey && !event.altKey && KEY_CODES.indexOf(event.keyCode) >= 0) {
            event.preventDefault();
            open();
        }
    };

    //=========================================================================
    // Estilo (Visual DigiTati). Sem "inset", "gap" em flex e outras coisas
    // que o Chromium do NW.js antigo nao tem.
    //=========================================================================

    var CSS = [
        '*{box-sizing:border-box}',
        'html,body{height:100%}',
        'body{margin:0;background:#060c19;color:#e6f2ff;font:13px/1.4 "Segoe UI",Tahoma,sans-serif;overflow:hidden}',
        '#dtcm{display:grid;grid-template-columns:240px minmax(0,1fr) 300px;grid-template-rows:auto minmax(0,1fr);height:100vh}',
        '.top{grid-column:1 / 4;display:flex;align-items:center;padding:8px 14px;background:linear-gradient(90deg,#0e2142,#070d1b);border-bottom:1px solid rgba(79,216,255,.35)}',
        '.top>*+*{margin-left:12px}',
        '.brand{font-size:15px;font-weight:600;color:#fff;white-space:nowrap}',
        '.brand .dot{color:#4fd8ff}.brand small{color:#9fb3c8;font-weight:400;margin-left:6px;font-size:12px}',
        '.banner{flex:1;display:flex;flex-wrap:wrap;align-items:center}',
        '.banner .b{padding:4px 10px;border-radius:8px;font-size:12px;margin:2px 8px 2px 0}',
        '.b.warn{background:rgba(255,196,64,.12);border:1px solid rgba(255,196,64,.6);color:#ffd77a}',
        '.b.err{background:rgba(255,122,122,.12);border:1px solid #ff7a7a;color:#ffb0b0}',
        '.col{overflow:auto;min-height:0}',
        '.list{border-right:1px solid rgba(79,216,255,.18);background:#08111f;display:flex;flex-direction:column;overflow:hidden}',
        '.list-tools{display:flex;padding:10px;border-bottom:1px solid rgba(79,216,255,.12)}',
        '.list-tools input{flex:1;min-width:0;margin-right:6px}',
        '.cards{overflow:auto;flex:1;padding:6px}',
        '.ci{display:flex;align-items:center;padding:6px 8px;border-radius:8px;cursor:pointer;border:1px solid transparent;margin-bottom:2px}',
        '.ci>*+*{margin-left:8px}',
        '.ci:hover{background:rgba(79,216,255,.07)}',
        '.ci.on{background:rgba(79,216,255,.16);border-color:rgba(79,216,255,.6)}',
        '.ci.new{cursor:default;border-style:dashed}',
        '.ci .dot{width:9px;height:9px;border-radius:50%;flex:none}',
        '.ci .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.ci .id{color:#9fb3c8;font-size:11px}',
        '.warnmark{color:#ffc440}',
        '.form{padding:4px 4px 30px}',
        '.side{border-left:1px solid rgba(79,216,255,.18);background:#08111f;padding-bottom:20px}',
        '.sec{background:rgba(13,24,48,.92);border:1px solid rgba(79,216,255,.22);border-radius:12px;margin:10px;padding:12px 14px}',
        '.sec h3{margin:0 0 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#4fd8ff;display:flex;align-items:center}',
        '.sec h3 .pill{margin-left:8px}',
        '.pill{display:inline-block;padding:1px 8px;border-radius:10px;font-size:10.5px;letter-spacing:.04em;background:rgba(79,216,255,.15);border:1px solid rgba(79,216,255,.5);color:#bfeeff;text-transform:none}',
        '.pill.warn{background:rgba(255,196,64,.14);border-color:rgba(255,196,64,.6);color:#ffd77a}',
        '.pill.new{background:rgba(157,255,176,.12);border-color:rgba(157,255,176,.55);color:#c8ffd3}',
        '.grid{display:grid;grid-gap:8px 10px;gap:8px 10px;grid-template-columns:repeat(4,minmax(0,1fr));margin:4px 0}',
        '.grid.g1{grid-template-columns:minmax(0,1fr)}',
        '.span2{grid-column:span 2}.span3{grid-column:span 3}.span4{grid-column:1 / 5}',
        'label{display:flex;flex-direction:column;font-size:11px;color:#9fb3c8;min-width:0}',
        'label>input,label>select,label>textarea,label>button{margin-top:3px}',
        'label small{color:#7f93a8;margin-top:2px}',
        'label.inline{display:inline-flex;flex-direction:row;align-items:center;margin-left:10px;font-size:11px;text-transform:none;letter-spacing:0;color:#9fb3c8}',
        'label.inline input{margin:0 5px 0 0}',
        'input,select,textarea{background:#0a1426;color:#e6f2ff;border:1px solid rgba(159,179,200,.3);border-radius:7px;padding:5px 7px;font:inherit;font-size:13px;min-width:0}',
        'input:focus,select:focus,textarea:focus{outline:none;border-color:#4fd8ff;box-shadow:0 0 0 2px rgba(79,216,255,.18)}',
        'input:disabled{opacity:.6}',
        'textarea{resize:vertical;width:100%}',
        'textarea.mono,pre.tags{font-family:Consolas,"Courier New",monospace;font-size:12px}',
        'pre.tags{margin:4px 0 0;padding:6px 9px;border-radius:8px;background:#050a14;border:1px solid rgba(255,255,255,.06);color:#bfeeff;white-space:pre-wrap}',
        'select optgroup{color:#4fd8ff;font-style:normal;background:#0a1426}',
        'option{color:#e6f2ff;background:#0a1426}',
        '.btn{background:rgba(79,216,255,.1);border:1px solid rgba(79,216,255,.7);color:#4fd8ff;border-radius:8px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}',
        '.btn:hover{background:rgba(79,216,255,.2)}',
        '.btn.primary{background:#4fd8ff;color:#04101f;font-weight:600;width:100%;padding:9px 12px;font-size:13px}',
        '.btn.primary:hover{background:#7fe4ff}',
        '.btn.ghost{border-color:rgba(159,179,200,.4);color:#c9d6e3;background:transparent}',
        '.btn.ghost:hover{background:rgba(159,179,200,.12)}',
        '.btn.small{padding:3px 9px;font-size:11.5px}',
        '.btn:disabled{opacity:.35;cursor:default}',
        '.iconbtn{display:flex;align-items:center;padding:3px 8px}.iconbtn span+span{margin-left:6px}',
        '.row{display:flex;flex-wrap:wrap;align-items:center;margin:6px 0}.row>*{margin:0 6px 6px 0}',
        '.seg{display:inline-flex;border:1px solid rgba(79,216,255,.5);border-radius:8px;overflow:hidden;margin-bottom:6px}',
        '.seg button{background:transparent;border:0;color:#9fb3c8;padding:5px 14px;font:inherit;font-size:12px;cursor:pointer}',
        '.seg button+button{border-left:1px solid rgba(79,216,255,.3)}',
        '.seg button.on{background:#4fd8ff;color:#04101f;font-weight:600}',
        '.hint{color:#8ea3b8;font-size:11.5px;margin:8px 0 0}.hint.lead{margin:0 0 8px}',
        '.hint.good{color:#9dffb0}.hint.bad{color:#ff9a9a}.hint.warnc{color:#ffd77a}',
        '.muted{color:#9fb3c8}.pad{padding:10px}',
        '.desc{color:#c9d6e3;font-size:12px;margin:6px 0}',
        '.when{font-size:12px;color:#9dffb0;margin:6px 0}.when.bad{color:#ff9a9a}',
        '.subhead{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#4fd8ff;margin:12px 0 4px;display:flex;align-items:center}',
        '.subhead .muted{text-transform:none;letter-spacing:0;margin-left:6px}',
        '.note{border-radius:8px;padding:6px 9px;font-size:12px;margin:8px 0}',
        '.note.warn{background:rgba(255,196,64,.1);border:1px solid rgba(255,196,64,.45);color:#ffd77a}',
        '.note.err{background:rgba(255,122,122,.1);border:1px solid rgba(255,122,122,.55);color:#ffb0b0}',
        '.note.info{background:rgba(79,216,255,.07);border:1px solid rgba(79,216,255,.3);color:#bfeeff}',
        '.rules{margin:6px 0}',
        '.rule{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto;grid-gap:8px;gap:8px;align-items:end;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:8px;padding:6px 8px;margin-bottom:6px}',
        '.rule .x{font-size:15px;line-height:1;padding:4px 9px}',
        '.rule .desc.full{grid-column:1 / 4;margin:0;color:#9fb3c8;font-size:11.5px}',
        '.rule.eff{grid-template-columns:minmax(0,1.4fr) minmax(0,.8fr) minmax(0,1fr) auto}.rule.eff .desc.full{grid-column:1 / 5}',
        '.hostname{display:inline-flex;align-items:center}.hostname b{margin-left:6px;color:#fff}',
        '.loop{color:#ffc440 !important}',
        '.icon{display:inline-block;background-image:url(img/system/IconSet.png);background-repeat:no-repeat;vertical-align:middle;image-rendering:pixelated;flex:none}',
        '.icon.none{background:repeating-linear-gradient(45deg,rgba(255,255,255,.06) 0 4px,transparent 4px 8px);border-radius:4px}',
        '.img-row{display:flex;align-items:flex-start}',
        '.img-info{flex:1;min-width:0;margin-left:14px}',
        '.thumb{width:96px;height:144px;border-radius:8px;border:1px solid rgba(79,216,255,.35);background:#0a1426 center / contain no-repeat;flex:none;display:flex;align-items:center;justify-content:center;color:#7f93a8;font-size:11px}',
        '.preview-wrap{display:flex;flex-direction:column;align-items:center}',
        '#dtcm-canvas{width:240px;height:360px;margin-bottom:10px}',
        '.checks .c{display:flex;font-size:12px;margin:5px 0}.checks .c>span:first-child{flex:none;width:16px;font-weight:700}',
        '.balinfo{align-self:end;color:#bfeeff;font-size:12px;padding-bottom:7px}',
        'table.bal{width:100%;border-collapse:collapse;margin:8px 0 4px;font-size:12.5px}',
        'table.bal th{text-align:left;color:#9fb3c8;font-weight:400;font-size:11px;padding:3px 8px;border-bottom:1px solid rgba(79,216,255,.2)}',
        'table.bal td{padding:4px 8px;border-bottom:1px solid rgba(255,255,255,.05)}',
        'table.bal tr.off td{background:rgba(255,196,64,.07);color:#ffd77a}',
        'table.bal td small{display:block;color:#9fb3c8;font-size:11px}',
        'table.bal td:last-child{width:20px;text-align:center;font-weight:700}',
        '.good{color:#9dffb0}.warnc{color:#ffd77a}',
        '.c.err{color:#ff9a9a}.c.warn{color:#ffd77a}.c.ok{color:#9dffb0}.c.info{color:#9fb3c8}',
        '.actions .btn{margin-bottom:6px}',
        '.kbd{border:1px solid rgba(4,16,31,.4);border-radius:4px;padding:0 4px;font-size:10.5px;margin-left:6px;font-weight:400}',
        '.modal{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(2,6,14,.72);display:flex;align-items:center;justify-content:center;z-index:20}',
        '.modal.hidden{display:none}',
        '.mbox{background:#0b1730;border:1px solid rgba(79,216,255,.5);border-radius:14px;width:880px;max-width:94vw;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.6)}',
        '.mbox.narrow{width:600px}',
        '.mhead{display:flex;align-items:center;padding:10px 14px;border-bottom:1px solid rgba(79,216,255,.2)}',
        '.mhead>*+*{margin-left:10px}',
        '.mhead b{color:#fff;font-size:14px;margin-right:auto}',
        '.mhead input[type=number]{width:90px}.mhead input[data-act-input]{width:260px}',
        '.mbody{overflow:auto;padding:12px 14px}',
        '.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));grid-gap:10px;gap:10px}',
        '.g{cursor:pointer;border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:6px;text-align:center;background:rgba(255,255,255,.03)}',
        '.g:hover{border-color:rgba(79,216,255,.6)}.g.on{border-color:#4fd8ff;background:rgba(79,216,255,.14)}',
        '.g img{width:88px;height:132px;object-fit:contain;display:block;margin:0 auto 4px}',
        '.g span{display:block;font-size:11px;color:#e6f2ff;word-break:break-all}',
        '.g small{display:block;font-size:10.5px;color:#ffc440}',
        '.iconscroll{height:62vh;overflow:auto;border-radius:8px;border:1px solid rgba(255,255,255,.08);background:#050a14}',
        '.iconsheet{position:relative;background-image:url(img/system/IconSet.png);background-repeat:no-repeat;cursor:crosshair;image-rendering:pixelated}',
        '.iconsel{position:absolute;border:2px solid #4fd8ff;box-shadow:0 0 8px #4fd8ff;pointer-events:none}',
        '.slist{display:flex;flex-direction:column}',
        '.srow{display:grid;grid-template-columns:28px minmax(0,210px) minmax(0,1fr) minmax(0,170px);grid-gap:10px;gap:10px;align-items:center;padding:6px 8px;border-radius:8px;cursor:pointer}',
        '.srow:hover{background:rgba(79,216,255,.08)}.srow.on{background:rgba(79,216,255,.16)}',
        '.slist .subhead{margin:10px 0 4px}',
        '.srow b{color:#fff;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.sdesc{font-size:12px;color:#c9d6e3}.suse{font-size:11px;color:#9fb3c8;text-align:right}',
        '.toast{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#0e2142;border:1px solid #4fd8ff;color:#e6f2ff;padding:8px 16px;border-radius:10px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:30;max-width:80vw}',
        '.toast.show{opacity:1}.toast.err{border-color:#ff7a7a;color:#ffd0d0}',
        '::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:rgba(79,216,255,.25);border-radius:6px}::-webkit-scrollbar-track{background:transparent}',
        // Decks dos oponentes / Onde obter
        '.top .seg.nav{margin:0 0 0 14px;flex:none}.seg.nav button{padding:5px 12px}',
        'a[data-act]{color:#4fd8ff;cursor:pointer;text-decoration:none}a[data-act]:hover{text-decoration:underline}',
        '.spin{display:inline-block;width:11px;height:11px;border-radius:50%;border:2px solid rgba(79,216,255,.3);border-top-color:#4fd8ff;animation:dtspin .8s linear infinite;vertical-align:-1px}',
        '@keyframes dtspin{to{transform:rotate(360deg)}}',
        '.ci .dn{color:#4fd8ff;font-weight:600;min-width:26px;flex:none}',
        '.ci .nm small{display:block;color:#8ea3b8;font-size:10.5px}',
        '.ci.ro{opacity:.55}',
        '.cnt{font-size:10.5px;padding:0 6px;border-radius:8px;background:rgba(79,216,255,.15);color:#bfeeff;flex:none}',
        '.cnt.none{background:rgba(255,122,122,.22);color:#ffb0b0}',
        '.dthumbs{display:flex;flex-wrap:wrap}',
        '.dthumb{width:150px;margin:0 10px 10px 0;padding:8px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);cursor:pointer;display:flex;flex-direction:column;align-items:center;text-align:center}',
        '.dthumb:hover{border-color:rgba(79,216,255,.6)}',
        '.dthumb.empty{cursor:default;opacity:.55}',
        '.dthumb .art{width:96px;height:144px;border-radius:6px;background:#0a1426 center / contain no-repeat;border:1px solid rgba(79,216,255,.25);margin-bottom:6px}',
        '.dthumb b{font-size:12px;color:#fff;display:flex;align-items:center}.dthumb b .dot{width:8px;height:8px;border-radius:50%;margin-right:5px;flex:none}',
        '.dthumb small{display:block;color:#9fb3c8;font-size:10.5px}',
        '.uses .use{display:flex;font-size:12px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.05)}',
        '.use .k{color:#4fd8ff;width:190px;flex:none}',
        '.src{display:inline-block;margin:2px 5px 2px 0;padding:1px 7px;border-radius:8px;font-size:11.5px;border:1px solid rgba(79,216,255,.35);background:rgba(79,216,255,.08);color:#d6f4ff}',
        '.src b{font-weight:600;margin-right:3px}',
        '.src.duel{border-color:rgba(79,216,255,.55)}.src.duel b{color:#4fd8ff}',
        '.src.gacha{border-color:rgba(255,196,64,.55);background:rgba(255,196,64,.08)}.src.gacha b{color:#ffd77a}',
        '.src.shop{border-color:rgba(157,255,176,.5);background:rgba(157,255,176,.07)}.src.shop b{color:#9dffb0}',
        '.src.drop{border-color:rgba(255,138,101,.55);background:rgba(255,138,101,.08)}.src.drop b{color:#ff9a7a}',
        '.src.victory{border-color:rgba(255,138,216,.55);background:rgba(255,138,216,.08)}.src.victory b{color:#ff9fe0}',
        '.src.analyze{border-color:rgba(79,216,255,.55);background:rgba(79,216,255,.08)}.src.analyze b{color:#7fe4ff}',
        '.src.event,.src.plugin{border-color:rgba(196,155,255,.5);background:rgba(196,155,255,.08)}.src.event b,.src.plugin b{color:#d9c2ff}',
        '.src.off{opacity:.45;text-decoration:line-through}.src[data-act]{cursor:pointer}.src[data-act]:hover{filter:brightness(1.25)}',
        '.srcrow{display:flex;align-items:flex-start;padding:4px 0;font-size:12px;border-bottom:1px solid rgba(255,255,255,.04)}',
        '.srcrow[data-act]{cursor:pointer}.srcrow[data-act]:hover{background:rgba(79,216,255,.06)}',
        '.srcrow .src{flex:none;margin-top:1px}.srcrow small{display:block;color:#8ea3b8;font-size:11px}.srcrow.off{opacity:.5}',
        'table.srct{width:100%;border-collapse:collapse;font-size:12.5px}',
        'table.srct th{text-align:left;color:#9fb3c8;font-weight:400;font-size:11px;padding:4px 8px;border-bottom:1px solid rgba(79,216,255,.2)}',
        'table.srct td{padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:top}',
        'table.srct td:first-child{width:190px}table.srct td:first-child small{display:block;color:#8ea3b8;font-size:10.5px}',
        'table.srct td .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}',
        'table.srct tr.bad td{background:rgba(255,122,122,.07)}',
        '.kv{display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:3px 0}.kv span{color:#9fb3c8}',
        '.bad{color:#ff9a9a}',
        '.sources .note{margin:0 0 6px}',
        // Decks: cartas com os efeitos, previsao e escolha de carta
        '.mbox.wide{width:1180px}.mbox.wide .mhead{flex-wrap:wrap}',
        '.dpanels,.pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));grid-gap:10px;gap:10px}',
        '.dpanel{border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);border-radius:10px;padding:8px 10px;min-width:0}',
        '.dpanel.empty{border-style:dashed}',
        '.dpanel.pk{cursor:pointer}.dpanel.pk:hover{border-color:rgba(79,216,255,.6)}.dpanel.pk.on{border-color:#4fd8ff;background:rgba(79,216,255,.12)}',
        '.ph{display:flex;align-items:center;margin-bottom:8px;font-size:11.5px;color:#4fd8ff;font-weight:600}.ph span{flex:1}.ph .btn{margin-left:4px;padding:1px 7px}',
        '.pc{display:flex;margin-bottom:8px}.pc .art{width:72px;height:108px;flex:none;margin-right:10px;border-radius:6px;background:#0a1426 center / contain no-repeat;border:1px solid rgba(79,216,255,.25)}',
        '.pc .art[data-act]{cursor:pointer}.pc .art[data-act]:hover{border-color:#4fd8ff}',
        '.pi{min-width:0;flex:1}.pi>b{display:block;font-size:13.5px;color:#fff;line-height:1.25;margin-bottom:3px}',
        '.bdg{font-size:11px;color:#9fb3c8;margin-bottom:4px}.bdg span+span:before{content:"·";margin:0 5px;color:#5f7388}',
        '.sts{font-size:11.5px;color:#9fb3c8}.sts span{display:inline-block;margin-right:9px;white-space:nowrap}.sts b{color:#fff;font-size:13px}',
        '.pb{display:flex;flex-wrap:wrap;margin-top:6px}.pb .btn{margin:0 5px 4px 0}',
        '.dsk{border-left:3px solid #4fd8ff;background:rgba(79,216,255,.06);border-radius:0 7px 7px 0;padding:5px 8px;margin-top:6px;font-size:12px}',
        '.dsk.party{border-color:#9dffb0;background:rgba(157,255,176,.06)}.dsk.item{border-color:#ff8ad8;background:rgba(255,138,216,.06)}',
        '.dsk.none{border-color:rgba(159,179,200,.3);background:transparent;color:#7f93a8}',
        '.dsk i{font-style:normal;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:#4fd8ff;margin-right:4px}.dsk.party i{color:#9dffb0}.dsk.item i{color:#ff9fe0}.dsk.none i{color:#7f93a8}',
        '.dsk .h{color:#9fb3c8}.dsk .fx{color:#fff;font-weight:600;font-size:13px;margin:1px 0 3px}',
        '.cds span{display:inline-block;font-size:11px;background:rgba(255,196,64,.1);border:1px solid rgba(255,196,64,.35);color:#ffd77a;border-radius:6px;padding:0 6px;margin:0 4px 3px 0}',
        '.dsk small{color:#8ea3b8;font-size:11px}',
        '.foe .seg{margin-bottom:6px}',
        '.stage{border:1px solid rgba(79,216,255,.25);border-radius:10px;padding:10px 12px;margin:10px 0;background:rgba(5,10,20,.45)}',
        '.sh{display:flex;align-items:center;margin-bottom:8px}.sh .art{width:38px;height:57px;flex:none;margin-right:10px;border-radius:5px;background:#0a1426 center / contain no-repeat}',
        '.sh b{color:#fff;font-size:14px}.sh small{display:block;color:#9fb3c8;font-size:11.5px}',
        '.sk{display:grid;grid-template-columns:92px minmax(0,1fr) minmax(0,220px);grid-gap:10px;gap:10px;align-items:center;padding:5px 8px;border-left:3px solid #4fd8ff;background:rgba(255,255,255,.03);margin-bottom:4px;border-radius:0 7px 7px 0;font-size:12px}',
        '.sk.party{border-color:#9dffb0}.sk.inherit{border-color:#c49bff}.sk.item{border-color:#ff8ad8}',
        '.sk .s{color:#4fd8ff;font-weight:600}.sk.party .s{color:#9dffb0}.sk.inherit .s{color:#c49bff}.sk.item .s{color:#ff9fe0}',
        '.sk small{display:block;color:#8ea3b8;font-size:11px;font-weight:400}.sk .t b{color:#fff;font-size:13px}',
        '.st{font-size:11.5px}.st.ok{color:#9dffb0}.st.warn{color:#ffd77a}.st.bad{color:#ff9a9a}',
        'table.tl{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;margin-top:8px}',
        'table.tl th{text-align:left;color:#9fb3c8;font-weight:400;font-size:11px;padding:3px 6px;border-bottom:1px solid rgba(79,216,255,.2)}',
        'table.tl td{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:top}table.tl td:first-child{color:#4fd8ff;font-weight:600}',
        'table.tl tr.down td{background:rgba(255,122,122,.08)}',
        '.ev{display:inline-block;margin:0 4px 3px 0;padding:0 6px;border-radius:6px;border:1px solid rgba(79,216,255,.5);background:rgba(79,216,255,.1);color:#d6f4ff}',
        '.ev.party{border-color:rgba(157,255,176,.5);background:rgba(157,255,176,.1);color:#d5ffdd}.ev.inherit{border-color:rgba(196,155,255,.6);background:rgba(196,155,255,.12);color:#e6d7ff}',
        '.ev.item{border-color:rgba(255,138,216,.5);background:rgba(255,138,216,.1);color:#ffd6f1}.ev.foe{border-color:rgba(159,179,200,.4);background:transparent;color:#c9d6e3}',
        // Fusoes
        '.src.fusion{border-color:rgba(255,215,122,.5);background:rgba(255,215,122,.07)}.src.fusion b{color:#ffd77a}',
        '.ci .nm .tag{color:#8ea3b8;font-size:10.5px}',
        'table.fus{width:100%;border-collapse:collapse;font-size:12.5px}',
        'table.fus th{text-align:left;color:#9fb3c8;font-weight:400;font-size:11px;padding:4px 8px;border-bottom:1px solid rgba(79,216,255,.2)}',
        'table.fus td{padding:4px 8px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:middle}',
        'table.fus td:first-child{width:200px}table.fus td small{display:block;color:#8ea3b8;font-size:10.5px}',
        'table.fus td small.warnc{color:#ffd77a}table.fus td:last-child{width:80px;text-align:right}',
        'table.fus select{width:100%}table.fus tr.auto select{border-style:dashed}',
        'table.fus tr.off td{background:rgba(255,196,64,.07)}',
        'table.fus .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}'
    ].join('\n');

    //=========================================================================
    // API
    //=========================================================================

    var DTCardMaker = window.DTCardMaker = {
        open: open,
        setupWindowHtml: setupWindowHtml,
        returnToMaker: returnToMaker,
        save: save,
        isDirty: isDirty,
        refresh: refresh,
        openCard: openCard,
        setView: setView,
        sources: Sources,
        parseDecks: function () { return parseDecks(deckEvent()); },
        validateDeck: validateDeck,
        forecastDeck: forecastDeck,
        forecastIssues: forecastIssues,
        skillStatus: skillStatus,
        saveDeck: saveDeck,
        store: Store,
        journal: Journal,
        state: S,
        effects: EFFECTS,
        rules: RULES,
        parseSkillTags: parseSkillTags,
        describeSkill: describeSkill,
        validateCard: validateCard,
        balanceInfo: balanceInfo,
        costInfo: costInfo,
        itemPower: itemPower,
        balanceSection: balanceSection,
        renderBalance: renderBalance,
        applyBalance: applyBalance,
        levelRules: LEVEL_RULES,
        cardFromItem: cardFromItem,
        importPicture: function (filePath) {
            importPicture({ path: filePath });
        }
    };
})();
