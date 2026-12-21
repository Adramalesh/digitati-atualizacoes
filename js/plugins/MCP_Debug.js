/*:
 * @target MV MZ
 * @plugindesc [MCP Debug] Remote debug interface for AI test play (v4)
 * @author RPG Maker MCP Pro
 *
 * @param Port
 * @type number
 * @default 8090
 * @desc HTTP server port for MCP debug commands.
 *
 * @help
 * Installed and updated by MCP Pro for RPG Maker (testplay_start /
 * testplay_inject_debug_plugin). It only runs during test play and does
 * nothing in a deployed game. Remove it with testplay_remove_debug_plugin.
 */

// MCP_Debug internal version: 4

(function() {
  'use strict';

  var MCP_DEBUG_VERSION = 4;

  // Only activate during test play — completely inactive in release builds
  if (typeof Utils !== 'undefined' && !Utils.isOptionValid('test')) return;

  var pluginName = 'MCP_Debug';
  var params = typeof PluginManager !== 'undefined' && PluginManager.parameters
    ? PluginManager.parameters(pluginName)
    : {};
  var port = Number(params['Port'] || 8090);

  function sceneName() {
    try {
      return SceneManager._scene ? SceneManager._scene.constructor.name : null;
    } catch (e) { return null; }
  }
  function frameNow() {
    try { return Graphics.frameCount; } catch (e) { return null; }
  }

  // ---------------------------------------------------------------------
  // Errors and crashes (v3)
  // ---------------------------------------------------------------------
  var MAX_ERRORS = 60;
  var errors = [];
  var crash = null;
  var lastStack = null;

  function pushError(kind, message, stack) {
    var entry = {
      kind: kind,
      message: String(message === undefined ? '' : message).slice(0, 1000),
      stack: stack ? String(stack).slice(0, 3000) : null,
      scene: sceneName(),
      frame: frameNow(),
      time: Date.now()
    };
    errors.push(entry);
    if (errors.length > MAX_ERRORS) errors.shift();
    if (entry.stack) lastStack = entry.stack;
    return entry;
  }

  window.addEventListener('error', function(ev) {
    var err = ev && ev.error;
    pushError('error', (ev && ev.message) || (err && err.message) || 'Script error', err && err.stack);
  });
  window.addEventListener('unhandledrejection', function(ev) {
    var r = ev && ev.reason;
    pushError('promise', (r && r.message) || String(r), r && r.stack);
  });
  var _consoleError = console.error;
  console.error = function() {
    try {
      var parts = [];
      for (var i = 0; i < arguments.length; i++) {
        var a = arguments[i];
        parts.push(a && a.stack ? a.stack : (typeof a === 'object' ? safeJson(a) : String(a)));
      }
      pushError('console', parts.join(' '), null);
    } catch (e) {}
    return _consoleError.apply(console, arguments);
  };
  function safeJson(o) {
    try { return JSON.stringify(o); } catch (e) { return String(o); }
  }

  if (typeof SceneManager !== 'undefined' && SceneManager.catchException) {
    var _catchException = SceneManager.catchException;
    SceneManager.catchException = function(e) {
      try {
        var name = (e && e.name) || 'Error';
        var msg = (e && e.message) || String(e);
        if (Array.isArray(e) && e[0] === 'LoadError') {
          name = 'LoadError';
          msg = 'Failed to load: ' + e[1] + ' (the file is missing or misnamed)';
        }
        pushError('crash', name + ': ' + msg, e && e.stack);
        crash = { name: name, message: msg, stack: (e && e.stack) || null,
                  scene: sceneName(), frame: frameNow(), time: Date.now() };
      } catch (x) {}
      return _catchException.apply(this, arguments);
    };
  }
  if (typeof Graphics !== 'undefined' && Graphics.printError) {
    var _printError = Graphics.printError;
    Graphics.printError = function(name, message, error) {
      try {
        if (!crash) {
          crash = { name: String(name), message: String(message),
                    stack: (error && error.stack) || lastStack,
                    scene: sceneName(), frame: frameNow(), time: Date.now() };
          pushError('crash', String(name) + ': ' + String(message), crash.stack);
        }
      } catch (x) {}
      return _printError.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------
  // Background execution support
  // ---------------------------------------------------------------------
  // NW.js stops requestAnimationFrame for a hidden/minimized window and the
  // engine pauses when unfocused. Fall back to setTimeout when unfocused.
  // A minimized window can still report focus, so check document.hidden too.
  // Timers of a hidden page are throttled to ~1/s on MV's NW.js (Chromium 65),
  // but a Web Worker's are not: drive the loop from a worker tick instead.
  var _origRAF = window.requestAnimationFrame;
  var tickWorker = null;
  var tickCallbacks = [];
  var origPending = null;   // a real rAF callback that may never fire once hidden

  function onWorkerTick() {
    var cbs = tickCallbacks;
    tickCallbacks = [];
    var t = performance.now();
    for (var i = 0; i < cbs.length; i++) {
      try { cbs[i](t); } catch (e) { pushError('error', e && e.message, e && e.stack); }
    }
    // Watchdog: the window was hidden after a real rAF was queued -> it will
    // not fire, and the engine's frame chain would stop. Run it ourselves.
    var r = origPending;
    if (r && !r.done && (document.hidden || !document.hasFocus()) && t - r.t > 100) {
      origPending = null;
      r.done = true;
      try { window.cancelAnimationFrame(r.id); } catch (ce) {}
      try { r.cb(t); } catch (e2) { pushError('error', e2 && e2.message, e2 && e2.stack); }
    }
  }

  function startWorker() {
    if (tickWorker !== null) return;
    try {
      var src = 'setInterval(function(){postMessage(0);},16);';
      tickWorker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      tickWorker.onmessage = onWorkerTick;
    } catch (we) {
      tickWorker = false;
    }
  }
  startWorker();

  window.requestAnimationFrame = function(cb) {
    if (document.hasFocus() && !document.hidden) {
      var rec = { cb: cb, t: performance.now(), id: 0, done: false };
      rec.id = _origRAF.call(window, function(ts) {
        if (origPending === rec) origPending = null;
        if (!rec.done) { rec.done = true; cb(ts); }
      });
      origPending = rec;
      return rec.id;
    }
    if (tickWorker) {
      tickCallbacks.push(cb);
      return 0;
    }
    return window.setTimeout(function() { cb(performance.now()); }, 16);
  };

  // MZ skips the scene update while the window has no focus
  // (SceneManager.isGameActive). MV has no isGameActive.
  if (typeof SceneManager !== 'undefined' && typeof SceneManager.isGameActive === 'function') {
    SceneManager.isGameActive = function() {
      return true;
    };
  }

  // ---------------------------------------------------------------------
  // Input injection
  // ---------------------------------------------------------------------
  window._mcpInputQueue = {};   // v1 legacy time-based queue
  window._mcpHeldKeys = {};     // v2 frame-based holds: key -> frames left
  window._mcpTouchRelease = null;
  var walkKeysSet = {};         // keys the walker pressed this frame

  var _origInputUpdate = Input.update;
  Input.update = function() {
    var held = window._mcpHeldKeys;
    var key;
    // release keys the walker set last frame
    for (key in walkKeysSet) {
      if (!held[key]) this._currentState[key] = false;
    }
    walkKeysSet = {};
    try { walkTick(this); } catch (we) { finishWalk('error', String(we && we.message || we)); }
    for (key in held) {
      if (held[key] > 0) this._currentState[key] = true;
    }
    _origInputUpdate.call(this);
    var q = window._mcpInputQueue;
    var now = Date.now();
    for (key in q) {
      if (now < q[key]) {
        this._currentState[key] = true;
      } else {
        this._currentState[key] = false;
        delete q[key];
      }
    }
    for (key in held) {
      held[key]--;
      if (held[key] <= 0) {
        this._currentState[key] = false;
        delete held[key];
      }
    }
    var tr = window._mcpTouchRelease;
    if (tr && typeof TouchInput !== 'undefined') {
      tr.frames--;
      if (tr.frames <= 0) {
        try {
          TouchInput._mousePressed = false;
          TouchInput._onRelease(tr.x, tr.y);
        } catch (te) {}
        window._mcpTouchRelease = null;
      }
    }
  };

  // ---------------------------------------------------------------------
  // Path walking (v3)
  // ---------------------------------------------------------------------
  var walk = null;
  var DIR_KEY = { 2: 'down', 4: 'left', 6: 'right', 8: 'up' };

  function onMap() {
    return typeof Scene_Map !== 'undefined' && SceneManager._scene instanceof Scene_Map;
  }

  function bfsPath(goals, maxNodes) {
    // goals: array of [x,y]; returns array of [x,y] steps (excluding start) or null
    var w = $gameMap.width(), h = $gameMap.height();
    var sx = $gamePlayer.x, sy = $gamePlayer.y;
    var goalSet = {};
    for (var g = 0; g < goals.length; g++) goalSet[goals[g][0] + ',' + goals[g][1]] = true;
    if (goalSet[sx + ',' + sy]) return [];
    var prev = {};
    var startKey = sx + ',' + sy;
    prev[startKey] = null;
    var queue = [[sx, sy]];
    var head = 0;
    var dirs = [2, 4, 6, 8];
    var limit = maxNodes || 40000;
    while (head < queue.length && head < limit) {
      var cur = queue[head++];
      for (var i = 0; i < 4; i++) {
        var d = dirs[i];
        if (!$gamePlayer.canPass(cur[0], cur[1], d)) continue;
        var nx = $gameMap.roundXWithDirection(cur[0], d);
        var ny = $gameMap.roundYWithDirection(cur[1], d);
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var k = nx + ',' + ny;
        if (k in prev) continue;
        prev[k] = cur[0] + ',' + cur[1];
        if (goalSet[k]) {
          var path = [];
          var c = k;
          while (c && c !== startKey) {
            var p = c.split(',');
            path.unshift([Number(p[0]), Number(p[1])]);
            c = prev[c];
          }
          return path;
        }
        queue.push([nx, ny]);
      }
    }
    return null;
  }

  function dirTo(fx, fy, tx, ty) {
    var dx = $gameMap.deltaX(tx, fx), dy = $gameMap.deltaY(ty, fy);
    if (dx === 1) return 6;
    if (dx === -1) return 4;
    if (dy === 1) return 2;
    if (dy === -1) return 8;
    return 0;
  }

  function finishWalk(status, reason) {
    if (!walk || walk.status !== 'walking') return;
    walk.status = status;
    walk.reason = reason || null;
    walk.endFrame = frameNow();
    walk.end = { mapId: $gameMap ? $gameMap.mapId() : null,
                 x: $gamePlayer ? $gamePlayer.x : null, y: $gamePlayer ? $gamePlayer.y : null };
    if (walk.status === 'arrived' && walk.face && $gamePlayer) {
      $gamePlayer.setDirection(walk.face);
    }
  }

  function walkTick(input) {
    var w = walk;
    if (!w || w.status !== 'walking') return;
    if (crash) return finishWalk('interrupted', 'game crashed');
    if (!onMap()) return finishWalk('interrupted', 'scene changed to ' + sceneName());
    if ($gameMap.mapId() !== w.mapId) return finishWalk('interrupted', 'transferred to map ' + $gameMap.mapId());
    if ($gameMap.isEventRunning() || ($gameMessage && $gameMessage.isBusy())) {
      return finishWalk('interrupted', 'an event started');
    }
    if (SceneManager.isSceneChanging && SceneManager.isSceneChanging()) {
      return finishWalk('interrupted', 'scene is changing (battle, menu or transfer)');
    }
    if (Graphics.frameCount - w.startFrame > w.timeoutFrames) return finishWalk('timeout', 'did not arrive in time');
    var px = $gamePlayer.x, py = $gamePlayer.y;
    var key = px + ',' + py;
    if (key !== w.lastPos) { w.lastPos = key; w.stillFrames = 0; w.steps++; } else { w.stillFrames++; }
    if ($gamePlayer.isMoving()) {
      if (w.curDir) { input._currentState[DIR_KEY[w.curDir]] = true; walkKeysSet[DIR_KEY[w.curDir]] = true; }
      if (w.dash) { input._currentState.shift = true; walkKeysSet.shift = true; }
      return;
    }
    if (w.goalSet[key]) { w.path = []; return finishWalk('arrived', null); }
    while (w.path.length && w.path[0][0] === px && w.path[0][1] === py) w.path.shift();
    var needReplan = !w.path.length || Math.abs($gameMap.deltaX(w.path[0][0], px)) + Math.abs($gameMap.deltaY(w.path[0][1], py)) !== 1;
    if (w.stillFrames > 20) { needReplan = true; w.replans++; w.stillFrames = 0; }
    if (w.replans > 6) return finishWalk('blocked', 'kept getting blocked (moving NPC or event in the way)');
    if (needReplan) {
      var p = bfsPath(w.goals);
      if (!p) return finishWalk('unreachable', 'no walkable path from (' + px + ',' + py + ')');
      w.path = p;
      if (!p.length) return finishWalk('arrived', null);
    }
    var d = dirTo(px, py, w.path[0][0], w.path[0][1]);
    if (!d) { w.path = []; return; }
    w.curDir = d;
    input._currentState[DIR_KEY[d]] = true; walkKeysSet[DIR_KEY[d]] = true;
    if (w.dash) { input._currentState.shift = true; walkKeysSet.shift = true; }
  }

  function startWalk(cmd) {
    if (!onMap()) throw new Error('walk works on the map scene only (current scene: ' + sceneName() + ')');
    var goals = cmd.goals || (cmd.x !== undefined ? [[Number(cmd.x), Number(cmd.y)]] : null);
    if (!goals || !goals.length) throw new Error("walk requires x,y or goals");
    if (typeof $dataMap === 'undefined' || !$dataMap || ($gamePlayer.isTransferring && $gamePlayer.isTransferring())) {
      throw new Error('The map is still loading (a transfer is in progress); wait and try again.');
    }
    var path = bfsPath(goals);
    var goalSet = {};
    for (var i = 0; i < goals.length; i++) goalSet[goals[i][0] + ',' + goals[i][1]] = true;
    walk = {
      status: 'walking', reason: null, goals: goals, goalSet: goalSet, path: path || [],
      mapId: $gameMap.mapId(), start: { x: $gamePlayer.x, y: $gamePlayer.y },
      startFrame: Graphics.frameCount, timeoutFrames: Math.max(60, Number(cmd.timeoutFrames) || 3600),
      lastPos: null, stillFrames: 0, replans: 0, steps: 0, curDir: 0,
      dash: cmd.dash !== false, face: Number(cmd.face) || 0
    };
    if (!path) {
      walk.status = 'unreachable';
      walk.reason = 'no walkable path from (' + $gamePlayer.x + ',' + $gamePlayer.y + ')';
    } else if (!path.length) {
      walk.status = 'arrived';
      if (walk.face) $gamePlayer.setDirection(walk.face);
    }
    return walkStatus();
  }

  function walkStatus() {
    if (!walk) return { status: 'none' };
    return {
      status: walk.status, reason: walk.reason, start: walk.start,
      position: $gamePlayer ? { mapId: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y } : null,
      remainingSteps: walk.path ? walk.path.length : 0,
      frames: frameNow() - walk.startFrame
    };
  }

  // ---------------------------------------------------------------------
  // Screen reading (v3)
  // ---------------------------------------------------------------------
  function plain(text) {
    if (text === undefined || text === null) return text;
    var t = String(text);
    try {
      t = Window_Base.prototype.convertEscapeCharacters.call(Window_Base.prototype, t);
    } catch (e) {}
    return t.replace(/\x1b[A-Z]+\[[^\]]*\]/gi, '')
            .replace(/\x1b[A-Z]+/gi, '')
            .replace(/\x1b./g, '')
            .replace(/\\[A-Z]+\[[^\]]*\]/gi, '')
            .replace(/\\[{}.|!><^$]/g, '');
  }

  function itemName(it) {
    if (!it) return null;
    if (typeof it === 'string') return plain(it);
    if (it.name !== undefined) return typeof it.name === 'function' ? plain(it.name()) : plain(it.name);
    return String(it);
  }

  function describeWindow(w) {
    var info = { type: w.constructor.name, active: !!w.active };
    if (typeof w.index === 'function' && typeof w.maxItems === 'function') {
      info.index = w.index();
      if (w._list && w._list.length !== undefined) {
        info.items = w._list.slice(0, 40).map(function(c) {
          return { name: plain(c.name), enabled: c.enabled !== false, symbol: c.symbol };
        });
      } else if (w._data && w._data.length !== undefined) {
        info.items = w._data.slice(0, 40).map(function(it, i) {
          var o = { name: itemName(it) };
          try { if (typeof w.isEnabled === 'function') o.enabled = !!w.isEnabled(it); } catch (e) {}
          return o;
        });
      } else if (typeof w.actor === 'function' && $gameParty) {
        info.items = [];
        for (var i = 0; i < Math.min(w.maxItems(), 20); i++) {
          try { var a = w.actor(i); info.items.push({ name: a ? a.name() : null }); } catch (e) {}
        }
      }
      if (info.items && info.index >= 0 && info.items[info.index]) info.selected = info.items[info.index].name;
    }
    if (w._lines && w._lines.length !== undefined) info.lines = w._lines.map(plain);
    if (w._text !== undefined && typeof w._text === 'string' && w._text) info.text = plain(w._text);
    if (typeof Window_Gold !== 'undefined' && w instanceof Window_Gold && $gameParty) info.gold = $gameParty.gold();
    return info;
  }

  function collectWindows(container, out, depth) {
    if (!container || !container.children || depth > 4) return;
    for (var i = 0; i < container.children.length; i++) {
      var c = container.children[i];
      if (typeof Window !== 'undefined' && c instanceof Window) {
        var open = c.visible && (typeof c.isOpen === 'function' ? c.isOpen() || c.openness > 0 : true);
        if (open && !(typeof Window_Message !== 'undefined' && c instanceof Window_Message)) {
          try {
            var d = describeWindow(c);
            var keys = 0; for (var kk in d) keys++;
            if (keys > 2) out.push(d);   // skip windows with nothing to read
          } catch (e) {}
        }
      } else if (c && c.children && c.children.length) {
        collectWindows(c, out, depth + 1);
      }
    }
  }

  function readScreen() {
    var sc = SceneManager._scene;
    var out = { scene: sceneName(), frame: frameNow(), crashed: !!crash };
    // $dataMap is null while a map is loading (Transfer Player); Game_Map
    // methods such as displayName()/width() read it and would throw.
    var mapLoaded = typeof $dataMap !== 'undefined' && !!$dataMap;
    try {
      if (typeof $gameMap !== 'undefined' && $gameMap && $gameMap.mapId && $gameMap.mapId() > 0) {
        var mid = $gameMap.mapId();
        out.map = { id: mid, name: (typeof $dataMapInfos !== 'undefined' && $dataMapInfos && $dataMapInfos[mid]) ? $dataMapInfos[mid].name : null,
                    displayName: null };
        if (mapLoaded) {
          try { out.map.displayName = $gameMap.displayName ? $gameMap.displayName() : null; } catch (e) {}
        } else {
          out.map.loading = true;
        }
        if (typeof $gamePlayer !== 'undefined' && $gamePlayer) {
          out.player = { x: $gamePlayer.x, y: $gamePlayer.y, direction: $gamePlayer.direction(),
                         moving: mapLoaded ? $gamePlayer.isMoving() : false,
                         canMove: (onMap() && mapLoaded) ? $gamePlayer.canMove() : false };
        }
        out.eventRunning = $gameMap.isEventRunning();
      }
      if (typeof $gamePlayer !== 'undefined' && $gamePlayer && $gamePlayer.isTransferring && $gamePlayer.isTransferring()) {
        out.transferring = { mapId: $gamePlayer.newMapId(), x: $gamePlayer._newX, y: $gamePlayer._newY };
      }
    } catch (mapErr) {
      out.mapError = String(mapErr && mapErr.message || mapErr);
    }
    try {
      if (typeof $gameMessage !== 'undefined' && $gameMessage && $gameMessage.isBusy()) {
        var m = { text: plain($gameMessage.allText()) };
        if ($gameMessage.speakerName) m.speaker = plain($gameMessage.speakerName()) || null;
        if ($gameMessage.faceName()) m.face = $gameMessage.faceName() + ':' + $gameMessage.faceIndex();
        if ($gameMessage.isChoice()) {
          m.choices = $gameMessage.choices().map(plain);
          var cw = sc && (sc._choiceListWindow || (sc._messageWindow && sc._messageWindow._choiceWindow));
          if (cw && typeof cw.index === 'function') m.choiceIndex = cw.index();
        }
        if ($gameMessage.isNumberInput()) m.numberInput = { variableId: $gameMessage.numInputVariableId(), digits: $gameMessage.numInputMaxDigits() };
        if ($gameMessage.isItemChoice()) m.itemChoice = true;
        var mw = sc && sc._messageWindow;
        if (mw) {
          m.windowOpen = mw.isOpen ? mw.isOpen() : null;
          m.waitingForInput = !!mw.pause;
        }
        if ($gameMessage.scrollMode && $gameMessage.scrollMode()) m.scrolling = true;
        out.message = m;
      }
      var wins = [];
      if (sc && sc._windowLayer) collectWindows(sc._windowLayer, wins, 0);
      if (wins.length) out.windows = wins;
      if (typeof $gameParty !== 'undefined' && $gameParty && $gameParty.inBattle && $gameParty.inBattle()) {
        out.battle = {
          phase: typeof BattleManager !== 'undefined' ? BattleManager._phase : null,
          enemies: $gameTroop.members().map(function(e) {
            return { name: e.name(), hp: e.hp, mhp: e.mhp, alive: e.isAlive(), states: e.states().map(function(s) { return s.name; }) };
          }),
          party: $gameParty.battleMembers().map(function(a) {
            return { name: a.name(), hp: a.hp, mhp: a.mhp, mp: a.mp, tp: a.tp, alive: a.isAlive() };
          })
        };
      }
    } catch (readErr) {
      out.readError = String(readErr && readErr.message || readErr);
    }
    if (crash) out.crash = { name: crash.name, message: crash.message };
    return out;
  }

  // ---------------------------------------------------------------------
  // Screenshot
  // ---------------------------------------------------------------------
  function takeScreenshot(scale) {
    var canvas = null;
    if (typeof Graphics !== 'undefined' && Graphics._app && Graphics._app.renderer) {
      // MZ: render the current scene (stage may be null while a scene loads)
      var renderer = Graphics._app.renderer;
      var stage = Graphics._app.stage || SceneManager._scene;
      if (!stage) return null;
      var rt = PIXI.RenderTexture.create({ width: Graphics.width, height: Graphics.height });
      renderer.render(stage, rt);
      var extract = renderer.extract || renderer.plugins.extract;
      canvas = extract.canvas(rt);
      rt.destroy(true);
    } else if (typeof Graphics !== 'undefined' && Graphics._renderer) {
      // MV
      var stageMV = SceneManager._scene;
      if (!stageMV) return null;
      Graphics._renderer.render(stageMV);
      canvas = Graphics._renderer.view;
    } else {
      canvas = document.querySelector('canvas');
    }
    if (!canvas) return null;
    scale = Number(scale) || 1;
    if (scale > 0 && scale < 1) {
      var c2 = document.createElement('canvas');
      c2.width = Math.max(1, Math.round(canvas.width * scale));
      c2.height = Math.max(1, Math.round(canvas.height * scale));
      c2.getContext('2d').drawImage(canvas, 0, 0, c2.width, c2.height);
      canvas = c2;
    }
    return canvas.toDataURL('image/png');
  }

  function gameDir() {
    try {
      var p = require('path');
      return p.dirname(process.mainModule.filename);
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------------
  // HTTP server
  // ---------------------------------------------------------------------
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
              result = takeScreenshot(cmd.scale);
            } catch (ssErr) {
              pushError('screenshot', ssErr && ssErr.message, ssErr && ssErr.stack);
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
              scene: sceneName(),
              focused: document.hasFocus(),
              crashed: !!crash
            };
            break;

          case 'input':
            // Legacy (v1) time-based input. Queued only: the old synchronous
            // scene pumping threw on the title screen and was removed in v3.
            if (typeof Input !== 'undefined') {
              window._mcpInputQueue[cmd.key] = Date.now() + (cmd.duration || 200);
              result = { status: 'ok', focused: document.hasFocus() };
            } else {
              result = { status: 'error', message: 'Input system not available' };
            }
            break;

          case 'version':
            result = {
              version: MCP_DEBUG_VERSION,
              features: ['eval', 'screenshot', 'state', 'input', 'press', 'tap', 'version',
                         'errors', 'screen', 'walk', 'walk_status', 'walk_cancel'],
              gameDir: gameDir(),
              engine: (typeof Utils !== 'undefined' && Utils.RPGMAKER_NAME) || null,
              engineVersion: (typeof Utils !== 'undefined' && Utils.RPGMAKER_VERSION) || null,
              scene: sceneName()
            };
            break;

          case 'press':
            if (typeof Input === 'undefined') {
              result = { status: 'error', message: 'Input system not available' };
              break;
            }
            var pressKeys = cmd.keys || (cmd.key ? [cmd.key] : []);
            if (!pressKeys.length) throw new Error("'press' requires key or keys");
            var pressFrames = Math.max(1, Math.round(Number(cmd.frames) || 8));
            for (var pki = 0; pki < pressKeys.length; pki++) {
              window._mcpHeldKeys[pressKeys[pki]] = pressFrames;
            }
            result = { status: 'ok', keys: pressKeys, frames: pressFrames, frame: frameNow() };
            break;

          case 'tap':
            if (typeof TouchInput === 'undefined') {
              result = { status: 'error', message: 'TouchInput not available' };
              break;
            }
            var tapX = Math.round(Number(cmd.x) || 0);
            var tapY = Math.round(Number(cmd.y) || 0);
            TouchInput._mousePressed = true;
            TouchInput._onTrigger(tapX, tapY);
            window._mcpTouchRelease = { x: tapX, y: tapY, frames: Math.max(1, Math.round(Number(cmd.frames) || 2)) };
            result = { status: 'ok', x: tapX, y: tapY };
            break;

          case 'errors':
            result = { crash: crash, errors: errors.slice(), frame: frameNow(), scene: sceneName() };
            if (cmd.clear) { errors = []; }
            break;

          case 'screen':
            result = readScreen();
            break;

          case 'walk':
            result = startWalk(cmd);
            break;

          case 'walk_status':
            result = walkStatus();
            break;

          case 'walk_cancel':
            if (walk && walk.status === 'walking') finishWalk('cancelled', 'cancelled by request');
            result = walkStatus();
            break;

          default:
            throw new Error('Unknown command type: ' + cmd.type);
        }

        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ success: true, result: result, crash: crash }));
      } catch (e) {
        res.writeHead(500, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(JSON.stringify({ success: false, error: e.message || String(e), crash: crash }));
      }
    });
  });

  server.on('error', function(err) {
    pushError('server', '[MCP Debug] ' + err.message, null);
    console.warn('[MCP Debug] Server error:', err.message);
  });

  server.listen(port, '127.0.0.1', function() {
    console.log('[MCP Debug] Debug server listening on port ' + port);
  });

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
