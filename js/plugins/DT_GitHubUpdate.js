//=============================================================================
// DT_GitHubUpdate.js
//=============================================================================
/*:
 * @plugindesc v1.1 Ao abrir o jogo, baixa do GitHub os arquivos novos do
 * data/ e dos plugins (o que o Criador do Banco de Dados publicou).
 * @author DigiTati
 *
 * @param Repository
 * @text Repositório
 * @desc dono/nome do repositório no GitHub onde o Criador publica o data/.
 * @default Adramalesh/digitati-atualizacoes
 *
 * @param Branch
 * @text Ramo
 * @desc Ramo (branch) do repositório.
 * @default main
 *
 * @param Read Token
 * @text Chave de leitura
 * @desc Só para repositório PARTICULAR: chave fine-grained SÓ DE LEITURA
 * (Contents: Read-only) desse repositório. Nunca a chave de publicar.
 * @default
 *
 * @param Enabled
 * @text Ligado
 * @type boolean
 * @on Procurar atualização
 * @off Não procurar
 * @default true
 *
 * @param Check Timeout
 * @text Espera máxima (s)
 * @desc Sem resposta do GitHub nesse tempo, o jogo abre com os dados que já tem.
 * @type number
 * @min 2
 * @default 8
 *
 * @help
 * ============================================================================
 * DT_GitHubUpdate v1.1
 * ============================================================================
 * Toda vez que você grava algo no Criador do Banco de Dados, ele envia o data/
 * e os plugins (js/plugins.js e js/plugins/*.js) para o repositório do GitHub
 * (só os arquivos que mudaram) e escreve ali um
 * manifest.json com a "impressão digital" (SHA do git) de cada arquivo.
 *
 * Ao abrir o jogo, ANTES de carregar o banco de dados, este plugin:
 *   1. pergunta ao GitHub qual é o último envio (1 pedido);
 *   2. lê o manifest.json desse envio;
 *   3. compara com os arquivos do jogador e baixa só os diferentes;
 *   4. confere cada arquivo baixado e só então troca todos de uma vez;
 *   5. se algum plugin mudou, o jogo reinicia sozinho uma vez (os plugins já
 *      estavam carregados) e abre com os novos.
 * Sem internet, GitHub fora do ar ou qualquer erro: o jogo abre normalmente
 * com os dados que já tem (e tenta de novo na próxima vez).
 *
 * Não roda:
 *   - no teste do editor (Playtest) nem na pasta do projeto (Game.rpgproject):
 *     o data/ do seu projeto nunca é trocado pelo do GitHub;
 *   - fora do PC (navegador/celular).
 *
 * Repositório particular: crie uma chave fine-grained só desse repositório
 * com "Contents: Read-only" e cole em "Chave de leitura". Ela vai junto com o
 * jogo (qualquer jogador pode lê-la), por isso NUNCA use a chave de publicar.
 *
 * São atualizados o data/*.json, o js/plugins.js e os js/plugins/*.js.
 * Imagens, sons, vídeos e fontes continuam indo numa versão nova do jogo.
 *
 * Depuração (console F8): DTGitHubUpdate.lastResult
 * Teste: Game.exe --dtgh-force --dtgh-api=<url> --dtgh-raw=<url>
 */

window.Imported = window.Imported || {};
window.Imported.DT_GitHubUpdate = '1.1';

var DTGitHubUpdate = (function () {
    'use strict';

    var PLUGIN = 'DT_GitHubUpdate';
    var params = PluginManager.parameters(PLUGIN);
    var STATE_FILE = 'dt-atualizacao.json';
    // Só arquivos soltos do data/, o plugins.js e os plugins (nada de ../
    // nem subpastas).
    var SAFE_PATH = /^(data\/[A-Za-z0-9_ .()-]+\.json|js\/plugins\.js|js\/plugins\/[A-Za-z0-9_ .()-]+\.js)$/;
    var RELOAD_KEY = 'dtgh-reiniciou';

    function argValue(name) {
        var argv = (typeof nw !== 'undefined' && nw.App && nw.App.argv) || [];
        var prefix = '--' + name + '=';
        for (var i = 0; i < argv.length; i++) {
            var a = String(argv[i]);
            if (a === '--' + name) return true;
            if (a.indexOf(prefix) === 0) return a.slice(prefix.length);
        }
        return '';
    }

    function normalizeRepo(text) {
        var s = String(text || '').trim().replace(/\.git$/i, '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
        return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s) ? s : '';
    }

    var config = {
        repo: normalizeRepo(params['Repository']),
        branch: String(params['Branch'] || 'main').trim() || 'main',
        token: String(params['Read Token'] || '').trim(),
        enabled: String(params['Enabled'] || 'true') !== 'false',
        timeout: Math.max(2, Number(params['Check Timeout']) || 8) * 1000,
        api: String(argValue('dtgh-api') || 'https://api.github.com').replace(/\/+$/, ''),
        raw: String(argValue('dtgh-raw') || 'https://raw.githubusercontent.com').replace(/\/+$/, '')
    };

    //=========================================================================
    // Node (NW.js)
    //=========================================================================
    function node(name) {
        return typeof require === 'function' ? require(name) : null;
    }

    function baseDir() {
        var path = node('path');
        return path.dirname(process.mainModule.filename);
    }

    // SHA do git para o conteúdo: sha1("blob <tamanho>\0" + bytes).
    function blobSha(buffer) {
        var hash = node('crypto').createHash('sha1');
        hash.update('blob ' + buffer.length + '\0');
        hash.update(buffer);
        return hash.digest('hex');
    }

    // GET com redirecionamento (a chave só vai para o mesmo endereço).
    function get(url, headers, timeout, redirects) {
        return new Promise(function (resolve, reject) {
            var parsed = node('url').parse(url);
            var lib = parsed.protocol === 'http:' ? node('http') : node('https');
            var opts = {
                protocol: parsed.protocol, hostname: parsed.hostname, port: parsed.port,
                path: parsed.path, method: 'GET', headers: headers || {}
            };
            var done = false;
            var req = lib.request(opts, function (res) {
                if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && (redirects || 0) < 4) {
                    res.resume();
                    var next = node('url').resolve(url, res.headers.location);
                    var h = {};
                    Object.keys(headers || {}).forEach(function (k) {
                        if (k.toLowerCase() !== 'authorization' || node('url').parse(next).host === parsed.host) h[k] = headers[k];
                    });
                    done = true;
                    get(next, h, timeout, (redirects || 0) + 1).then(resolve, reject);
                    return;
                }
                var chunks = [];
                res.on('data', function (c) { chunks.push(c); });
                res.on('end', function () {
                    if (done) return;
                    done = true;
                    resolve({ status: res.statusCode, body: Buffer.concat(chunks) });
                });
                res.on('error', function (e) {
                    if (!done) { done = true; reject(e); }
                });
            });
            req.setTimeout(timeout, function () {
                if (!done) { done = true; reject(new Error('tempo esgotado')); }
                req.abort();
            });
            req.on('error', function (e) {
                if (!done) { done = true; reject(e); }
            });
            req.end();
        });
    }

    function authHeaders(extra) {
        var h = { 'User-Agent': 'DigiTati-Atualizador' };
        if (config.token) h.Authorization = 'Bearer ' + config.token;
        Object.keys(extra || {}).forEach(function (k) { h[k] = extra[k]; });
        return h;
    }

    //=========================================================================
    // Estado local (o que já foi conferido: SHA por arquivo + tamanho/data)
    //=========================================================================
    function readState() {
        try {
            var data = JSON.parse(node('fs').readFileSync(node('path').join(baseDir(), STATE_FILE), 'utf8'));
            return { commit: data.commit || '', files: data.files || {} };
        } catch (e) {
            return { commit: '', files: {} };
        }
    }

    function writeState(state) {
        try {
            node('fs').writeFileSync(node('path').join(baseDir(), STATE_FILE), JSON.stringify(state));
        } catch (e) {
            console.warn('[' + PLUGIN + '] não gravou ' + STATE_FILE + ': ' + e.message);
        }
    }

    function statOf(file) {
        try {
            var st = node('fs').statSync(file);
            return { size: st.size, mtime: st.mtime.getTime() };
        } catch (e) {
            return null;
        }
    }

    // SHA do arquivo local (do estado, se tamanho e data não mudaram).
    function localSha(state, rel) {
        var file = node('path').join(baseDir(), rel);
        var st = statOf(file);
        if (!st) return '';
        var known = state.files[rel];
        if (known && known.size === st.size && known.mtime === st.mtime && known.sha) return known.sha;
        var sha = blobSha(node('fs').readFileSync(file));
        state.files[rel] = { sha: sha, size: st.size, mtime: st.mtime };
        return sha;
    }

    function unchangedSince(state) {
        var rels = Object.keys(state.files);
        if (!rels.length) return false;
        return rels.every(function (rel) {
            var st = statOf(node('path').join(baseDir(), rel));
            var known = state.files[rel];
            return st && st.size === known.size && st.mtime === known.mtime;
        });
    }

    //=========================================================================
    // Procurar e aplicar
    //=========================================================================
    function skipReason() {
        if (!Utils.isNwjs() || typeof require !== 'function') return 'fora do PC';
        if (!config.enabled) return 'desligado';
        if (!config.repo) return 'sem repositório';
        if (argValue('dtgh-force')) return '';
        if (Utils.isOptionValid('test') || Utils.isOptionValid('btest') || Utils.isOptionValid('etest')) return 'teste do editor';
        if (node('fs').existsSync(node('path').join(baseDir(), 'Game.rpgproject'))) return 'pasta do projeto';
        return '';
    }

    // progress(text) mostra o andamento; devolve { status, files, error }.
    function run(progress) {
        var why = skipReason();
        if (why) return Promise.resolve({ status: 'pulado', reason: why, files: [] });
        progress = progress || function () { /* sem tela */ };
        var fs = node('fs');
        var path = node('path');
        var state = readState();
        var head = '';
        var manifest = null;
        progress('Procurando atualização…');
        var url = config.api + '/repos/' + config.repo + '/commits/' + encodeURIComponent(config.branch);
        return get(url, authHeaders({ Accept: 'application/vnd.github.sha' }), config.timeout).then(function (res) {
            head = String(res.body || '').trim();
            if (res.status !== 200 || !/^[0-9a-f]{40}$/.test(head)) {
                throw new Error('GitHub respondeu ' + res.status + (res.status === 404 ? ' (repositório não existe, vazio ou chave sem acesso)' : ''));
            }
            if (state.commit === head && unchangedSince(state)) return null;
            return get(config.raw + '/' + config.repo + '/' + head + '/manifest.json', authHeaders(), config.timeout);
        }).then(function (res) {
            if (!res) return [];
            if (res.status !== 200) throw new Error('manifest.json: ' + res.status);
            manifest = JSON.parse(res.body.toString('utf8'));
            var list = manifest && manifest.arquivos || {};
            return Object.keys(list).filter(function (rel) {
                return SAFE_PATH.test(rel) && /^[0-9a-f]{40}$/.test(list[rel]) && localSha(state, rel) !== list[rel];
            });
        }).then(function (todo) {
            if (!todo.length) {
                if (head) state.commit = head;
                writeState(state);
                return { status: 'em dia', files: [] };
            }
            var got = {};
            var n = 0;
            // Um por vez (mostra o andamento; arquivos pequenos).
            var chain = Promise.resolve();
            todo.forEach(function (rel) {
                chain = chain.then(function () {
                    n++;
                    progress('Baixando dados novos (' + n + '/' + todo.length + ')…');
                    return get(config.raw + '/' + config.repo + '/' + head + '/' + rel.split('/').map(encodeURIComponent).join('/'),
                        authHeaders(), Math.max(config.timeout, 60000));
                }).then(function (res) {
                    if (res.status !== 200) throw new Error(rel + ': ' + res.status);
                    if (blobSha(res.body) !== manifest.arquivos[rel]) throw new Error(rel + ': conteúdo não confere');
                    got[rel] = res.body;
                });
            });
            return chain.then(function () {
                progress('Instalando…');
                // Tudo baixado e conferido: grava ao lado e troca.
                var written = [];
                try {
                    todo.forEach(function (rel) {
                        var file = path.join(baseDir(), rel);
                        fs.writeFileSync(file + '.dtgh-tmp', got[rel]);
                        written.push(rel);
                    });
                } catch (e) {
                    written.forEach(function (rel) {
                        try { fs.unlinkSync(path.join(baseDir(), rel) + '.dtgh-tmp'); } catch (e2) { /* nada */ }
                    });
                    throw e;
                }
                todo.forEach(function (rel) {
                    var file = path.join(baseDir(), rel);
                    try {
                        fs.renameSync(file + '.dtgh-tmp', file);
                    } catch (e) {
                        fs.writeFileSync(file, got[rel]);
                        try { fs.unlinkSync(file + '.dtgh-tmp'); } catch (e2) { /* nada */ }
                    }
                    var st = statOf(file);
                    state.files[rel] = { sha: manifest.arquivos[rel], size: st.size, mtime: st.mtime };
                });
                state.commit = head;
                writeState(state);
                return { status: 'atualizado', files: todo };
            });
        }).catch(function (e) {
            return { status: 'erro', error: e.message || String(e), files: [] };
        });
    }

    //=========================================================================
    // Tela simples (antes do jogo começar não há janelas do MV)
    //=========================================================================
    var Overlay = {
        el: null,
        show: function (text) {
            if (!document.body) return;
            if (!this.el) {
                var el = document.createElement('div');
                el.id = 'dtgh-overlay';
                el.style.cssText = 'position:fixed;left:0;right:0;bottom:12%;z-index:100;text-align:center;' +
                    'font:16px "Segoe UI",sans-serif;color:#cfefff;pointer-events:none;';
                el.innerHTML = '<span style="display:inline-block;padding:10px 22px;border:1px solid #4fd8ff;border-radius:6px;' +
                    'background:rgba(6,16,28,.92);box-shadow:0 0 14px rgba(79,216,255,.35)"></span>';
                document.body.appendChild(el);
                this.el = el;
            }
            this.el.firstChild.textContent = text;
        },
        hide: function () {
            if (this.el && this.el.parentNode) this.el.parentNode.removeChild(this.el);
            this.el = null;
        }
    };

    var api = {
        config: config,
        blobSha: blobSha,
        run: run,
        skipReason: skipReason,
        lastResult: null
    };

    // Antes de tudo: nada do banco de dados foi carregado ainda.
    var _run = SceneManager.run;
    SceneManager.run = function (sceneClass) {
        if (skipReason()) {
            api.lastResult = { status: 'pulado', reason: skipReason(), files: [] };
            _run.call(this, sceneClass);
            return;
        }
        var self = this;
        var shown = false;
        var pending = '';
        var timer = setTimeout(function () {
            shown = true;
            Overlay.show(pending || 'Procurando atualização…');
        }, 350);
        run(function (text) {
            pending = text;
            if (shown) Overlay.show(text);
        }).then(function (result) {
            api.lastResult = result;
            clearTimeout(timer);
            if (result.status === 'erro') console.warn('[' + PLUGIN + '] ' + result.error);
            if (result.status === 'atualizado') {
                console.log('[' + PLUGIN + '] atualizado: ' + result.files.join(', '));
                // Plugins novos: os antigos ja estao carregados; reinicia uma
                // vez (a marca evita reiniciar sem parar se algo der errado).
                var plugins = result.files.some(function (rel) { return /^js\//.test(rel); });
                var already = false;
                try { already = sessionStorage.getItem(RELOAD_KEY) === '1'; } catch (e) { already = true; }
                if (plugins && !already) {
                    try { sessionStorage.setItem(RELOAD_KEY, '1'); } catch (e) { /* sem sessao */ }
                    Overlay.show('Jogo atualizado — reiniciando…');
                    setTimeout(function () { location.reload(); }, 900);
                    return;
                }
                Overlay.show('Jogo atualizado (' + result.files.length + ' arquivo' + (result.files.length > 1 ? 's' : '') + ')');
                setTimeout(function () {
                    Overlay.hide();
                    _run.call(self, sceneClass);
                }, 900);
                return;
            }
            Overlay.hide();
            _run.call(self, sceneClass);
        });
    };

    return api;
})();
