/*:
 * @target MV MZ
 * @plugindesc [MCP Debug] Remote debug interface for MCP testing
 * @author RPG Maker MCP
 *
 * @param Port
 * @type number
 * @default 8090
 * @desc HTTP server port for MCP debug commands.
 */

(function() {
  'use strict';

  // Only activate during test play — completely inactive in release builds
  if (typeof Utils !== 'undefined' && !Utils.isOptionValid('test')) return;

  var pluginName = 'MCP_Debug';
  var params = typeof PluginManager !== 'undefined' && PluginManager.parameters
    ? PluginManager.parameters(pluginName)
    : {};
  var port = Number(params['Port'] || 8090);

  // --- Background execution support ---
  // MZ/MV stop the game loop when window loses focus.
  // Override requestAnimationFrame to use setTimeout as fallback,
  // and ensure SceneManager keeps updating.
  var _origRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = function(cb) {
    if (document.hasFocus()) {
      return _origRAF.call(window, cb);
    } else {
      return window.setTimeout(cb, 16);
    }
  };

  // Input queue for injecting input across frames
  window._mcpInputQueue = {};
  var _origInputUpdate = Input.update;
  Input.update = function() {
    _origInputUpdate.call(this);
    var q = window._mcpInputQueue;
    var now = Date.now();
    for (var key in q) {
      if (now < q[key]) {
        this._currentState[key] = true;
      } else {
        delete q[key];
      }
    }
  };

  var http = require('http');
  var server = http.createServer(function(req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(200, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      res.end();
      return;
    }

    var body = '';
    req.on('data', function(chunk) { body += chunk; });
    req.on('end', function() {
      try {
        var cmd = JSON.parse(body);
        var result;

        switch (cmd.type) {
          case 'eval':
            result = (0, eval)(cmd.code);
            break;

          case 'screenshot':
            try {
              // MZ: use Graphics._app.renderer to render and extract
              if (typeof Graphics !== 'undefined' && Graphics._app && Graphics._app.renderer) {
                var renderer = Graphics._app.renderer;
                var renderTexture = PIXI.RenderTexture.create({ width: Graphics.width, height: Graphics.height });
                renderer.render(Graphics._app.stage, renderTexture);
                var extract = renderer.extract || renderer.plugins.extract;
                var tempCanvas = extract.canvas(renderTexture);
                result = tempCanvas.toDataURL('image/png');
                renderTexture.destroy(true);
              }
              // MV fallback: use Graphics._renderer
              else if (typeof Graphics !== 'undefined' && Graphics._renderer) {
                var rendererMV = Graphics._renderer;
                var stage = SceneManager._scene;
                if (stage) {
                  rendererMV.render(stage);
                  var glCanvas = rendererMV.view;
                  result = glCanvas.toDataURL('image/png');
                } else {
                  result = null;
                }
              } else {
                var canvas = document.querySelector('canvas');
                result = canvas ? canvas.toDataURL('image/png') : null;
              }
            } catch (ssErr) {
              result = null;
            }
            break;

          case 'state':
            result = {
              mapId: typeof $gameMap !== 'undefined' && $gameMap ? $gameMap.mapId() : null,
              playerX: typeof $gamePlayer !== 'undefined' && $gamePlayer ? $gamePlayer.x : null,
              playerY: typeof $gamePlayer !== 'undefined' && $gamePlayer ? $gamePlayer.y : null,
              party: typeof $gameParty !== 'undefined' && $gameParty ? $gameParty.members().map(function(m) {
                return {
                  name: m.name(), level: m.level, hp: m.hp, mhp: m.mhp,
                  mp: m.mp, mmp: m.mmp, states: m._states
                };
              }) : [],
              gold: typeof $gameParty !== 'undefined' && $gameParty ? $gameParty.gold() : 0,
              playtime: typeof $gameSystem !== 'undefined' && $gameSystem ? $gameSystem.playtime() : 0,
              switches: typeof $gameSwitches !== 'undefined' && $gameSwitches ? $gameSwitches._data : [],
              variables: typeof $gameVariables !== 'undefined' && $gameVariables ? $gameVariables._data : [],
              scene: typeof SceneManager !== 'undefined' && SceneManager._scene
                ? SceneManager._scene.constructor.name : null,
              focused: document.hasFocus()
            };
            break;

          case 'input':
            if (typeof Input !== 'undefined') {
              var inputKey = cmd.key;
              var dur = cmd.duration || 200;
              var hasFocus = document.hasFocus();
              // Set input queue for frame-based pickup
              if (window._mcpInputQueue) {
                window._mcpInputQueue[inputKey] = Date.now() + dur;
              }
              // Also directly set current state
              Input._currentState[inputKey] = true;
              if (!hasFocus) {
                // Pump game frames synchronously when unfocused
                var frames = Math.max(1, Math.round(dur / 16));
                for (var fi = 0; fi < frames; fi++) {
                  if (typeof SceneManager !== 'undefined' && SceneManager._scene) {
                    SceneManager._scene.update();
                  }
                  if (typeof $gameMap !== 'undefined') $gameMap.update(true);
                  if (typeof $gamePlayer !== 'undefined') $gamePlayer.update();
                  if (typeof $gameTimer !== 'undefined') $gameTimer.update(true);
                }
                Input._currentState[inputKey] = false;
              }
              result = {
                status: 'ok',
                focused: hasFocus,
                warning: hasFocus ? null : 'Game window is not focused. Input is queued but visual updates will not appear until the game window regains focus.'
              };
            } else {
              result = { status: 'error', message: 'Input system not available' };
            }
            break;

          default:
            throw new Error('Unknown command type: ' + cmd.type);
        }

        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ success: true, result: result }));
      } catch (e) {
        res.writeHead(500, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ success: false, error: e.message || String(e) }));
      }
    });
  });

  server.on('error', function(err) {
    console.error('[MCP Debug] Server error:', err.message);
  });

  server.listen(port, '127.0.0.1', function() {
    console.log('[MCP Debug] Debug server listening on port ' + port);
  });

  // Clean up on game close
  var _SceneManager_terminate = SceneManager.terminate;
  SceneManager.terminate = function() {
    if (server) {
      try { server.close(); } catch(e) {}
    }
    if (_SceneManager_terminate) {
      _SceneManager_terminate.apply(this, arguments);
    }
  };
})();
